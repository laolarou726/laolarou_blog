---
title: 'RUNNER // 00（3/5）：反廉价弹幕革命、4 层 GPU 特效与 URP 17 RenderGraph 平面反射“烧屏”踩坑实录'
description: '复盘 Conv #04–06、#09–11、#13 与 #17：告别软粒子弹幕，打造 4 层 GPU VFX Graph 战斗演出、冲破 9.11/10 Phase 2 视效硬门禁，并深挖 URP 17 RenderGraph AccessFlags.WriteAll 引发显存残影的源码真相。'
pubDate: 2026-12-10T08:00:00Z
tags: ['RUNNER // 00', 'URP RenderGraph', 'VFX Graph', 'Shader', '打击感', '美术管线']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：RUNNER // 00
> **《RUNNER // 00》系列第 3 篇（共 5 篇）**——串联 **Conv #04、#05、#06、#09、#10、#11、#13 与 #17**，记录我们如何根据实机批评完成从“廉价弹幕”到 **4 层 GPU VFX Graph** 的非弹幕化革命，以 **`9.11 / 10`** 通过四轮视效硬门禁，并排查两个极具代表性的引擎/手感坑。
>
> English Edition: [Read in English](/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)

翻开 22 轮会话的时间线你会发现，整整有**八轮对话**都在反复打磨同一件事：战斗视觉清晰度、材质光影与打击反馈。每一次技术升级，背后都是极其直白的用户实机体感：

- **Conv #04**：*“场景里油桶爆炸太素了、特效不会照亮周围物体、打中敌人希望地面有橙色机械液溅射，而且子弹撞到墙必须立即消失。”*
- **Conv #05（`fde48de`）**：*“现在的子弹还是像低端贴图特效——往《赛博朋克：边缘行者》的日式高反差赛璐璐动画风格重做。”*
- **Conv #06**：补齐 V4 分层伤害跳字、浮空/撞墙/破甲/电击定身/故障冻结受击态，以及动态冲击运镜节拍。
- **Conv #09**：发起“反廉价感升级（Anti-Cheapness）”，彻底砍掉全员喷发光球弹幕的懒惰做法，依托 **GPU VFX Graph `17.6+`** 打造非弹幕空间演出。
- **Conv #10–11（`9023015`）**：6 人 Phase 2 视觉与空间 UI Swarm 连续跑完 **4 轮 Render → Critique → Fix → Re-Render** 监修循环，最终在独立视效总监的硬否决门禁拿到 **`9.11 / 10.0`**。
- **Conv #13 & #17**：注入 3A 级赛璐璐 PBR 情绪氛围，并抓出“攻击尾帧卡死、击杀时特效停顿”的手感元凶。

<figure>
  <img src="/diagrams/zh/r00-03-urp-rendergraph-planar-and-vfx.svg" alt="RUNNER // 00 单帧 URP 17 RenderGraph 管线图、AccessFlags.WriteAll 烧屏排查以及 Phase 2 四轮监修评分" class="w-full h-auto" loading="lazy" />
  <figcaption>图 3.1：单帧 URP 17 RenderGraph 执行流（上）、<code>AccessFlags.WriteAll</code> 导致显存残影的源码级根因（左下），以及 Phase 2 视效总监四轮监修从 <code>6.88</code> 爬升至 <code>9.11 / 10</code> 的评分曲线（右下）。</figcaption>
</figure>

## 1. 反廉价弹幕：4 层 GPU 特效与非弹幕空间演出

只要同屏冲进十几个敌人，传统软径向光晕粒子（Soft Radial Sprites）就会瞬间糊成一片光污染。在 **Conv #09** 里，我们在 **8 套 GPU 计算驱动的 VFX Graph 资产** 中彻底禁用了软光斑（`useBaseColorMap = None`），由零 GC 的池化 `VFXEventAttribute`（`GpuVfxGraphBridge.cs`）驱动，强行要求所有招式必须遵守 **4 层声画结构**：

1. **前置闪光 / 地面预警（Anticipation）**：`IndustrialTelegraph.shader` 绘制 `~2px` 锐利外框、四角 `+` 校准十字、`0 → 1` 充能扫掠，以及临界闪避前 `0.08s` 纯白 HDR Snap-Flash。
2. **锐利白炽 HDR 核心（`>= 2.0`）**：URP Bloom 阈值锁死 `1.15`、散射 `0.42`，确保 `#F2F3F5` 白垩混凝土地面绝对不泛光，只有 `>= 2.0` 的能量核心才会干净溢光。
3. **GPU 计算粒子细节**：GPU 体素故障方块（`VFX_Runner00_GpuGlitchCubes.vfx`）、引力吸积盘（`VFX_Runner00_GpuAccretionDisk.vfx`）、地面弹跳火星（`VFX_Runner00_GpuSparks.vfx`）与三阶哑光炭黑 Sakuga 溶解烟雾。
4. **地面余波与受击咬合**：渐消地面灼痕贴花（`FloorAftermathDecal.shader`）、橙色机油喷溅、`0.06s` 纯朱红 `MaterialPropertyBlock` 受击闪白与定向顿帧。

<figure>
  <img src="/images/runner00/vfx-katana-grav-arc.webp" alt="热能武士刀配合引力井吸积盘与电弧线圈触发的多层 Sakuga 刀光与 SHOCK 跳字" class="w-full h-auto" loading="lazy" />
  <figcaption>图 3.2：<code>ThermalKatana</code> 叠加 <code>GRAV_WELL</code> 与 <code>ARC_COIL</code>——三层日漫弯月刀光、GPU 引力吸积盘聚怪、瞬时多段电弧链与 V4 伤害跳字层级。</figcaption>
</figure>

敌方单位与 Boss 同样贯彻 **零通用弹幕（展示场景下 `activeProj = 0` 且稳定 `153–164 FPS`）**：

- **`PhaseStalkerEnemy` / `EnforcerGrunt`**：锁定窄长 `BoxCorridor` 走廊预警，高速突进留下 GPU 点云残影，并在 `0.4s` 后于路径上引爆二次上挑斩波。
- **`RiotAegisUnit`**：释放无视掩体的空心八边形震荡波，玩家必须利用相移冲刺的无敌帧穿环反打。
- **`NullifierPylon` / `SiegeMortarEnemy`**：在玩家脚下预埋 3 个错峰 `+ TARGET_LOCK` 圈，降下天基等离子光柱并残留 `3.5s` 带电六边形减速网格。
- **`HeliosPrismEnemy`**：发射被墙体真实截断的旋转切割激光，激光扫过护栏与地面时实时溅射 GPU 火星。
- **Boss `EXECUTOR`**：全面告别弹幕海——一二阶段轮转释放 `DIMENSION_SEVER`（四线交叉次元斩 + 体素解体隐身 + 4 面磨砂玻璃翼刃回旋镖阵）与 `SECTOR_PURGE`（4×4 棋盘网格交替点亮 `SAFE` 与 `PURGE // +` 格子，与 Shader 奇偶性精确对齐后同步降下天基光柱）。

<figure>
  <img src="/images/runner00/vfx-boss-dimension-sever.webp" alt="Boss EXECUTOR 释放 DIMENSION_SEVER 四向交叉次元裂隙、GPU 体素解体云与磨砂玻璃翼刃" class="w-full h-auto" loading="lazy" />
  <figcaption>图 3.3：Boss <code>EXECUTOR</code> 招牌技 <code>DIMENSION_SEVER</code>——四向交叉次元裂隙、密集 GPU 体素解体云与环绕飞旋的磨砂玻璃翼刃。</figcaption>
</figure>

<figure>
  <img src="/images/runner00/vfx-boss-sector-purge.webp" alt="Boss EXECUTOR 释放 SECTOR_PURGE 的 4x4 棋盘地面矩阵与垂直天基光柱" class="w-full h-auto" loading="lazy" />
  <figcaption>图 3.4：<code>SECTOR_PURGE</code>——在零泛光白垩地面上铺开锐利的 4×4 印刷棋盘网格，随后同步降下品红天基光柱。</figcaption>
</figure>

## 2. Phase 2 视效硬门禁：四轮监修从 `6.88` 打磨到 `9.11 / 10`

在 **Conv #10–11** 中，6 人视觉 Swarm 在 `vfx_art_director_qa` 的一票否决机制下连续打了 4 轮整改，覆盖 8 个场景态的 URP CameraStack 抓图（含 Rec.709 灰度图专门核查剪影与地面明度差）：

| 视觉支柱 | 权重 | 基线 | Loop 1 | Loop 2 | Loop 4（终审） |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **P1 零虚空巨构沉浸感** | 15% | 8.2 | 9.0 | 9.3 | **9.3 / 10** |
| **P2 叙事性外围护栏与道具逻辑** | 15% | 7.8 | 8.8 | 9.2 | **9.2 / 10** |
| **P3 Marathon 材质触感与丝印** | 15% | 7.6 | 8.7 | 9.0 | **9.0 / 10** |
| **P4 日漫赛璐璐光影与接地感** | 15% | 8.0 | 8.8 | 9.1 | **9.1 / 10** |
| **P5 仿生机甲工艺与灰度可读性** | 15% | 6.8 | 7.4 *（否决）* | 8.7 | **8.7 / 10** |
| **P6 锐利 Sakuga 特效与纯净光学** | 10% | 8.1 | 8.6 | 9.0 | **9.0 / 10** |
| **P7 空间 HUD 与实时毛玻璃弹窗** | 15% | 2.0 *（缺失）* | 2.5 *（否决）* | 3.0 *（否决）* | **9.4 / 10** |
| **加权综合分** | **100%** | **6.88** | **7.64** | **8.26** | **9.11 / 10（通过）** |

全套自动化几何不变量同步过关：8 个场景态 + 12 个走位拐角探测实现 **`0.00%` 虚空露边**、**`0 / 532` 场景穿模重叠**、静息色差 **`0.000`**、**`0 / 5,470` 报错材质**。

## 3. 引擎踩坑实录 #1：URP 17 RenderGraph 平面反射“烧屏”事件

**Conv #09** 刚替换掉地面上假模假样的圆形高光斑、接入 **原生 URP 17 RenderGraph 实时平面反射**（`PlanarFloorReflectionRenderFeature.cs`，于 `BeforeRenderingOpaques` 执行）与 **16 槽零 GC Karis 解析线段激光照明**（`RunnerVfxLighting.hlsl`）时，实机截图立刻出现了一个诡异现象：

> *“这个反射很奇怪，它会一直残留在屏幕上，而且太明显了。”* —— **Conv #09**

上一秒划过的刀光、激光束甚至平移过的黑市展台，居然像老式等离子电视“烧屏”一样死死焊在地面反射里不消失！

追进 Unity 6 URP 源码 `NativePassCompiler.cs:1471` 才揪出真凶：我们在 RenderGraph 里注册那张 `0.5x` HDR `R16G16B16A16_SFloat` 反射纹理时，顺手传了 **`AccessFlags.WriteAll`**（语义等于 `Write | Discard`）。URP 17 编译器看到 `WriteAll` 后，直接将其翻译为 `RenderBufferLoadAction.DontCare`，**跳过了跨帧池化纹理的清屏操作**！

```csharp
// Assets/_Runner00/Rendering/PlanarFloorReflectionRenderFeature.cs
// IMPORTANT: Use Write / ReadWrite (NEVER WriteAll/Discard!) so NativePassCompiler honors clearBuffer = true
builder.SetRenderAttachment(reflectionRawColor, 0, AccessFlags.Write);
builder.SetRenderAttachmentDepth(reflectionDepth, AccessFlags.ReadWrite);
```

改成 `AccessFlags.Write` / `AccessFlags.ReadWrite`，补上兼容 Reversed-Z 的显式 `cmd.ClearRenderTarget(true, true, Color.clear)` 与 `_RunnerPlanarReflectionScaleBias` UV 钳制，再把参数校准为克制的 *Marathon* 丝缎环氧地坪质感（`reflectionIntensity: 1.0 → 0.45`、5 采样 Kawase 预滤波 `0.65 → 1.25`、世界坐标 Y 高度 `0.18m..2.15m` 接触衰减），残影在 `Free Aspect` 和 `1920×1080` 下彻底消失。

<figure>
  <img src="/images/runner00/vfx-reflection-sweeping-lasers.webp" alt="修复 AccessFlags.Write 并校准丝缎衰减后的 URP RenderGraph 地面反射与 Karis 线段激光高光" class="w-full h-auto" loading="lazy" />
  <figcaption>图 3.5：修复 <code>AccessFlags.Write</code> 与丝缎衰减校准后——真实镜像反射在 <code>0.18m</code> 以上柔和消隐，16 槽解析线段光在环氧地面拉出纤长清晰的激光高光，且零显存残留。</figcaption>
</figure>

## 4. 手感踩坑实录 #2（Conv #17）：为什么攻击总像“卡在最后一帧”？

在 **Conv #17** 里，玩家敏锐指出了一个手感毛病：*挥刀时感觉在最后一帧卡了一下，而且打死怪时特效也会跟着停顿。*

拆解代码后发现是两个机制叠在了一起：
1. **60% 早停 + 0.3s 罚站**：挥刀动作在刚走到 `60%` 进度时就急停吸附到终态姿势，然后硬生生僵住等待剩下 `~0.3s` 的连招输入窗口，肉眼看就像角色每砍一刀就卡住。
2. **无条件全员 1 帧顿帧**：哪怕是最轻的刮擦命中，第一版逻辑也会强制注入至少 1 帧全局 HitStop，导致连续多段攻击与击杀爆散特效的运动曲线一卡一顿。

补上攻击起手朝向敌人的自动吸附、恢复连续收刀跟随动作，并收紧 HitStop 触发门槛后，近战连招顺滑度瞬间拉回正轨（49/49 相关 EditMode 测试通过）。

渲染、特效与打击感已经全部就位，接下来要解决的，是“像 PPT 一样的菜单”、“空有外壳的肉鸽构筑”以及单一固定房间。[第 4 篇](/zh/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory) 来看 **BONE / ACID / BLOOD** 空间 UI、**9 角色 Noita 式触发链** 与 **4 层程序化工厂**。

---

### 系列导航

1. [RUNNER // 00（1/5）：7 天 22 轮多智能体协作、概念原画驱动管线与“治好画面发糊”实录](/zh/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)
2. [RUNNER // 00（2/5）：Unity 6 零 GC 工业底座——Cysharp 全家桶、0 单例 VContainer、UnityHFSM 与回滚 GRD 复盘](/zh/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)
3. **RUNNER // 00（3/5）：反廉价弹幕革命、4 层 GPU 特效与 URP 17 RenderGraph 平面反射“烧屏”踩坑实录** *（当前篇）*
4. [RUNNER // 00（4/5）：告别 PPT 界面——BONE / ACID / BLOOD 空间 UI、9 角色 Noita 触发链与 4 层程序化工厂](/zh/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)
5. [RUNNER // 00（5/5）：直面“画面拉满但游戏性很差”——3A 核心玩法重构、FMOD × Gemini 音频管线与 Wave 2 实时进展](/zh/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)
