---
title: 'RUNNER // 00（2/5）：Unity 6 零 GC 工业底座——Cysharp 全家桶、0 单例 VContainer、UnityHFSM 与回滚 GRD 复盘'
description: '深入 Conv #07–08：用 ZLogger、ZLinq、UniTask、R3、MessagePipe、VContainer、LitMotion、ZString、ObservableCollections 与 UnityHFSM 重构全工程——把战斗 P99 GC 砍掉 91–94%，清零 18 个单例与 178.65 MB 泄漏，并用实测数据复盘为何回滚 GPU Resident Drawer。'
pubDate: 2026-12-09T08:00:00Z
tags: ['RUNNER // 00', 'Unity 6', 'Cysharp', 'VContainer', '零 GC', '系统架构']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：RUNNER // 00
> **《RUNNER // 00》系列第 2 篇（共 5 篇）**——聚焦 **Conv #07 与 #08**（`dc4d934..a1068c5` 共 80+ 原子提交），记录如何在保持玩法 100% 行为等价的前提下，将整套 Unity 6 代码库迁入 8 程序集有向无环图（DAG）、19 库 Cysharp 工程栈与 0 单例 VContainer 容器。
>
> English Edition: [Read in English](/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)

任何游戏原型写到第三天，代码里都会不可避免地长出同一批顽疾：`static Instance` 单例满天飞、`StartCoroutine` 协程链、战斗热路径里的 `Debug.Log` 字符串拼接、`System.Linq` 闭包分配，以及藏着场景隐式耦合的 `FindFirstObjectByType`。

在 **Conv #07 与 #08**（12 月 8 日至 9 日）里，我们主动按了一次暂停键：**不改任何玩法表现，先用 80 多笔原子提交把底层工业底座彻底换血**，并将所有技术选型、守卫测试与“禁止误用区”沉淀为一份 890 行的架构宪章（[`docs/CysharpGuidelines.md`](https://github.com/laolarou726/Runner00/blob/main/docs/CysharpGuidelines.md)）。

<figure>
  <img src="/diagrams/zh/r00-02-cysharp-stack-and-gc-benchmark.svg" alt="RUNNER // 00 八程序集 DAG 依赖图、19 库工程守卫、Phase 0 与 Stage 3 RTX 5090 压测对比以及 GPU Resident Drawer 回滚复盘" class="w-full h-auto" loading="lazy" />
  <figcaption>图 2.1：严格有向无环的 8 程序集 DAG（左上）、Phase 0 与 Stage 3 RTX 5090 遥测对比（右上）、19 库工程铁律（左下），以及为什么我们在实测后回滚了 Unity 6 GPU Resident Drawer（右下）。</figcaption>
</figure>

## 1. 八程序集有向无环图（DAG）与双重 `System.Linq` 禁令

绝大多数 Unity 项目都把所有代码塞进一个 `Assembly-CSharp.dll`。在 RUNNER // 00 里，依赖边界由 `.asmdef` 与根级 `csc.rsp`（`-langversion:10`）从编译器层强行锁死：

```mermaid
flowchart TB
    Core["Runner00.Core (R3, UniTask, VContainer, MessagePipe, ZLogger)"]
    Rend["Runner00.Rendering (URP 17.7, VFX Graph, Burst)"]
    Comb["Runner00.Combat (Weapons, TriggerChain, Drones, Alchemy)"]
    Prog["Runner00.Progression (14x UnityHFSM, Rooms, AI Navigation)"]
    UI["Runner00.UI (RunnerUIShape, LitMotion, SDF HUD)"]
    Dev["Runner00.DevTools (仅 DEBUG 编译: Graphy + DebugConsole)"]
    Core --> Rend
    Core --> Comb
    Rend --> Comb
    Core --> Prog
    Rend --> Prog
    Comb --> Prog
    Core --> UI
    Comb --> UI
    Prog --> UI
    Prog --> Dev
```

这里有两条极其好用的工程防线：
1. **`Runner00.DevTools` 绑定 `"defineConstraints": ["DEBUG"]`**：Graphy（`v4.0.0`）、`IngameDebugConsole`（`v1.9.1`）以及 6 条 VContainer 调试作弊指令（`spawn`、`give`、`seed`、`room`、`god`、`timescale`）在 Release 包里会被编译器整块摘除，**零字节体积、零运行时开销**。
2. **双保险禁绝运行时 `System.Linq`**：光靠口头约定写 `ZLinq`（`1.6.1`）迟早有人手滑引入 `using System.Linq;`。我们同时挂了编译期 `BannedApiAnalyzers 3.3.4`（`RS0030` 报错）和基于 `Mono.Cecil` 的 IL 扫描 NUnit 测试——只要任何一个运行时程序集出现对 `System.Linq.Enumerable` 的调用，测试直接亮红灯。

## 2. 19 库栈的真实落地：拿数据说话，不搞过度设计

我们为每一套库都划定了“适用区”与“禁用区”：

- **ZLogger `2.6.2` + ZString `2.6.0`**：通过 `RunnerLog` 门面清零 `_Runner00` 内全部 `Debug.Log*`，非 `UNITY_EDITOR || DEBUG` 环境自动剥离，同时保留全部 13 条 CI 哨兵标记；`ZString` 为 `RunnerDebugOverlay` 净减 `93` 行手写缓冲代码。
- **UniTask `2.5.11`**：全项目 `StartCoroutine` 归零。`RunSessionManager` 借助 `Channel<RunTransitionRequest>` 顺手修掉了一个隐蔽的 `_isRebirthing` 重生状态死锁；`DamagePopupGlyphAtlas.BakeAtlasAsync` 异步烘焙并设为不可读后，直接省下 **`8 MB`** 常驻 CPU 内存并修掉了 `'?'` 字形缺失。
- **R3 `1.3.1` + MessagePipe `1.8.2` + ObservableCollections `3.3.4`**：`EventBus<T>` 底层由 R3 `Subject<T>`（`0 B/publish`）+ 域重载清理表支撑；带键 MessagePipe 接管槽位切换与黑市事务；`ObservableList<T>` 直接绑定武器组件槽、房间存活敌人与黑市货架；退出场景后由自动化测试校验 **`MessagePipe = 0` 与 `R3.ObservableTracker = 0`** 零泄漏。
- **LitMotion `v2.0.2`**：借助带 `ManualMotionDispatcher` 的 `RunnerMotionScheduler` 统一接管一次性交互动效（警告脉冲、重生包络、拾取吸附、跃迁材质显现），既保证 EditMode 离线抓图确定性，又明确放过骨骼 Rig、弹簧摄像机与 Burst 批循环。
- **VContainer `1.19.0` + SourceGenerator（`0 / 18` 单例）**：删光全工程 **18 个** `public static T Instance`（**701 处**运行时调用 → **0**），生成 **54 个**无反射 `*GeneratedInjector` 注入器与 4 座作用域工厂（`IWeaponFactory`、`IDroneFactory`、`IEnemyFactory`、`IPickupFactory`）。
  > *Play Mode 抓到的真实大坑：* `VerticalSliceLifetimeScope.Awake()` 原本有一句 `!scene.isLoaded` 提前返回，导致房间 1–5 和 7 里足足 **`146 / 161` 个场景对象从未收到 DI 注入**！修复该 Bug 并解开 `RunSessionManager <-> RandomizedEnemyDirector` 循环 `Lazy<T>` 后，注入覆盖率拉满至 `161 / 161`。
- **UnityHFSM `v2.3.0` + `IRunRngService` + Alchemy `v2.1.1`**：全部 **14 / 14** 个敌人控制类（含 `ExecutorBossController` 一二阶段分层 `HybridStateMachine`）迁入零分配 `StateMachine<int, int, int>`，实测每类敌人连续跑 120 帧 **`0 B` GC**（`0.021–0.070 ms/帧`）。35 处 `UnityEngine.Random` 与 8 处 `System.Random` 统一收敛到 6 条隔离的 `Unity.Mathematics.Random` 确定性随机流；6 类配置 `ScriptableObject` 加上 Alchemy 纯元数据面板属性，保持 **`0` 行 `.asset` YAML 改动**。
- **Memory Profiler 与 Project Auditor（`bff7e7c`）**：针对 17 个运行时原生纹理/网格/材质持有者挂载 `#if UNITY_EDITOR` `AssemblyReloadEvents.beforeAssemblyReload` 清理钩子，一次性消除了 **`178.65 MB`** 的编辑器域重载原生内存泄漏，并把全仓编译器警告打到 **`0`**。

<figure>
  <img src="/images/runner00/workshop-spatial-hud.webp" alt="重构零 GC 底座后的 Workshop 实时战斗压力场景，展示盾兵、步兵、脚下圆环与右上小地图" class="w-full h-auto" loading="lazy" />
  <figcaption>图 2.2：重构完成后的极限战斗压测场景：RTX 5090 DX12 下连续 720 帧保持 <code>0 / 0 / 0</code> 次 GC 回收，主线程 P50 帧耗时低于 10ms。</figcaption>
</figure>

## 3. RTX 5090 实测数据对比：Phase 0 基线 vs Stage 3 终版（`d90261a`）

基于 `Runner00_VerticalSlice.unity`（`16` 敌 / `12` 原型，`seed = 20260408`，RTX 5090 D3D12，`2205×1078`）使用 `Unity.Profiling.ProfilerRecorder` 实采：

| 指标 | Phase 0 基线 | Phase 12 (`861de17`) | Stage 3 终版 (`d90261a`) | 相对 Phase 0 变化 |
| :--- | ---: | ---: | ---: | :--- |
| **自动化测试数量** *(Edit / Play / Custom)* | `0 / 0 / 3` | `66 / 0 / 3` | **`96 / 3 / 3`** | `+99` 项测试 |
| **全仓编译警告** | `8+` | `8` | **`0`** | **`-100%`** |
| **运行时单例** | `18` (`701` 处调用) | `18` | **`0`** | **`-100%`** |
| **Win A 静置 GC** *(平均 / P50 B/帧)* | `21,994 / 25,225` | `10,346 / 9,893` | **`10,968 / 9,885`** | **`-50.1% / -60.8%`** *(~203 FPS)* |
| **Win B 极限战斗 GC** *(平均 / P50 / P99)* | `38,093 / 28,031 / 539,444` | `13,682 / 9,999 / 34,187` | **`15,269 / 9,991 / 47,769`**\* | **`-59.9% / -64.4% / -91.1%`** |
| **Win B P99 分配次数** *(/帧)* | `13,374` | `280` | **`466`**\* | **`-96.5%`** |
| **托管堆增长率** *(战斗)* | `+2.69 MB/s` | `+0.70 MB/s` | **`+0.25 MB/s`** | **`-90.7%`** |
| **Win C（关闭调试浮窗）P99 GC** *(B/帧)* | `517,274` | `29,849` | **`25,195`** | **`-95.1%`** |
| **`OnGUI` P50 增量** *(字节 / 次数 / ms)* | `+16,054 B / +110 / +0.383` | `+1,240 B / +10 / +0.146` | **`+1,232 B / +10 / +0.129`** | **字节 `-92.3%` · 耗时 `-66.3%`** |
| **GC 回收次数** *(720 帧 Gen 0/1/2)* | — | `0 / 0 / 0` | **`0 / 0 / 0`** | 零卡顿 |

*\*Stage 3 确定性随机流压测并发弹幕达到平均 `412.6` / 峰值 `698` 发（约为 Phase 12 `233.4` 均值的 1.8 倍），全部 360 帧依然 100% 稳守在 `15.5 ms`（`> 60 FPS`）以内。*

扣除编辑器与 URP 本身的基线分配后，**`Update` + `LateUpdate` 里全部 Gameplay 业务脚本每帧产生的托管堆垃圾已经压到约 `~99 B/帧`**。

## 4. 一次诚实的工程止损：为什么实测后我们回滚了 Unity 6 GPU Resident Drawer？

Conv #08 里最值钱的一课，是把 Unity 6 主推的 **GPU Resident Drawer (GRD)** 当成待验证假设，而不是盲目套用的银弹。

我们把场景内 `3,177` 个 `MeshRenderer` 中占 **`97.4%`** 的 4 套核心着色器（`CelBase`、`StencilDecal`、`FrostedGlass`、`StylizedMetalGlass`）全部升级到 DOTS Instancing，开启 `m_BrgStripping = 2` 与 `m_GPUResidentDrawerMode = 1` 做完整 A/B 对比，结果却让人一惊：

- **收益面**：Draw Calls 确实暴跌——静置 `1,403.6 → 835.7`（`-40.5%`）、战斗 `2,494.2 → 1,961.9`（`-21.3%`），战斗 GPU 耗时也从 `0.964` 降到 `0.777 ms`（`-19.4%`）。
- **CPU 不降反升**：整体主线程帧耗时反而恶化了——静置 `5.417 → 5.784 ms`（**`+6.8%`**），战斗 `10.315 → 10.819 ms`（**`+4.9%`**）。原因很直白：`InstanceDataSystem` 与 BRG 的主线程维护成本多了 `0.42–0.59 ms`，反超了原本已经极轻量的 SRP Batcher 渲染线程耗时（`1.32–1.46 ms`）。
- **致命视觉回归**：Unity 6 GRD 会静默忽略 `InteractableVfxUtility` 上 URP Unlit 物体的 `MaterialPropertyBlock` 属性覆盖，导致出口传送门能量盘、激光栏和高压电容光环在画面上凭空消失（像素最大误差 `MaxAbsDiff = 207/255`）。

没有硬撑，我们当机立断将这 6 个改动文件干净回滚回 **SRP Batcher + 原生 URP 17 RenderGraph**，并把完整实测前提写入了 `CysharpGuidelines.md`。

底层 CPU 与内存地基彻底跑稳之后，我们才终于敢放开手脚往屏幕上叠重度 GPU 特效与实时平面反射。下一篇 [第 3 篇](/zh/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)，我们看“反廉价弹幕” 4 层特效革命，以及如何抓出 URP RenderGraph `AccessFlags.WriteAll` 的显存“烧屏”幽灵。

---

### 系列导航

1. [RUNNER // 00（1/5）：7 天 22 轮多智能体协作、概念原画驱动管线与“治好画面发糊”实录](/zh/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)
2. **RUNNER // 00（2/5）：Unity 6 零 GC 工业底座——Cysharp 全家桶、0 单例 VContainer、UnityHFSM 与回滚 GRD 复盘** *（当前篇）*
3. [RUNNER // 00（3/5）：反廉价弹幕革命、4 层 GPU 特效与 URP 17 RenderGraph 平面反射“烧屏”踩坑实录](/zh/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)
4. [RUNNER // 00（4/5）：告别 PPT 界面——BONE / ACID / BLOOD 空间 UI、9 角色 Noita 触发链与 4 层程序化工厂](/zh/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)
5. [RUNNER // 00（5/5）：直面“画面拉满但游戏性很差”——3A 核心玩法重构、FMOD × Gemini 音频管线与 Wave 2 实时进展](/zh/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)
