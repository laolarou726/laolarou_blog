---
title: 'FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood'
description: 'Inside the pure-RL training loop that scales across nine heterogeneous Terraria bosses: 4-group decoupled PPO, 3-channel symlog GAE, 9-head Lagrangian entropy, 81-bucket PLR, crash-safe Drive resume, and raw-weight Auto-SWA.'
pubDate: 2026-11-29
tags: ['FirstFractal', 'Reinforcement Learning', 'PPO', 'PyTorch', 'Training Infrastructure']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> This is **Part 4 of 6** in the FirstFractal engineering series. [Part 3](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4) detailed the `FractalNetV4` architecture; here we dissect the pure-RL training pipeline that keeps `3.87M` parameters stable across nine pure-vanilla Terraria bosses without imitation learning or surrogate simulators.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)

Designing a clean neural backbone is the fun part. Getting it to converge under pure RL across nine radically different Terraria bosses—with zero human demos and zero mock physics—is where the real scars come from.

One policy has to drive `156` multi-discrete logits plus continuous 2D aim across fights that barely resemble each other: a 20-second Classic Eye of Cthulhu skirmish next to a nine-minute Master Mode Mechanical Boss marathon. Feed that directly into textbook single-ratio PPO and it unravels fast. A few stray free-aim frames poison trunk gradients, tiny `-0.02` movement nudges collide with `+10.0` kill rewards inside a scalar critic, and naive checkpoint selection chases noisy validation blips or quietly forgets older bosses.

Nothing in our training loop was added for aesthetics. Every mechanism below is a direct scar from watching a simpler baseline blow up on live `tModLoader 1.4.4.9` servers.

<figure>
  <img src="/diagrams/en/04-group-ppo-symlog-pipeline.svg" alt="Group-PPO, 3-channel symlog GAE, 81-bucket PLR, and atomic zero-loss training loop" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: FirstFractal's pure-RL stability loop — from 81-bucket continual PLR and 64-worker rollouts through 3-channel symlog GAE, 4-group dual-clipped PPO, 9-head dual entropy, and atomic Drive checkpoints to same-basin Auto-SWA.</figcaption>
</figure>

## 4-Group Decoupled PPO & Optimization Schedule

Data collection stays strictly on-policy (`T = 1.0`, `bc_weight = 0.0`, zero teacher calls) across `64` headless Linux `tModLoaderServer` workers split into double-buffered `[32+32]` groups. Each worker collects `ROLLOUT_STEPS = 256` steps sliced into `TBPTT_LEN = 128` chunks (`128` chunks = `16,384` steps/update).

Standard single-ratio PPO failed here first. Multiply probabilities across nine heterogeneous heads into one joint ratio $r_t$ and a single twitchy head—like `pointer_target[129]` or noisy free-aim—shoots past the clip boundary, dragging movement and weapon timing down with it. We factor updates into **four decoupled groups**: `mobility` (`move_x`, `move_y`, `jump_wing`, `dash_dir`, `grapple`, plus internal 8-dir `grapple_dir`), `trigger` (`item_action`, `hotbar_slot`), `aim_pointer` (`pointer_target[129]`), and `aim_continuous` (`aim_dx`, `aim_dy`, masked strictly to `pointer_target == 128`).

For each group $g$, we clamp $\Delta_g = \operatorname{clamp}(\log \pi_\theta^{(g)} - \log \pi_{\text{old}}^{(g)}, -20, 20)$, form $r_g = \exp(\Delta_g)$, and optimize a **dual-clipped PPO objective** ($c = 3.0$, $\epsilon_g = 0.15$ discrete, $\epsilon_3 = 0.20$ for `aim_continuous`):

$$
L_g^{\text{CLIP}}(\theta) = \min\!\Big(r_g \hat{A}_g,\; \operatorname{clip}(r_g, 1 - \epsilon_g, 1 + \epsilon_g)\,\hat{A}_g\Big), \qquad
L_g^{\text{DC}}(\theta) = \begin{cases}
\max\!\big(L_g^{\text{CLIP}}(\theta),\; c\,\hat{A}_g\big), & \hat{A}_g < 0 \\
L_g^{\text{CLIP}}(\theta), & \hat{A}_g \ge 0
\end{cases}
$$

The floor $c\,\hat{A}_g$ protects fresh scratch runs when negative advantages meet large ratios. Trust-region checks also run per group via Schulman's non-negative **K3 KL estimator**:

$$
\widehat{\mathrm{KL}}_g = \mathbb{E}_{m_g}\!\big[(r_g - 1) - \log r_g\big]
$$

If the worst discrete-group K3 KL crosses `TARGET_GROUP_KL = 0.015`, we drop that minibatch and early-stop the remaining PPO epochs. If `aim_continuous` exceeds `KL = 0.10` with at least `32` active free-aim frames, only `aim_continuous` freezes for that update while movement and weapon timing keep learning.

A few low-level checks save days of silent bugs. An **Epoch-0 ratio assertion** checks the first minibatch of each phase (`|r_g - 1| <= 0.005` discrete, `<= 0.03` continuous), catching AMP or GRU state drift on step one. Updates run `PPO_EPOCHS = 3` over `MINIBATCH_CHUNKS = 16` chunks ordered by **9-boss stratified interleaving** (`_build_9boss_stratified_perm`), followed by `EXTRA_CRITIC_EPOCHS = 2` on cached detached trunk latents, with `CRITIC_WARMUP_UPDATES = 4` and `ACTOR_RAMP_UPDATES = 4` easing fresh phases in.

$$
\mathcal{L}_{\text{total}} = \mathcal{L}_{\text{PPO}} + 0.50\,\mathcal{L}_{\text{critic}} + \mathcal{L}_{\text{ent}} + 0.15\,\mathcal{L}_{\text{aux\_priv}} + 0.01\,\mathcal{L}_{\text{moe\_bal}}
$$

AdamW (`weight_decay = 1e-4`, `eps = 1e-5`) splits into **five cosine-annealed groups** with decoupled grad clips:

| Parameter Group | Cosine LR Schedule | Weight Decay | Max Grad Norm | Role |
| :--- | :--- | :---: | :---: | :--- |
| `actor_head` | `2.0e-4` → `2.0e-5` | `1e-4` | `0.65` | MoE trunk & 4-stage AR action heads |
| `backbone` | `1.5e-4` → `1.5e-5` (`0.75×`) | `1e-4` | `0.45` | Encoders, `GRU(704→512)`, regime FiLM |
| `aim_cont` | `1.5e-4` → `1.5e-5` (`0.75×`) | `1e-4` | `0.35` | Continuous free-aim projection layers |
| `aim_log_std` | `3.0e-5` → `3.0e-6` | `0.0` | `0.35` | Hard-clamped to `[-1.75, -0.30]` post-step |
| `critic` | `3.0e-4` → `4.0e-5` | `1e-4` | `1.20` (`0.80` extra) | Detached privileged 3-channel symlog critic |

> [!WARNING] PyTorch 2.15+ Inductor Safety Invariants
> Under PyTorch 2.15+ CUDA Inductor, we set `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True`, enforce `detach_critic_latent=True`, and apply static `torch.compile(model.act, dynamic=False)` **only** to fixed-batch rollout inference—never compiling `evaluate_actions` or dynamic backward shapes, avoiding recompilation stalls and silent log-prob drift.

## Scale-Invariant 3-Channel Symlog GAE

When an agent collects hundreds of `-0.02` positioning nudges before a `+10.0` boss kill, a single linear critic gets pulled apart between dense survival micro-signals and sparse terminal spikes. `FractalBridge` therefore emits a **3-channel reward vector** $\mathbf{r}_t = [r_{\text{survival}}, r_{\text{progress}}, r_{\text{terminal}}]$, and the privileged critic predicts three matching channels in **symlog space**:

$$
\operatorname{symlog}(x) = \operatorname{sign}(x)\ln(1 + |x|), \qquad
\operatorname{symexp}(y) = \operatorname{sign}(y)\Big(\exp\!\big(\operatorname{clamp}(|y|, M)\big) - 1\Big)
$$

Near zero, symlog behaves almost linearly so fine survival deltas keep full resolution; out in the tails, it smoothly compresses big terminal rewards. The critic trains with clipped MSE (`clip_coef = 0.20`) and decodes back via $\operatorname{symexp}$ for vectorized GAE. While `torchrl_infra.py` defaults to $\gamma = 0.995, \lambda = 0.95$ for brisk Pre-Hardmode fights, Stage-4 explicitly extends the horizon to **`GAMMA = 0.997` and `GAE_LAMBDA = 0.975`** so early wing-fuel choices stay linked to late-fight survival across multi-minute Mech duels. A strict `valid_mask` seals off async reset boundaries so advantages never leak between episodes.

We combine the three channels with **`ADV_CHANNEL_WEIGHTS = (2.0, 2.5, 2.5)`** and normalize independently inside each `(boss, difficulty)` bucket (`min_group_samples = 32` discrete, `16` free-aim):

$$
A_t^{\text{raw}} = 2.0\,A_{t,\text{survival}} + 2.5\,A_{t,\text{progress}} + 2.5\,A_{t,\text{terminal}}, \qquad
\hat{A}_t = \frac{A_t^{\text{raw}} - \mu_{b,d}}{\max(\sigma_{b,d}, 10^{-5})}
$$

Without bucketed normalization, noisy Master Mode wipes drown out subtle refinement on solved Classic fights.

## Three Subtle RL Bugs We Debugged the Hard Way

### 1. 9-Head Entropy Collapse & Pinned Adam Momentum

A single entropy scalar cannot balance a `2`-choice `grapple` head against a `129`-choice `pointer_target` head. `PerHeadDualEntropyController` gives all nine heads (`move_x`, `move_y`, `jump_wing`, `dash_dir`, `grapple`, `item_action`, `hotbar_slot`, `pointer_target`, `aim_continuous`) an independent learnable temperature $\log \alpha_h$ steered toward a linear fraction of each head's valid-bin max entropy $H_{\max,h}$: `(0.180, 0.140, 0.180, 0.160, 0.040, 0.060, 0.140, 0.160, 0.180)` → `(0.040, 0.030, 0.040, 0.035, 0.008, 0.012, 0.030, 0.035, 0.040)`. Temperatures start at `init_alpha = 0.004`, stay within `[min_alpha = 5e-6, max_alpha ∈ 0.0015..0.015]`, and step via Adam (`lr = 3e-3`). Continuous differential entropy on `[-1, 1]^2` caps at $\ln(4) \approx 1.3863$ (`aim_excess_entropy_coef = 0.006`), discrete heads assert `discrete_excess_entropy_scale == 0.0`, and single-legal-bin frames (like masked Classic `dash_dir`) are excluded.

Then a weird lag showed up: when a head stayed noisier than target for hundreds of updates, negative Adam first-moment momentum (`exp_avg`) pinned $\alpha_h$ hard against `min_alpha`. Once entropy finally dipped below target, that stale momentum kept holding $\alpha_h$ down while the head collapsed. Calling `reset_momentum_on_sign_flip_` whenever a head's entropy gap flips sign or bounces off a bound fixed it immediately.

### 2. Three Stray Free-Aim Frames Hijacking the Trunk

Because `FractalReflex` ballistic pointer locks (`0..127`) handle almost every shot, free-aim (`pointer_target == 128`) often appears on just `1–5` frames in a `2,048`-step minibatch. Normalizing advantages to unit variance across three frames and handing `aim_continuous` `25%` of total PPO loss turned three stray frames into a sledgehammer that slammed huge noisy gradients into the shared trunk and spiked KL across every other head.

The fix was surgical: gate `aim_continuous` loss and entropy completely off unless **`AIM_CONT_MIN_ACTIVE_FRAMES >= 16`**, scale its group weight proportionally to active fraction with hard ceiling **`aim_cont_proportional_weight_cap = 0.25`**, and freeze the group on `KL > 0.10` (`>= 32` frames). Trunk KL spikes vanished overnight.

### 3. Curing Grapple Spam Without C# Action Hacks

Early agents discovered they could twitch-fire grappling hooks on cooldown for tiny micro-juke frames. Instead of hacking C# action masks, `compute_grapple_spam_mask` applies a pure-RL **`-0.04`** penalty to `r_survival` on repeat grapples inside **`GRAPPLE_SPAM_COOLDOWN_STEPS = 90` (`3.0 s` at `30 Hz`)**, explicitly exempting real lava or pit-fall rescues. Agents kept emergency saves and dropped the twitching on their own.

## 81-Bucket Continual PLR & Atomic Zero-Loss Resume

Training nine bosses simultaneously means balancing two opposing risks: drowning in early Master wipes or starving solved bosses until catastrophic forgetting sets in. Our PLR sampler partitions the vanilla world into **`81` buckets** (`9` bosses × `3` difficulties × `3` arenas: `Standard 2–3 Tier`, `Hasty 1-Tier`, `Rough Natural`), prioritizing by win-rate EMA and TD-error under three hard guardrails:

- **Pre-HM Rehearsal Clamp**: `26%–38%` Pre-Hardmode (`62%–74%` Stage-4 Mech bosses)
- **Solved-Boss Floor**: `stage4_solved_boss_floor >= 0.08` so mastered Mech bosses never starve
- **Master Cap**: `Master <= 22%` so high-variance wipes never crowd out Classic and Expert skill formation

Multi-day Colab `G4` runs will eventually hit preemptions or disconnects. Every `50` updates (`819.2k` steps, plus step `0` and update `12`), the trainer commits an **Atomic Google Drive Zero-Loss Resume** bundle (`model.safetensors`, `best_model.safetensors`, `optimizer_state.pt` with all three optimizers, dual entropy temperatures, and all `81` PLR states, `trainer_state.json`, and `manifest.json` with RNG states):

```mermaid
sequenceDiagram
  participant Trainer as RL Trainer
  participant Stage as .staging_tmp
  participant Prev as prev Backup
  participant Live as Active Root

  Trainer->>Stage: Write weights, optimizer, PLR & trainer_state
  Trainer->>Stage: Compute SHA-256 checksums
  Trainer->>Prev: Rotate previous verified bundle
  Trainer->>Live: Move staged artifacts into active root
  Trainer->>Live: Atomically os.replace manifest.json LAST
```

Because `manifest.json` swaps in last via atomic `os.replace`, a crash at any byte boundary leaves either the complete new bundle or an intact SHA-256-verified `prev/` fallback—zero lost progress across VM generations.

## 944 Disjoint Seeds, Smooth Scoring & Raw-Weight Auto-SWA

Good RL training is easy to ruin with sloppy evaluation. FirstFractal enforces **`944` pairwise-disjoint seeds** proven by `DISJOINTNESS_PROOF` (zero overlap across every pair of suites):

| Suite | Seeds | Role | Visible During Training? |
| :--- | ---: | :--- | :--- |
| `SANITY_405` | `405` | Gate-0 purity (`45/boss × 9`, Random + Reflex ON `< 5%`) | Pre-run Gate-0 only |
| `VAL_SPECS_252` | `252` | Cell-7 shootout (`VAL_SPECS_126` probe every `50` upd) | Yes (selection & PLR) |
| `HOLDOUT_260` | `260` | Single pristine audit (`90` S4 + `90` S3 + `60` Evil + `20` EoC) | **Never** (zero peeking) |
| `ONNX_PARITY_27` | `27` | Live PyTorch vs. Opset-18 ONNX parity (`3/boss × 9`) | Post-export audit only |

Early on, a binary gate-count bonus made model selection jitter wildly—one noisy validation roll flipping `79.9%` to `80.1%` created a cliff that beat smoother, stronger checkpoints. We replaced it with `compute_smooth_stage4_unified_score`, a **Lipschitz cliff-free objective**:

| Component | Exact Weights / Terms |
| :--- | :--- |
| **Weighted Win Rate** | `64%` S4 (`0.215` Twins, `0.210` Destroyer, `0.215` Prime) + `36%` Pre-HM (`0.060 × 6`) |
| **Worst-Boss Floors** | `0.14 * min_stage4 + 0.08 * min_ret` + smooth per-boss deficit/surplus |
| **Difficulty & Terrain** | `3×0.04` Master, `3×0.03` Expert, `0.06` Classic (`-0.35` deficit slope), `0.05` Rough |
| **Margins & Hygiene** | `+0.015 * player_hp_rem - 0.025 * boss_hp_rem`, `-0.50` Classic/EoC dash, `-0.025 * max(0, mean_grap - 1.5)` |
| **Gate Margin Bonus** | `0.10 + 0.50 * min(0.10, m)` smoothly for worst-gate margin $m \ge 0$ |

Before the `VAL_SPECS_252` shootout, we pool `restored_best`, `best`, `latest`, rolling top-3 peaks, and FP32 **Same-Basin Auto-SWA** averages (`swa_top3`, `swa_anchor_top3`, bounded inside one loss basin such as `rel_L2 <= 0.018` for Stage-3 `AB_50_50`, with `swa_sources` provenance). One sneaky bug we caught along the way: hashing `.safetensors` files directly missed duplicate checkpoints whenever JSON metadata headers differed, wasting evals and risking self-averaging. `compute_raw_weight_sha256` hashes sorted `(name, dtype, shape, contiguous raw bytes)` directly from tensor memory so every shootout candidate is genuinely distinct.

> [!IMPORTANT] Zero Holdout Peeking
> Deduplication, Auto-SWA construction, and shootout selection run strictly on `VAL_SPECS_252`. Only the single winner ever sees `HOLDOUT_260`, and only once.

With the training loop and audit harness locked in, [Part 5](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery) puts them to the test—tracing FirstFractal from its `442k`-step Eye of Cthulhu breakthrough to `26/26`-gate mastery across all six Pre-Hardmode bosses.

## Series Navigation

- **Previous**: [Part 3: From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
- **Next**: [Part 5: From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. **FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood** *(Current)*
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
