---
title: 'FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头'
description: '聊聊 2.90M 参数的 FractalNetV3 为什么在九大 Boss 面前撞了墙，以及 FractalNetV4 用哪四个巧思破局——更懂几何的窄注意力、12 个稀疏专家、顺着战斗直觉的动作头，还有反而更快的 CPU 推理。'
pubDate: 2026-11-27
tags: ['FirstFractal', '强化学习', 'PyTorch', 'MoE', 'ONNX']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：FirstFractal
> **FirstFractal 系列第 3 篇（共 6 篇）**。聊完纯原版契约（[第 1 篇](/zh/posts/firstfractal-01-design-philosophy-and-architecture)）和 64 进程无头集群（[第 2 篇](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)），这篇轮到策略网络登场——看 **FractalNetV3** 怎么在九大 Boss 面前撞上天花板，以及 **FractalNetV4** 如何破局。
>
> English Edition: [Read in English](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)

刚通完肉前那会儿，我们对 2.90M 参数的 **FractalNetV3** 挺有信心。靠着 `FRC2` 从零练起，它在肉前六王未见集上打出 94.12%（160/170），26/26 项验收门禁全绿。于是跨进 Stage 4——把困难模式的机械三王（**双子魔眼**、**毁灭者**、**机械骷髅王**）和肉前六王揉进同一套策略——第一反应自然是接着训 V3。

可 1.6801 亿步的成绩单一出来，直接浇了盆冷水。V3 卡死在 **17/30 门禁**，Stage-4 保留集停在 80.00%，大师机械骷髅王直接挂了 **0.0%**。更扎心的是，早先打熟的肉前 Boss 开始倒退：世界吞噬怪跌回 73.33%，克苏鲁之眼掉到 75.00%，克苏鲁之脑滑到 90.00%。

这下清楚了：再烧显卡也没用，网络结构本身撞墙了。

## FractalNetV3 到底卡在了哪儿

翻完失败录像，病根其实挺直白：

- **一条稠密主干里的拔河赛。** 肉前靠钩爪与平台缠斗（世界吞噬怪、血肉墙），跟肉后踩着翅膀满天风筝机械三王，是两套互相打架的肌肉记忆。全挤在一条共享稠密主干里，肉后梯度一冲上来就把肉前手感刷没了。
- **协议和视野都有盲区。** 老协议 `FRC2` 缺机械三王独立词表、攻击前摇、翅膀魔力与显式 Boss 标签；四层实体注意力也只懂四种基础几何线索和六个查询槽，碰上满屏 120+ 毁灭者虫身、探测器和激光立刻顾头不顾尾。
- **记忆余量偏紧。** 肉后黑夜一场能打满 540 秒、Boss 还会切阶段，V3 的 384 维 GRU 配上偏小的 Critic 越来越吃力。

## FractalNetV4：从零重构的四个巧思

与其给 V3 打补丁，我们干脆配合 `FRC3` 从零画了 **FractalNetV4**。总参数 **3,869,468**——真正导出上场的 Actor 占 **3,379,321**，剩下 370,947 给仅限训练期的特权 Critic、119,200 给 32 目标辅助头。完整结构都在图 1 里，这里就不拿大表格刷屏了：

<figure>
  <img src="/diagrams/zh/03a-fractalnet-v4-architecture.svg" alt="FractalNetV4 完整神经网络架构、精确参数分布与 ONNX 导出边界" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：FractalNetV4 的完整数据流与参数分布（共 3.87M），以及导出为 ONNX 的纯 Actor 边界（3.38M）。</figcaption>
</figure>

图 1 里两处小改动特别划算：把实心墙和单向木平台拆开，既方便实体采样脚下地形，又能切出 16×16 贴身视野直喂钩爪头；四路特征拼完直进扩宽到 **512 维的 GRU**（704 到 512），平白多出一截长期记忆，还不浪费多余瓶颈层。

再往下看，真正拉开差距的是下面四个直觉清晰的主意。

### 1. 注意力做窄，关系线索做细

反直觉的是，我们反而把实体 Transformer **做瘦了**——从 V3 的 4 层（宽 128）缩到 **3 层（宽 96、4 头）**——把省下的算力全砸进 **10 个查询槽**和 **8 路成对关系线索**。

除了沿用 V3 的蠕虫相邻和局部聚类，V4 新增四路专治肉后混战的几何直觉：直扑玩家的弹幕走廊、双核或多肢体联动（激光眼与魔焰眼、机械骷髅王头与四臂）、左右包夹夹角，以及同类蜂群（探测器、激光）。帮注意力看懂战斗几何，比傻堆层数划算得多。

### 2. 12 个稀疏专家，让不同 Boss 各自有地盘

为了终结九王权重拔河又不拖垮 CPU，我们在主干换上 **Top-2 稀疏混合专家（MoE）**：**12 个小巧专家**（隐藏宽 96）排在轻量路由器后，路由器看着循环记忆、Boss 工况和玩家状态派活（图 2 左侧）。

<figure>
  <img src="/diagrams/zh/03b-moe-routing-and-causal-heads.svg" alt="12 专家 Top-2 稀疏路由与四阶段战斗因果自回归动作头" class="w-full h-auto" loading="lazy" />
  <figcaption>图 2：12 专家 Top-2 稀疏路由与 CPU/GPU 双路径（左），以及四阶段战斗因果动作头（右）。</figcaption>
</figure>

每一步只唤醒 **2 个**专家。CPU 和 ONNX 推理真的只算被点名的两个；GPU 大批训练则走数学等价的批处理路径，零同步卡顿。为了防止路由器练几百步就塌缩到两个“关系户”，PPO 里加了权重 0.01 的轻量均衡约束。在正在跑的从零训练 Update 1,899（31.10M 步）快照里，路由熵贴着理论满值跑（2.4849 对 ln 12 = 2.4849），**12 个专家利用率齐刷刷落在 8.27%–8.38%**，零塌缩。

### 3. 顺着战斗直觉，按因果顺序出动作

真人打 Boss 时，武器、目标、走位和准星从来不是各自抛硬币。你先定下来*掏哪把武器*、*盯哪个目标*，接着才决定往哪冲刺、勾哪块平台，以及要不要手动微调准星。如图 2 右侧所示，V4 按这个自然因果串起动作头：

$$
\pi(a_t \mid h_t) = \underbrace{\pi_{\text{trig}}(a_{\text{trig}} \mid z_t)}_{\text{1. 选武器}} \cdot \underbrace{\pi_{\text{ptr}}(a_{\text{ptr}} \mid z_t, a_{\text{trig}})}_{\text{2. 锁目标}} \cdot \underbrace{\pi_{\text{mob}}(a_{\text{mob}} \mid z_t, c_{\text{ptr}})}_{\text{3. 走位与放钩}} \cdot \underbrace{\pi_{\text{aim}}(a_{\text{aim}} \mid c_{\text{ptr}})^{\mathbb{I}[\text{自由瞄准}]}}_{\text{4. 自由瞄准}}
$$

两个实战细节很管用：用一道二选一门控把“锁定实体”和“自由瞄准”拆开，满屏 123 个毁灭者部件也不会稀释自由瞄准概率；把玩家贴身地形直喂八方向钩爪头，AI 终于不再对着空天乱甩钩子。

### 4. 脑子大了近百万参数，CPU 上反而更快

最让我们乐出声的反差在这里：*总参数从 2.90M 涨到 3.87M、还塞了 12 个专家的 V4，凭什么在普通 CPU 上反而比 V3 快？*

导出 **ONNX** 时会把特权 Critic 和辅助头剥干净，只留 **3.38M** 纯净 Actor（和 PyTorch 最大误差仅 1.43e-06），且按场上活跃实体数动态切片；再加上 3 层窄注意力和 Top-2 稀疏执行，单步实际计算量比 V3 更轻，轻松过 1.5 ms 门禁：

| 模型与运行时 | Colab G4 vCPU（中位延迟） | 本地主机 CPU（中位延迟） | 相对 PyTorch 最大误差 |
| :--- | ---: | ---: | ---: |
| **FractalNetV4 ONNX** | **0.5993 ms** *（p95 0.6073 ms）* | **1.058 ms** | 1.43e-06 |
| FractalNetV4 PyTorch CPU | 1.409 ms *（p95 1.4277 ms）* | 2.432 ms | — |
| FractalNetV3 ONNX *（v2.0.0）* | 0.7468 ms | 1.392 ms | 2.289e-05 |

> [!IMPORTANT] 容量涨了三分之一，等待反而更短
> 总参数从 2.90M 升到 **3.87M**（导出 Actor 3.38M），本地 CPU ONNX 延迟反从 1.392 ms 降到 **1.058 ms**，Colab G4 vCPU 低至 **0.5993 ms**。

光有好网络还不够——九王一起练，训练管线稍不稳照样炸梯度。在 [第 4 篇](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability) 里，咱们接着看稳住 81 个课程分桶的训练配方：分组解耦 PPO、Symlog GAE、分头自适应熵与原子化 Google Drive 续训。

## 系列导航

- **上一篇**：[第 2 篇：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
- **下一篇**：[第 4 篇：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)

1. [FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. **FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头** *（当前篇）*
4. [FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
