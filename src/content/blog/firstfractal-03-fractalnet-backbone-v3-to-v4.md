---
title: 'FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads'
description: 'Diagnosing the 9-boss capacity ceiling of FractalNetV3 and detailing FractalNetV4: 3,869,468 parameters, 8-channel pairwise entity attention, Top-2 Sparse MoE across 12 experts, 4-stage combat-causal heads, and sub-millisecond ONNX CPU inference.'
pubDate: 2026-11-27
tags: ['FirstFractal', 'Reinforcement Learning', 'PyTorch', 'MoE', 'ONNX']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> This is **Part 3 of 6** in the FirstFractal engineering series. Having established our pure-vanilla contracts ([Part 1](/posts/firstfractal-01-design-philosophy-and-architecture)) and 64-worker headless Sim2Real stack ([Part 2](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)), we now turn to the neural policy architecture — tracing how a 9-boss capacity ceiling in **`FractalNetV3`** drove the clean-sheet design of **`FractalNetV4`**.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)

`FractalNetV3` (`2,904,948` parameters) had already proven itself in Pre-Hardmode. Trained from scratch on `FRC2`, it beat all six Pre-Hardmode bosses at `94.12%` unseen holdout (`160/170`, `26/26` release gates). Naturally, when Stage 4 arrived — adding Hardmode's Mechanical Trio (**The Twins**, **The Destroyer**, and **Skeletron Prime**) alongside all six Pre-Hardmode bosses — we kept training that same backbone.

Then the `168.01M`-step report came back. Our `v2.0.0` `FractalNetV3` run stalled at **`17/30` gates**, finishing at `80.00%` on Stage-4 Holdout-90 with a flat **`0.0%`** on Master Skeletron Prime. Worse, previously mastered bosses started sliding backward: Eater of Worlds fell to `73.33%`, Eye of Cthulhu to `75.00%`, and Brain of Cthulhu to `90.00%`. More GPU hours were not going to save it — the network itself had hit a wall.

## What Actually Broke Inside `FractalNetV3`

`FractalNetV3` combined `SpatialEncoderV3`, a 4-layer `d = 128` `EntityTransformerV3` (4 geometric pairwise biases, `K = 6` queries), `ProprioGoalEncoderV3`, a `384`-wide GRU with `goal_boss_film`, and a single dense `384 → 192` actor trunk with a soft 6-mode `intent_router`, plus a `64`-float privileged critic and `18`-target aux head.

Watching the 9-boss failure replays uncovered four bottlenecks compounding each other:

- **A gradient tug-of-war in one dense trunk.** Grounded Pre-Hardmode grappling (Eater of Worlds, Wall of Flesh) and aerial Hardmode wing-kiting against Mechanical bosses demand conflicting motor habits. Pushing all nine bosses through one dense `384 → 192` trunk meant Hardmode updates steadily overwrote Pre-Hardmode muscle memory.
- **Schema and vocabulary aliasing.** Under `FRC2`, `vocab = 64` lacked distinct Mech tokens; `entities[128, 32]` omitted telegraphs, vulnerability flags, threat radii, and priority tiers; `player_state[64]` ran out of room for wing and mana telemetry; and no discrete context told the policy which boss, mobility tier, difficulty, or world evil it faced.
- **Attention blind spots.** Four geometric biases (`worm_adj`, `same_chain`, `ray_collinear`, `local_cluster`) missed incoming projectile corridors, multi-core boss pairs, pincer flank angles, and same-type swarms, while `K = 6` queries cramped once `120+` Destroyer entities filled the screen.
- **Tight memory and supervision headroom.** Across 540-second Hardmode nights, a `384`-wide GRU paired with `64` privileged floats and `18` aux targets struggled to keep multi-phase state crisp.

## `FractalNetV4` at a Glance: Architecture & Exact Parameter Budget

**`FractalNetV4`** is a clean-sheet redesign paired with `FRC3`. Every parameter — **`3,869,468`** trainable, `0` frozen — is unit-tested in `test_stage4_mech_rl.py`: **`3,379,321`** actor weights export to Opset-18 ONNX, while **`370,947`** critic weights and **`119,200`** auxiliary weights remain strictly in training.

<figure>
  <img src="/diagrams/en/03a-fractalnet-v4-architecture.svg" alt="FractalNetV4 complete neural network architecture, parameter budget, and ONNX actor export boundary" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: Complete FractalNetV4 dataflow, exact submodule parameter counts (3,869,468 total), and the strict boundary between the exported 3,379,321-parameter ONNX actor and train-only privileged heads.</figcaption>
</figure>

| Submodule | Key Dimensions & Structure | Exact Params |
| :--- | :--- | ---: |
| `BossRegimeContextEncoderV4` | Embeddings `[96→32, 8→12, 4→8, 8→12]` (`64d`) → `Linear(64, 64)+LN+SiLU` → `ctx[64]`; `cond_vec[160] = ps[80] + gv[16] + ctx[64]` | `7,584` |
| `SpatialEncoderV4` | `tile_grid` ch0 split solid+platform (`7ch`) Conv `7→12→16→16` + FiLM-16(`cond_vec`) → `roi_map_16[16,16,16]` & `down_4`; `16×16` ego branch → `ego_terrain_feat[64]`; `coarse_map` Conv `4→16` mean+max(`32`); fused `368→192` | `105,456` |
| `EntityTransformerV4` | `Embedding(96, 32)`, input `36+32+8(kin)+16(RoI)=92→96`, **3 Pre-LN layers** (`d=96, h=4, ffn=96`), **8-channel pairwise bias**, `K=10` cond-modulated queries (`96→32` = `320`) + `max_pool[96]` → `416→320` | `373,696` |
| `ProprioGoalEncoderV4` | 2-layer MLP `160 → 128 → 128` (`LayerNorm + SiLU`) | `37,632` |
| Temporal Backbone | Zero-linear `LayerNorm(704)` (`192+320+128+64`) → **`GRU(704 → 512)`** → `post_gru_norm(512)` + 2-layer `boss_regime_film(160 → 48 → 1024)` | `1,931,184` |
| `TacticalMoEActorTrunkV4` | `shared_base(512→256+LN+SiLU)` + `cond_skip(160→256)` + **`E=12` Top-2 Sparse Experts** (**`H=96`** bottleneck, `256→96→256`), router `656→64→12` | `810,188` |
| 4-Stage Combat-Causal AR Heads | Trigger (`13`) → Factorized Pointer (`129`) → Mobility (`9 → 5 → 8-dir grapple`) → Continuous Aim (`2` mean + global `log_std`) | `113,581` |
| **Actor Subtotal (Exported ONNX)** | **Zero privileged, critic, or auxiliary weights** | **`3,379,321`** |
| `PrivilegedCriticV4` *(train-only)* | `96(priv) + 160(cond) + 512(gru) = 768 → 384 → 192 → 3` symlog values (`detach_critic_latent=True`) | `370,947` |
| `PrivilegedAuxHeadV4` *(train-only)* | `512(gru) + 320(ent) + 64(ctx) = 896 → 128 → 32` privileged targets (gradients flow into trunk) | `119,200` |
| **Total Trainable Parameters** | **`0` frozen weights** | **`3,869,468`** |

Two wiring choices in Figure 1 punch well above their weight. `SpatialEncoderV4` splits `tile_grid` channel 0 into solid and platform masks (`7ch`) and reuses that trunk twice — active entities bilinearly sample terrain context from `roi_map_16` via `F.grid_sample`, while a central `16×16` crop (`ego_terrain_feat[64]`) routes directly to the grapple head. Meanwhile, concatenating the four encoders passes through a zero-linear `LayerNorm(704)` straight into **`GRU(704 → 512)`**, expanding recurrent memory without burning compute on an extra pre-GRU bottleneck.

## Smarter Attention, Narrower Layers

Counterintuitively, `EntityTransformerV4` is *narrower* than V3: we trimmed it from 4 layers at `d = 128` down to **`3` Pre-LN layers at `d = 96`** (`h = 4`, `ffn = 96`) and spent those saved FLOPs on richer pairwise geometry and **`K = 10`** pooling queries.

Before self-attention, `_compute_pairwise_bias` forms an **8-channel pairwise tactical tensor** $g^{(c)}_{ij} \in [0, 1]$ from one fused rank-1 outer product. V3's four geometric channels (`worm_adj`, `same_chain`, `ray_collinear`, `local_cluster`) are joined by four Hardmode channels: `proj_player_corridor` (incoming hostile projectile paths), `boss_core_pair` (Retinazer ↔ Spazmatism, Prime Head ↔ limbs), `threat_flank_angle` (cross-fire pincers via $\max(0, -\cos\theta_{ij})$), and `same_entity_type` (Probes, Creepers, Lasers). Each head $h \in \{1, \dots, 4\}$ combines all eight through learned weights $W \in \mathbb{R}^{4 \times 8}$, clamped to $[-8, 8]$:

$$
A^{(h)}_{ij} = \frac{\mathbf{q}^{(h)\top}_i \mathbf{k}^{(h)}_j}{\sqrt{d_h}} + \operatorname{clip}\!\left(\sum_{c=1}^{8} W_{h,c}\,g^{(c)}_{ij},\; -8,\; 8\right) + m_{\text{pad}}(j)
$$

## Breaking 9-Boss Interference With Sparse Top-2 MoE

To end 9-boss weight interference without blowing desktop CPU latency, **`TacticalMoEActorTrunkV4`** places **`E = 12` sparse bottleneck experts** (`H = 96`) atop a shared residual base and `cond_skip`. A compact router (`656 → 64 → 12`) reads `[mod_latent (512), ctx_emb (64), player_state (80)]`, computes $p = \operatorname{softmax}(z / \tau)$, activates **Top-2** experts, and renormalizes their weights.

To stay fast everywhere, the trunk switches between two bit-equivalent paths: for CPU/ONNX inference (`B <= 8`), it gathers and runs *only* the two chosen experts via `index_select`; for GPU training (`B > 8`), it runs a sync-free batched GEMM plus `torch.gather` with zero CUDA host synchronizations.

<figure>
  <img src="/diagrams/en/03b-moe-routing-and-causal-heads.svg" alt="TacticalMoEActorTrunkV4 Top-2 sparse routing and 4-stage combat-causal autoregressive action heads" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 2: Left — TacticalMoEActorTrunkV4 Top-2 sparse routing across 12 H=96 experts with dual bit-equivalent CPU/GPU execution paths. Right — The 4-stage combat-causal autoregressive action head cascade.</figcaption>
</figure>

Because RL routers happily collapse onto two favorite experts within a few hundred updates, `compute_moe_balance_loss` adds a Switch-style regularizer weighted at `0.01` inside PPO:

$$
\mathcal{L}_{\text{bal}} = \max\!\left(0,\; E \sum_{e=1}^{E} f_e\,\bar{p}_e - 1\right) + 0.25\,\max\!\left(0,\; \ln E - H(\bar{p})\right) + \lambda_{\text{step}}\,\bar{H}(p)
$$

where $f_e$ is the detached Top-2 dispatch fraction, $\bar{p}_e$ is batch-mean probability, $H(\bar{p}) \le \ln 12 \approx 2.4849$ is marginal entropy, and $\lambda_{\text{step}} = 0.05$. At `Update 1,899` (`31.10M` scratch steps), `batch_marginal_entropy` sat at **`2.4849`** and `per_step_entropy` at **`2.4845`**, holding all 12 experts inside **`8.27%–8.38%`** utilization with zero collapse.

## Action Heads That Follow Combat Causality

Terraria controls are not independent coin flips: *which weapon fires* and *which target is locked* dictate where you dash, which platform you grapple, and whether manual cursor aim even applies. As Figure 2 shows on the right, `FractalNetV4` factorizes the policy in four causal stages over trunk state $z_t$ and selected target context $c_{\text{ptr}}$:

$$
\pi(a_t \mid h_t) = \underbrace{\pi_{\text{trig}}(a_{\text{trig}} \mid z_t)}_{\text{Stage 1}} \cdot \underbrace{\pi_{\text{ptr}}(a_{\text{ptr}} \mid z_t, a_{\text{trig}})}_{\text{Stage 2}} \cdot \underbrace{\pi_{\text{mob}}(a_{\text{mob}} \mid z_t, c_{\text{ptr}})}_{\text{Stage 3}} \cdot \underbrace{\pi_{\text{aim}}(a_{\text{aim}} \mid c_{\text{ptr}})^{\mathbb{I}[a_{\text{ptr}}=128]}}_{\text{Stage 4}}
$$

Three details make this cascade work in live fights. First, Stage 2 splits `pointer_target[129]` into a 2-way **Lock-vs-Free** gate plus a masked `96d` dot-product and `36 → 1` kinematic bias so jumping from 1 boss to 123 Destroyer entities never drowns out free-aim probability; it then packs the selected entity token, 6 kinematic scalars (including `attack_telegraph_norm`), and `is_free` (`7d`) into `combat_ctx_feat`. Second, Stage 3 chains base movement into `dash_dir` and `grapple`, fusing `ego_terrain_feat[64]` into an internal 8-direction grapple head so hooks target nearby platforms instead of empty sky. Third, Stage 4 outputs a tanh-squashed Gaussian (`aim_mean[2]` + global `aim_log_std_param[2]`, init `-0.8`, bounds `[-2.8, -0.1]`, RL clamp `[-1.75, -0.30]`) masked strictly to `pointer_target == 128`.

## Bigger Brain, Faster CPU Inference

*How does a `3.87M`-parameter network with twelve MoE experts run faster on a desktop CPU than a `2.90M`-parameter dense network?*

`FractalNetV4OnnxActorWrapper` exports strictly the actor subgraph to **Opset-18 ONNX**: **`10` inputs** (`tile_grid, coarse_map, entities, entity_mask, entity_type_ids, player_state, boss_context_ids, goal_vector, action_mask, hx`), **`4` outputs** (`logits_156, aim_vec, grapple_vec, hx_next`), **`0` privileged/critic/aux nodes** (graph-audited), dynamic active-entity slicing `[:k_cap]` (`1..128`), and **`1.43e-06`** max absolute drift vs. PyTorch (nearly two orders of magnitude tighter than our `1e-4` gate).

Benchmarked quiescently on CPU (`2` intra-op threads, `ORT_ENABLE_ALL`), V4 clears our `1.5 ms` release gate easily and beats V3 outright:

| Backbone & Runtime | Hardware Target | Median Latency | p95 Latency | Max Abs Diff vs. PyTorch |
| :--- | :--- | ---: | ---: | ---: |
| **`FractalNetV4` ONNX (Opset 18)** | **Colab G4 vCPU** | **`0.5993 ms`** | **`0.6073 ms`** | `1.43e-06` |
| `FractalNetV4` PyTorch CPU | Colab G4 vCPU | `1.409 ms` | `1.4277 ms` | — |
| **`FractalNetV4` ONNX (Opset 18)** | **Local Host CPU** | **`1.058 ms`** | — | `1.43e-06` |
| `FractalNetV4` PyTorch CPU | Local Host CPU | `2.432 ms` | — | — |
| `FractalNetV3` ONNX *(Stage-4 `v2.0.0`)* | Colab G4 / Local CPU | `0.7468 ms` / `1.392 ms` | — | `2.289e-05` |

> [!IMPORTANT] More Capacity, Lower CPU Latency
> Growing from `2.90M` to **`3.87M`** parameters (`3.38M` exported actor) actually dropped quiescent ONNX CPU latency from `1.392 ms` down to **`1.058 ms`** locally and from `0.7468 ms` down to **`0.5993 ms`** on Colab G4 vCPU — paid for by narrower 3-layer `d = 96` attention, active-entity slicing, and sparse Top-2 `index_select` MoE execution.

Architecture alone never guarantees a 9-boss RL run converges. In [Part 4](/posts/firstfractal-04-rl-training-pipeline-and-stability), we walk through the training machinery keeping `FractalNetV4` stable across 81 curriculum buckets: 4-group decoupled PPO, 3-channel symlog GAE, 9-head Lagrangian dual entropy, and zero-loss atomic Google Drive checkpointing.

## Series Navigation

- **Previous**: [Part 2: Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
- **Next**: [Part 4: Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. **FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads** *(Current)*
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
