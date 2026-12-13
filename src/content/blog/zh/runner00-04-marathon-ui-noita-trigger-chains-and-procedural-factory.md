---
title: 'RUNNER // 00（4/5）：告别 PPT 界面——BONE / ACID / BLOOD 空间 UI、9 角色 Noita 触发链与 4 层程序化工厂'
description: '复盘 Conv #12、#14 与 #15（及提交 21d591c..6f750bd）：如何把“PPT 菜单”重做为解析抗锯齿倒角与双层 Kawase 毛玻璃界面，用 3 个泛型武器类驱动 9 英雄 30 把武器与零 GC Noita 触发链，并拼出 4 层程序化工厂与局后图表。'
pubDate: 2026-12-11T08:00:00Z
tags: ['RUNNER // 00', 'UI 架构', '肉鸽构筑', '程序化生成', 'Noita', '本地化']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：RUNNER // 00
> **《RUNNER // 00》系列第 4 篇（共 5 篇）**——聚焦 **Conv #12、#14 与 #15** 以及关键提交 `21d591c..6f750bd`：从“场地杂乱、菜单像 PPT”的实机吐槽出发，落地 **BONE / ACID / BLOOD** 空间 UI、**9 名干员 / 30 把武器 / Noita 触发链卡组**，以及 **4 层程序化工厂 + 局后数据雷达图 + 4 国语言本地化**。
>
> English Edition: [Read in English](/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)

到了 **Conv #12 与 #14**，实机吐槽的炮火开始对准关卡动线和 UI 体验：

> *“地图里物品摆放太乱，我希望有开阔战斗空间配合警戒线引导，进区块封锁直到清完怪，受击晃动也太晕了……还有主界面非常丑，看着像 PPT 一样，深度优化一下。”*

这几句极其精准的批评，在 12 月 9 日至 10 日直接催生出三大支柱系统：一套融合 *《边缘行者》* 与 *《马拉松（Marathon）》* 的 **9.5/10** 代码驱动界面、一套横跨 9 名干员的 **Noita 式零 GC 触发链构筑引擎**，以及一套完整的 **4 层程序化工厂流程**。

<figure>
  <img src="/diagrams/zh/r00-04-noita-deck-and-factory-loop.svg" alt="RUNNER // 00 TriggerChainEvaluator 零分配求值管线、4 层程序化工厂缩放与 9 名干员 108 份 SO 资产矩阵" class="w-full h-auto" loading="lazy" />
  <figcaption>图 4.1：零分配 <code>TriggerChainEvaluator.EvaluatePull()</code> 执行流（上）、第 1 章 4 层程序化工厂与解耦难度曲线（左下），以及 9 名干员 / 108 份 ScriptableObject 资产矩阵（右下）。</figcaption>
</figure>

## 1. BONE / ACID / BLOOD：把“PPT 菜单”重做为程序化空间界面

在 `Runner00.UI` 程序集里，我们没有拿一堆静态图片硬糊 Canvas，而是围绕 **BONE / ACID / BLOOD** 色彩语法（`RunnerUITheme.cs`）配合 `Barlow Condensed` 标题字体与等宽数字 `JetBrains Mono`，完全用代码生成整套界面：

- **高辨识语义色板**：`Ink`（`#07080A` 碳黑底）、`Bone`（`#EDE9DF` 骨白正文）、`Acid`（`#D4FF00` 酸橙主确认/甜点区/PTS）、`Blood`（`#FF2A55` 血红残血条/封锁标签/强制骇入风险）、`Volt`（`#00E5FF` 电青冲刺与 RAM）、`Heat`（`#FFB800` 热能警戒）。
- **解析抗锯齿倒角多边形（`RunnerUIShape`）**：自定义 `MaskableGraphic` 在网格层直接生成独立 45° 切角、平行四边形 `Skew`、极细描边与斜纹警戒条，并 1:1 同步至 `RunnerUIOffscreenMeshProxy`，保证 EditMode 离线抓图与真机渲染像素完全一致。
- **实时双通道 Kawase 毛玻璃**：`FrostedBlurRenderFeature.cs` 在 `AfterRenderingPostProcessing` 阶段输出全局 1/4 分辨率 `_GlobalDualKawaseBlurTex`，再于 Overlay `UI_Camera` 上以 `AllowPassCulling(false)` 重新绑定，让 `UIFrostedPolycarbonate.shader` 真实模糊弹窗背后的 3D 战场。
- **零遮挡空间脚下圆环（`SpatialFootRingSDF.shader`）**：把冲刺次数、热能进度弧与 `[R]` 主动散热甜点区卡尺直接贴在角色脚下，为战斗保留了 **`> 94%`** 的开阔视野。
- **防误触交互细节**：破坏性按钮带 `2.0s` 二次确认窗（`UiMenuRail`）；高风险 `FORCE-HACK` 改为 `0.60s` 长按填充；**武器/组件拆解需要连点 3 次（`1.2s` 窗口 + 红色裂纹覆层）**，按 `round(price × 0.35)` 返还 PTS 并将武器内已插组件安全退回仓库。

<figure>
  <img src="/images/runner00/ui-workbench-trigger-chain.webp" alt="军械库工作台界面，展示热能武士刀的 4 槽 Noita 触发链牌库、底部组件仓与右侧 3 次点击红色裂纹拆解按钮" class="w-full h-auto" loading="lazy" />
  <figcaption>图 4.2：按 <code>[TAB]</code> 随时呼出的军械库工作台——实时编排 <code>MUL / ACT / TRG / MOD</code> 触发链序列，或通过右侧 3 连击红色裂纹确认拆解冗余组件。</figcaption>
</figure>

<figure>
  <img src="/images/runner00/ui-blackmarket-exchange.webp" alt="黑市中间人交易界面，展示程序化武器卡片、与当前主武器的实时属性差值对比及 BONE/ACID/BLOOD 视觉规范" class="w-full h-auto" loading="lazy" />
  <figcaption>图 4.3：<code>BLACK MARKET // FIXER EXCHANGE</code>——货架卡片实时对比当前主武器数值差（伤害、槽位、延迟、充能），彻底告别盲买。</figcaption>
</figure>

## 2. 9 名干员、30 把武器与零 GC Noita 触发链卡组（Conv #15）

在 **Conv #15（`c8eb0fe`）** 中，我们淘汰了过渡性的 `UNIT_00` 占位模型，一口气落地 **三大流派共 9 名正式干员**——**近战**（`KAGE`、`BASTION`、`VIPER`）、**远程**（`HALCYON`、`RIOT`、`NOVA`）、**召唤**（`ORACLE`、`FORGE`、`WRAITH`）。

两条硬约束成功阻止了内容膨胀把工程拖垮：
1. **单一 `RunnerController` + 18 关节 `VisualRoot` 热替换**：9 位角色共用同一套控制骨架，切人时只需替换 `CHR_<Id>` 视觉预制体、基础面板与专属大招（如 `Phantom Draw` 穿刺斩、`Deadeye` 0.35× 慢动作狙击、`Mirror Legion` 嘲讽全息分身）。
2. **3 个武器引擎驱动 30 把武器**：拒绝写 30 个臃肿子类，原有的 `ThermalKatana`、`ModularRailgun`、`DroneBeacon` 通过 `WeaponBehaviourProfile` 泛化配置直接撑起 **30 把**流派绑定武器，叠加 **30** 个触发链组件与 **30** 个属性模块，合计精确 **108 份 ScriptableObject**。

核心求值器 `TriggerChainEvaluator`（`Assets/_Runner00/Scripts/Combat/Loadout/TriggerChain/TriggerChainEvaluator.cs`）采用纯 C# 与预分配草稿缓冲，保证每次扣动扳机 **零堆内存分配**：

```csharp
// Assets/_Runner00/Scripts/Combat/Loadout/TriggerChain/TriggerChainEvaluator.cs
// Reserve Shot 0 for the weapon's guaranteed base attack
plan.ShotCount = 1;
plan.Shots[0] = new CastShot
{
    Component = null,
    ParentShotIndex = -1,
    IsBaseAttack = true,
    IsTriggerCarrier = false,
    Depth = 0,
    DamageMultiplier = 1f
};
```

求值器内部死守两条体验底线：第一，**武器本体攻击永远作为 `Shots[0]` 必发**，绝不会因为装了一排修饰卡而哑火；第二，**热量校验失败原子回滚**——若 `totalHeat > availableHeat`，立即无损恢复 `_cursor` 与 `_rng` 状态，同时仅在多抽卡 `Action/Trigger` 循环真正绕回牌库底时才结算 `RechargeTime` 装填惩罚，避免把新手小牌库卡死在半秒僵直里。

## 3. 4 层程序化工厂、战术小地图 Shader 与神经档案（`2d3f790`, `6f750bd`）

有了肉鸽构筑，接着用 `2d3f790` 与 `6f750bd` 把孤立测试房串联成完整局内循环：
- **第 1 章 4 层程序化工厂（`1-1` → `1-4`）**：每局动态生成包含出生区、实验室、高危区、黑市与货运电梯（`ELV`）的拓扑结构，并由定制的 **战术小地图 Shader HUD** 实时渲染。
- **货运电梯跨层与局后数据可视化**：清完当前层乘货运电梯转场；局终结算面板直接画出分房间 **Combat DPS 时间折线图**、**1-1 至 1-4 推进条**、**6 维战斗雷达图**与**伤害类型环形图**，并将 `MetaData` 写入支持 **4 国语言本地化** 的 **神经档案图鉴（Neural Archives）**。

<figure>
  <img src="/images/runner00/procedural-factory-room.webp" alt="程序化生成的 FACTORY 1-2 货场房间，展示开阔战斗视野、警戒线引导与右上角战术小地图 Shader HUD" class="w-full h-auto" loading="lazy" />
  <figcaption>图 4.4：<code>FACTORY 1-2 // SECTOR CARGO DEPOT</code>——程序化拼接的货场战斗区，兼具开阔交火视野、警戒线路线引导与右上角战术小地图 HUD。</figcaption>
</figure>

<figure>
  <img src="/images/runner00/postgame-summary-charts.webp" alt="局终战斗结算数据报表，包含 Combat DPS 折线、1-1 到 1-4 层进度、6 维雷达图及伤害构成环形图" class="w-full h-auto" loading="lazy" />
  <figcaption>图 4.5：局终结算遥测面板——完整呈现 <code>1-1 → 1-4</code> 的每秒伤害趋势、六维战斗画像与动能/热能/电击/虚空/故障伤害占比。</figcaption>
</figure>

纸面指标上看，RUNNER // 00 似乎已经大功告成。但就在 12 月 13 日我真正坐下来从头玩了一遍第一关之后，所有潜伏的玩法硬伤瞬间暴露出来。[第 5 篇](/zh/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2) 将切入 **2026 年 12 月 13 日实时一线进展**：看我们如何直面“画面很好但不好玩”、双线拉起 **FMOD × Gemini/Lyria/Veo AI 音频管线**，并追踪正在跑的 **Wave 2**。

---

### 系列导航

1. [RUNNER // 00（1/5）：7 天 22 轮多智能体协作、概念原画驱动管线与“治好画面发糊”实录](/zh/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)
2. [RUNNER // 00（2/5）：Unity 6 零 GC 工业底座——Cysharp 全家桶、0 单例 VContainer、UnityHFSM 与回滚 GRD 复盘](/zh/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)
3. [RUNNER // 00（3/5）：反廉价弹幕革命、4 层 GPU 特效与 URP 17 RenderGraph 平面反射“烧屏”踩坑实录](/zh/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)
4. **RUNNER // 00（4/5）：告别 PPT 界面——BONE / ACID / BLOOD 空间 UI、9 角色 Noita 触发链与 4 层程序化工厂** *（当前篇）*
5. [RUNNER // 00（5/5）：直面“画面拉满但游戏性很差”——3A 核心玩法重构、FMOD × Gemini 音频管线与 Wave 2 实时进展](/zh/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)
