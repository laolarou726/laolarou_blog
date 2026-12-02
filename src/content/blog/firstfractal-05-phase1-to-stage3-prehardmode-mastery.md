---
title: 'FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery'
description: 'How pure-vanilla RL climbed from a 442k-step Eye of Cthulhu breakthrough to 26/26 release gates and 94.12% across all six Pre-Hardmode bosses—running in under a millisecond on a normal Windows CPU.'
pubDate: 2026-11-30
tags: ['FirstFractal', 'Reinforcement Learning', 'Terraria', 'Benchmarks', 'SWA']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> This is **Part 5 of 6** in the FirstFractal series. After opening up our RL training loop in [Part 4](/posts/firstfractal-04-rl-training-pipeline-and-stability), here is how the agent actually performed—from our first 442k-step Eye of Cthulhu win to clearing all six Pre-Hardmode bosses.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)

Train RL long enough and you stop trusting smooth reward curves. A policy can climb gracefully for hours and then face-plant the second you drop it into an unseen Terraria world.

So from day one we stuck to three simple honesty rules: pass **Gate-0 purity** first (a random policy with full reflex assistance must win under 5% on every boss), train pure RL on live headless tModLoader 1.4.4.9 servers with zero demos or fake physics, and grade every stage once on sealed Holdout seeds.

Conquering Pre-Hardmode took three big jumps—from ten humble workers fighting one giant eyeball to 64 live servers and 185M pure-RL steps.

<figure>
  <img src="/diagrams/en/05-prehardmode-mastery-results.svg" alt="FirstFractal Phase 1 to Stage 3 Pre-Hardmode milestone progression and Holdout-170 per-boss win rates" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: Our climb from a 442k-step Eye of Cthulhu win to 26/26 gates across all six Pre-Hardmode bosses, plus the unseen Holdout-170 breakdown.</figcaption>
</figure>

## Stage 1: That First Eye of Cthulhu Breakthrough

Our first milestone on November 18, 2026 asked one nervous question: with zero demos and zero mock physics, could pure RL beat even *one* real Terraria boss on unseen seeds?

We spun up just **10 workers** on a single Colab L4 GPU with our early FractalNetV2 backbone and watched. The first couple hundred thousand steps were rough—mostly frantic jumping and getting rammed in the dark. Then around **442,370 steps**, it clicked. The agent began kiting dashes cleanly, spacing out its jumps, and finishing the fight reliably.

On 50 unseen Holdout seeds, Stage 1 won **45/50 (90.0%)**—92.0% on Corruption, 88.0% on Crimson, averaging 77.8 seconds per kill with 74.4% HP left—while the random Gate-0 baseline went **0/24 (0.0%)**. Watching pure RL drop a real Terraria boss live for the first time felt awesome.

## Stage 2: Evil Bosses Forced the V3 Rewrite

Eye of Cthulhu is polite compared to what comes next. Adding **Eater of Worlds** and **Brain of Cthulhu** while trying not to forget Eye of Cthulhu immediately broke our flat features. Coiled multi-segment worms in jagged Corruption chasms demand real spatial reasoning, and Expert/Master fights demand crisp Shield of Cthulhu dashes.

So Stage 2 meant rebuilding from scratch into **FractalNetV3** (2.90M parameters), adding pairwise geometric entity attention and a dedicated dash head strictly masked off on Classic and Stage-1 Eye of Cthulhu.

After **22.03M steps** at around **496 steps per second**, one policy cleared **11/14 release gates**: **90.0% (54/60)** on the Evil bosses—**Brain of Cthulhu swept 100%** straight through Master Mode while **Eater of Worlds reached 80.0%**—plus **95.0% (19/20)** retention on **Eye of Cthulhu**, with zero illegal Classic dashes. Missing those last three gates showed us the real bottleneck: under 500 steps per second was simply too slow to grind through Master Mode worm fights.

## Stage 3: 185M Steps and All Six Pre-Hardmode Bosses

Adding **Queen Bee**, **Skeletron**, and **Wall of Flesh** felt like tossing three completely different games into one room: tight subterranean hive dodges, nighttime dungeon footwork around sweeping arms, and a frantic Hellbridge sprint away from lasers and Hungry tentacles—all while keeping the first three bosses sharp.

Deploying our **64-worker double-buffered cluster** on a Colab G4 GPU boosted throughput over 4× to **2,012.8 end-to-end steps per second**, letting us log **185.28M pure-RL steps** (185,283,139) with zero teacher calls and all 68 Pre-Hardmode item constants verified directly against tModLoader.

Before trusting a single kill, we ran a 270-seed Gate-0 sweep at **4,020.1 steps per second**:

> [!IMPORTANT] Gate-0 Proof: RL Earned Every Win
> Across 270 live seeds (45 per boss), a random policy riding full FractalReflex won **0/270 (0.00%)**. Every single victory below belonged purely to the neural network.

Then we opened **Holdout-170** for one blind pass. Our blended champion `AB_50_50` cleared **all 26/26 release gates**, winning **160/170 (94.12%)** across all six Pre-Hardmode bosses—including **97.78% (88/90)** on the Stage-3 trio, **93.33% (14/15)** on rough natural terrain, and zero illegal dashes:

| Boss / Suite | Overall | Classic | Expert | Master |
| :--- | :--- | :---: | :---: | :---: |
| **Queen Bee (30)** | **30/30 (100.00%)** | 100.0% | 100.0% | 100.0% |
| **Skeletron (30)** | **29/30 (96.67%)** | 100.0% | 100.0% | 75.0% |
| **Wall of Flesh (30)** | **29/30 (96.67%)** | 100.0% | 100.0% | 75.0% |
| **Stage-3 Trio (90)** | **88/90 (97.78%)** | **100.0%** | **100.0%** | **83.33%** |
| **Eater of Worlds (30)** | **25/30 (83.33%)** | 100.0% | 63.64% | 75.0% |
| **Brain of Cthulhu (30)** | **29/30 (96.67%)** | 100.0% | 90.91% | 100.0% |
| **Eye of Cthulhu (20)** | **18/20 (90.00%)** | 90.0% | 85.71% | 100.0% |
| **All 6 Bosses (170)** | **160/170 (94.12%)** | **98.82%** | **90.32%** | **86.96%** |

Watching the replays was even better than reading the scorecard. Across the three new Stage-3 bosses, the policy went undefeated on Classic and Expert (45/45 and 33/33), and **Queen Bee swept 30/30 (100%)** right through Master Mode—hopping cleanly over her horizontal charges inside cramped hives. Meanwhile, **Expert Eater of Worlds (63.64%)** stayed our toughest single matchup: when split segments fill a jagged chasm with Vile Spit, one late dash drops you straight into the coil. Even there, overall Eater of Worlds rose to 83.33% (100% Classic, 75% Master) and comfortably cleared its retention bar.

## Breaking the Multi-Boss Seesaw With Same-Basin SWA

Late multi-boss RL runs always hit a frustrating seesaw: step 160M nails a stubborn Master Skeletron seed while slipping on Expert Eater of Worlds; ten million steps later it flips right back.

That's where `AB_50_50` earned its crown. Rather than swallowing one checkpoint's trade-off, we averaged three late peaks in FP32—two Phase-12 peaks at 25% each plus a Phase-13 peak at 50%—strictly inside the **same loss basin** (within 1.8% relative weight distance). Blend across distant basins and a recurrent GRU turns to mush; blend inside one tight basin and the jitter cancels out, lifting every weak boss together. All selection stayed strictly on validation seeds before Holdout-170 was ever unsealed.

## Under a Millisecond on a Normal Windows PC

Benchmarks are only half the fun if the model needs a data-center GPU to play. Stripping out the training-only critic and exporting `AB_50_50` to pure actor **ONNX** (matching PyTorch within 5.722e-06 with zero privileged leaks) ran in **0.91 ms** (0.9056 ms median, 1.08 ms p95) on a regular local Windows CPU—and **0.75 ms** on Colab CPU. Inside a 33.3 ms frame at 30 Hz, that leaves over 32 ms of spare room.

On a live 18-seed spot-check against a local Windows tModLoader 1.4.4.9 server (alongside 23/23 .NET and 147/147 Python tests passing), the exported ONNX actor actually edged past eager PyTorch **15/18 (83.33%) to 14/18 (77.78%)**.

Beating Wall of Flesh felt like reaching the summit—until Hardmode kicked in and revealed it was just base camp. In [Part 6](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress), we take on the Mechanical Bosses, share our wildest real Terraria debugging stories, unpack why V3 stalled at 17/30 gates, and check in live on FractalNetV4.

## Series Navigation

- **Previous**: [Part 4: Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
- **Next**: [Part 6: Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. **FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery** *(Current)*
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
