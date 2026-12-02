---
title: 'FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture'
description: 'Why FirstFractal rejects mock simulators in favor of pure-vanilla tModLoader 1.4.4.9, how its five-module fractal hierarchy separates strategic reasoning from 60 Hz reflexes, and the exact FRC2-to-FRC3 wire contract evolution.'
pubDate: 2026-11-25
tags: ['FirstFractal', 'Reinforcement Learning', 'Terraria', 'Systems Architecture', 'Sim2Real']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> This is **Part 1 of 6** in the FirstFractal engineering series documenting an autonomous Hierarchical RL + LLM orchestration system built to beat full **Terraria** — from fresh spawn to defeating Moon Lord on any world seed, world evil, and difficulty — strictly inside pure-vanilla `tModLoader 1.4.4.9`. Jump ahead to [Part 2: Bridge & Reflex](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real) or [Part 3: FractalNetV4](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4).
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-01-design-philosophy-and-architecture)

Terraria is a deceptively nasty benchmark for autonomous agents. Half the game is slow, deliberate planning — picking which biome to mine next, navigating crafting trees, building a wooden arena before sunset — and the other half is 60 Hz bullet-hell survival. Once Retinazer and Spazmatism dive out of a midnight sky, two ticks of sloppy movement erase an hour of preparation.

Most game AI projects duck that tension either by throwing one giant model at everything or by writing a simplified Python simulator that falls apart the moment it meets real game physics. **FirstFractal** takes the harder, cleaner road: five isolated modules running across four timescales, wired directly into unmodified `tModLoader` over strict binary contracts.

## Why We Refused to Build a Terraria Clone

Every systems-minded RL engineer asks the same question on day one: *why not just write a fast C++ or Python clone of Terraria, train at 100,000 steps per second, and port the policy later?*

Because in Terraria, the quirky details you skip in a clone *are* the game. Real fights turn on how an 82-segment worm propagates damage through `realLife` pointers, the lift-and-stall curve of Hardmode wings, dropping through a wooden platform versus clipping solid stone, vanilla potion sickness (`pStone`) timers, and exact biome counts (`300` evil tiles, `140` jungle, `125` hallow, `250` dungeon). Drop half of those mechanics from a custom twin and RL will happily spend ten million steps mastering physics bugs that never exist in the real engine.

FirstFractal therefore enforces a zero-surrogate rule across every training run and evaluation artifact (`mock_sim_used = False`, `self_imp_sim_used = False`). Every single step runs inside pure-vanilla **`tModLoader 1.4.4.9` (`v2026.09.3.1`)** with unmodified boss AI, real hitboxes, progression-legal loadouts, and vanilla `QuickBuff()`, `QuickHeal()`, and `QuickMana()` APIs.

> [!IMPORTANT] Three Non-Negotiable Purity Invariants
> 1. **Zero Surrogates**: No Python mock, simplified physics twin, or approximate projectile simulator ever enters training or evaluation.
> 2. **Zero Game Hacks**: No player teleportation, no godmode, no synthetic `AddBuff` injection, and no modded gear or global auto-reuse overrides.
> 3. **Gate-0 Purity**: Before a single PPO gradient step runs, a uniform random policy with `FractalReflex` turned on must win **under 5%** on every boss across held-out seeds.

**Gate-0 purity** is what keeps the whole system honest. Put a deterministic C# reflex layer under a neural policy and there is always a quiet pull to sneak "just one more heuristic" into C# until the shield wins fights on its own. Gate-0 makes that drift impossible to hide: our Stage-3 Pre-Hardmode suite measured `0/270 (0.00%)` random wins at `4,020.1 SPS`, and our live 9-boss Stage-4 `v3.0.0` suite measured `1/405 (0.25%)` at `4,139.5 SPS` (`1/45` lucky Eater of Worlds kill, `0/45` on every other boss). Every win above that floor must be earned by reinforcement learning.

## Splitting Intelligence by Timescale

Asking one network to plan crafting progression while tracking 120 active entities at 60 Hz is like asking an airline dispatcher to grab the yoke in turbulence. We split intelligence into five isolated modules with clear latency budgets and strictly downward authority.

<figure>
  <img src="/diagrams/en/01-fractal-hierarchy-and-frc3.svg" alt="FirstFractal five-module control hierarchy and FRC2-to-FRC3 wire layout" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: Five-module fractal control hierarchy arranged by timescale (top), paired with the FRC2-to-FRC3 wire layout expansion from 37,888 B to 39,112 B (bottom).</figcaption>
</figure>

| Module | Control Cadence | Stack & Runtime | Core Responsibility |
| :--- | :--- | :--- | :--- |
| **`FractalRoot`** | `0.1–1 Hz` (`< 0.2 ms` offline) | Python `3.12+`, `google-genai >= 2.30.1` | Strategic progression DAG, wipe post-mortems, job routing, `goal_vector[16]` |
| **`FractalNodes`** | `30 Hz` (`FrameSkip = 2`) | PyTorch `2.15+`, `bfloat16` AMP, ONNX | Tactical RL specialists (`NodeSlayer`, `NodeDelver`, `NodeArchitect`) |
| **`FractalReflex`** | `60 Hz` (`< 50 µs/tick`) | C# 15 (`net8.0`/`net11.0`) + Python twin | Zero-GC ballistic intercept, `±35°` grapple snap, vanilla potion sustain |
| **`FractalBridge`** | `60 Hz` lockstep (`> 4,100 SPS`) | `.NET 11` Host + `net8.0` tModLoader Mod | Headless 64-worker stepping, `256 KiB` MMF + TCP transport, zero-GC scanning |
| **`FractalShared`** | Offline / async I/O | `safetensors`, `parquet`, `tensordict` | Zero-pickle trajectory lake, reward shaping, atomic Google Drive checkpoints |

At the top, **`FractalRoot`** handles slow strategic calls — farming Shadow Scales, repairing an arena, or aborting a doomed fight. Its cloud path uses the official **`google-genai >= 2.30.1` Interactions API** (`client.interactions.create`, stateful `previous_interaction_id`, `interaction.steps`) across `gemini-4-argon` (DAG replanning and wipe post-mortems), `gemini-3.8-flash` (sub-second tactical interrupts), and `gemini-4-carbon` (offline curriculum critique). Even better, deployment never requires an internet connection: `FractalRoot` defaults to air-gapped **`DEPLOY_OFFLINE`** (`strict_offline=True`, zero API keys, `< 0.2 ms` routing via `SymbolicTechTree`). Downstream nodes see the exact same `contracts/macro_jobs.json` payload either way — `goal_vector[16]` plus a `MacroJobSpec` spanning `3` specialist nodes, `11` submodes, `4` reflex profiles, and `5` abort conditions.

Beneath it, **`FractalNodes`** trains 30 Hz specialists inside self-contained Colab `G4` notebooks (`notebooks/05..08_*.ipynb` on `NVIDIA RTX PRO 6000 Blackwell 96 GB`, using `PyTorch 2.15+`, `bfloat16` AMP, `torch.compile`, `tensordict`, `gymnasium >= 1.1`, `einops`, and `onnxruntime`). **`FractalReflex`** translates those 30 Hz commands into 60 Hz vanilla inputs in `< 50 µs/tick` with zero GC, mirrored 1:1 between C# 15 and Python (`13/13` parity tests). **`FractalBridge`** connects `.NET 11` and `net8.0` over OS `MemoryMappedFile` (`/dev/shm/ff_bridge_<id>`) and TCP (`127.0.0.1:17780..17843`), while **`FractalShared`** persists all shards and checkpoints strictly as zero-pickle `.safetensors` and `.parquet` files.

## One Contract to Keep C# and Python Honest

In a multi-language RL stack, the nastiest bugs never crash. Shift one `float16` column in C# or offset one bit in a Python action mask and everything keeps running while your policy quietly goes half-blind for ten million steps.

We prevent that drift by making four JSON schemas in `contracts/` (`observation_space.json`, `action_space.json`, `ipc_protocol.json`, `macro_jobs.json`) the immutable **Single Source of Truth**. After any contract edit, `.agents/skills/contract-sync/scripts/verify_contracts.py` statically checks byte offsets, struct layouts, header magics, and action dimensions across C# (`BridgeProtocol.cs`, `TileGridExtractor.cs`) and Python.

The outer transport envelope stays fixed across protocol versions: `262,144 B` (`256 KiB`) shared memory per worker (`65,536 B` reserved for observations), a `256 B` **`SharedMemoryHeader`** (`<IHBBQQQiBBBB4f156sfHHHHBBBB28x`) packing step counters, the 3-channel reward `[r_survival, r_progress, r_terminal]`, and the `156`-byte `ActionMask`, plus a `96 B` **`ActionPacket`** (`<I8BHH4f16f`) returning 8 discrete choices, `4` continuous floats (`aim_dx, aim_dy, grapple_dx, grapple_dy`), `9` reflex override bits (`0..8`), and `goal_vector[16]`.

The discrete policy acts over `MultiDiscrete([3, 3, 3, 3, 2, 3, 10, 129])` at half the engine tick rate:

$$
|\mathcal{A}_{\text{disc}}| = \underbrace{3 + 3 + 3 + 3 + 2}_{\text{mobility (14)}} + \underbrace{3 + 10}_{\text{trigger (13)}} + \underbrace{129}_{\text{pointer (129)}} = 156 \text{ logits}, \qquad f_{\text{RL}} = \frac{f_{\text{engine}}}{\text{FrameSkip}} = \frac{60\,\text{Hz}}{2} = 30\,\text{Hz}
$$

Those three groups map cleanly onto real Terraria play: `14` mobility logits drive movement, jumping/wings, dashing, and grapple firing (`move_x[3]`, `move_y[3]`, `jump_wing[3]`, `dash_dir[3]`, `grapple[2]`); `13` trigger logits drive item use and hotbar switching (`item_action[3]`, `hotbar_slot[10]`); and `pointer_target[129]` chooses between ballistic lock on entity `0..127` or continuous free-aim at `128`.

## Why We Broke the Wire: From `FRC2` to `FRC3`

`FRC2` (`v2.0.0`, magic `0x46524332`) carried FirstFractal all the way from Eye of Cthulhu to sweeping all six Pre-Hardmode bosses (`26/26` gates). Moving into Hardmode — uniting **The Twins**, **The Destroyer**, and **Skeletron Prime** with all six Pre-Hardmode bosses under one policy — exposed four clear blind spots: `vocab_size = 64` ran out of distinct Mech entity IDs; `entities[128, 32]` lacked telegraph, vulnerability, threat-radius, and priority columns; `player_state[64]` had no room left for Hardmode wing reserve and mana sickness telemetry; and the policy had to guess boss identity, mobility tier, difficulty, and world evil indirectly from raw floats.

Instead of smuggling hacks into padding bytes, we took one clean breaking bump to **`Schema v3.0.0` (`FRC3`, magic `0x46524333`, prefix `FirstFractal_Bridge_v3_`)**, adding **`+1,224 B`** (`37,888 B` → `39,112 B`; full TCP `0x90` frame `38,144 B` → `39,368 B`):

| Tensor Field | `FRC2` (`v2.0.0`) Shape & Size | `FRC3` (`v3.0.0`) Shape & Size | Wire Offset (`v2 → v3`) | Visibility & Role |
| :--- | :--- | :--- | ---: | :--- |
| `tile_grid` | `[6, 64, 64]` `u8` (`24,576 B`) | `[6, 64, 64]` `u8` (`24,576 B`) | `0 → 0` | Actor (`6` egocentric terrain/hazard channels) |
| `coarse_map` | `[4, 32, 32]` `u8` (`4,096 B`) | `[4, 32, 32]` `u8` (`4,096 B`) | `24,576 → 24,576` | Actor (downsampled density, flatness, biome) |
| `entities` | `[128, 32]` `f16` (`8,192 B`) | **`[128, 36]` `f16` (`9,216 B`)** | `28,672 → 28,672` | Actor (`+4`: telegraph, vuln, threat radius, priority) |
| `entity_mask` | `[128]` `u8` (`128 B`) | `[128]` `u8` (`128 B`) | `36,864 → 37,888` | Actor (active slot validity mask) |
| `entity_type_ids` | `[128]` `u16` (`256 B`, vocab `64`) | `[128]` `u16` (`256 B`, **vocab `96`**) | `36,992 → 38,016` | Actor (`35..43` Mech, `44..64` late HM, `65..95` res.) |
| `player_state` | `[64]` `f32` (`256 B`) | **`[80]` `f32` (`320 B`)** | `37,248 → 38,272` | Actor (`+16` Hardmode wing/mana/buff floats) |
| `boss_context_ids` | *Not present* | **`[4]` `u16` (`8 B`)** | *New* `→ 38,592` | Actor (`[96, 8, 4, 8]`: boss, mobility, diff, evil) |
| `goal_vector` | `[16]` `f32` (`64 B`) | `[16]` `f32` (`64 B`) | `37,504 → 38,600` | Actor (`FractalRoot` macro intent) |
| `progression_flags` | `[64]` `u8` (`64 B`) | `[64]` `u8` (`64 B`) | `37,568 → 38,664` | Meta (world/boss progression bitset) |
| `privileged_state` | `[64]` `f32` (`256 B`) | **`[96]` `f32` (`384 B`)** | `37,632 → 38,728` | **Train-only** (`actor_visible=false`; `[64..95]` HM+) |
| **Observation Total** | **`37,888 B`** | **`39,112 B` (`+1,224 B`)** | `0..39,112` | Fits cleanly inside `65,536 B` MMF region |
| **TCP `0x90` Frame** | **`38,144 B`** | **`39,368 B`** | `+256 B` header | `SharedMemoryHeader` + observation payload |

> [!TIP] Asymmetric Actor-Critic Begins at the Wire
> Placing `privileged_state` at the very tail (`38,728..39,112`, marked `actor_visible=false`) and auditing exported ONNX graphs for zero privileged inputs lets our critic and auxiliary head train on rich hidden telemetry while guaranteeing deployed policies only ever see fair player-level state.

We also reserved `entity_type_ids` `44..64` and `privileged_state[84..95]` for Plantera through Moon Lord so we can ride `FRC3` all the way to endgame without another wire break. In [Part 2](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real), we step inside `FractalBridge` and `FractalReflex` to see how 64 headless `tModLoader` servers cross the `.NET 11` / `net8.0` divide at over `4,100 SPS` with zero per-tick garbage collection.

## Series Navigation

- **Previous**: *Start of series*
- **Next**: [Part 2: Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)

1. **FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture** *(Current)*
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
