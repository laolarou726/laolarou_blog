---
title: 'FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构'
description: '为何 FirstFractal 拒绝一切自研替代仿真器、坚持在纯原版 tModLoader 1.4.4.9 中完成全流程 Sim2Real，如何以五层分形架构解耦宏观规划与 60 Hz 微操反射，以及从 FRC2 到 FRC3 的二进制契约演进。'
pubDate: 2026-11-25
tags: ['FirstFractal', '强化学习', 'Terraria', '系统架构', 'Sim2Real']
category: '工程研究'
draft: false
featured: true
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：FirstFractal
> 本文是 **FirstFractal 工程系列（共 6 篇）的第 1 篇**，完整记录一套融合分层强化学习（Hierarchical RL）与 LLM 宏观编排的自主智能体系统——目标是在任意世界种子、腐化/猩红地形与经典/专家/大师难度下，严格依托纯原版 `tModLoader 1.4.4.9` 通关完整 **Terraria**（从初始出生到击败月亮领主）。可跳转阅读 [第 2 篇：深入 FractalBridge 与 FractalReflex](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real) 或 [第 3 篇：从 FractalNetV3 到 FractalNetV4](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)。
>
> English Edition: [Read in English](/posts/firstfractal-01-design-philosophy-and-architecture)

玩过 Terraria 的人都懂它有多“分裂”。前一个小时你在慢条斯理地挖矿、搭木平台、配药水，像在下一盘漫长的策略棋；夜幕一落、双子魔眼裹着激光与咒火俯冲下来，游戏瞬间切进 60 Hz 弹幕地狱——走位慢两帧，一小时的准备就地归零。

常见捷径无非两条：把所有问题硬塞进一个巨型模型，或者自己写个轻量 Python 模拟器在假物理里刷分。**FirstFractal** 选了更克制也更硬核的路——按时间尺度切出五个正交模块，通过不可变二进制契约直接焊在纯原版 `tModLoader` 引擎上。

## 为什么我们拒绝自己写一个“泰拉瑞亚模拟器”

几乎每个做游戏 RL 的工程师第一天都会问：*干脆用 C++ 或 Python 重写一份高速 Terraria 克隆环境，每秒跑十万步，训好了再迁回原版不行吗？*

放到 Terraria 里，被克隆省掉的怪癖恰恰就是游戏本身。真实胜负藏在几十条互相咬合的底层规则里：82 节蠕虫 Boss 借 `realLife` 指针传递伤害、肉后翅膀的升力与失速曲线、单向平台与实心石块的碰撞差异、原版药水耐药性（`pStone`）冷却，以及精确到格的群落阈值（`300` 邪恶、`140` 丛林、`125` 神圣、`250` 地牢）。自研模拟器漏掉一半，RL 就会花一千万步去钻假物理漏洞，一进真游戏当场露馅。

所以 FirstFractal 在所有训练与评测产物里写死了零替代仿真红线（`mock_sim_used = False`、`self_imp_sim_used = False`）。每一帧都直接在纯原版 **`tModLoader 1.4.4.9`（`v2026.09.3.1`）** 步进，原版 AI、原版判定框、合法配装，连喝药也只允许调用 `QuickBuff()`、`QuickHeal()` 与 `QuickMana()`。

> [!IMPORTANT] 三条不可妥协的纯净度不变量
> 1. **零替代仿真**：绝不引入 Python Mock、简化物理孪生体或近似弹道模拟器参与任何训练或评测。
> 2. **零作弊修改**：禁止瞬移、无敌、直接调用 `AddBuff` 注入增益、魔改装备或强开全局自动连发。
> 3. **Gate-0 纯净度底线**：在启动任意一轮 PPO 更新前，「均匀随机策略 + 开启 `FractalReflex`」在全部 Boss 保留种子上的胜率必须严格 **低于 5%**。

**Gate-0 纯净度**是整套工程的压舱石。只要在神经网络下面垫了一层确定性 C# 护盾，团队就很容易忍不住往 C# 里塞“就多加一条规则”，过一个月护盾自己能打赢 Boss，RL 沦为摆设。Gate-0 彻底封死了这种漂移：Stage-3 肉前六王的随机基线胜率为 `0/270（0.00%）`（`4,020.1 SPS`），当前 9-Boss Stage-4 `v3.0.0` 随机基线也仅 `1/405（0.25%）`（`4,139.5 SPS`，仅世界吞噬怪偶发 `1/45`，其余八王全 `0/45`）。超过地板的每一分战力，都得靠 RL 从随机权重自己学出来。

## 按时间尺度切分智能：五模块分形架构

让一个网络既规划合成路线又在 60 Hz 下盯住 120 个弹幕实体，就像让航空调度员在强气流里亲自拉驾驶杆。我们把系统按频率拆成五个隔离模块，指令单向向下传递，底层杂乱细节绝不反灌高层。

<figure>
  <img src="/diagrams/zh/01-fractal-hierarchy-and-frc3.svg" alt="FirstFractal 五模块分形控制层级与 FRC2 到 FRC3 字节协议布局" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：按控制频率排布的五模块分形架构（上），以及 FRC2（37,888 B）至 FRC3（39,112 B）的逐字段字节预算演进（下）。</figcaption>
</figure>

| 模块 | 控制频率与延迟预算 | 技术栈与运行时 | 核心职责 |
| :--- | :--- | :--- | :--- |
| **`FractalRoot`** | `0.1–1 Hz`（离线 `< 0.2 ms`） | Python `3.12+`、`google-genai >= 2.30.1` | 宏观进度 DAG 规划、团灭复盘、任务调度与 `goal_vector[16]` |
| **`FractalNodes`** | `30 Hz`（`FrameSkip = 2`） | PyTorch `2.15+`、`bfloat16` AMP、ONNX | 战术级 RL 专家网络（`NodeSlayer`、`NodeDelver`、`NodeArchitect`） |
| **`FractalReflex`** | `60 Hz`（`< 50 µs/tick`） | C# 15（`net8.0`/`net11.0`）+ Python 孪生体 | 零 GC 弹道预判、`±35°` 钩爪吸附与原版药水续航 |
| **`FractalBridge`** | `60 Hz` 锁步（`> 4,100 SPS`） | `.NET 11` Host + `net8.0` tModLoader Mod | 64 进程无头集群步进、`256 KiB` 共享内存/TCP 传输、零 GC 扫描 |
| **`FractalShared`** | 异步离线 I/O | `safetensors`、`parquet`、`tensordict` | 零 Pickle 轨迹湖、奖励塑形与原子化 Google Drive 存档 |

顶层的 **`FractalRoot`** 专管慢决策（刷暗影鳞片、修场地、撤退）。云端路径接入官方 **`google-genai >= 2.30.1` Interactions API**（`client.interactions.create`、`previous_interaction_id`、`interaction.steps`），由 `gemini-4-argon` 负责 DAG 重规划与团灭复盘，`gemini-3.8-flash` 处理亚秒级突发中断，`gemini-4-carbon` 做离线课程诊断。更关键的是部署绝不绑死网络：系统默认工作在断网 **`DEPLOY_OFFLINE`** 模式（`strict_offline=True`、零 API Key、`< 0.2 ms` 路由），由确定性 `SymbolicTechTree` 驱动。无论指令来自云端还是本地符号树，下游只认同一份 `contracts/macro_jobs.json` 契约——`goal_vector[16]` 外加覆盖 `3` 大专家节点、`11` 种子模式、`4` 套反射档位和 `5` 类中止条件的 `MacroJobSpec`。

往下一层，**`FractalNodes`** 在面向 Colab `G4`（`NVIDIA RTX PRO 6000 Blackwell 96 GB`）的自包含 Notebook（`notebooks/05..08_*.ipynb`）里以 `PyTorch 2.15+`、`bfloat16` AMP、`torch.compile`、`tensordict`、`gymnasium >= 1.1`、`einops` 和 `onnxruntime` 训练 30 Hz 策略。**`FractalReflex`** 以单帧 `< 50 µs`、零 GC 把指令落地为 60 Hz 按键，C# 15 与 Python 镜像通过 `13/13` 逐帧一致性测试。**`FractalBridge`** 借 `/dev/shm/ff_bridge_<id>` 共享内存与 TCP（`127.0.0.1:17780..17843`）连通 `.NET 11` 宿主和 `net8.0` 模组，**`FractalShared`** 则全程零 Pickle，仅用 `.safetensors` 和 `.parquet` 落盘数据与权重。

## 一份不可变契约，守住 C# 与 Python 的接缝

跨语言 RL 系统最折磨人的 Bug 从来不是崩溃——崩溃反而痛快。真正致命的是 C# 错位一列 `float16`，或 Python 掩码偏了一格：程序照常狂奔，策略却在半盲状态里白烧几千万步。

我们把 `contracts/` 下的四份 JSON 契约（`observation_space.json`、`action_space.json`、`ipc_protocol.json`、`macro_jobs.json`）定为**唯一不可变事实源**。每次修改都必须跑通 `.agents/skills/contract-sync/scripts/verify_contracts.py`，静态核对 C# 非托管结构体（`BridgeProtocol.cs`、`TileGridExtractor.cs`）与 Python 解析端的字节偏移、打包格式、帧头魔数和动作维度。

外层传输信封跨版本保持不动：单进程 `262,144 B`（`256 KiB`）共享内存（含 `65,536 B` 观测区）；`256 B` **`SharedMemoryHeader`**（`<IHBBQQQiBBBB4f156sfHHHHBBBB28x`）携带步数、三通道奖励 `[r_survival, r_progress, r_terminal]` 与 `156` 字节 `ActionMask`；`96 B` **`ActionPacket`**（`<I8BHH4f16f`）回传 `8` 个离散头选择、`4` 个连续量（`aim_dx, aim_dy, grapple_dx, grapple_dy`）、`9` 位反射覆写标志（`0..8`）和 `goal_vector[16]`。

离散动作空间定义为 `MultiDiscrete([3, 3, 3, 3, 2, 3, 10, 129])`，在引擎一半频率下发控制：

$$
|\mathcal{A}_{\text{disc}}| = \underbrace{3 + 3 + 3 + 3 + 2}_{\text{移动与机动 (14)}} + \underbrace{3 + 10}_{\text{触发与快捷栏 (13)}} + \underbrace{129}_{\text{目标指针 (129)}} = 156 \text{ logits}, \qquad f_{\text{RL}} = \frac{f_{\text{engine}}}{\text{FrameSkip}} = \frac{60\,\text{Hz}}{2} = 30\,\text{Hz}
$$

三组动作与人类键鼠直觉一一对应：`14` 维机动管移动、跳飞、冲刺与放钩（`move_x[3]`、`move_y[3]`、`jump_wing[3]`、`dash_dir[3]`、`grapple[2]`）；`13` 维触发管道具使用与切栏（`item_action[3]`、`hotbar_slot[10]`）；`pointer_target[129]` 则在锁定实体 `0..127` 弹道预判与索引 `128` 自由瞄准间切换。

## 为什么必须升级协议：从 `FRC2` 到 `FRC3`

`FRC2`（`v2.0.0`，魔数 `0x46524332`）护送我们从克苏鲁之眼一路通杀肉前六王（`26/26` 门禁全绿）。进入困难模式——要求单策略同时驾驭**双子魔眼**、**毁灭者**、**机械骷髅王**并守住肉前六王——四个盲区立刻浮现：`vocab_size = 64` 塞不下机械三王实体导致撞号；`entities[128, 32]` 缺少攻击前摇、易伤、威胁半径与优先级；`player_state[64]` 放不下肉后翅膀和魔力病遥测；网络也没有显式工况 ID 去分辨当前 Boss、机动体制、难度与腐化/猩红规则。

我们拒绝往填充字节里偷塞补丁，直接做了一次干净的破坏性升级 **`Schema v3.0.0`（`FRC3`，魔数 `0x46524333`，前缀 `FirstFractal_Bridge_v3_`）**，单帧观测净增 **`+1,224 B`**（`37,888 B → 39,112 B`），完整 TCP `0x90` 帧升至 **`39,368 B`**（原 `38,144 B`）：

| 张量字段 | `FRC2`（`v2.0.0`）形状与字节 | `FRC3`（`v3.0.0`）形状与字节 | 字节偏移（`v2 → v3`） | 可见性与语义说明 |
| :--- | :--- | :--- | ---: | :--- |
| `tile_grid` | `[6, 64, 64]` `u8`（`24,576 B`） | `[6, 64, 64]` `u8`（`24,576 B`） | `0 → 0` | Actor 可见（`6` 通道以玩家为中心网格） |
| `coarse_map` | `[4, 32, 32]` `u8`（`4,096 B`） | `[4, 32, 32]` `u8`（`4,096 B`） | `24,576 → 24,576` | Actor 可见（降采样实心/液体密度、平坦度与群落） |
| `entities` | `[128, 32]` `f16`（`8,192 B`） | **`[128, 36]` `f16`（`9,216 B`）** | `28,672 → 28,672` | Actor 可见（`+4` 列：前摇、易伤、威胁半径、优先级） |
| `entity_mask` | `[128]` `u8`（`128 B`） | `[128]` `u8`（`128 B`） | `36,864 → 37,888` | Actor 可见（有效实体槽位掩码） |
| `entity_type_ids` | `[128]` `u16`（`256 B`，词表 `64`） | `[128]` `u16`（`256 B`，**词表 `96`**） | `36,992 → 38,016` | Actor 可见（`35..43` 机械、`44..64` 后期肉后、`65..95` 预留） |
| `player_state` | `[64]` `f32`（`256 B`） | **`[80]` `f32`（`320 B`）** | `37,248 → 38,272` | Actor 可见（`+16` 维肉后翅膀/魔力/增益遥测） |
| `boss_context_ids` | *无* | **`[4]` `u16`（`8 B`）** | *新增* `→ 38,592` | Actor 可见（`[96, 8, 4, 8]`：Boss/机动/难度/邪恶） |
| `goal_vector` | `[16]` `f32`（`64 B`） | `[16]` `f32`（`64 B`） | `37,504 → 38,600` | Actor 可见（来自 `FractalRoot` 的宏观目标向量） |
| `progression_flags` | `[64]` `u8`（`64 B`） | `[64]` `u8`（`64 B`） | `37,568 → 38,664` | 元状态（世界与 Boss 进度位图） |
| `privileged_state` | `[64]` `f32`（`256 B`） | **`[96]` `f32`（`384 B`）** | `37,632 → 38,728` | **仅限训练**（`actor_visible=false`，`[64..95]` 肉后内部态） |
| **观测载荷合计** | **`37,888 B`** | **`39,112 B`（`+1,224 B`）** | `0..39,112` | 充裕容纳于 `65,536 B` 共享内存观测预算内 |
| **完整 TCP `0x90` 帧** | **`38,144 B`** | **`39,368 B`** | 含 `256 B` 帧头 | `SharedMemoryHeader` + 全量观测载荷 |

> [!TIP] 非对称 Actor-Critic 从线缆层就划清界限
> 将 `privileged_state` 钉死在帧尾（`38,728..39,112`，`actor_visible=false`）并对导出 ONNX 做自动计算图审计，既给训练期 Critic 与辅助头高信噪比监督，又确保部署策略只能看到公平的玩家视角。

此外，`entity_type_ids` 的 `44..64` 号位与 `privileged_state[84..95]` 已提前预留给世纪之花至月亮领主，一套 `FRC3` 足以走完终局。下一篇 [第 2 篇](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)，我们深入 `FractalBridge` 与 `FractalReflex`，看 64 个无头 `tModLoader` 进程如何跨越 `.NET 11` / `net8.0` 断层、以零每帧 GC 跑出 `4,100+ SPS`。

## 系列导航

- **上一篇**：*系列开篇*
- **下一篇**：[第 2 篇：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)

1. **FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构** *（当前篇）*
2. [FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
