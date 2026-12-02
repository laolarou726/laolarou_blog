---
title: 'FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads'
description: 'Why our 2.90M FractalNetV3 hit a wall at nine bosses, and the four clean ideas behind FractalNetV4 — smarter relational attention, 12 sparse experts, combat-causal action heads, and faster CPU ONNX inference.'
pubDate: 2026-11-27
tags: ['FirstFractal', 'Reinforcement Learning', 'PyTorch', 'MoE', 'ONNX']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> **Part 3 of 6** in the FirstFractal series. After our pure-vanilla contracts ([Part 1](/posts/firstfractal-01-design-philosophy-and-architecture)) and 64-worker headless cluster ([Part 2](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)), we turn to the neural policy itself — why **FractalNetV3** hit a ceiling at nine bosses, and how **FractalNetV4** broke through it.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)

Coming out of Pre-Hardmode, we felt pretty great about **FractalNetV3** (2.90M parameters). Trained from scratch on `FRC2`, it beat all six Pre-Hardmode bosses at 94.12% on unseen seeds (160/170, passing all 26/26 release gates). So when Stage 4 arrived — adding Hardmode's Mechanical Trio (**The Twins**, **The Destroyer**, and **Skeletron Prime**) alongside all six earlier bosses — our natural instinct was to keep training V3.

Then the 168.01-million-step report landed like a bucket of cold water. V3 stalled at **17/30 gates**, topped out at 80.00% on Stage-4 holdout, and scored a flat **0.0%** against Master Skeletron Prime. Worse, bosses it had already mastered began slipping backward: Eater of Worlds fell to 73.33%, Eye of Cthulhu to 75.00%, and Brain of Cthulhu to 90.00%.

More GPU hours were not going to save it. The network itself had hit a wall.

## Why FractalNetV3 Hit a Wall at Nine Bosses

Watching the 9-boss failure replays made the bottlenecks painfully clear:

- **A gradient tug-of-war inside one dense trunk.** Grounded Pre-Hardmode grappling (Eater of Worlds, Wall of Flesh) builds completely different muscle memory than wing-kiting Hardmode Mechanical bosses across an open sky. Pushing all nine fights through one shared dense trunk meant Hardmode updates quietly overwrote Pre-Hardmode reflexes.
- **Blind spots in the wire and the eyes.** Under `FRC2`, V3 lacked distinct Mech entity tokens, attack telegraphs, wing/mana telemetry, and explicit boss or difficulty tags. Meanwhile, its 4-layer entity transformer only understood four basic geometric clues and six pooling queries — fine for Pre-Hardmode, cramped the moment 120+ Destroyer segments, Probes, and lasers lit up the screen.
- **Tight memory headroom.** Across 540-second Hardmode nights with multi-phase bosses, V3's 384-wide GRU and lighter training critic struggled to keep long-horizon fight state steady.

## Meet FractalNetV4: Four Ideas That Changed Everything

Rather than bolting patches onto V3, we redesigned **FractalNetV4** from a clean sheet alongside `FRC3`. Total size comes out to **3,869,468** trainable parameters — **3,379,321** inside the deployed actor, plus 370,947 for a train-only privileged critic and 119,200 for a 32-target auxiliary head. Figure 1 lays out the whole blueprint cleanly so we can focus on the ideas behind it:

<figure>
  <img src="/diagrams/en/03a-fractalnet-v4-architecture.svg" alt="FractalNetV4 complete neural network architecture, parameter budget, and ONNX actor export boundary" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: Complete FractalNetV4 dataflow, submodule parameter breakdown (3.87M total), and the strict ONNX actor export boundary (3.38M).</figcaption>
</figure>

Two small wiring touches in Figure 1 punch well above their weight: splitting solid walls from wooden platforms lets each entity sample local terrain while handing a tight 16×16 crop straight to the grapple head, and feeding all four encoders directly into a wider **512-wide GRU** (704 to 512) expands fight memory without wasting compute on an extra bottleneck.

Beyond that plumbing, V4 boils down to four intuitive bets.

### 1. Narrower Attention, Smarter Relational Clues

Counterintuitively, we made V4's entity transformer *narrower* than V3 — trimming it from 4 layers (width 128) down to **3 layers (width 96, 4 heads)** — and spent those saved FLOPs on **10 pooling queries** and **8 relational clues** between every pair of entities.

Alongside V3's worm and cluster cues, V4 explicitly sees four Hardmode patterns: incoming projectile corridors aimed at the player, linked multi-core boss pairs (Retinazer ↔ Spazmatism, Prime's head ↔ limbs), cross-fire pincer angles from opposite sides, and same-type swarms like Probes or lasers. Giving attention the right combat geometry beats brute-force layer count every time.

### 2. Twelve Sparse Experts So Bosses Stop Fighting Over Weights

To end the 9-boss tug-of-war without blowing desktop CPU latency, we replaced V3's dense trunk with a **Top-2 Sparse Mixture of Experts**: **12 compact experts** (hidden width 96) behind a tiny router reading recurrent memory, boss context, and player state (left side of Figure 2).

<figure>
  <img src="/diagrams/en/03b-moe-routing-and-causal-heads.svg" alt="Top-2 sparse MoE routing across 12 experts and 4-stage combat-causal autoregressive action heads" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 2: Top-2 sparse routing across 12 experts with dual CPU/GPU execution paths (left), and the 4-stage combat-causal action cascade (right).</figcaption>
</figure>

On every step, only **two** of the twelve experts wake up. On CPU and ONNX, the model literally runs *only* those two chosen experts; during GPU training, it uses a bit-equivalent batched path with zero host-sync stalls.

Because RL routers love collapsing onto two favorite experts within a few hundred updates, we added a lightweight load-balancing penalty (weight 0.01). In our live scratch run at Update 1,899 (31.10M steps), routing entropy sat right at the theoretical ceiling (2.4849 out of ln 12 = 2.4849), with **all 12 experts evenly balanced between 8.27% and 8.38%** — zero collapse.

### 3. Picking Actions in Natural Combat Order

Real players do not flip independent coins for weapon, target, dodging, and cursor position. You pick *which weapon fires* and *which target you are tracking* first; that immediately shapes where you dash, which platform you grapple, and whether manual free-aim even applies. As the right side of Figure 2 shows, V4 chains its heads in that exact order:

$$
\pi(a_t \mid h_t) = \underbrace{\pi_{\text{weapon}}(a_{\text{trig}} \mid z_t)}_{\text{1. Weapon}} \cdot \underbrace{\pi_{\text{target}}(a_{\text{ptr}} \mid z_t, a_{\text{trig}})}_{\text{2. Target}} \cdot \underbrace{\pi_{\text{move}}(a_{\text{mob}} \mid z_t, c_{\text{ptr}})}_{\text{3. Movement \& Grapple}} \cdot \underbrace{\pi_{\text{aim}}(a_{\text{aim}} \mid c_{\text{ptr}})^{\mathbb{I}[\text{free-aim}]}}_{\text{4. Fine Aim}}
$$

Two practical details make this shine: splitting "lock onto an entity" from "free-aim" with a binary gate stops 123 Destroyer parts from drowning out free-aim probability, and feeding the player's local terrain crop into an 8-direction grapple head stops hooks from firing blindly into empty sky.

### 4. Bigger Brain, Somehow Faster on CPU

Here is the twist that genuinely delighted us: *how does a 3.87M-parameter network with twelve experts run faster on a regular CPU than a 2.90M dense network?*

Our **ONNX** export strips out every train-only privileged, critic, and auxiliary node — leaving a clean **3.38M** actor matching PyTorch within 1.43e-06 — and dynamically slices down to only active entities on screen. Combine that with narrower 3-layer attention and Top-2 sparse experts, and V4 actually does *less* work per step than V3, clearing our 1.5 ms budget easily:

| Model & Runtime | Colab G4 vCPU (Median) | Local Host CPU (Median) | Max Diff vs. PyTorch |
| :--- | ---: | ---: | ---: |
| **FractalNetV4 ONNX** | **0.5993 ms** *(p95 0.6073 ms)* | **1.058 ms** | 1.43e-06 |
| FractalNetV4 PyTorch CPU | 1.409 ms *(p95 1.4277 ms)* | 2.432 ms | — |
| FractalNetV3 ONNX *(v2.0.0)* | 0.7468 ms | 1.392 ms | 2.289e-05 |

> [!IMPORTANT] More Capacity, Less Wait
> Growing from 2.90M to **3.87M** parameters (3.38M exported actor) actually dropped ONNX CPU latency from 1.392 ms to **1.058 ms** locally — and down to **0.5993 ms** on Colab G4 vCPU.

Architecture alone never guarantees a 9-boss RL run stays stable. In [Part 4](/posts/firstfractal-04-rl-training-pipeline-and-stability), we walk through the training recipe holding FractalNetV4 steady across 81 curriculum buckets: decoupled Group-PPO, symlog GAE, adaptive per-head entropy, and crash-safe Google Drive checkpoints.

## Series Navigation

- **Previous**: [Part 2: Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
- **Next**: [Part 4: Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. **FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads** *(Current)*
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
