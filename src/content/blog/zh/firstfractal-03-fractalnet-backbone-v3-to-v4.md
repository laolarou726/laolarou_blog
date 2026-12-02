---
title: 'FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头'
description: '剖析 FractalNetV3 在 9 Boss 联合训练中暴露的四大瓶颈，并全面拆解 FractalNetV4：3,869,468 精确参数表、8 通道成对实体注意力、12 专家 Top-2 稀疏 MoE、4 阶段战斗因果头与亚毫秒级 ONNX CPU 推理。'
pubDate: 2026-11-27
tags: ['FirstFractal', '强化学习', 'PyTorch', 'MoE', 'ONNX']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：FirstFractal
> 本文是 **FirstFractal 工程系列（共 6 篇）的第 3 篇**。在前两篇确立纯原版二进制契约（[第 1 篇](/zh/posts/firstfractal-01-design-philosophy-and-architecture)）与 64 进程无头集群（[第 2 篇](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)）后，我们转向策略网络本体——追踪 **`FractalNetV3`** 在九大 Boss 面前暴露的容量上限，以及全新 **`FractalNetV4`** 的架构突破。
>
> English Edition: [Read in English](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)

肉前阶段，`FractalNetV3`（`2,904,948` 参数）已经证明自己足够能打：在 `FRC2` 下从零训练，它在未见保留集上打出 `94.12%`（`160/170`），拿下肉前六王全通与 `26/26` 门禁全绿。于是进入 Stage 4——把机械三王（**双子魔眼**、**毁灭者**、**机械骷髅王**）并进来九王混训——我们自然先拿同一套骨干继续往上训。

可 `168.01M` 步的报告给了当头一棒：`v2.0.0` `FractalNetV3` 死死停在 **`17/30` 门禁**，Stage-4 保留集仅 `80.00%`，大师级机械骷髅王挂了 **`0.0%`**。更扎心的是，原本早就打熟的肉前 Boss 开始退化：世界吞噬怪跌至 `73.33%`，克苏鲁之眼 `75.00%`，克苏鲁之脑 `90.00%`。再多烧一亿步也救不回来——网络本身撞墙了。

## `FractalNetV3` 在九王混训里到底卡在哪儿

V3 由 `SpatialEncoderV3`、4 层 `d = 128` 的 `EntityTransformerV3`（4 通道几何偏置、`K = 6` 查询）、`ProprioGoalEncoderV3`、带 `goal_boss_film` 的 `384` 维 GRU，以及配 6 模态软路由的单一稠密 `384 → 192` 主干组成，训练期挂 `64` 维特权 Critic 和 `18` 目标辅助头。

翻完失败录像，四个叠加硬伤浮出水面：

- **稠密主干里的梯度拔河。** 肉前地面放钩（世界吞噬怪、血肉墙）与肉后翅膀拉打机械三王需要截然相反的肌肉记忆；挤在同一条 `384 → 192` 稠密主干里，肉后更新不断冲刷掉肉前本能。
- **协议与词表混叠。** `FRC2` 下 `vocab = 64` 装不下机械三王肢体与弹幕；`entities[128, 32]` 缺攻击前摇、易伤、威胁半径与优先级；`player_state[64]` 装不下肉后翅膀和魔力遥测；且缺显式离散工况 ID 区分 Boss、机动、难度和邪恶地形。
- **4 通道注意力的视角盲区。** 旧的 `worm_adj`、`same_chain`、`ray_collinear`、`local_cluster` 看不清直扑玩家的弹幕走廊、双核 Boss 绑定、左右夹击和同类蜂群；同屏冲上 `120+` 实体时 `K = 6` 查询立刻捉襟见肘。
- **记忆与监督余量偏紧。** 面对 540 秒肉后黑夜拉锯战，`384` 维 GRU 配合 `64` 维特权 Critic 与 `18` 维辅助目标难以稳住多阶段状态。

## `FractalNetV4` 全景：完整架构与精确参数预算

**`FractalNetV4`** 与 `FRC3` 同步从零重构。全网 **`3,869,468`** 个可训练参数（`0` 冻结）在 `test_stage4_mech_rl.py` 中逐模块锁死：**`3,379,321`** 个 Actor 参数导出至 Opset-18 ONNX，**`370,947`** 个 Critic 参数与 **`119,200`** 个辅助头参数严锁在训练期。

<figure>
  <img src="/diagrams/zh/03a-fractalnet-v4-architecture.svg" alt="FractalNetV4 完整神经网络架构、精确参数分布与 ONNX 导出边界" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：FractalNetV4 完整数据流、精确参数分布（总计 3,869,468），以及 3,379,321 参数 ONNX Actor 与仅训练期特权监督的严格边界。</figcaption>
</figure>

| 子模块 | 关键维度与网络结构 | 精确参数量 |
| :--- | :--- | ---: |
| `BossRegimeContextEncoderV4` | 嵌入 `[96→32, 8→12, 4→8, 8→12]`（`64d`）→ `Linear(64,64)+LN+SiLU` → `ctx[64]`；`cond_vec[160] = ps[80] + gv[16] + ctx[64]` | `7,584` |
| `SpatialEncoderV4` | `tile_grid` ch0 拆分为实心+平台（`7ch`）卷积 `7→12→16→16` + FiLM-16 → `roi_map_16[16,16,16]` 与 `down_4`；中心 `16×16` 局部支路 → `ego_terrain_feat[64]`；`coarse_map` 卷积 `4→16` 均值+最大（`32`）；融合 `368→192` | `105,456` |
| `EntityTransformerV4` | `Embedding(96, 32)`，输入 `36+32+8(运动学)+16(RoI)=92→96`，**3 层 Pre-LN**（`d=96, h=4, ffn=96`），**8 通道成对偏置**，`K=10` 条件调制查询（`96→32` = `320`）+ `max_pool[96]` → `416→320` | `373,696` |
| `ProprioGoalEncoderV4` | 2 层 MLP `160 → 128 → 128`（`LayerNorm + SiLU`） | `37,632` |
| 时序循环主干 | 零线性 `LayerNorm(704)`（`192+320+128+64`）→ **`GRU(704 → 512)`** → `post_gru_norm(512)` + 2 层 `boss_regime_film(160 → 48 → 1024)` | `1,931,184` |
| `TacticalMoEActorTrunkV4` | `shared_base(512→256+LN+SiLU)` + `cond_skip(160→256)` + **`E=12` Top-2 稀疏专家**（**`H=96`** 瓶颈，`256→96→256`），路由器 `656→64→12` | `810,188` |
| 4 阶段战斗因果自回归头 | 触发（`13`）→ 因子化指针（`129`）→ 机动（`9 → 5 → 8 向钩爪`）→ 连续瞄准（`2` 均值 + 全局 `log_std`） | `113,581` |
| **Actor 小计（ONNX 导出）** | **零特权、零 Critic、零辅助头权重** | **`3,379,321`** |
| `PrivilegedCriticV4` *（仅训练）* | `96(priv) + 160(cond) + 512(gru) = 768 → 384 → 192 → 3` symlog 价值（`detach_critic_latent=True`） | `370,947` |
| `PrivilegedAuxHeadV4` *（仅训练）* | `512(gru) + 320(ent) + 64(ctx) = 896 → 128 → 32` 特权目标（梯度直通主干） | `119,200` |
| **可训练参数总计** | **`0` 冻结参数** | **`3,869,468`** |

图 1 中两处紧凑设计贡献颇大：`SpatialEncoderV4` 将 `tile_grid` 第 0 通道拆成实心墙与平台两路（`7ch`），既通过 `F.grid_sample` 给每个实体提供双线性 RoI 地形采样，又拉出玩家中心 `16×16` 裁剪 `ego_terrain_feat[64]` 直喂钩爪头；四路编码拼接后只过零线性 `LayerNorm(704)` 直进 **`GRU(704 → 512)`**，在不增设冗余投影层的前提下把时序隐状态扩宽至 `512`。

## 更窄的层宽，更懂战斗几何的关系注意力

反直觉的是，我们主动把 `EntityTransformerV4` 从 V3 的 4 层 `d = 128` 压窄为 **`3` 层 Pre-LN Transformer（`d = 96, h = 4, ffn = 96`）**，把省下的算力集中砸进关系几何与 **`K = 10`** 查询池化。

自注意力前，`_compute_pairwise_bias` 通过一次融合秩 1 外积构建 **8 通道成对战术几何张量** $g^{(c)}_{ij} \in [0, 1]$：沿用 V3 四路（`worm_adj`、`same_chain`、`ray_collinear`、`local_cluster`），新增面向肉后弹幕战的四路——`proj_player_corridor`（朝玩家逼近的弹幕走廊）、`boss_core_pair`（双子魔眼、机械骷髅王头与四肢联动）、`threat_flank_angle`（基于 $\max(0, -\cos\theta_{ij})$ 的包夹夹角）与 `same_entity_type`（同类蜂群聚类）。四头各自用可学习权重 $W \in \mathbb{R}^{4 \times 8}$ 融合并钳制至 $[-8, 8]$：

$$
A^{(h)}_{ij} = \frac{\mathbf{q}^{(h)\top}_i \mathbf{k}^{(h)}_j}{\sqrt{d_h}} + \operatorname{clip}\!\left(\sum_{c=1}^{8} W_{h,c}\,g^{(c)}_{ij},\; -8,\; 8\right) + m_{\text{pad}}(j)
$$

## 用 12 专家稀疏 Top-2 MoE 打破九王梯度互扰

为根治九王互扰又守住 CPU 延迟，**`TacticalMoEActorTrunkV4`** 在共享基座与 `cond_skip` 之上并联 **`E = 12` 个瓶颈专家**（**`H = 96`**），轻量路由器（`656 → 64 → 12`）读取 `[mod_latent (512), ctx_emb (64), player_state (80)]`，经 $p = \operatorname{softmax}(z / \tau)$ 每次只激活 **Top-2** 专家并重归一化权重。

实现上内置两条逐比特等价路径：CPU/ONNX 低批（`B <= 8`）用 `index_select` *只*拉出选中的 2 个专家压低访存；GPU 大批训练（`B > 8`）切换为无同步批量 GEMM 加 `torch.gather`，零 CUDA 同步卡顿。

<figure>
  <img src="/diagrams/zh/03b-moe-routing-and-causal-heads.svg" alt="TacticalMoEActorTrunkV4 Top-2 稀疏专家路由与四阶段战斗因果自回归动作头" class="w-full h-auto" loading="lazy" />
  <figcaption>图 2：左——TacticalMoEActorTrunkV4 面向 12 个 H=96 专家的 Top-2 稀疏路由与 CPU/GPU 双路径；右——四阶段战斗因果自回归动作头。</figcaption>
</figure>

PPO 里上 MoE 最怕几百次更新就塌缩到两个“惯用专家”。我们在总损失中以 `0.01` 权重挂入 Switch 风格均衡正则 `compute_moe_balance_loss`：

$$
\mathcal{L}_{\text{bal}} = \max\!\left(0,\; E \sum_{e=1}^{E} f_e\,\bar{p}_e - 1\right) + 0.25\,\max\!\left(0,\; \ln E - H(\bar{p})\right) + \lambda_{\text{step}}\,\bar{H}(p)
$$

其中 $f_e$ 为断开梯度的 Top-2 派发占比，$\bar{p}_e$ 为批均概率，$H(\bar{p}) \le \ln 12 \approx 2.4849$，$\lambda_{\text{step}} = 0.05$。在 `Update 1,899`（`31.10M` 步从零训练）实时监控点，`batch_marginal_entropy` 稳在 **`2.4849`**、`per_step_entropy` 稳在 **`2.4845`**，12 个专家利用率整齐落在 **`8.27%–8.38%`**，彻底零塌缩。

## 顺着战斗因果律设计的四阶段自回归动作头

真打 Boss 战时，先定下来*哪把武器开火*和*锁哪个目标*，才决定往哪冲刺、往哪放钩以及需不需要手动微调准星。如图 2 右侧所示，`FractalNetV4` 按战斗因果将联合策略拆成四段：

$$
\pi(a_t \mid h_t) = \underbrace{\pi_{\text{trig}}(a_{\text{trig}} \mid z_t)}_{\text{阶段 1}} \cdot \underbrace{\pi_{\text{ptr}}(a_{\text{ptr}} \mid z_t, a_{\text{trig}})}_{\text{阶段 2}} \cdot \underbrace{\pi_{\text{mob}}(a_{\text{mob}} \mid z_t, c_{\text{ptr}})}_{\text{阶段 3}} \cdot \underbrace{\pi_{\text{aim}}(a_{\text{aim}} \mid c_{\text{ptr}})^{\mathbb{I}[a_{\text{ptr}}=128]}}_{\text{阶段 4}}
$$

三个实战细节决定成败：阶段 2 将 `pointer_target[129]` 拆成「锁定 vs 自由」二路门控与有效槽位 `96d` 点积 + `36 → 1` 运动学偏置，避免实体数暴增至 123 时自由瞄准先验被稀释，再抽出选中实体 Token、6 维运动学（含 `attack_telegraph_norm`）与 `is_free`（`7d`）送入 `combat_ctx_feat`；阶段 3 由基础移动驱动冲刺与放钩，仅在 `grapple == 1` 时融合 `ego_terrain_feat[64]` 输出 8 向钩爪，不再对着空天乱甩；阶段 4 输出 tanh 压缩高斯连续瞄准（`aim_mean[2]` 配全局 `aim_log_std_param[2]`，初值 `-0.8`，定义域 `[-2.8, -0.1]`，RL 钳制 `[-1.75, -0.30]`），严格只在 `pointer_target == 128` 帧生效。

## 更大的网络，反而更快的桌面 CPU 推理

*总参数量多出近百万、还塞进 12 个 MoE 专家的 `FractalNetV4`，凭什么在桌面 CPU 上比稠密 V3 还快？*

`FractalNetV4OnnxActorWrapper` 严格只导出纯 Actor 子图至 **Opset-18 ONNX**：精确 **`10` 路输入**（`tile_grid, coarse_map, entities, entity_mask, entity_type_ids, player_state, boss_context_ids, goal_vector, action_mask, hx`）、**`4` 路输出**（`logits_156, aim_vec, grapple_vec, hx_next`）、**`0` 个特权/Critic/辅助节点**（计算图自动审计）、按活跃实体数动态前缀切片 `[:k_cap]`（`1..128`），与 PyTorch 最大绝对误差仅 **`1.43e-06`**（远严于 `1e-4` 门禁）。

静默单步 CPU 实测（`2` 线程，`ORT_ENABLE_ALL`）下，提速立竿见影：

| 骨干网络与运行时 | 硬件平台 | 中位延迟 | p95 延迟 | 相对 PyTorch 最大绝对误差 |
| :--- | :--- | ---: | ---: | ---: |
| **`FractalNetV4` ONNX（Opset 18）** | **Colab G4 vCPU** | **`0.5993 ms`** | **`0.6073 ms`** | `1.43e-06` |
| `FractalNetV4` PyTorch CPU | Colab G4 vCPU | `1.409 ms` | `1.4277 ms` | — |
| **`FractalNetV4` ONNX（Opset 18）** | **本地主机 CPU** | **`1.058 ms`** | — | `1.43e-06` |
| `FractalNetV4` PyTorch CPU | 本地主机 CPU | `2.432 ms` | — | — |
| `FractalNetV3` ONNX *（Stage-4 `v2.0.0`）* | Colab G4 / 本地 CPU | `0.7468 ms` / `1.392 ms` | — | `2.289e-05` |

> [!IMPORTANT] 容量涨了三分之一，CPU 延迟反而掉了一截
> 总参数从 `2.90M` 增至 **`3.87M`**（导出 Actor `3.38M`），本地 CPU ONNX 延迟反从 `1.392 ms` 降至 **`1.058 ms`**，Colab G4 vCPU 低至 **`0.5993 ms`**——全靠 3 层 `d = 96` 精简注意力、活跃实体切片与 Top-2 `index_select` 稀疏执行。

架构再好，九王混训里优化器或优势估计稍有失衡照样会炸。在 [第 4 篇](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability) 中，我们拆开支撑 `FractalNetV4` 稳穿 81 个课程分桶的训练引擎：4 组解耦 PPO、三通道 Symlog GAE、9 头拉格朗日自适应熵与零丢档原子化 Google Drive 续训。

## 系列导航

- **上一篇**：[第 2 篇：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
- **下一篇**：[第 4 篇：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)

1. [FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. **FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头** *（当前篇）*
4. [FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
