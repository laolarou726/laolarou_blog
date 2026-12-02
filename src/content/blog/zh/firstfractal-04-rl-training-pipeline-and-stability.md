---
title: 'FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR'
description: '聊聊把纯强化学习稳在九只泰拉瑞亚 Boss 上的真实踩坑史：四组解耦 PPO、三通道 symlog 批评家、AI 自己摸出来的两个离谱坏习惯、81 桶课程调度，以及不怕 Colab 断连的原子续训。'
pubDate: 2026-11-29
tags: ['FirstFractal', '强化学习', 'PPO', 'PyTorch', '训练基础设施']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列导览：FirstFractal
> 本文是 **FirstFractal 系列第 4 篇（共 6 篇）**。[第 3 篇](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4) 聊了网络如何演进到 FractalNetV4；这篇掀开训练循环的盖子，看看零人类示范、直连 64 个真服务器下，我们怎么稳住这 3.87M 参数。
>
> English Edition: [Read in English](/posts/firstfractal-04-rl-training-pipeline-and-stability)

画网络结构是周末最快乐的活，真正让人掉头发的，是把模型接上 64 个跑着原版《泰拉瑞亚》的无头服务端，不给一帧人类录像、不用假物理模拟器，还指望它跑上几天稳稳学会九只 Boss。

说实话，最开始那几轮多 Boss 联训丑得没法看。同一个策略每帧都要管走位、翅膀、冲刺、钩爪、切武器、锁敌和自由瞄准，面对的还是完全不像同一款游戏的战斗——这边是二十秒结束的经典克苏鲁之眼，那边是长达九分钟的大师机械三王。直接套教科书版 PPO，没多久就散架了。

下面这些机制没有一条是为了在 PPT 上好看，全是在真实 tModLoader 集群上一次次炸炉后长出来的护栏。

<figure>
  <img src="/diagrams/zh/04-group-ppo-symlog-pipeline.svg" alt="Group-PPO、三通道 Symlog GAE、81 桶持续 PLR 与原子零丢训练闭环" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：整套稳定训练闭环一览——从 81 桶课程采样和 64 进程真机对战，一路流经 symlog 优势估计、4 组 PPO 到防断连云端存档。</figcaption>
</figure>

## 为什么单比率 PPO 一碰九个头就散架

标准 PPO 会把所有动作头的概率乘在一起算一个总比率。如果智能体只会左右跳，这很省心；可一旦九个脾气截然不同的动作头同帧开火，麻烦就来了。

早期翻车几乎次次同款：只要最敏感的头——通常是 129 选一的锁敌指针或二维自由瞄准——抖大了一点撞上裁剪墙，就会把走位和出招一起拽下悬崖。结果经常莫名其妙：瞄准刚猛了一步，角色转头连怎么起跳都忘了。

把 PPO 拆成**四个独立动作组**之后，整个系统瞬间安静了：

- **机动组**：移动、跳跃与翅膀飞行、冲刺和钩爪。
- **出招组**：攻击开火和切换快捷栏武器。
- **锁敌组**：在 128 个追踪目标里挑一个锁定（或切去自由瞄准）。
- **自由瞄准组**：二维连续瞄准坐标，只在关闭锁敌时生效。

四组各自算裁剪范围，也各自盯紧自己的 KL 散度。离散组偏离 0.015 预算就提前收手；自由瞄准若在某一批抽风，只冻住它自己一轮，走位和出招继续安心学。再加上双裁剪下界兜住从零起步时的剧烈负反馈、首轮比率检查第一时间揪出循环隐状态错位，以及 PyTorch 2.15+ 只对固定批次推理开静态 `torch.compile`（绝不编译反向训练），底座才算真正站稳。

## 不让细腻走位被击杀大奖淹没：3 通道 Symlog Critic

想想单标量 Critic 在《泰拉瑞亚》里有多难做人：几百帧都是 -0.02 级别的拉扯和擦弹信号，打完突然砸下来一记 +10 击杀大奖。让线性价值头硬扛两种量级，细腻走位立刻被 +10 尖峰彻底淹没。

把奖励拆成**生存、推进、终局**三路，让 Critic 在 **symlog 空间**里预测，问题迎刃而解：

$$
\operatorname{symlog}(x) = \operatorname{sign}(x)\ln(1 + |x|), \qquad
\operatorname{symexp}(y) = \operatorname{sign}(y)\big(\exp(|y|) - 1\big)
$$

看着只是个小变换，实战简直救命：零点附近近乎线性，走位细节一丝不丢；尾部的大额奖惩被对数温柔压平，梯度不再暴走。算 GAE 时再用带安全截断的 symexp 解回原空间，进困难模式还把折扣视野拉长到 0.997（lambda 0.975），让开局浪费的翅膀燃料能真正连上两分钟后的阵亡。最后按“Boss × 难度”各自独立标准化优势，防止大师团灭的大方差盖过经典模式的精细打磨。

## AI 自己摸出来的两个离谱习惯（加一个熵暗坑）

环境里只要留一丝空子，RL 午饭前就能钻透。翻回放抓到两个让人哭笑不得的坏毛病，外加一个藏得很深的优化器坑。

**几帧自由瞄准掀翻主干。** 弹道锁敌包办了绝大部分射击，2,048 步小批次里自由瞄准常只有 1 到 5 帧。对着三帧噪点做单位方差归一化再给 25% 损失权重，等于拎大锤狂砸共享主干。改成凑满 **16 帧活跃自由瞄准**才更新、权重按占比缩水且封顶 25%，莫名其妙的 KL 爆炸一夜消失。

**停不下来的“钩爪抽搐”。** 早期智能体发现钩爪转好就空放能蹭点微位移，回放里活像喝了三杯浓缩咖啡的蜘蛛。我们没去改 C# 动作掩码，只在纯 RL 里对 3 秒内重复钩爪给生存奖励扣 **-0.04**，同时豁免掉岩浆或深坑的救命钩。抽搐很快自己戒掉了，救命操作一点没丢。

**被 Adam 动量钉死的熵温度。** 九个头各有独立温度很合理，但某个头若长期比目标更躁动，Adam 攒下的负动量会把温度死死按在地板上；后来熵跌破目标急需拉回探索时，旧动量还不松手导致坍缩。每逢误差变号清零动量，立刻根治。

## 用 81 桶课程调度平衡九只 Boss

九王联训像走钢丝：大师机械三王给太多，整宿白给；肉前老 Boss 放一边，灾难性遗忘转头就把它们啃光。我们的 **PLR** 课程把原版世界划成 **81 个桶**（9 只 Boss × 3 难度 × 3 类场地），按学习前沿自适应采样，同时挂死三条护栏：肉前复习锁在 **26%–38%**、已攻克的机械 Boss 保底 **8%**、大师难度封顶 **22%**。

## 扛住 Colab 断连、诚实评测与同盆地 Auto-SWA

跑几天 Colab 迟早会断连。每 50 次更新（约 819k 步），训练器把权重、优化器、熵温度和全部 81 个 PLR 桶先写入 **Google Drive** 临时目录，算完 SHA-256 校验、轮转上一份备份，最后一步原子替换清单文件——任意时刻断电都零进度损耗。

评测同样绝不糊弄。开训前就锁死 **944 个两两零交集种子**：405 个用于 Gate-0 纯度检验，252 个用于验证决选，260 个严密封存做盲测，27 个做实机 ONNX 对齐。

> [!IMPORTANT] 零 Holdout 偷看
> 所有决选与权重平均严格关在 252 个验证种子里完成；唯一胜出者才能走进 260 个 Holdout 种子考唯一一次。

两个小改进极其值钱：一是扔掉会造悬崖的离散门禁加分（单局把 79.9% 抬到 80.1% 就能掀翻更稳的模型），换成平滑无悬崖综合分；二是不再对会随元数据头变动的 `.safetensors` 文件算哈希，而是直接对排序后的原始张量字节算 SHA-256 去重，这样跑同盆地 **Auto-SWA** 平均才绝不会自己平均自己。

底座打稳，[第 5 篇](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery) 用真战绩说话——从 442k 步初胜克苏鲁之眼，一路看到肉前六王全通。

## 系列导航

- **上一篇**：[第 3 篇：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
- **下一篇**：[第 5 篇：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)

1. [FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. **FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR** *（当前篇）*
5. [FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
