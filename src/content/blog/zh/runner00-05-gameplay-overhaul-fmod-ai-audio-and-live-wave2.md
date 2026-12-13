---
title: 'RUNNER // 00（5/5）：直面“画面拉满但游戏性很差”——3A 核心玩法重构、FMOD × Gemini 音频管线与 Wave 2 实时进展'
description: '12 月 13 日一线战报（Conv #19–22）：解剖“9.11/10 画面却不好玩”的七大病灶，落地 Wave 1 核心重构（67efa3f：TimeScaleArbiter、全员开局触发链、13,000 HP Boss），并行推进 5-Bank FMOD + Gemini/Lyria/Veo 音频管线（230 文件）与 Wave 2 精准修复。'
pubDate: 2026-12-13T09:30:00Z
tags: ['RUNNER // 00', '核心玩法', '数值平衡', 'FMOD', 'Gemini API', '开发日志']
category: '工程研究'
draft: false
featured: true
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：RUNNER // 00（2026-12-13 实时进展）
> **《RUNNER // 00》系列第 5 篇（持续连载中）**——覆盖 **2026 年 12 月 13 日** 当天的 **Conv #19、#20、#21 与 #22**：一次毫不留情的“画面很好但游戏性很差”全量审计、**Wave 1** 核心玩法落地（`67efa3f` 改 141 个文件）、并行的 **FMOD × Gemini API** 音频流水线（已生成 `230` 个音频文件），以及此刻正在跑的 **Wave 2**。
>
> English Edition: [Read in English](/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)

跑了六天零 GC 优化、冲过 `9.11/10` 视效门禁、塞进 108 份 ScriptableObject 资产之后，**12 月 13 日的 Conv #19** 一开场就泼了一盆最清醒的冷水：

> *“看一下当前项目和第一个关卡，你觉得有哪些做的不够，或者是缺失的需要补充的东西……我感觉现在的游戏性很差。”* —— **Conv #19**

全量只读审计的结果一针见血：**高水准的视觉皮相极容易掩盖断裂的核心循环，直到你真的从头打完 1-1。** 今天这轮双向并行的重工，就是为了把地基里的玩法短板和彻底缺失的声音一并补齐。

<figure>
  <img src="/diagrams/zh/r00-05-timescale-arbiter-and-fmod-audio.svg" alt="RUNNER // 00 ITimeScaleArbiter 六层时间租约表与 FMOD 5-Bank 混音拓扑及 AI 音频管线" class="w-full h-auto" loading="lazy" />
  <figcaption>图 5.1：12 月 13 日双线并行架构——用 32 槽零 GC <code>ITimeScaleArbiter</code> 取代 9 处时间竞态写入（左），同步推进 5-Bank FMOD 与 Gemini/Lyria/DSP/Veo 音频体系（右）。</figcaption>
</figure>

## 1. 为什么“画面 9.11 分却不好玩”？—— 审计揪出的七大病灶

只读审查毫不客气地列出了阻碍手感和构筑体验的真实 Bug：
1. **9 处组件互相打架抢写 `Time.timeScale`**：`IsometricCameraRig.Update()` 在顿帧倒计时结束时无条件写 `Time.timeScale = 1f`，**直接把工作台/黑市弹窗背后的战斗放行继续打**，还把 `Halcyon` `2.5s` 大招硬截断在 `1.25s`；更糟的是弹窗打开时快照了 `_savedTimeScale`，如果在顿帧/慢动作中打开弹窗，**关掉后整局游戏永久锁死 `0.05×`–`0.35×` 慢放**！
2. **武器 DPS 严重失衡 & 1-1 开局空卡槽**：`Beam` 激光类武器空卡组仅 `54–72 DPS`（史诗 `R08` 竟只有白板枪一半），`R10 Hydra` 却因直击重复吃 `0.75×` 溅射飙到 `256.7 DPS`；而全员 1-1 出生时武器插槽全空，玩家根本体验不到核心的 Noita 触发链乐趣。
3. **倒挂的热量数学**：`Longwatch`、`Scatter`、`Mortar`、`DroneBeacon` 净产热竟然为负，一辈子都进不去 `[60..88]` 主动散热甜点区。
4. **血攻耦合缩放 & 1 秒暴毙小怪**：1-4 血量与伤害共享线性倍率（`S = 1.76–2.024`），导致小怪打出 `45–56.7` 两刀秒杀玩家，而 `ExecutorBoss` 只有 `2,328 HP`（10 秒融化）；普通敌人 1 秒暴毙，根本活不到 `req = 3 / 8.5–13.5s` 的招牌技能冷却转好。
5. **缺局内闭环与零声音**：无三选一房间奖励、无局内回血、程序化黑市损坏，且全游戏处于静音状态。

为了互不踩文件冲突、全速并行推进，我们把 12 月 13 日拆成了**两条严格物理隔离的 Swarm 战线**：
- **A 线（Gameplay Wave 1 & 2）**：只改 `Assets/_Runner00/` 与 `Assets/Resources/Localization/`，绝对禁碰音频目录。
- **B 线（FMOD × Gemini 音频全栈）**：独占 `RawAudio/`、`Tools/Audio/`、`docs/Audio/`，直接消费 A 线 Milestone 0 锁定的零 GC `EventBus<T>` 与 MessagePipe 事件契约。

## 2. A 线：Wave 1 核心玩法重塑（`67efa3f`，141 文件，`+22,541 / -1,664`）

**Conv #21** 已于今日顺利合入并推送 `origin/main`（`67efa3f`）：

### 唯一时间仲裁器 `ITimeScaleArbiter`（`TimeScaleArbiter.cs`）
用固定 `LeaseEntry[32]` 值类型表（**0 B GC**）取代 9 处散落赋值，确立严格裁决序：
`HardPause (0f) == Modal (0f) > HitStop > TacticalSlowMo > DevOverride > Normal (1.0f)`。

```csharp
// Assets/_Runner00/Scripts/Core/TimeScaleArbiter.cs
// Freeze all unscaled HitStop / TacticalSlowMo countdowns & ease-outs while hard-paused or inside a modal.
if (_isHardPaused || dt <= 0f)
{
    return;
}
```

只要处于 `IsHardPaused`，`UnscaledGameplayDeltaTime` 严格返回 `0f`（大招绝不在暂停菜单里空耗），`Time.fixedDeltaTime` 统一托管，弹窗关闭时按现存活跃租约动态重算时间倍率。

<figure>
  <img src="/images/runner00/combat-active-vent-sweetspot.webp" alt="重平衡后的 [60..88] 主动散热甜点区实战截图，展示脚下圆环与 [R] 提示" class="w-full h-auto" loading="lazy" />
  <figcaption>图 5.2：重平衡后的主动散热手感和甜点区间——30 把武器统一校准到 <code>18–26 Heat/s</code>，配合动态冷却延迟与低热 40% 排热，再也不会被高热牌库卡死。</figcaption>
</figure>

### 开局即爽的触发链、解耦缩放与重制 `EXECUTOR`
- **9 名干员全配开局 2 卡（0 新增 SO）**：在不破坏 `108` 份 SO 测试不变量的前提下，为每位干员预装匹配流派的 `StartingComponents`（`NOVA` 开局自带 `C11 On-Hit Relay + C01 Spark Bolt`，`KAGE` 带 `C13 Shockwave Edge + C14 Riposte Coil`，`FORGE` 带 `C27 Link Beam + C29 Repair Nanites`）。
- **血攻解耦成长（`1-1` → `1-4`）**：`HpScale` 稳步爬升（`1.00 → 1.38 → 1.85 → 2.40`），而 `DmgScale` 温柔封顶（`1.00 → 1.08 → 1.18 → 1.28`，上限 `1.35×`），告别低容错两刀秒杀。
- **重制 `EXECUTOR`（`13,000 HP`，50–70 秒高燃对决）**：锁定 `2.50×` 血量与单击上限 `36 dmg`，二阶段增援同场 `<= 2`；同步上线 0 B GC `RoomRewardOfferEvent` 三选一奖励、`NanoRepair` 回血、Protocol Lv.0–10 与二周目 Loop 2+，以及专供 FMOD 挂载的 **17 个全新离散 `EventBus<T>` 触发点**。

<figure>
  <img src="/images/runner00/boss-intro-executor.webp" alt="EXECUTOR 扇区典狱长 Boss 登场过场界面，展示警告条幅与跳过提示" class="w-full h-auto" loading="lazy" />
  <figcaption>图 5.3：重制后的 <code>EXECUTOR // SECTOR WARDEN</code>——从 10 秒融化重塑为 <code>13,000 HP</code> 双阶段高燃拉锯战。</figcaption>
</figure>

## 3. B 线：FMOD × Gemini API（`google-genai`）音频流水线（Conv #20）

与玩法重构同步推进的 **Conv #20** 已经交付完整的 [`RUNNER00_FMOD_Audio_Bible.md`](https://github.com/laolarou726/Runner00/blob/main/docs/Audio/RUNNER00_FMOD_Audio_Bible.md)（`v1.5.0`）与 `Tools/Audio/audio_manifest.json` 索引：

- **5-Bank / 12-Bus / 4-VCA 拓扑（总内存峰值 `< 58 MB`）**：拆分 `Master`、`UI_And_VO`（`26` 条）、`Core_Combat`（`92` 条，全量 `FADPCM`）、`Chapter01_Factory`（`28` 条）与流式 `Music_Chapter01`（`15` 条，仅占 `<= 5.5 MB`）——覆盖 **161** 项清单条目（截至目前已生成 **`230` 个原始 WAV 与迭代缓存文件**）。
- **`2.2–4.8 kHz` 战术可读性留白**：所有 BGM 在 `3.2 kHz`（`Q = 1.0`）主动压低 `-4.0 dB`，配合实时侧链闪避（`SC-01`：`bus:/SFX/Telegraphs` `-10.0 LUFS` 触发 `bus:/Music` `4.5:1` 压限，**`6 ms` 起压**、最大衰减 `-6.5 dB`），保证高压 Boss 战下敌人三阶预警与 AI 语音字字清晰。
- **真实试听打磨（拒绝一步到位盲抽）**：
  - **Lyria 3.5 BGM（`generate_bgm_lyria.py`）**：连改 6 版——*“太沉重了”* → *“像模板宣传片，多参考泰拉瑞亚 OST”* → *“又太欢快了一点”* → 最终锁死为 D 小调纯正清脆、零失真声部隔离的泰拉瑞亚风游戏合成 OST（9 首成品 + 39 个原始迭代缓存）。
  - **三层 DSP + Veo 3.1 拟音 + Gemini TTS**：纯 `numpy + scipy` 模块化合成 **160** 个战斗/UI SFX 变体（`generate_sfx_dsp.py`），搭配 **18** 项 Veo 3.1 物理质感 Foley 提示词与 **12** 条冷冽英文系统 AI 语音（`generate_announcer_tts.py`）。

## 4. 此时此刻的实时进度与下一站（Wave 2）

Wave 1 合入 `67efa3f` 后，**Conv #19** 的二次只读深度复核立刻扫出了 **14 项 P0 阻断缺陷、11 组 P1 问题与若干 P2 优化点**（战斗数学边角回归、状态生命周期泄漏、UI 锁死与测试污染）。

此刻，**Conv #22（`Runner00 Wave 2`）** 的 6 人 Swarm + 独立防卡死监控正在仓库里并发清零这批缺陷；而音频线也即将迈入 Stage 4/5（`-1.0 dBTP` / `48 kHz 16-bit WAV` 母带标准化，以及 `FmodAudioService` UniTask/R3/MessagePipe 运行时桥接）。

到这里，22 轮聊天记录已全部梳理至 2026 年 12 月 13 日实时线。等 **Wave 2** 收官且 **FMOD 声音真正响进引擎**，我们 **第 6 篇** 见！

---

### 系列导航

1. [RUNNER // 00（1/5）：7 天 22 轮多智能体协作、概念原画驱动管线与“治好画面发糊”实录](/zh/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)
2. [RUNNER // 00（2/5）：Unity 6 零 GC 工业底座——Cysharp 全家桶、0 单例 VContainer、UnityHFSM 与回滚 GRD 复盘](/zh/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)
3. [RUNNER // 00（3/5）：反廉价弹幕革命、4 层 GPU 特效与 URP 17 RenderGraph 平面反射“烧屏”踩坑实录](/zh/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)
4. [RUNNER // 00（4/5）：告别 PPT 界面——BONE / ACID / BLOOD 空间 UI、9 角色 Noita 触发链与 4 层程序化工厂](/zh/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)
5. **RUNNER // 00（5/5）：直面“画面拉满但游戏性很差”——3A 核心玩法重构、FMOD × Gemini 音频管线与 Wave 2 实时进展** *（当前篇 · 持续连载中）*
