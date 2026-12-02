---
title: 'FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real'
description: 'How we turned 64 unmodified headless tModLoader servers into a 4,100+ SPS double-buffered RL pipeline with zero per-tick garbage collection, plus a tiny 60 Hz reflex layer that never plays the game for the agent.'
pubDate: 2026-11-26
tags: ['FirstFractal', 'Reinforcement Learning', 'Sim2Real', '.NET', 'tModLoader']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> **Part 2 of 6** in the FirstFractal series. In [Part 1](/posts/firstfractal-01-design-philosophy-and-architecture), we laid out our zero-surrogate rule and the `FRC3` wire upgrade. Now we pop the hood on **FractalBridge** and **FractalReflex** — turning unmodified tModLoader 1.4.4.9 into a 64-worker RL engine running over 100× faster than real time.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)

Play Terraria on a desktop and a 60 FPS client feels effortless. Try training a multi-boss RL agent from scratch inside that same engine, though, and the clock turns brutal fast: our Pre-Hardmode mastery run took **185.28 million** steps, which would take months at human speed.

Since we refused to build a fake Terraria clone, we had to coax over 100× real-time speed out of genuine **tModLoader 1.4.4.9** without touching a single rule of gameplay physics. That boiled down to three fun systems puzzles: crossing a .NET runtime split with zero serialization drag, running 64 headless servers with zero per-tick garbage collection, and giving the agent crisp 60 Hz hands without letting C# win fights for it.

## Bridging .NET & Turning 64 Servers Into a Double-Buffered Pipeline

First, a small runtime quirk: tModLoader 1.4.4.9 loads mods inside an embedded .NET 8 runtime, while our host tooling runs on .NET 11. Rather than fighting it, we split **FractalBridge** cleanly into a thin .NET 8 mod, a .NET 11 host, and a tiny shared contract library compiled for both — streaming raw unmanaged structs straight across OS shared memory and local TCP with zero JSON in the hot loop.

Next came making each headless server actually fly. Funny enough, a stock Terraria server spends very little CPU on gameplay physics; most of its time disappears into sleeping to pace 60 Hz for humans, spinning multiplayer network loops, drawing invisible particles and audio, and scanning huge tile rectangles every tick for biomes.

So we did the lightest surgery possible: run the official headless server in single-player lockstep driven directly by Python, mute **only** visual and audio hooks (never touching movement, hitboxes, or boss AI), and swap the brute-force biome scan for an $O(1)$ 2D prefix-sum lookup matching every vanilla threshold (300 evil tiles, 140 jungle, 125 hallow, 250 dungeon, plus Campfire and Heart Lantern range).

Once one server flew, we spun up **64 headless Linux servers** in RAM-backed shared memory. Step all 64 together in one batch, though, and CPU and GPU take turns waiting on each other. Splitting them into two **[32 + 32]** double-buffered halves fixes it cleanly:

<figure>
  <img src="/diagrams/en/02-cluster-and-reflex-pipeline.svg" alt="64-worker double-buffered lockstep cluster and FractalReflex ballistic aim and grapple snap cone" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: Double-buffered [32+32] cluster overlapping C# physics with GPU inference (top), and the 60 Hz FractalReflex aim & grapple pipeline (bottom).</figcaption>
</figure>

While Group B steps two real vanilla ticks on CPU, the GPU selects actions for Group A — staying strictly on-policy with zero stale lag. Add a pre-allocated pinned staging ring, keep entity tensors in native fp16 across PCIe, and run episode resets asynchronously so one arena rebuild never stalls the other 63 workers, and throughput takes off.

In our live Stage-4 **FractalNetV4** run on a single Colab GPU VM, Gate-0 sweeps hit **4,139.5 steps/sec** (8,279 ticks/sec), sustained rollouts cruise at **3,538 steps/sec** — executing **7,075 authentic Terraria ticks every second** (over 117× real time!) — and end-to-end PPO updates hold around **2,522 steps/sec**.

## Zero-GC Scanning Under Hardmode Chaos

Picture The Destroyer erupting into a Hardmode sky: **82** worm segments coiling across the screen, **12** Probes circling behind you, **25** red lasers slicing platforms, and **4** dropped Hearts on the floor. At over 7,000 ticks per second, allocating even a few kilobytes per tick triggers GC pauses that shatter lockstep cadence, so our entity scanner is built — and tested — to allocate **literally 0 bytes on the managed heap per tick**.

Doing the Destroyer math upfront (82 + 12 + 25 + 4 = 123 active items) led straight to **128 fixed entity slots** with zero truncation in normal fights. If a wild frame ever overflows 128, deterministic buckets reserve 80 boss/limb slots, 40 hostile projectiles, and 4 Hearts, painting any leftovers directly onto the terrain hazard grid so threats never vanish.

## FractalReflex: Fast Hands, Zero Strategy

The division of labor is simple: RL thinks at 30 Hz and owns every tactical call — who to target, when to dash, where to kite. **FractalReflex** runs at native 60 Hz in under 50 µs per tick (mirrored 1:1 between C# and Python across 13 parity tests) and simply gives the policy reliable hands (bottom of Figure 1):

- **Ballistic aim assist vs. free aim**: Locking onto one of the 128 entity slots lets the reflex layer predict where a moving target will be when the projectile arrives, adding four quick gravity-arc tweaks for bows and arrows. One fun lesson: lunging bosses like Spazmatism love slamming on the brakes mid-charge, so naive linear lead shoots half a screen past them! Above 13.5 px/tick target speed, we cap lead time (6.5 ticks for fast projectiles, 8.5 for standard ones) and run an 11-step line-of-sight check so arrows do not clip solid terrain. Picking slot 128 skips ballistics completely for pure manual aim within a 320 px radius.
- **The ±35° grapple snap, clean dashes, and vanilla potions**: Regressing pixel-exact grapple coordinates while falling is miserable for RL. Instead, the policy sends a grapple trigger plus one of 8 rough directions, and **FractalReflex** snaps to the best valid block 3–15 tiles away inside a **±35°** cone. Dashing maps to a clean left/right choice via vanilla double-tap timing — hard-masked off on Classic difficulty and Stage-1 Eye of Cthulhu where no Shield of Cthulhu exists. Healing and mana stick strictly to vanilla `QuickHeal()` (at 90% of a potion's restore value or below 42% HP) and `QuickMana()` (22% normally, 14% under Mana Sickness so casters using Sky Fracture never soft-lock below its 17-mana cast cost).

## Keeping Ourselves Honest Automatically

Good intentions rarely survive fifty late-night commits, so we enforce pure-vanilla rules automatically: reflection checks match our item, buff, and projectile constants straight against the official tModLoader assembly (68/68 Stage-3 constants matched with zero drift, plus full Stage-4 loadout checks); static CI bans block synthetic key-release hacks, direct buff injection bypassing real potions, global auto-swing cheats, mid-fight terrain sculpting, and scripted boss routes; and mandatory **Gate-0** sweeps test a random policy across 45 held-out seeds per boss before every run.

> [!WARNING] Gate-0 Fails Loudly on Purpose
> If any reflex tweak lifts random survival to 5% on even one boss, Gate-0 aborts before PPO step 1. Stage 3 finished at **0/270 (0.00%)**, and our live 9-boss Stage-4 run finished at **1/405 (0.25%)** at 4,139.5 steps/sec (one lucky Eater of Worlds kill, zero on the other eight bosses, and zero Classic or EoC dashes).

Once 64 unmodified servers were streaming authentic physics at over 3,500 rollout steps/sec, the bottleneck shifted straight back to the neural network. In [Part 3](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4), we look at why **FractalNetV3** hit a ceiling at nine bosses — and how **FractalNetV4** broke past it while running *faster* on CPU.

## Series Navigation

- **Previous**: [Part 1: Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
- **Next**: [Part 3: From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. **FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real** *(Current)*
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
