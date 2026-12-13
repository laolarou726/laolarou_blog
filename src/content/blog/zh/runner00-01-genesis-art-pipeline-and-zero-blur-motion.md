---
title: 'RUNNER // 00（1/5）：7 天 22 轮多智能体协作、概念原画驱动管线与“治好画面发糊”实录'
description: '《RUNNER // 00》工程开发连载开篇：完整梳理 2026 年 12 月 7 日至 13 日全部 22 轮 AI Swarm 会话与 92 次提交，拆解“原画 -> Blender Python -> Git+DVC -> Unity 6 离线监修”闭环，以及排查 1.5x 高分屏预览发糊的根因。'
pubDate: 2026-12-08T08:00:00Z
tags: ['RUNNER // 00', 'Unity 6', 'URP', '多智能体协作', 'DVC', '开发日志']
category: '工程研究'
draft: false
featured: true
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：RUNNER // 00 实时工程连载
> **《RUNNER // 00》系列第 1 篇（共 5 篇，持续连载中）**——完整复盘我在 **2026 年 12 月 7 日至 12 月 13 日** 七天内推进赛博工业风等距俯视角动作肉鸽 [**RUNNER // 00**](https://github.com/laolarou726/Runner00)（Unity `6000.7.0f1` + URP `17.7.0` RenderGraph）的全部 **22 轮多智能体对话记录** 与 **92 次 Git 提交**。
>
> English Edition: [Read in English](/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)

七天，22 轮完整对话，92 次 Git 提交，**226** 个 C# 脚本、**27** 个 `.shader`/`.hlsl` 着色器、**8** 个 GPU VFX Graph 资产、**335** 个 `.dvc` 指针文件、**108** 份 ScriptableObject 数据资产（9 名可玩干员、30 把武器、30 个触发链组件、30 个属性模块、9 个义体槽位），以及已经生成在本地等待进库母带的 **230** 个原始音频文件。

比数字更有意思的，是这个项目**几乎每一次关键技术转向，都源于极其直白的实机痛点**：*“跟概念原画完全不像”*、*“Unity 预览窗口糊得不行”*、*“主界面丑得像 PPT”*、*“现在画面拉满了，但游戏性很差”*。与其把开发日志写成事后诸葛亮的完美说明书，我更想把这 22 轮真实聊天记录里的翻车现场、源码解剖与多智能体协作范式摊开来讲。

<figure>
  <img src="/images/runner00/main-menu-hero-stage.webp" alt="Unity 6 实机运行中的 RUNNER // 00 低机位 3D 主界面英雄舞台，展示 KAGE 浪人、磨砂玻璃隔断与 BONE/ACID/BLOOD 视觉系统" class="w-full h-auto" loading="eager" />
  <figcaption>图 1.1：七天迭代后的实时状态——Unity <code>6000.7.0f1</code> 下的 <code>SHELL_BAY</code> 低机位 3D 英雄主舞台，展示 <code>KAGE "Ronin"</code> 实机模型、拉丝金属/磨砂玻璃实验室与 BONE / ACID / BLOOD 视觉体系。</figcaption>
</figure>

## 1. 七天五阶段全量演进图谱（22 轮会话实录）

把 22 轮聊天记录与仓库 92 次提交按时间轴对齐，整个项目清晰地走过了五个互相咬合的工程阶段：

| 演进阶段 | 时间范围 (2026) | 涵盖对话 | 核心目标与关键转折 |
| :--- | :--- | :--- | :--- |
| **阶段 1：起盘与去糊** | 12-07 ~ 12-13 | `#01`、`#02`、`#03`、`#16`、`#18` | 7 区块垂直切片起盘（`e4fae95`）；建立原画驱动 Swarm 闭环；定位 `1.5x` HiDPI `980×479` 糊屏并重写 4 阶段动作；自建 Google Cloud OAuth 恢复 DVC 推送；升级 Unity `6000.7.0f1`（`9b4c5e1`） |
| **阶段 2：零 GC 工业底座** | 12-08 ~ 12-09 | `#07`、`#08` | 落地 19 库 Cysharp/工程栈（`dc4d934..a1068c5`）；清零全部 `18/18` 运行时单例（`701` 处调用）；修复 `178.65 MB` 域重载泄漏；全敌人迁入 `UnityHFSM`；实测后回滚 GRD |
| **阶段 3：视效与 RenderGraph** | 12-07 ~ 12-10 | `#04`、`#05`、`#06`、`#09`、`#10`、`#11`、`#13`、`#17` | *赛博朋克：边缘行者* 赛璐璐弹道与橙色机油溅射；V4 伤害跳字与受击反馈；反廉价弹幕 4 层 GPU 特效；Phase 2 四轮监修 `9.11/10` 通过；解剖 URP `AccessFlags.WriteAll` 反射“烧屏” Bug |
| **阶段 4：UI、构筑与程序化工厂** | 12-09 ~ 12-10 | `#12`、`#14`、`#15` | 清理杂乱摆放实现开阔竞技场与封锁战；告别 PPT 主界面重构 BONE / ACID / BLOOD 空间 UI；9 角色 + 30 武器 + Noita 式触发链（`c8eb0fe`）；4 层程序化工厂与 4 国语言本地化（`6f750bd`） |
| **阶段 5：核心玩法与音频双线** | 12-13 *（实时进展）* | `#19`、`#20`、`#21`、`#22` | 直面“画面好但不好玩”的深度审计；Wave 1 重构提交 `67efa3f`（`TimeScaleArbiter`、开局 2 卡构筑、`13,000 HP` Boss）；并行 FMOD 5-Bank + Gemini/Lyria/DSP 音频（230 文件）；Wave 2 六人修复 Swarm 进行中 |

<figure>
  <img src="/diagrams/zh/r00-01-swarm-pipeline-and-timeline.svg" alt="RUNNER // 00 七天五阶段演进图谱、原画驱动 Swarm 闭环与 Conv #02-03 高分屏发糊根因图" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1.2：22 轮会话的五阶段演进地图（上）、概念原画驱动的 Swarm 监修闭环（左下），以及 Conv #02–03 预览窗口发糊的精确排查（右下）。</figcaption>
</figure>

## 2. 告别盲猜造型：概念原画驱动的 Swarm 监修闭环

在第一轮对话（**Conv #01**，`2026-12-07`）里，第一版 Swarm 很快搭出了 7 个区域的赛博实验室垂直切片（`e4fae95`）并接好了离线截图工具。但第一批实机图刚吐出来，我就直接叫停了：

> *"this does not look like concept art design at all. not even close, don't be rush, slow down and recreate a scene which make it as close as the concept art you can get."* —— **Conv #01**

这次急刹车，奠定了之后整个项目的美术生产铁律：**不准让写代码的 Agent 凭空脑补任何比例、材质或配色**。从 Conv #01 中段起，再到 Conv #05、#06、#10、#11、#12 和 #15，所有视觉资产全部强制走同一条闭环管线：

```mermaid
flowchart LR
    C["1. 概念原画 (Nano Banana 3)"] --> B["2. Blender Python 程序化建模 (18 关节 / FBX)"]
    B --> D["3. Git + DVC (335 指针 · copy 模式)"]
    D --> U["4. Unity 6 URP 离线渲染抓图"]
    U --> Q{"只读视效总监硬门禁"}
    Q -- "打回重做" --> B
    Q -- "综合 >= 8.7/10" --> M["合入 main"]
```

1. **原画先行**：由美术方向 Agent 先用 Nano Banana 3 出三视图、UI 布局概念图与特效关键帧（留存在 `RawArt/ConceptArt/`、`RawArt/DesignV3/`、`RawArt/DesignV4_CombatJuice/`、`RawArt/UI_Concepts/`）。
2. **Blender Python 脚本化生成**：拒绝“不可复现的手工孤本 `.blend`”，主角、武器、敌人与巨构场景全部由 Python 脚本程序化生成（如 `build_unit00_and_weapons.py`、`build_enemies_and_boss.py`、`build_env_megastructure_kit.py`），统一导出带顶点色平滑法线与 18 关节命名契约的 FBX。
3. **独立只读监修一票否决**：每次视觉大改都单开一个**只读**视效/动效总监 Agent，通过 Unity Batchmode 离线拉取 1080p 截图与 Rec.709 灰度图（专门验剪影与地面明度分离度），逐条打分直到达标才准合入。

对比一下早期基线图（`baseline_07_Overview_Slab_Cliffs`）和 Phase 2 终审验收图（`final_08_clean_beauty`），差距一眼可见：

<figure>
  <img src="/images/runner00/baseline-slab-cliffs.webp" alt="早期垂直切片截图：孤立悬浮的灰色平板房间暴露在纯灰虚空背景中" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1.3：早期基线（Before）——孤立悬浮的灰白平板边缘直接暴露在平淡的灰底虚空中，光影层次也偏平。</figcaption>
</figure>

<figure>
  <img src="/images/runner00/megastructure-clean-beauty.webp" alt="Phase 2 终审后的实验室场景：三环无虚空巨构包围、深冷色赛璐璐阴影、磨砂玻璃与丝印地标" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1.4：Phase 2 终审后（After）——三环零虚空巨构包围、双色涂层甲板明度差、URP SSAO、清晰丝印地标与拉丝金属磨砂玻璃。</figcaption>
</figure>

## 3. Conv #02–03 排错实录：为什么 Unity 预览窗会糊成一团？

在 **Conv #02** 里，我吐槽了两个最影响开发体验的问题：第一，角色移动与攻击动作极其僵硬脱节；第二，Unity 编辑器里的 Game 窗口画面**非常模糊**，完全不像高清矢量/赛璐璐风格。

排查结果非常具有戏剧性——问题根本不在贴图分辨率，而藏在 `UserSettings/Layouts/default-6000.dwlt` 的编辑器窗口序列化状态里：

> [!IMPORTANT] 损失 55% 像素量的“半分辨率 + 1.5 倍拉伸”陷阱
> 在 Windows **150% 系统缩放** 的显示器上，Unity Game View 的物理区域是 `1470 × 719`。但 `Free Aspect` 默认勾选了 **`Low Resolution Aspect Ratios`**，同时窗口滑块处于 **`1.5x` 非整数放大倍数**。这导致 Unity 实际只按 **`980 × 479`** 渲染了一张低分辨率缓冲，再强行放大 `1.5` 倍糊在屏幕上（凭空损失 **55%** 像素信息），叠加上管线零抗锯齿与角色双重描边，细长四肢直接糊成黑块。

随后的 **Conv #03** 不仅通过 `Runner00EditorViewCrispnessUtility.cs`、URP `4x MSAA` 与单层锐利描边彻底治好了糊屏，还围绕 `VisualRoot` 统一枢轴契约完成了 4 个阶段的移动/战斗程序化动画重写，由独立的 `motion-design-qa` 只读总监签发了 `Gate 1–4: PASS`。

## 4. 工程底座纪律：Git + DVC `copy` 模式与 Google Drive OAuth 救火

随着 22 个 `.blend`、22 个 `.fbx`、高分辨率原画与后来 9 位新干员的模型（`CHR_*.fbx` / `CHR_*.blend`）不断累积，把二进制大文件塞进 Git 只会让仓库几天内膨胀到不可收拾。

从仓库第二笔提交（`fe35f88`）开始，RUNNER // 00 就立下了 **Git + DVC（`3.67.1`）** 的死规矩：
- **强制 `cache.type = copy`（严禁 Windows 软链接）**：避免破坏 Unity `.meta` GUID 与 Windows 权限报警。
- **Git 零原始大文件**：`.gitignore` 严格排除 `.blend`、`.fbx`、`Logs/` 与原画 PNG，Git 内只保留轻量级 `.dvc` MD5 指针（目前已达 **335** 个）。
- **Conv #16 OAuth 紧急排障**：12 月 10 日推进本地大文件时，Google Drive 突然拦截了 DVC 默认公共应用的 OAuth 授权。Conv #16 直接在我的 GCP 账号下新建了独立项目、开启 Google Drive API 并签发专属桌面端 OAuth 凭据，当场恢复全量 `dvc push` 逐字节校验。
- **Unity `6000.7.0f1` 引擎升级（Conv #18，`9b4c5e1`）**：一并将引擎从 `6000.6.12f1` 平滑升级至 `6000.7.0f1`（URP `17.7.0` / VFX Graph `17.7.0`），同步推送 18 个全新英雄 `.fbx`/`.blend` 文件与 356 个改动文件。

管线、视口清晰度与资产版本库全都立稳之后，下一头拦路虎立刻扑了过来：**每帧高达数百 KB 的 GC 尖峰，以及 18 个盘根错节的运行时单例**。下一篇 [第 2 篇](/zh/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture) 将拆解我们如何用 19 个 Cysharp 与现代 Unity 工具库重筑零 GC 地基。

---

### 系列导航

1. **RUNNER // 00（1/5）：7 天 22 轮多智能体协作、概念原画驱动管线与“治好画面发糊”实录** *（当前篇）*
2. [RUNNER // 00（2/5）：Unity 6 零 GC 工业底座——Cysharp 全家桶、0 单例 VContainer、UnityHFSM 与回滚 GRD 复盘](/zh/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)
3. [RUNNER // 00（3/5）：反廉价弹幕革命、4 层 GPU 特效与 URP 17 RenderGraph 平面反射“烧屏”踩坑实录](/zh/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)
4. [RUNNER // 00（4/5）：告别 PPT 界面——BONE / ACID / BLOOD 空间 UI、9 角色 Noita 触发链与 4 层程序化工厂](/zh/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)
5. [RUNNER // 00（5/5）：直面“画面拉满但游戏性很差”——3A 核心玩法重构、FMOD × Gemini 音频管线与 Wave 2 实时进展](/zh/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)
