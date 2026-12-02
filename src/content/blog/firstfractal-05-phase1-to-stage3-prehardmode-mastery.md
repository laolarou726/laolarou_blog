---
title: 'FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery'
description: 'Benchmark progression from Stage 1 Eye of Cthulhu (442k steps) through Stage 2 Evil Bosses to Stage 3 6-Boss Pre-Hardmode mastery: 26/26 release gates passed, 97.78% Stage-3 Holdout, same-basin SWA, and sub-millisecond ONNX deployment.'
pubDate: 2026-11-30
tags: ['FirstFractal', 'Reinforcement Learning', 'Terraria', 'Benchmarks', 'SWA']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> This is **Part 5 of 6** in the FirstFractal engineering series. With the pure-RL training loop established in [Part 4](/posts/firstfractal-04-rl-training-pipeline-and-stability), we now trace the empirical progression from our first `442k`-step Eye of Cthulhu checkpoint to complete `26/26`-gate mastery across all six Pre-Hardmode bosses.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)

Train RL long enough and you stop trusting pretty reward curves. A policy can climb smoothly for hours while quietly overfitting arena quirks—then face-plant the instant you drop it into an unseen vanilla world.

From day one, we locked FirstFractal to three empirical rules: pass **Gate-0 purity** first (a random policy riding full `FractalReflex` must win `< 5%` on every boss), train pure on-policy RL against real `tModLoaderServer 1.4.4.9` processes (`mock_sim_used = False`, zero human demos), and sign off each stage in a single blind sweep over pairwise-disjoint Holdout seeds.

Clearing all of Pre-Hardmode took three deliberate jumps—from ten workers on one nocturnal boss to `64` headless servers accumulating `185.28M` pure-RL steps across six radically different fights.

<figure>
  <img src="/diagrams/en/05-prehardmode-mastery-results.svg" alt="FirstFractal Phase 1 to Stage 3 Pre-Hardmode milestone progression and Holdout-170 per-boss win rates" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: Empirical climb from Stage 1 Eye of Cthulhu (442k steps) to Stage 3 6-boss mastery (185.28M steps, left), alongside unseen Holdout-170 per-boss win rates and release-gate bars for AB_50_50 (right).</figcaption>
</figure>

## Stage 1 → Stage 2: Proving the Pure-Vanilla Loop

### Stage 1: Eye of Cthulhu (`442,370` Steps)

Our first milestone (`2026-11-18`) asked one sharp question: with zero demos and zero surrogate physics, could an end-to-end neural policy beat a single vanilla Terraria boss on unseen seeds? Running `FractalNetV2` on `10` headless `tModLoaderServer` workers on one Colab L4 GPU, it converged in **`442,370` steps**.

On unseen **Holdout-50**, Stage 1 won **`45/50 (90.0%)`**—`92.0%` on Corruption and `88.0%` on Crimson, averaging `77.76 s` per kill with `74.39%` player HP left and `63` total grapples across the sweep. Gate-0 verified **`0/24 (0.0%)`** for the random baseline. Stage 1 proved pure-vanilla RL could fight, while immediately showing that `FractalNetV2`'s flat entity features wouldn't scale to coiled worms or multi-difficulty mobility.

### Stage 2: Evil Bosses & Retention (`22.03M` Steps)

Stage 2 (`2026-11-24`) made a clean-sheet jump to **`Schema v2.0.0` (`FRC2`)** and **`FractalNetV3`** (`2,904,948` params), adding pairwise geometric entity biases (`worm_adj`, `same_chain`, `ray_collinear`, `local_cluster`) and a decoupled 3-way `dash_dir` head masked to `0` on Classic and Stage-1 EoC. Training for **`22.03M` steps** at **`495.7 SPS`**, one policy tackled **Eater of Worlds (`EoW`)** and **Brain of Cthulhu (`BoC`)** while retaining **Eye of Cthulhu (`EoC`)**.

Stage 2 cleared **`11/14` release gates**:

- **Evil-60 Holdout**: **`54/60 (90.0%)`** overall—**`BoC` hit `100.0%`** (including `100.0%` Master), **`EoW` reached `80.0%`** (`72.73%` Expert, `50.0%` Master); Classic `97.5%`, Rough Natural `80.0%`, Master `75.0%`, with strictly `0` illegal Classic dashes beside `1,966` legitimate Shield of Cthulhu dashes on Expert and Master.
- **`EoC` Retention-20**: **`19/20 (95.0%)`** (`0` dashes), plus `91.7%` live `ONNX12` parity.

Missing three gates pointed straight to the bottleneck: `495.7 SPS` was simply too slow to saturate Master Mode worm fights. Expanding to all six Pre-Hardmode bosses required rebuilding the cluster for serious throughput.

| Milestone | Backbone & Schema | Cluster & Steps | Throughput | Primary Holdout Result | Release Gates |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Stage 1 (`EoC`)** | `FractalNetV2` (`v1`) | `10` workers (L4), `442,370` | — | `45/50 (90.0%)` EoC | Gate-0 `0/24` |
| **Stage 2 (`Evil + EoC`)** | `FractalNetV3` (`FRC2`) | Colab `G4`, `22.03M` | `495.7 SPS` | `54/60 (90.0%)` Evil, `19/20 (95.0%)` EoC | `11/14` PASS |
| **Stage 3 (`6-Boss Pre-HM`)** | `FractalNetV3` (`FRC2`) | `64` `[32+32]` (G4), `185.28M` | `2,012.8 E2E SPS` | `88/90 (97.78%)` S3, `160/170 (94.12%)` All-6 | **`26/26` PASS** |

## Stage 3: Complete 6-Boss Pre-Hardmode Mastery (`185.28M` Steps)

Stage 3 (`2026-11-28`) doubled the roster to cover all six Pre-Hardmode bosses—adding **Queen Bee (`222`)**, **Skeletron (`35`)**, and **Wall of Flesh (`113`)** while keeping full retention pressure on `EoW`, `BoC`, and `EoC`. The three newcomers feel like three different games: tight subterranean hive dodges against Queen Bee's horizontal charges, nighttime dungeon duels against Skeletron's sweeping arms and spinning skull, and an Underworld Hellbridge sprint managing Wall of Flesh's advancing lasers and Hungry tentacles.

Deploying our **`64`-worker `[32+32]` double-buffered cluster** on strict Colab `G4` (`NVIDIA RTX PRO 6000 Blackwell`) lifted sustained throughput over `4×` to **`2,012.8 E2E SPS`** (`4,025.6` engine TPS), accumulating **`185,283,139` (`185.28M`)** pure-RL steps (`bc_weight == 0.0`, `0` teacher calls). All `68/68` Pre-Hardmode gear, potion, and projectile constants were reflection-verified against `tModLoader.dll` (`mismatches = 0`), using strictly vanilla `Player.QuickBuff()`.

On the single blind **Holdout-170** sweep (`90` Stage-3 + `60` Evil + `20` EoC), champion **`AB_50_50`** passed **all `26 / 26` release gates (`all_gates_passed = True`)**:

| Boss / Suite | Overall | Classic | Expert | Master | Release Gate |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Queen Bee (`30`)** | **`30/30 (100.00%)`** | `100.0%` (`15/15`) | `100.0%` (`11/11`) | `100.0%` (`4/4`) | 4/4 PASS |
| **Skeletron (`30`)** | **`29/30 (96.67%)`** | `100.0%` (`15/15`) | `100.0%` (`11/11`) | `75.0%` (`3/4`) | 4/4 PASS |
| **Wall of Flesh (`30`)** | **`29/30 (96.67%)`** | `100.0%` (`15/15`) | `100.0%` (`11/11`) | `75.0%` (`3/4`) | 4/4 PASS |
| **Stage-3 Combined (`90`)** | **`88/90 (97.78%)`** | **`100.0%` (`45/45`)** | **`100.0%` (`33/33`)** | **`83.33%` (`10/12`)** | PASS (`>=88%`) |
| **Eater of Worlds (`30`)** | **`25/30 (83.33%)`** | `100.0%` (`15/15`) | `63.64%` (`7/11`) | `75.0%` (`3/4`) | PASS (`>=80%`) |
| **Brain of Cthulhu (`30`)** | **`29/30 (96.67%)`** | `100.0%` (`15/15`) | `90.91%` (`10/11`) | `100.0%` (`4/4`) | PASS (`>=93%`) |
| **Eye of Cthulhu (`20`)** | **`18/20 (90.00%)`** | `90.0%` (`9/10`) | `85.71%` (`6/7`) | `100.0%` (`3/3`) | PASS (`>=90%`) |
| **All 6-Boss Combined (`170`)** | **`160/170 (94.12%)`** | **`98.82%` (`84/85`)** | **`90.32%` (`56/62`)** | **`86.96%` (`20/23`)** | **`26/26` PASS** |

The agent also cleared **`14/15 (93.33%)`** on unflattened **Rough Natural** arenas and recorded **`0 / 0` illegal dashes** on Classic and Stage-1 EoC.

Two details jump out from the scorecard. On the three new Stage-3 encounters, the policy went undefeated on Classic and Expert—**`45/45 (100.0%)`** and **`33/33 (100.0%)`**, with `Queen Bee` sweeping `30/30` straight through Master Mode. Meanwhile, **Expert Eater of Worlds (`63.64%`, `7/11`)** stayed the nastiest single cell in Pre-Hardmode: when split worm chains unleash Vile Spit inside jagged Corruption chasms, one mistimed dash drops you straight into overlapping segments. Even so, overall `EoW` rose to `83.33%` (`100.0%` Classic, `75.0%` Master), cleanly passing its `>= 80%` retention gate.

## Same-Basin SWA (`AB_50_50`): Breaking the Multi-Boss Seesaw

Late multi-boss PPO runs love a frustrating seesaw: step `160M` picks up a Master Skeletron seed while dropping Expert Eater of Worlds; ten million steps later it flips right back. Stochastic Weight Averaging (SWA) cancels that variance—**if** every source checkpoint lives inside the same optimization basin. Average across distant basins and GRU hidden geometry turns to noise; average inside a tight relative $L_2$ radius and worst-boss floors rise together.

Champion **`AB_50_50`** (`11,635,648 B` `.safetensors`, embedded `swa_sources` provenance) averages three late peaks in FP32 strictly inside `rel_L2 <= 0.018` (`50%` from Phase-12 peaks `p12_160` and `p12_166`, `50%` from Phase-13 peak `p13_173`):

$$
\theta_{\text{AB\_50\_50}} = 0.25\,\theta_{\text{p12\_160}} + 0.25\,\theta_{\text{p12\_166}} + 0.50\,\theta_{\text{p13\_173}}, \qquad
\max_{i,j} \frac{\|\theta_i - \theta_j\|_2}{\|\theta_j\|_2} \le 0.018
$$

All candidate comparison ran strictly on disjoint validation seeds; Holdout-170 stayed sealed until the single release audit.

```mermaid
flowchart LR
  G0["Gate-0 Purity: 0/270 (0.00%)"] --> Val["Disjoint Val + Same-Basin SWA"]
  Val --> Champ["Champion AB_50_50 (Zero Peeking)"]
  Champ --> Holdout["Single-Shot Holdout-170: 160/170 (26/26)"]
  Champ --> ONNX["Opset-18 ONNX Export (0.9056 ms Local)"]
  ONNX --> Local["Live Windows Check: ONNX 15/18 vs PT 14/18"]
```

## Gate-0 Purity, Sub-Millisecond ONNX & Live Verification

> [!IMPORTANT] Gate-0 Proof: RL Earned Every Win
> Across the live `270`-seed Stage-3 Gate-0 sweep (`45` seeds × `6` bosses) at **`4,020.1 SPS`**, a random policy with full `FractalReflex` won **`0 / 270 (0.00%)`**—zero victories on any boss. Every one of those `160/170` Holdout wins belonged purely to `FractalNetV3`.

To prove desktop deployability, we exported `AB_50_50` to an **actor-only Opset-18 ONNX graph** stripped of all privileged inputs, critic layers, and auxiliary heads (`0` privileged nodes audited statically, **`5.722e-06`** max abs diff vs. PyTorch):

| Verification Check | Measured Result | Release Gate / Spec |
| :--- | :--- | :--- |
| **Gate-0 Purity (`SANITY_270`)** | **`0/270 (0.00%)`** @ **`4,020.1 SPS`** | `< 5%` every boss |
| **Sustained RL Throughput** | **`2,012.8 E2E SPS`** (`4,025.6` TPS) | `>= 400 E2E SPS` |
| **Colab G4 CPU ONNX Latency** | **`0.7508 ms`** median | `< 1.5 ms` |
| **Local Windows CPU ONNX Latency** | **`0.9056 ms`** median (`p95 = 1.0847 ms`) | `< 1.5 ms` |
| **ONNX Numerical Parity** | **`5.722e-06`** max abs diff (`0` priv leak) | `< 1e-4` |
| **Colab Live `ONNX_PARITY_18`** | `ONNX 15/18 (83.33%)` vs `PT 17/18 (94.44%)` | `|diff| <= 0.15` |
| **Local Windows Live `18`-Seed Check** | **`ONNX 15/18 (83.33%)` vs `PT 14/18 (77.78%)`** | `|diff| = 0.0556` |
| **Automated Test Suites** | **`23/23`** `.NET 11` xUnit, **`147/147`** `pytest` | `100%` pass |

Running a `2.90M`-parameter recurrent spatial-entity policy on a quiescent local Windows CPU in **`0.9056 ms`** leaves `> 32 ms` of headroom inside every `33.3 ms` `30 Hz` frame—and on live local `tModLoaderServer 1.4.4.9` seeds, the ONNX actor actually edged past eager PyTorch `15/18` (`83.33%`) to `14/18` (`77.78%`).

Killing the Wall of Flesh unlocks Hardmode—and immediately breaks almost every simplification that worked in Pre-Hardmode. In [Part 6](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress), we confront Stage-4's Mechanical Bosses, unpack six brutal `tModLoader 1.4.4.9` Sim2Real bug autopsies, analyze why `FractalNetV3` stopped at `17/30` gates, and share the live training snapshot of clean-sheet `Schema v3.0.0` `FractalNetV4`.

## Series Navigation

- **Previous**: [Part 4: Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
- **Next**: [Part 6: Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. **FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery** *(Current)*
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
