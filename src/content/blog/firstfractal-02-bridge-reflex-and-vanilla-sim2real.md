---
title: 'FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real'
description: 'How FirstFractal splits .NET 11 and net8.0 across shared memory, unlocks 64 headless tModLoader servers at over 4,100 SPS with zero per-tick GC, and bounds its 60 Hz FractalReflex shield under Gate-0 purity.'
pubDate: 2026-11-26
tags: ['FirstFractal', 'Reinforcement Learning', 'Sim2Real', '.NET', 'tModLoader']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> This is **Part 2 of 6** in the FirstFractal engineering series. In [Part 1](/posts/firstfractal-01-design-philosophy-and-architecture), we laid out our zero-surrogate design philosophy and the `FRC3` binary wire contract. Here we unpack the systems layer — **`FractalBridge`** and **`FractalReflex`** — that turns unmodified `tModLoader 1.4.4.9` into a 64-worker, `> 4,100 SPS` RL simulator without breaking a single vanilla rule.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)

Play Terraria on a desktop and a single 60 Hz client feels effortless. Train a multi-boss RL policy from random weights and the wall-clock math turns brutal fast: our Pre-Hardmode mastery run took `185.28M` environment steps, which would take months in real time.

Refusing to build a fake physics twin meant speeding up genuine `tModLoader 1.4.4.9` by over `100×`. That boiled down to three stubborn systems problems: crossing a `.NET 11` / `net8.0` runtime split at wire speed, running 64 headless servers with zero per-tick garbage collection, and giving the agent crisp 60 Hz hands without letting C# play the fight for it.

## Bridging the `.NET 11` / `net8.0` Split

`src/FractalBridge/FirstFractal.slnx` compiles under C# 15 (`LangVersion=preview`, `AllowUnsafeBlocks=true`, `Nullable=enable`, `Deterministic=true`), yet official `tModLoader 1.4.4.9` loads mods inside an embedded **`net8.0`** `AssemblyLoadContext` while our host orchestration and SIMD tensor pipelines target **`.NET 11` (`net11.0`)**.

We split the bridge into three clean projects. **`FractalBridge.Mod`** (`net8.0`) compiles into `Mods/FractalBridge.tmod` (`182,699 B` for Stage-3 `v2.0.0`; `204,249 B` for Stage-4 `v3.0.0`) and handles in-engine stepping, entity scanning, and `FractalReflex`. **`FractalBridge.Host`** (`net11.0`) runs out-of-process with `System.Numerics.Tensors.TensorPrimitives` (`SimdObservationNormalizer.cs`) and `System.IO.Pipelines` (`PythonBridgeServer.cs`). Between them, **`FractalBridge.Contracts`** multi-targets `net8.0;net11.0` so the unmanaged `256 B` `SharedMemoryHeader` and `96 B` `ActionPacket` compile to bit-identical layouts across OS `MemoryMappedFile` (`/dev/shm/ff_bridge_<id>`) and loopback TCP (`17780..17843`). Zero JSON or managed serialization ever touches the hot loop.

## Turning 64 Headless Servers Into a `[32+32]` Pipeline

A stock Terraria dedicated server wastes most of its CPU pacing 60 Hz human sessions, spinning multiplayer packet loops, emitting particles and audio, and repeatedly walking tile rectangles inside `Main.UpdateBiomes` and `SceneMetrics`.

In `FractalModSystem.cs`, we launch official `dotnet tModLoader.dll -server -nosteam` with `Main.dedServ = true`, halt `Netplay.ServerLoop`, and set `Main.netMode = 0` so Python drives exact SinglePlayer physics in deterministic lockstep. **Visual- and audio-only MonoMod hooks** skip particles, lighting, and sound without touching gameplay logic, and an **$O(1)$ 2D prefix-sum evaluator** replaces only the biome tile scan while reproducing every exact vanilla threshold (`300` evil, `140` jungle, `125` hallow, `250` dungeon, Campfire, and Heart Lantern proximity).

Once one server runs fast, *why split 64 workers into two halves instead of stepping all 64 together?* Step all 64 as one batch and CPU and GPU ping-pong: C# waits on GPU inference, then the GPU waits on C# physics. Instead, `tml_cluster.py` spawns **`64` headless Linux `tModLoaderServer` processes** in `/dev/shm` (Workstation GC) and splits them into **`[32 + 32]`** double-buffered groups. While Group B steps two vanilla ticks on CPU, the GPU runs `model.act()` for Group A — staying strictly on-policy (`T = 1.0`) with zero stale action lag.

<figure>
  <img src="/diagrams/en/02-cluster-and-reflex-pipeline.svg" alt="64-worker double-buffered lockstep cluster and FractalReflex ballistic + grapple snap cone" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: Top — 64-worker [32+32] double-buffered lockstep pipeline overlapping C# physics stepping with GPU inference. Bottom — 60 Hz FractalReflex execution path, contrasting ballistic lock (0..127) with free-aim (128) and detailing the ±35° directional grapple snap cone.</figcaption>
</figure>

Three unglamorous tweaks keep the GPU saturated: observations copy into a **pre-allocated pinned staging ring** (zero per-step `np.stack` or `cudaHostAlloc`), **`entities[128, 36]` stays native `fp16`** across shared memory and PCIe H2D, and **episode resets run asynchronously** so one worker rebuilding an arena never blocks the other 63.

| Milestone & Backbone | Gate-0 Random SPS | Sustained Rollout SPS | End-to-End RL SPS | Server Engine TPS |
| :--- | ---: | ---: | ---: | ---: |
| **Stage-3 `v2.0.0` (`FractalNetV3`)** | `4,020.1` (`0/270`) | — | `2,012.8` | `4,025.6` E2E |
| **Stage-4 `v2.0.0` (`FractalNetV3`)** | `4,291.6` (`2/405`) | — | `2,077.9` | `4,155.8` E2E |
| **Stage-4 `v3.0.0` (`FractalNetV4`, live)** | `4,139.5` (`1/405`) | `3,537.6` | `2,522.4` | `7,075.2` roll / `8,279.0` Gate-0 |

At `FrameSkip = 2`, `3,537.6` sustained rollout SPS means our 64 unmodified servers execute **`7,075.2` authentic Terraria physics ticks per second** (`> 117×` real-time) while holding end-to-end PPO throughput at `2,522.4 SPS` on a single Colab `G4` VM.

## Zero-GC Perception Under Peak Hardmode Chaos

Picture The Destroyer erupting into a Hardmode night sky: `82` worm segments coiling across the screen, `12` Probes circling behind you, `25` red lasers cutting across platforms, and `4` dropped Hearts on the floor. At `7,000+` ticks per second, allocating even a few kilobytes on the managed heap per tick triggers Gen-2 GC pauses that shatter lockstep cadence.

`EntityThreatScanner.cs` therefore executes with **`0 B` per-tick GC allocation**, enforced directly via `GC.GetAllocatedBytesForCurrentThread()`. It scans up to `MaxCandidateScan = 512` candidates into `128` fixed slots — sized by counting peak Destroyer clutter (`82 + 12 + 25 + 4 = 123 <= 128`) so normal chaos suffers **zero truncation**. If an extreme frame ever exceeds `128`, deterministic partitioning reserves **`80` Boss/Part**, **`40` Hostile Projectile**, and **`4` Heart** slots and rasterizes overflow projectiles straight into `tile_grid` channel 2 (`ChTileContactHazard`) so threats never vanish. The same pass solves worm-chain topology (`worm_chain_id`, `worm_chain_len`) and runs an $O(1)$ `TryRefreshSingleLockedSlot` refresh, while `TileGridExtractor.cs` fills the `64×64×6` local grid (`1` tile/cell) and `32×32×4` `coarse_map`.

## `FractalReflex`: Fast Hands, Zero Strategy

Each 30 Hz `ActionPacket` runs across two native 60 Hz ticks inside **`FractalReflex`** (`< 50 µs/tick`, zero GC in C# 15 `FractalReflex.Core`, mirrored 1:1 in `fractal_reflex/controller.py` with `13/13` parity tests). RL decides *tactics* — who to target, when to dash, where to kite — while `FractalReflex` supplies fast hands (bottom of Figure 1).

### Ballistic Lock (`0..127`) vs. Free-Aim (`128`)

When the policy picks `pointer_target` in `0..127`, `BallisticInterceptSolver` solves the intercept time $t^*$ from relative displacement $\Delta \mathbf{p}$, target velocity $\mathbf{v}$, and weapon speed $s = \max(s_{\text{weapon}}, 4.0)\,\text{px/tick}$:

$$
(\|\mathbf{v}\|^2 - s^2)\,t^2 + 2(\Delta \mathbf{p} \cdot \mathbf{v})\,t + \|\Delta \mathbf{p}\|^2 = 0
$$

For gravity-affected projectiles, **4 fixed-point refinement iterations** lift the aim point by $-\frac{1}{2}g t^2$ in Terraria's $+y$-downward frame:

$$
\mathbf{p}_{\text{aim}} = \Delta \mathbf{p} + \mathbf{v}\,t_{\text{lead}} - \begin{bmatrix} 0 \\ \tfrac{1}{2} g t^2 \end{bmatrix}
$$

Because lunging bosses like Spazmatism brake abruptly, naive linear lead shoots half a screen past them. Whenever target speed exceeds **`13.5 px/tick`**, `ComputeEffectiveLeadTicks` caps $t_{\text{lead}}$ at **`6.5` ticks** ($> 18\,\text{px/tick}$ projectiles) or **`8.5` ticks** (standard), followed by an **11-step solid-tile LoS check** on `tile_grid` ch0 that falls back to direct aim if the lead clips terrain. Selecting `pointer_target = 128` bypasses ballistics and projects `(aim_dx, aim_dy)` onto a **`320 px`** cursor radius.

### The `±35°` Grapple Cone, Clean Dashes, and Vanilla Sustain

Mid-fall grappling shouldn't force RL to regress exact pixel coordinates on rare events. The policy emits a discrete `grapple` trigger plus an 8-direction unit vector $\hat{\mathbf{u}}_g$; on `subTick == 0`, `SurvivalShield` scans valid anchors $\mathbf{a}$ within **`3..15` tiles** and snaps inside a **`±35°` half-angle cone** (`DirectionalGrappleConeCosMin = 0.819152f`):

$$
\frac{\mathbf{a} \cdot \hat{\mathbf{u}}_g}{\|\mathbf{a}\|} \ge \cos(35^{\circ}) \approx 0.819152
$$

Dashing decouples into `dash_dir ∈ {none, left, right}` via a minimal vanilla double-tap state machine — **hard-masked to `0`** in both `ActionMask` and reflex on Classic difficulty and Stage-1 Eye of Cthulhu. Potion sustain calls vanilla APIs exclusively: `QuickHeal()` fires at `0.90 ×` potion restore or `<= 42%` HP (`BossHealPotionFraction = 0.90f`, `BossHealEmergencyHpRatio = 0.42f`), and `QuickMana()` fires at **`22%`** clean mana or **`14%`** under Mana Sickness (`MagicCleanManaThreshold = 0.22f`, `MagicSickManaThreshold = 0.14f`) so Hardmode casters never soft-lock below `Sky Fracture`'s 17-mana cast cost.

## Keeping Ourselves Honest With Gate-0

Good intentions rarely survive fifty late-night commits, so legality is enforced automatically at three layers: assembly reflection against `tModLoader.dll` (`68/68` Stage-3 constants `0` mismatches; Stage-4 Pre-Mech catalog verified in `Stage4MechBossTests.cs`), static scans in `test_stage4_mech_rl.py` asserting **9 permanently banned symbols** stay absent, and empirical Gate-0 sweeps (`SANITY_270` / `SANITY_405`, 45 seeds per boss) before every RL run.

| Banned Symbol | Category | Why Permanently Prohibited |
| :--- | :--- | :--- |
| `releaseJump`, `releaseUseItem`, `releaseHook` | Input Override | Forces synthetic key-release edges outside normal vanilla `Player` input flow |
| `AddBuff` | State Injection | Bypasses real inventory consumption; all buffs must flow through vanilla `QuickBuff()` |
| `SettingsEnabled_AutoReuseAllItems` | Combat Cheat | Grants illegitimate global auto-swing to semi-auto weapons |
| `SculptLiveSurfaceArena` | Terrain Hack | Mutates world tiles mid-fight instead of navigating natural or pre-built arenas |
| `RoutePreEoC` | Scripted Policy | Injects hard-coded boss navigation routines into the reflex layer |
| `evilBorder` | Arena Distortion | Artificially alters biome boundary geometry beyond vanilla rules |
| `compute_rare_event_step_weights` | Replay Distortion | Artificially re-weights rare events outside clean on-policy PPO updates |

> [!WARNING] Why Gate-0 Fails Loudly
> If any reflex tweak lifts random-policy survival above `5%` on even one boss, Gate-0 aborts before PPO step 1. In our live `v3.0.0` `FractalNetV4` run, `SANITY_405` finished at **`1/405 (0.25%)`** at `4,139.5 SPS` (`1/45 = 2.22%` on Eater of Worlds, `0/45` across all other eight bosses, `0` Classic or EoC dashes).

With 64 unmodified servers streaming `39,368 B` frames at over 3,500 rollout SPS, the bottleneck shifted from the simulator back to the policy network. In [Part 3](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4), we dissect why `FractalNetV3` hit a ceiling at nine bosses and how **`FractalNetV4`** broke past it while running *faster* on CPU ONNX.

## Series Navigation

- **Previous**: [Part 1: Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
- **Next**: [Part 3: From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. **FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real** *(Current)*
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
