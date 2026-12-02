---
title: 'FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群'
description: '看我们怎么把 64 个纯原版无头 tModLoader 服务端拧成每秒 4,100+ 步的双缓冲流水线，做到每帧零 GC，再配上一层 60 Hz 却绝不替 AI 打架的反射护盾。'
pubDate: 2026-11-26
tags: ['FirstFractal', '强化学习', 'Sim2Real', '.NET', 'tModLoader']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：FirstFractal
> **FirstFractal 系列第 2 篇（共 6 篇）**。在 [第 1 篇](/zh/posts/firstfractal-01-design-philosophy-and-architecture) 聊完零假模拟器原则和 `FRC3` 协议后，这篇咱们钻进底层——看 **FractalBridge** 与 **FractalReflex** 如何把纯原版 tModLoader 1.4.4.9 榨出百倍实时速度。
>
> English Edition: [Read in English](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)

在桌面开一局 60 帧 Terraria 毫不费力，可要拿它从零练多 Boss 强化学习，时间账立刻吓人一跳：我们通杀肉前六王跑了足足 **1.8528 亿步**，真按原速得等上好几个月。

铁了心不写假模拟器，就得把原汁原味的 **tModLoader 1.4.4.9** 榨出 100× 以上速度，同时半点游戏规则都不能动。干下来其实就是三道挺有意思的系统题：跨过 .NET 版本分裂、让 64 个无头服务端做到每帧零 GC，以及给策略一双 60 Hz 快手，但绝不让 C# 替它打赢 Boss。

## 跨过 .NET 断层，把 64 个服务端拧成双缓冲流水线

第一个小麻烦是运行时分裂：官方 tModLoader 1.4.4.9 把模组锁在内置 .NET 8 里，而宿主机调度跑在 .NET 11 上。我们顺势把 **FractalBridge** 拆成三小块——游戏里的 .NET 8 轻模组、进程外的 .NET 11 宿主，加一份双版本编译的共享契约库。原始结构体直穿共享内存与本地 TCP，热循环里零 JSON、零托管序列化。

接着给单进程“松绑”。好玩的是，原版专用服务端花在真正物理上的 CPU 极少，大头都耗在迁就人类 60 Hz 的休眠空等、空转多人发包、渲染没人看的粒子音效，以及每帧反复扫整片方块算生态群落。我们只动了最轻的三刀：

- 用官方无头服务端切进单人锁步模式，让 Python 逐帧稳稳驱动原版物理；
- **只**静音粒子、光照与音效，移动、判定框和 Boss AI 一行不碰；
- 把笨重的生态扫描换成 $O(1)$ 二维前缀和查表，精确还原原版门槛（300 格邪恶、140 格丛林、125 格神圣、250 格地牢，以及篝火和心灯半径）。

单进程跑飞后，我们在内存共享区里拉起 **64 个无头 Linux 服务端**。要是捆成一大批一起步进，CPU 和 GPU 会尴尬地互相干等；拆成 **[32 + 32]** 两半做双缓冲，画面瞬间丝滑：

<figure>
  <img src="/diagrams/zh/02-cluster-and-reflex-pipeline.svg" alt="64 进程双缓冲锁步集群与 FractalReflex 弹道拦截及 ±35° 钩爪吸附锥" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：用 [32+32] 双缓冲把 C# 物理与 GPU 推理叠在一起跑（上），以及 60 Hz FractalReflex 的瞄准与钩爪管线（下）。</figcaption>
</figure>

B 组在 CPU 上推进两帧真实游戏时，GPU 正好给 A 组挑动作，严格同策略、零滞后。再配合预分配锁页缓冲、实体张量全程 fp16 传显存，以及异步回合重置（绝不让重建场地的那一个进程拖慢另外 63 个），吞吐直接起飞。

在单卡 Colab GPU 实跑的 Stage-4 **FractalNetV4** 里，Gate-0 扫测高达 **4,139.5 步/秒**（8,279 帧游戏/秒），持续采样稳在 **3,538 步/秒**——64 个原版服务端每秒实打实跑出 **7,075 帧真物理**（超过实时 117×！）——算上完整 PPO 更新，端到端也稳在 **2,522 步/秒**左右。

## 肉后弹幕糊脸，照样做到零 GC 分配

想想毁灭者破土升空的场面：**82** 节虫身满屏翻滚、**12** 个探测器绕身盘旋、**25** 道红激光横切平台，地上还有 **4** 颗回血红心。每秒七千多帧的节拍下，每帧哪怕多 new 几 KB 临时数组，GC 停顿都会把锁步砸碎。

所以我们的实体扫描器从设计到单元测试都盯死一条线：**每帧托管堆分配严格为 0 字节**。算好毁灭者峰值账（82 + 12 + 25 + 4 = 123 个活跃单位，稳稳装进 **128 个固定槽位**），常态混战零截断；真撞上极端场面超过 128 个，固定分桶也会优先保住 80 个 Boss 与部件、40 个敌对弹幕和 4 颗红心，多余弹幕直接画进地形危险网格，绝不凭空消失。

## FractalReflex：只管把“手”练快，绝不替 AI 动脑

分工很清爽：神经网络在 30 Hz 上决定战术——打谁、往哪躲、何时冲刺；**FractalReflex** 跑在原生 60 Hz，单帧不到 50 µs（C# 与 Python 镜像通过全部 13 项逐帧一致测试），只管把决定变成干脆的原版操作（见图 1 下半部分）：

- **弹道预判 vs. 自由瞄准**：锁定 128 个实体之一时，反射层按目标速度算出提前量，遇弓箭再补四轮重力抬枪。实战还踩过个乐子——魔焰眼爱猛冲急停，死板线性预判经常一箭射飞半屏！于是目标速率超过 13.5 px/tick 时我们给提前量封顶（高速弹幕 6.5 帧、常规 8.5 帧），再过一遍 11 步视线检测免得撞墙。选 128 号槽位则完全绕开预判，在 320 px 半径内纯手动微调。
- **±35° 钩爪吸附、干净冲刺与原版喝药**：让 RL 在下坠时回归像素级钩爪坐标太折磨人，不如由策略给放钩开关加八个粗方向，**FractalReflex** 在 3–15 格、**±35°** 锥形范围内自动吸附最稳方块。冲刺解耦为左/右选择、走原版双击时序，并在经典难度与 Stage-1 克苏鲁之眼（无护盾）下硬锁禁用。续航只调原版 `QuickHeal()`（损血达药水回复量 90% 或血量低于 42%）和 `QuickMana()`（正常 22%、魔力病 14%，避免 17 蓝耗裂天剑缺蓝发呆）。

## 用自动闸门管住深夜手痒

自觉撑不过五十次深夜提交，所以我们靠三道自动检查兜底：启动时直接拿官方 tModLoader 本体反射核对所有装备、药水与弹幕常量（Stage-3 的 68/68 项零误差，Stage-4 配装同样验过）；CI 静态拦截合成按键释放、绕过药水直接加 Buff、全局自动连发、战中改地形和硬编码 Boss 走位；外加每轮开训前必跑的 **Gate-0**（每王 45 颗保留种子随机扫测）。

> [!WARNING] Gate-0 宁可误杀，绝不放水
> 只要某次手痒改动把哪怕一个 Boss 的随机胜率抬到 5%，Gate-0 会在 PPO 第 1 步前直接叫停。肉前 Stage-3 它跑出 **0/270（0.00%）**，如今九王 Stage-4 也仅 **1/405（0.25%）**（4,139.5 步/秒，仅世界吞噬怪偶发一胜，其余八王全零，经典与克眼零冲刺）。

当 64 个原版服务端每秒稳稳送出三千五百多步真实画面，压力便交回了神经网络。在 [第 3 篇](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4) 中，咱们拆解 **FractalNetV3** 为什么在九王面前撞墙，以及 **FractalNetV4** 如何做到参数更大、CPU 推理反而更快。

## 系列导航

- **上一篇**：[第 1 篇：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
- **下一篇**：[第 3 篇：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)

1. [FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
2. **FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群** *（当前篇）*
3. [FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
