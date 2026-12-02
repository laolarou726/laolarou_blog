---
title: 'FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构'
description: '聊聊我们为什么坚持不写假模拟器、只用纯原版 tModLoader 1.4.4.9 训练，怎么靠一条随机底线防止自己偷偷作弊，以及如何按时间尺度把整套 AI 拆成五层。'
pubDate: 2026-11-25
tags: ['FirstFractal', '强化学习', 'Terraria', '系统架构', 'Sim2Real']
category: '工程研究'
draft: false
featured: true
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：FirstFractal
> **FirstFractal 系列第 1 篇（共 6 篇）**——记录我们如何在纯原版 tModLoader 1.4.4.9 里，打造一套在任意种子和难度下都能从出生打通到月亮领主的自主 AI。后续篇章：[第 2 篇：Bridge 与 Reflex](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)、[第 3 篇：FractalNetV4](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)。
>
> English Edition: [Read in English](/posts/firstfractal-01-design-philosophy-and-architecture)

玩过 Terraria 的朋友大概都懂，这游戏骨子里有点“精神分裂”。上一分钟你还在慢悠悠挖矿、铺木平台、盘算天黑前该喝哪几瓶药；下一分钟夜幕落下，双子魔眼裹着激光和咒火俯冲过来，走位慢两帧，一小时的准备直接清零。

做游戏 AI 碰上这种题，常见捷径无非两条：要么把所有事硬塞进一个大模型，要么自己写个简化版 Python 模拟器狂刷速度，结果放回真游戏当场翻车。做 **FirstFractal** 时，我们挑了一条更慢、但更干净的路：按时间尺度把大脑拆成五层，直接插进一字未改的 **tModLoader 1.4.4.9** 里真刀真枪地练。

## 为什么我们拒绝自己写一个“假泰拉瑞亚”

几乎每个做游戏 RL 的工程师第一天都会问：*干嘛不自己用 C++ 或 Python 写个高速精简版，每秒跑十万步，训好了再搬回原版？*

听起来确实很香，直到你想起 Terraria 真正的胜负手都在哪儿。写克隆版时顺手省掉的古怪细节，恰恰就是这游戏的灵魂——82 节蠕虫怎么共享血条、肉后翅膀升空与失速的手感、穿过木平台和撞上实心石块的差异、药水冷却机制，以及精确到格的生态门槛（300 格邪恶、140 格丛林、125 格神圣、250 格地牢）。漏掉一半，RL 就会兴冲冲地花一千万步去钻假物理漏洞，一进真游戏立刻露馅。

所以我们从一开始就定下死规矩：绝不碰任何假模拟器。每一次训练和评测，都老老实实跑在纯原版 **tModLoader 1.4.4.9** 里——原版 Boss AI、原版判定框、符合进度的合法配装，连喝药也只允许走游戏自带的 `QuickBuff()`、`QuickHeal()` 和 `QuickMana()`。

> [!IMPORTANT] 守住底线的三条规矩
> 1. **只跑真引擎**：绝不用 Python Mock、简化物理替身或近似弹道替代真实游戏。
> 2. **绝不搞小动作**：不瞬移、不开无敌、不绕过药水凭空刷 Buff，也不魔改装备或强开全局自动连发。
> 3. **Gate-0 随机底线**：任意一轮 RL 开训前，“纯随机策略 + 开启反射护盾”在每个 Boss 保留种子上的胜率都必须严格**低于 5%**。

回头看，**Gate-0** 真是救了大命。只要在神经网络下面垫了一层确定性辅助代码，人就很容易手痒——碰到难缠的 Boss，总想“在 C# 里补一小条规则吧”。这么补上十次，最后变成脚本自己把 Boss 打死了，RL 纯在旁边划水。

Gate-0 把这种偷懒的路彻底堵死。肉前六王开训前，随机基线打了 270 场只赢了 **0 场（0.00%）**（4,020.1 步/秒）；到如今九大 Boss 同框的 Stage-4，405 场也仅碰巧赢了 **1 场（0.25%）**（4,139.5 步/秒，仅世界吞噬怪偶发一胜，其余八王全零）。高出这条地板的每一分胜率，都得靠 RL 自己学出来。

## 按节奏切分大脑：五层分形架构

让一个网络边规划合成路线边在 60 Hz 弹幕里盯紧 120 个单位，就像让机场调度员在强气流里自己去拉驾驶杆。慢决策和快反射天生就该分家。

我们把 FirstFractal 拆成五个干净的模块，意图只从上往下走：

<figure>
  <img src="/diagrams/zh/01-fractal-hierarchy-and-frc3.svg" alt="FirstFractal 五模块分形控制层级与 FRC2 到 FRC3 字节协议布局" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：按时间尺度拆分的五层控制架构（上），以及从 FRC2 到 FRC3 的协议升级（下）。</figcaption>
</figure>

细节图 1 已经画得很直观了，按一局游戏里的流向快速过一遍：

- **FractalRoot**（0.1–1 Hz）管慢决策——刷材料、修场地还是先撤退。联网时可接 Google Gemini Interactions API（gemini-4-argon 管长线规划与团灭复盘，gemini-3.8-flash 管即时中断，gemini-4-carbon 管离线课程复盘）；平时部署完全不需要联网，默认走本地确定性科技树，零 API Key，不到 0.2 ms 就出结果。
- **FractalNodes**（30 Hz）是中层战术大脑，每两帧做一次决策。PyTorch 强化学习专家在 Google Colab GPU 上练好后，导出成 ONNX 就能在本地丝滑运行。
- **FractalReflex**（60 Hz）给策略配一双稳健的“快手”。单帧耗时不到 50 µs、零 GC（C# 与 Python 镜像逐帧一致），管弹道预判、钩爪吸附和原版喝药，但绝不替 AI 做战术决定。
- **FractalBridge**（60 Hz 锁步）在共享内存和本地 TCP 上打通宿主机现代 .NET 与 tModLoader 内置 .NET 8，带动 64 个无头服务端以每秒 4,100+ 步狂奔。
- **FractalShared** 负责底层数据：轨迹与断点存档一律用 safetensors 和 parquet，彻底远离脆弱的 Pickle。

## 让 C# 和 Python 永远对齐，以及从 `FRC2` 升级到 `FRC3`

写跨语言 RL，最要命的 Bug 从来不是崩溃，而是静默错位——C# 偏了一列或者 Python 掩码差了一位，程序照常狂奔，AI 却在半瞎里白烧一千万步。我们用四份 JSON 契约当唯一铁律，每次改动都在开训前自动逐字节核对两端。

动作设计也尽量贴合人的直觉：每 30 Hz，策略在 **156 个离散选项**里做决定（移动、跳飞、冲刺、放钩、用道具、切快捷栏，以及锁定 128 个实体之一或切回自由瞄准），再配上二维瞄准和钩爪方向。

上一版协议 `FRC2` 陪着我们通杀了肉前六王（26/26 门禁全过）。可刚迈进困难模式，要让单个策略同时应付**双子魔眼**、**毁灭者**、**机械骷髅王**和肉前六王时，四个盲区立刻露了出来：64 格实体词表塞不下机械三王开始撞号；实体缺攻击前摇和威胁半径；玩家状态装不下肉后翅膀和魔力病；网络也没标签，只能靠浮点数硬猜对手、难度和腐化/猩红规则。

与其往旧缝隙里塞补丁，我们干脆利落地切到了 **`FRC3`**。如图 1 所示，单帧只多了 1,224 字节（37,888 B 涨到 39,112 B，远低于 64 KiB 上限），词表扩到 96 并把一路到月亮领主的位置提前留好，还补齐了 Boss、机动、难度和邪恶地形的显式标签。

> [!TIP] 公平竞技，从字节布局守起
> 仅限训练期偷看的特权状态全塞在 `FRC3` 数据包最末尾，每次导出 ONNX 都会自动审计计算图，确保零特权输入混入部署模型——训练时 Critic 看得清楚，真上场时 AI 只看公平视角。

协议备齐后，下一个难题就是纯粹的系统工程：怎么把 64 个纯原版 tModLoader 服务端推到每秒 4,100+ 步、还不卡 GC？[第 2 篇](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real) 接着拆。

## 系列导航

- **上一篇**：*系列开篇*
- **下一篇**：[第 2 篇：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)

1. **FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构** *（当前篇）*
2. [FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
