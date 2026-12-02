---
title: 'FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR'
description: '拆解支撑九大原版泰拉瑞亚 Boss 联合纯强化学习训练的底层基础设施：4 组解耦 Dual-Clip PPO、3 通道 Symlog GAE、9 头拉格朗日自适应熵、81 桶持续 PLR、原子化云端断点续训与同盆地 Auto-SWA。'
pubDate: 2026-11-29
tags: ['FirstFractal', '强化学习', 'PPO', 'PyTorch', '训练基础设施']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列导览：FirstFractal
> 本文是 **FirstFractal 工程系列第 4 篇（共 6 篇）**。[第 3 篇](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4) 剖析了 `FractalNetV4` 的网络结构；本文潜入底层训练管线，看看零模仿、零代理模拟器下，`3.87M` 参数的策略如何在九大原版 Boss 间稳步收敛。
>
> English Edition: [Read in English](/posts/firstfractal-04-rl-training-pipeline-and-stability)

画网络结构是轻松活，真正让人掉头发的，是把 `3.87M` 参数接上 `64` 个真实原版《泰拉瑞亚》服务端，不喂一帧示范轨迹，跑上几天还不炸梯度、不坍缩、不把老 Boss 忘光。

同一个策略要驱动 `156` 维多离散动作头加二维连续瞄准，同时应付二十秒结束的经典克苏鲁之眼和长达九分钟的大师机械三王。直接套教科书单比率 PPO 很快散架：几帧孤立自由瞄准就能掀翻主干梯度，高频 `-0.02` 走位和稀疏 `+10.0` 击杀会在标量 Critic 里互掐，粗糙选模指标则会追着验证噪点乱跳。下面每一条机制，都是真实 `tModLoader 1.4.4.9` 集群上炸炉后长出来的护栏。

<figure>
  <img src="/diagrams/zh/04-group-ppo-symlog-pipeline.svg" alt="Group-PPO、三通道 Symlog GAE、81 桶持续 PLR 与原子零丢训练闭环" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：FirstFractal 纯强化学习稳定闭环——从 81 桶持续 PLR 与 64 进程采样出发，流经 3 通道 Symlog GAE、4 组 Dual-Clip PPO、9 头对偶熵、原子云端续训与同盆地 Auto-SWA。</figcaption>
</figure>

## 4 组解耦 PPO 与优化调度

采样严格同策略（`T = 1.0`、`bc_weight = 0.0`、零教师调用），`64` 个无头 Linux `tModLoaderServer` 编成 `[32+32]` 双缓冲组，每进程采 `ROLLOUT_STEPS = 256` 步、按 `TBPTT_LEN = 128` 切块（`128` 块 = `16,384` 步/更新）。

把九个头粗暴乘成单个联合比率 $r_t$ 是最早翻车的地方：只要 `pointer_target[129]` 或连续瞄准稍微抖动，整条样本立刻撞上截断墙，连累走位和切武器跟着失真。我们按动作耦合拆成 **4 个独立更新组**：`mobility`（`move_x`、`move_y`、`jump_wing`、`dash_dir`、`grapple` 及内部八向 `grapple_dir`）、`trigger`（`item_action`、`hotbar_slot`）、`aim_pointer`（`pointer_target[129]`）以及 `aim_continuous`（`aim_dx, aim_dy`，严格限定 `pointer_target == 128`）。

每组截断 $\Delta_g = \operatorname{clamp}(\log \pi_\theta^{(g)} - \log \pi_{\text{old}}^{(g)}, -20, 20)$，取 $r_g = \exp(\Delta_g)$ 优化 **Dual-Clip PPO**（下界 $c = 3.0$，离散 $\epsilon_g = 0.15$，连续 $\epsilon_3 = 0.20$）：

$$
L_g^{\text{CLIP}}(\theta) = \min\!\Big(r_g \hat{A}_g,\; \operatorname{clip}(r_g, 1 - \epsilon_g, 1 + \epsilon_g)\,\hat{A}_g\Big), \qquad
L_g^{\text{DC}}(\theta) = \begin{cases}
\max\!\big(L_g^{\text{CLIP}}(\theta),\; c\,\hat{A}_g\big), & \hat{A}_g < 0 \\
L_g^{\text{CLIP}}(\theta), & \hat{A}_g \ge 0
\end{cases}
$$

负优势兜底 $c\,\hat{A}_g$ 在从零起步阶段尤其救命。信赖域同样按组算非负的 **Schulman K3 KL**：

$$
\widehat{\mathrm{KL}}_g = \mathbb{E}_{m_g}\!\big[(r_g - 1) - \log r_g\big]
$$

离散三组最大 KL 越过 `TARGET_GROUP_KL = 0.015` 立即丢弃小批次并早停剩余 Epoch；`aim_continuous` 在有效帧 `>= 32` 且 KL 破 `0.10` 时仅冻结自己，放行走位与出招继续学。

细节上，每阶段首轮首个小批次强制跑 **Epoch-0 比率断言**（离散 `±0.005`、连续 `±0.03`），第一时间揪出 GRU 隐状态错位或 AMP 飘移。每次更新在 `MINIBATCH_CHUNKS = 16` 块、经 **9 Boss 分层交错重排（`_build_9boss_stratified_perm`）** 的小批次上跑 `PPO_EPOCHS = 3`，再基于缓存截断隐状态补跑 `EXTRA_CRITIC_EPOCHS = 2`，新阶段开头用 `CRITIC_WARMUP_UPDATES = 4` 与 `ACTOR_RAMP_UPDATES = 4` 平稳起跑。

$$
\mathcal{L}_{\text{total}} = \mathcal{L}_{\text{PPO}} + 0.50\,\mathcal{L}_{\text{critic}} + \mathcal{L}_{\text{ent}} + 0.15\,\mathcal{L}_{\text{aux\_priv}} + 0.01\,\mathcal{L}_{\text{moe\_bal}}
$$

AdamW（`weight_decay = 1e-4`、`eps = 1e-5`）拆为 **5 组余弦退火**与独立梯度裁剪：

| 参数组 | 余弦学习率 | 权重衰减 | 梯度上限 | 负责模块 |
| :--- | :--- | :---: | :---: | :--- |
| `actor_head` | `2.0e-4` → `2.0e-5` | `1e-4` | `0.65` | MoE 主干与 4 阶段 AR 动作头 |
| `backbone` | `1.5e-4` → `1.5e-5`（`0.75×`） | `1e-4` | `0.45` | 编码器、`GRU(704→512)`、FiLM |
| `aim_cont` | `1.5e-4` → `1.5e-5`（`0.75×`） | `1e-4` | `0.35` | 连续自由瞄准投影层 |
| `aim_log_std` | `3.0e-5` → `3.0e-6` | `0.0` | `0.35` | 步后限幅 `[-1.75, -0.30]` |
| `critic` | `3.0e-4` → `4.0e-5` | `1e-4` | `1.20`（额外 `0.80`） | 截断 3 通道特权 Critic |

> [!WARNING] PyTorch 2.15+ Inductor 守则
> 开启 `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True` 与 `detach_critic_latent=True`，**仅对固定批次采样 `model.act` 启用静态 `torch.compile(..., dynamic=False)`**，绝不编译 `evaluate_actions` 或动态反向图，杜绝重编译卡顿与静默精度飘移。

## 3 通道 Symlog GAE

几百帧 `-0.02` 走位扣分叠上一记 `+10.0` 击杀大奖，单标量 Critic 顾头不顾尾。`FractalBridge` 直接输出 **3 通道奖励** $\mathbf{r}_t = [r_{\text{survival}}, r_{\text{progress}}, r_{\text{terminal}}]$，Critic 在 **Symlog 空间** 同步预测：

$$
\operatorname{symlog}(x) = \operatorname{sign}(x)\ln(1 + |x|), \qquad
\operatorname{symexp}(y) = \operatorname{sign}(y)\Big(\exp\!\big(\operatorname{clamp}(|y|, M)\big) - 1\Big)
$$

零点附近近似线性以保留细腻走位差，尾部对数压缩压住大回报尖峰。Critic 用截断 MSE（`clip_coef = 0.20`）训练，算 GAE 时以 $\operatorname{symexp}$ 解码。代码库默认折现为 `0.995 / 0.95`，进到长战线困难模式 Stage-4 后我们显式拉长至 **`GAMMA = 0.997`、`GAE_LAMBDA = 0.975`**，并用 `valid_mask` 封死异步重置跨局泄漏。

三路优势按 **`ADV_CHANNEL_WEIGHTS = (2.0, 2.5, 2.5)`** 合成后，**按 `(boss, difficulty)` 桶独立标准化**（离散 `min_group_samples = 32`、自由瞄准 `16`），不让大师团灭的大方差盖过经典模式的精细打磨：

$$
A_t^{\text{raw}} = 2.0\,A_{t,\text{survival}} + 2.5\,A_{t,\text{progress}} + 2.5\,A_{t,\text{terminal}}, \qquad
\hat{A}_t = \frac{A_t^{\text{raw}} - \mu_{b,d}}{\max(\sigma_{b,d}, 10^{-5})}
$$

## 跑久了才露面的三类暗病

**1. 九头熵失衡与被 Adam 动量钉死的温度**。二选一的钩爪和 `129` 选一的指针绝不能共用一个熵系数。`PerHeadDualEntropyController` 为全部 9 个头（`move_x`、`move_y`、`jump_wing`、`dash_dir`、`grapple`、`item_action`、`hotbar_slot`、`pointer_target`、`aim_continuous`）各自维护 $\log \alpha_h$，线性退火目标比从 `(0.180, 0.140, 0.180, 0.160, 0.040, 0.060, 0.140, 0.160, 0.180)` 降至 `(0.040, 0.030, 0.040, 0.035, 0.008, 0.012, 0.030, 0.035, 0.040)`（`init_alpha = 0.004`、`min_alpha = 5e-6`、`max_alpha ∈ [0.0015..0.015]`，Adam `lr = 3e-3`）。连续头在 `[-1, 1]^2` 封顶 $\ln(4) \approx 1.3863$（`aim_excess_entropy_coef = 0.006`），离散头断言 `discrete_excess_entropy_scale == 0.0` 并剔除单合法动作帧。当某头熵长期偏高时，Adam 攒下的负动量 `exp_avg` 会把 $\alpha_h$ 钉死在地板上，熵跌破目标也弹不回来——我们在梯度变号或触边时调用 `reset_momentum_on_sign_flip_` 清空 `exp_avg`，问题瞬间解决。

**2. 三帧自由瞄准掀翻主干**。弹道锁敌（`0..127`）包办绝大多数射击，自由瞄准（`128`）单批常只有 `1–5` 帧。对 3 帧样本硬做单位方差归一化并给 `25%` 损失权重，等于让三帧离群噪点狂轰共享主干、引爆全网 KL。补丁很干脆：必须 **`AIM_CONT_MIN_ACTIVE_FRAMES >= 16`** 才开更新，组权重按活跃帧占比线性缩放且硬封顶 **`<= 0.25`**（`aim_cont_proportional_weight_cap = 0.25`），配合 `KL > 0.10`（`>= 32` 帧）熔断，KL 尖峰立刻消失。

**3. 纯 RL 治好“钩爪抽搐”**。早期策略爱在冷却一好就空放钩爪骗微走位。我们不改 C# 动作掩码，而是用 `compute_grapple_spam_mask` 对 **`GRAPPLE_SPAM_COOLDOWN_STEPS = 90`（`3.0 s`）** 内重复钩爪给 `r_survival` 扣 `-0.04`，豁免岩浆和深坑救命钩，策略自己戒掉了抽搐。

## 81 桶持续 PLR 与原子零丢续训

九王联合训练用优先关卡回放（PLR）把原版战斗分成 **`81` 个纯原版桶**（`9` Boss × `3` 难度 × `3` 场地：标准、简陋、原生），按胜率 EMA 与 TD 误差聚焦学习前沿，并锁死三条护栏：肉前复习 **`26%–38%`**（机械三王 `62%–74%`）、已攻克 Boss 保底 **`stage4_solved_boss_floor >= 0.08`**、大师模式封顶 **`Master <= 22%`**。

针对 Colab `G4` 随时可能断连抢占，每 `50` 更新（`819.2k` 步，含第 `0` 步与第 `12` 更新）向 Google Drive 原子落盘 5 份构件（`model.safetensors`、`best_model.safetensors`、`optimizer_state.pt` [三优化器 + 对偶熵 + `81` 桶 PLR]、`trainer_state.json` 及带 RNG 状态的 `manifest.json`）：

```mermaid
sequenceDiagram
  participant Trainer as RL 训练器
  participant Stage as .staging_tmp
  participant Prev as prev 备份槽
  participant Live as 主续训目录

  Trainer->>Stage: 写入权重、优化器、PLR 与训练状态
  Trainer->>Stage: 计算全套 SHA-256 校验和
  Trainer->>Prev: 轮转上一份已校验备份
  Trainer->>Live: 移入新暂存构件
  Trainer->>Live: 最后原子 os.replace 替换 manifest.json
```

`manifest.json` 永远最后原子替换，任意字节断电都会回退到完好的 `prev/`，跨 VM 零进度损耗。

## 944 种子零重叠验证、平滑评分与同盆地 Auto-SWA

`DISJOINTNESS_PROOF` 程序化锁死 **`944` 个两两零交集纯原版种子**：

| 评测集合 | 种子数 | 用途 | 训练可见？ |
| :--- | ---: | :--- | :--- |
| `SANITY_405` | `405` | Gate-0 纯度（每王 `45` × `9`，随机+反射 `< 5%`） | 仅训练前 |
| `VAL_SPECS_252` | `252` | Cell-7 决选（每 `50` 轮跑 `VAL_SPECS_126` 探针） | 是 |
| `HOLDOUT_260` | `260` | 单次盲测终审（`90` S4 + `90` S3 + `60` 邪恶 + `20` 克眼） | **严禁偷看** |
| `ONNX_PARITY_27` | `27` | 实机 PyTorch vs Opset-18 ONNX（每王 `3` × `9`） | 仅导出后验 |

早年给门禁通过数加离散阶跃分，导致单局波动把 `79.9%` 抬到 `80.1%` 就会让弱模型翻盘。换成 Lipschitz 无悬崖的 **`compute_smooth_stage4_unified_score`** 后选模稳如磐石：

| 评分项 | 精确权重 / 公式 |
| :--- | :--- |
| **加权胜率** | `64%` S4（双子 `0.215`、毁灭者 `0.210`、机械骷髅王 `0.215`）+ `36%` 肉前（各 `0.060`） |
| **短板保底** | `0.14 * min_stage4 + 0.08 * min_ret` + 平滑单王缺口/盈余 |
| **难度与地形** | 大师 `3×0.04`、专家 `3×0.03`、经典 `0.06`（`-0.35` 缺口斜率）、原生 `0.05` |
| **残血与卫生** | `+0.015 * player_hp_rem - 0.025 * boss_hp_rem`、`-0.50` 违规冲刺、`-0.025 * max(0, mean_grap - 1.5)` |
| **门禁裕度奖** | 最差门禁裕度 $m \ge 0$ 时平滑叠加 `0.10 + 0.50 * min(0.10, m)` |

`VAL_SPECS_252` 决选汇总 `restored_best`、`best`、`latest`、滚动前三峰值及 FP32 **同盆地 Auto-SWA**（`swa_top3`、`swa_anchor_top3`，同盆地约束如 Stage-3 `AB_50_50` 的 `rel_L2 <= 0.018`，内嵌 `swa_sources`）。因为 `.safetensors` 文件哈希会随 JSON 头时间戳变动，`compute_raw_weight_sha256` 直接对排序后的 `(name, dtype, shape, contiguous raw bytes)` 算哈希，彻底杜绝重复评测与自我平均。

> [!IMPORTANT] 零 Holdout 偷看铁律
> 去重、Auto-SWA 与决选全部封闭在 `VAL_SPECS_252` 完成；唯一胜出者只走进 `HOLDOUT_260` 考一次。

底座全部架稳，[第 5 篇](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery) 用真刀真枪的成绩单说话——看策略如何从 `442k` 步克苏鲁之眼一路通杀肉前六王 `26/26` 门禁。

## 系列导航

- **上一篇**：[第 3 篇：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
- **下一篇**：[第 5 篇：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)

1. [FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. **FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR** *（当前篇）*
5. [FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
