---
title: 'FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群'
description: '解析 FirstFractal 如何在共享内存两端切分 .NET 11 与 net8.0 运行时，以零每帧 GC 将 64 个纯原版无头 tModLoader 进程推至 4,100+ SPS，并在 Gate-0 纯净度下约束 60 Hz FractalReflex 反射护盾。'
pubDate: 2026-11-26
tags: ['FirstFractal', '强化学习', 'Sim2Real', '.NET', 'tModLoader']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：FirstFractal
> 本文是 **FirstFractal 工程系列（共 6 篇）的第 2 篇**。在 [第 1 篇](/zh/posts/firstfractal-01-design-philosophy-and-architecture) 中，我们确立了零替代仿真原则与 `FRC3` 二进制线缆契约。本篇聚焦底层系统层——**`FractalBridge`** 与 **`FractalReflex`**——拆解如何把纯原版 `tModLoader 1.4.4.9` 改造为 64 进程、`> 4,100 SPS` 的强化学习集群，同时严守每一条原版规则。
>
> English Edition: [Read in English](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)

在桌面以 60 FPS 跑一个 Terraria 进程毫不费力，可让多 Boss RL 策略从零练到全通，时间账立刻变得吓人：我们的 Stage-3 肉前六王全通跑了 `185.28M` 步，按实时速率单这一轮就得等上好几个月。

铁了心不写假物理模拟器，就得把纯原版 `tModLoader 1.4.4.9` 榨出上百倍实时速度。这归结为三块硬骨头：以线速跨过 `.NET 11` / `net8.0` 运行时断层、让 64 个无头服务端实现零每帧 GC，以及把 60 Hz 微操护盾打磨成“只给策略一双快手，绝不替它打赢 Boss”。

## 横跨 `.NET 11` 与 `net8.0` 的运行时断层

`src/FractalBridge/FirstFractal.slnx` 统一启用 C# 15（`LangVersion=preview`、`AllowUnsafeBlocks=true`、`Nullable=enable`、`Deterministic=true`），但官方 `tModLoader 1.4.4.9` 把模组锁在内置 **`net8.0`** `AssemblyLoadContext` 里，而宿主编排和 SIMD 流水线跑在 **`.NET 11`（`net11.0`）** 上。

我们干脆把桥接层拆成三个项目：**`FractalBridge.Mod`**（`net8.0`）打包为 `Mods/FractalBridge.tmod`（Stage-3 `v2.0.0` `182,699 B`，Stage-4 `v3.0.0` `204,249 B`），负责引擎内步进、实体扫描与 `FractalReflex`；**`FractalBridge.Host`**（`net11.0`）借 `System.Numerics.Tensors.TensorPrimitives`（`SimdObservationNormalizer.cs`）与 `System.IO.Pipelines`（`PythonBridgeServer.cs`）在进程外做高速帧处理；中间的 **`FractalBridge.Contracts`** 双目标编译 `net8.0;net11.0`，让 `256 B` `SharedMemoryHeader` 和 `96 B` `ActionPacket` 在 `/dev/shm/ff_bridge_<id>` 与回环 TCP（`17780..17843`）两端逐比特对齐。热循环里零 JSON、零托管序列化。

## 把 64 个无头服务端压榨成 `[32+32]` 双缓冲流水线

原版专用服务端把大量 CPU 花在休眠卡 60 Hz 墙钟、空转多人网络包、播发没人看的粒子音效，以及在 `Main.UpdateBiomes` / `SceneMetrics` 里高频遍历方块窗口。

`FractalModSystem.cs` 做了一场极克制的微创解锁：用官方 `dotnet tModLoader.dll -server -nosteam` 启动，保留 `Main.dedServ = true`，停掉 `Netplay.ServerLoop` 并置 `Main.netMode = 0`，让 Python 确定性锁步推进纯正单人物理；挂载**纯视觉/音频 MonoMod 钩子**跳过粒子、光照和音效，不碰一行业务物理；再把生态窗口遍历替换为 **$O(1)$ 二维前缀和求值器**，精确复现原版阈值（`300` 邪恶、`140` 丛林、`125` 神圣、`250` 地牢，含篝火/心灯半径）。

单进程跑快了，*为什么还要把 64 个进程拆成两半 `[32 + 32]`，而不是一起步进？* 因为 64 进程同批步进会导致 CPU 和 GPU 乒乓互等：C# 跑物理时 GPU 闲着，GPU 跑 `model.act()` 时 64 个服务端干等。`tml_cluster.py` 在 `/dev/shm` 拉起 **`64` 个无头 Linux `tModLoaderServer`**（Workstation GC）拆成 A/B 两组，GPU 推理 A 组时 B 组同步步进 2 帧物理，严守同策略 **`T = 1.0`** 且零陈旧动作延迟。

<figure>
  <img src="/diagrams/zh/02-cluster-and-reflex-pipeline.svg" alt="64 进程双缓冲锁步集群与 FractalReflex 弹道拦截及 ±35° 钩爪吸附锥" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：上——64 进程 [32+32] 双缓冲锁步流水线，将 C# 物理步进与 GPU 推理完全重叠；下——60 Hz FractalReflex 弹道锁定（0..127）、自由瞄准（128）与 ±35° 钩爪吸附锥几何。</figcaption>
</figure>

三项底层微优化把 GPU 彻底喂饱：观测直落**预分配锁页暂存环**（零 `np.stack` 与 `cudaHostAlloc`）；**`entities[128, 36]` 全程原生 `fp16`** 跨共享内存与 PCIe H2D 带宽减半；**异步回合重置**让单进程重建场地时其余 63 进程照常步进。

| 里程碑与骨干网络 | Gate-0 随机吞吐（SPS） | 持续采样吞吐（RollSPS） | 端到端训练吞吐（E2E SPS） | 引擎物理帧率（TPS） |
| :--- | ---: | ---: | ---: | ---: |
| **Stage-3 `v2.0.0`（`FractalNetV3`）** | `4,020.1`（`0/270`） | — | `2,012.8` | `4,025.6` E2E |
| **Stage-4 `v2.0.0`（`FractalNetV3`）** | `4,291.6`（`2/405`） | — | `2,077.9` | `4,155.8` E2E |
| **Stage-4 `v3.0.0`（`FractalNetV4`，实时）** | `4,139.5`（`1/405`） | `3,537.6` | `2,522.4` | `7,075.2` 采样 / `8,279.0` Gate-0 |

在 `FrameSkip = 2` 下，`3,537.6` 持续采样 SPS 意味着 64 个纯原版服务端每秒真实推进 **`7,075.2` 帧物理刻**（超过实时 `117×`），单台 Colab `G4` 维持 `2,522.4 SPS` 端到端 PPO 更新。

## 肉后弹幕高峰下的零截断扫描与零 GC 遥测

想象肉后毁灭者破土升空：`82` 节虫身、`12` 个探测器、`25` 道激光外加 `4` 颗红心。每秒推进七千多帧时，每帧哪怕多分配几 KB 托管数组，Gen-2 GC 停顿就会打碎锁步节拍。

`EntityThreatScanner.cs` 全程保持 **`0 B` 每帧 GC 分配**（由 `GC.GetAllocatedBytesForCurrentThread()` 单元测试强断言），从最多 `MaxCandidateScan = 512` 个候选中装填 `128` 个固定槽位——正好装下峰值毁灭者混战（`82 + 12 + 25 + 4 = 123 <= 128`），实现**零截断**。极端场面突破 `128` 时，确定性分桶硬保留 **`80` Boss/部件**、**`40` 敌对弹幕**与 **`4` 红心**，溢出弹幕直接栅格化写入 `tile_grid` 第 2 通道（`ChTileContactHazard`）确保威胁不消失。同一遍扫描还完成蠕虫拓扑求解（`worm_chain_id`、`worm_chain_len`）和 $O(1)$ `TryRefreshSingleLockedSlot`，同时 `TileGridExtractor.cs` 填充 `64×64×6` 局部网格与 `32×32×4` `coarse_map`。

## `FractalReflex`：只负责“手快”，绝不替策略“动脑”

Python 每 30 Hz 发来的 `ActionPacket` 由 **`FractalReflex`** 在连续两帧 60 Hz 物理刻中落地（`< 50 µs/tick`、零 GC、C# 15 与 `fractal_reflex/controller.py` 通过 `13/13` 一致性测试）。RL 负责决定*战术*——打谁、往哪躲、何时冲刺——`FractalReflex` 只负责把“手”练快（见图 1 下半部分）。

### 目标锁定弹道预判（`0..127`）与自由瞄准（`128`）

选择 `0..127` 号实体时，`BallisticInterceptSolver` 依据相对位移 $\Delta \mathbf{p}$、目标速度 $\mathbf{v}$ 和武器弹速 $s = \max(s_{\text{weapon}}, 4.0)\,\text{px/tick}$ 解闭式二次拦截方程：

$$
(\|\mathbf{v}\|^2 - s^2)\,t^2 + 2(\Delta \mathbf{p} \cdot \mathbf{v})\,t + \|\Delta \mathbf{p}\|^2 = 0
$$

遇弓箭等抛物线武器，再补跑 **4 轮不动点重力迭代**，在 Terraria $+y$ 向下坐标系中抬枪 $-\frac{1}{2}g t^2$：

$$
\mathbf{p}_{\text{aim}} = \Delta \mathbf{p} + \mathbf{v}\,t_{\text{lead}} - \begin{bmatrix} 0 \\ \tfrac{1}{2} g t^2 \end{bmatrix}
$$

魔焰眼、克眼冲刺急停极快，死板线性外推会把箭射飞半屏。因此目标速率超过 **`13.5 px/tick`** 时，`ComputeEffectiveLeadTicks` 将 $t_{\text{lead}}$ 封顶于 **`6.5` 帧**（高速弹幕 $> 18\,\text{px/tick}$）或 **`8.5` 帧**（常规弹幕），并过一遍 `tile_grid` 第 0 通道 **11 步实心方块视线检测（LoS）**，遇墙平滑退回直瞄。选择 `pointer_target = 128` 则跳过解算器，将 `(aim_dx, aim_dy)` 直接投影至 **`320 px`** 光标半径。

### `±35°` 钩爪吸附锥、解耦冲刺与原版药水续航

为避免 RL 在稀疏放钩帧上死磕像素坐标，策略输出离散开关 `grapple` 和 8 方向向量 $\hat{\mathbf{u}}_g$；在 `subTick == 0` 处，`SurvivalShield` 扫描 **`3..15` 格**内有效锚点 $\mathbf{a}$，在 **`±35°` 半角锥体**（`DirectionalGrappleConeCosMin = 0.819152f`）内吸附至最佳方块：

$$
\frac{\mathbf{a} \cdot \hat{\mathbf{u}}_g}{\|\mathbf{a}\|} \ge \cos(35^{\circ}) \approx 0.819152
$$

冲刺解耦为 `dash_dir ∈ {none, left, right}` 经极简双击状态机触发，经典难度及 Stage-1 克苏鲁之眼双重**硬掩码为 `0`**。续航严格只调原版 API：损血达药水回复量 `90%` 或血量 `<= 42%`（`BossHealPotionFraction = 0.90f`、`BossHealEmergencyHpRatio = 0.42f`）调 `QuickHeal()`；蓝量在正常 **`22%`**、魔力病 **`14%`**（`MagicCleanManaThreshold = 0.22f`、`MagicSickManaThreshold = 0.14f`）调 `QuickMana()`，杜绝 `Sky Fracture`（17 蓝耗）缺蓝卡死。

## 用三道自动化闸门守住 Gate-0 底线

口头承诺撑不过五十次深夜提交，我们用三层自动校验锁死纯净度：对 `tModLoader.dll` 做**程序集反射核验**（Stage-3 `68/68` 常量 `0` 错配；Stage-4 配装见 `Stage4MechBossTests.cs`），`test_stage4_mech_rl.py` 静态断言 **9 个禁用符号**永不复现，以及每个训练 Notebook 入口强制跑通 **Gate-0 随机扫测**（`SANITY_270` / `SANITY_405`，每王 45 颗保留种子）。

| 禁用符号 | 类别 | 永久禁止原因 |
| :--- | :--- | :--- |
| `releaseJump`、`releaseUseItem`、`releaseHook` | 输入篡改 | 绕过原版 `Player` 按键边沿逻辑强行合成释放状态 |
| `AddBuff` | 状态注入 | 绕过背包真实药水消耗，所有增益必须走原版 `QuickBuff()` |
| `SettingsEnabled_AutoReuseAllItems` | 战斗作弊 | 为非连发武器非法赋予全局自动连发能力 |
| `SculptLiveSurfaceArena` | 地形作弊 | 战斗中动态改造地形，违背自然/预建场地约束 |
| `RoutePreEoC` | 脚本代打 | 在反射层塞入硬编码的 Boss 路径规划脚本 |
| `evilBorder` | 场地扭曲 | 人为修改生态群落边界以规避原版脱战或狂暴机制 |
| `compute_rare_event_step_weights` | 回放失真 | 破坏干净的同策略 PPO 梯度估计分布 |

> [!WARNING] Gate-0 宁可阻断，绝不放水
> 只要某次护盾微调把任意 Boss 的随机胜率抬高到 `5%` 以上，Gate-0 会在 PPO 第 1 步前直接叫停。当前 `v3.0.0` `FractalNetV4` 实测 `SANITY_405` 以 `4,139.5 SPS` 跑出 **`1/405（0.25%）`**（世界吞噬怪 `1/45 = 2.22%`，其余八王全 `0/45`，经典与克眼冲刺 `0`）。

64 个原版服务端以每秒 3,500+ 步源源不断送来 `39,368 B` 观测后，瓶颈正式交棒给神经网络。下一篇 [第 3 篇](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)，我们拆解 `FractalNetV3` 在九王混训里撞上的天花板，以及 **`FractalNetV4`** 如何做到“参数大增，桌面 CPU ONNX 推理反而更快”。

## 系列导航

- **上一篇**：[第 1 篇：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
- **下一篇**：[第 3 篇：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)

1. [FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
2. **FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群** *（当前篇）*
3. [FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
