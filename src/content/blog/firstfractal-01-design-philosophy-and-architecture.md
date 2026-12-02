---
title: 'FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture'
description: 'Why we refused to build a fake Terraria clone, how a random-policy sanity check keeps our AI honest, and how five timescale-separated layers run straight inside unmodified tModLoader.'
pubDate: 2026-11-25
tags: ['FirstFractal', 'Reinforcement Learning', 'Terraria', 'Systems Architecture', 'Sim2Real']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> **Part 1 of 6** in the FirstFractal series — building an autonomous AI to beat full **Terraria** (fresh spawn to Moon Lord, any seed or difficulty) inside pure-vanilla tModLoader 1.4.4.9. Next up: [Part 2: Bridge & Reflex](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real) and [Part 3: FractalNetV4](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4).
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-01-design-philosophy-and-architecture)

If you have ever played Terraria, you know it has a bit of a split personality. One minute you are calmly mining ore, laying down wooden platforms, and deciding which potions to brew before sunset. The next minute night falls, The Twins drop out of the sky firing lasers and cursed flames, and two frames of sloppy dodging erase an hour of prep.

Most game AI projects duck that tension by throwing one giant model at everything, or by writing a simplified Python clone that falls apart the moment it meets real game physics. With **FirstFractal**, we took the slower, cleaner road: five isolated layers running at different timescales, plugged straight into unmodified **tModLoader 1.4.4.9**.

## Why We Refused to Build a Terraria Clone

Almost every RL engineer asks the same question on day one: *why not write a fast C++ or Python clone of Terraria, train at a hundred thousand steps per second, and port the policy later?*

Honestly, it sounds great until you remember what actually decides a Terraria fight. The weird little quirks you would inevitably drop from a clone *are* the game: an 82-segment worm sharing one health pool, how Hardmode wings lift and stall, dropping cleanly through wooden platforms versus bonking solid stone, potion cooldown timers, and exact biome counts (300 evil tiles, 140 jungle, 125 hallow, 250 dungeon). Skip half of those and RL will gladly spend ten million steps mastering physics bugs that never exist in the real engine.

So we made a stubborn pact early on: zero fake simulators, ever. Every training step and every evaluation runs inside genuine **tModLoader 1.4.4.9** — real boss AI, real hitboxes, progression-legal gear, and vanilla `QuickBuff()`, `QuickHeal()`, and `QuickMana()`.

> [!IMPORTANT] Three Ground Rules That Keep Us Honest
> 1. **Real engine only**: No Python mocks, simplified physics twins, or approximate projectile simulators anywhere.
> 2. **Zero game hacks**: No teleporting, no godmode, no sneaking buffs onto the player without consuming real potions, and no modded gear or auto-swing overrides.
> 3. **Gate-0 sanity check**: Before a single RL gradient step runs, a purely random policy with our reflex layer turned on must win **under 5%** on every boss across held-out seeds.

That third rule — **Gate-0** — turned out to be the real lifesaver. Put a deterministic helper layer under a neural network and there is always a sneaky temptation to slip "just one small rule" into C# when a boss annoys you. Do that ten times and your script is quietly beating the game while RL sits along for the ride.

Gate-0 makes that drift impossible to hide. Before Pre-Hardmode training started, our random baseline won **0 out of 270** fights (0.00%) at 4,020.1 steps/sec. Across our live 9-boss Stage-4 suite, it won **1 out of 405** (0.25%) at 4,139.5 steps/sec — one lucky Eater of Worlds kill, and zero on every other boss. Everything above that floor has to be learned by RL from scratch.

## Splitting the Brain by Timescale

Asking one network to plan crafting trees while tracking 120 entities at 60 Hz is like asking an air-traffic controller to grab the flight stick mid-turbulence. Slow strategy and twitch reflexes belong in separate rooms.

We split FirstFractal into five clean modules, passing intent strictly downward:

<figure>
  <img src="/diagrams/en/01-fractal-hierarchy-and-frc3.svg" alt="FirstFractal five-module control hierarchy and FRC2-to-FRC3 wire layout" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: Our five-layer control stack arranged by timescale (top), alongside the FRC2-to-FRC3 wire upgrade (bottom).</figcaption>
</figure>

Figure 1 carries the full blueprint; in plain terms, here is how a play session flows down the stack:

- **FractalRoot** (0.1–1 Hz) handles slow strategy — farming materials, repairing an arena, or bailing out of a bad fight. Online, it can call Google's Gemini Interactions API (using gemini-4-argon for strategic replanning and wipe post-mortems, gemini-3.8-flash for quick interrupts, and gemini-4-carbon for offline curriculum reviews). Even better, deployment needs no internet at all: by default it runs completely offline with zero API keys through a fast deterministic tech tree in under 0.2 ms.
- **FractalNodes** (30 Hz) is the tactical RL brain, acting on every second game tick. Our PyTorch specialists train on Google Colab GPUs and export cleanly to ONNX for snappy local play.
- **FractalReflex** (60 Hz) gives the policy reliable hands in under 50 µs per tick with zero garbage collection (mirrored 1:1 between C# and Python), handling lead aiming, directional grappling, and vanilla potion upkeep without making tactical calls.
- **FractalBridge** (60 Hz lockstep) is the systems glue bridging modern .NET on the host with tModLoader's .NET 8 runtime over shared memory and local TCP, driving 64 headless servers at over 4,100 steps/sec.
- **FractalShared** handles the unglamorous data plumbing underneath — storing trajectories and checkpoints strictly in safetensors and parquet, with zero fragile pickle files.

## Keeping C# and Python Aligned — and Upgrading `FRC2` to `FRC3`

In a cross-language RL stack, the nastiest bugs never crash. Shift one column in C# or offset one action bit in Python, and everything keeps running smoothly while your agent quietly goes half-blind for ten million steps.

To prevent that, four small JSON schemas act as our single source of truth, automatically verified across C# and Python before any training run starts. On the control side, we kept things close to human play: at 30 Hz, the policy picks from **156 discrete choices** (movement, jumping or wings, dashing, grappling, item use, hotbar slots, and either locking onto one of 128 visible entities or switching to free-aim) alongside smooth 2D aim and grapple directions.

Our original wire format, `FRC2`, carried us all the way to sweeping all six Pre-Hardmode bosses (26/26 release gates). Once Hardmode's Mechanical Trio (**The Twins**, **The Destroyer**, and **Skeletron Prime**) joined the same policy, four gaps jumped straight out: our 64-entry entity vocabulary ran out of distinct Mech IDs, entities lacked attack telegraphs and threat radii, player state had no room for Hardmode wing stamina and mana sickness, and the network had to guess which boss, difficulty, and world evil it faced.

Rather than stuffing hacks into leftover padding, we took one clean breaking bump to **`FRC3`**. As Figure 1 shows, it adds just 1,224 bytes per frame (37,888 B to 39,112 B, easily inside our 64 KiB budget), expands the entity vocabulary to 96 with slots already reserved through Moon Lord, and adds explicit tags for boss identity, mobility tier, difficulty, and world evil.

> [!TIP] Fair Play Starts at the Wire
> Train-only privileged telemetry sits cleanly at the tail of every `FRC3` frame, and every exported ONNX graph is audited for zero privileged inputs. The critic gets rich training supervision; deployed policies only ever see what a fair player sees.

Next, in [Part 2](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real), we dive into the systems engineering behind running 64 unmodified tModLoader servers at over 4,100 steps/sec with zero garbage collection pauses.

## Series Navigation

- **Previous**: *Start of series*
- **Next**: [Part 2: Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)

1. **FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture** *(Current)*
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
