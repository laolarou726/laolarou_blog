---
title: 'FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress'
description: 'Hardmode Stage-4 Mechanical Bosses: authentic Corruption vs Crimson loadouts, six pure-vanilla tModLoader 1.4.4.9 bug autopsies, the v2.0.0 FractalNetV3 17/30 post-mortem, and the live clean-sheet Schema v3.0.0 FractalNetV4 training snapshot.'
pubDate: 2026-12-01
tags: ['FirstFractal', 'Reinforcement Learning', 'Terraria', 'Sim2Real', 'MoE']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> This is **Part 6 of 6**—the finale of the FirstFractal engineering series. Picking up from our Stage-3 Pre-Hardmode mastery in [Part 5](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery), we enter Hardmode's Stage-4 Mechanical Bosses, document six pure-vanilla `tModLoader 1.4.4.9` Sim2Real bug autopsies, unpack why `FractalNetV3` stopped at `17/30` gates, and report the live training snapshot of clean-sheet `Schema v3.0.0` `FractalNetV4` as of **`2026-12-01T14:36:48Z`**.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)

The moment the Wall of Flesh falls, Terraria changes genres. Flat platforming skirmishes give way to sustained 3D aerial bullet-hell against a ticking clock.

Stage-4 unifies **nine bosses** in one continual RL policy: the **Mechanical Trio**—**The Twins (`125+126`)**, the **82-segment Destroyer (`134/135/136`)**, and **Skeletron Prime (`127` + 4 limbs `128..131`)**—alongside full retention on all six Pre-Hardmode bosses (`QB`, `Skeletron`, `WoF`, `EoW`, `BoC`, `EoC`).

Mechanical fights run on Hardmode Sky Arenas (`arena_template = 4`, `260` tiles standard / `180` hasty and rough) under Terraria's strict **`540 s` night window**—dawn triggers an instant despawn loss. Gear stays pure-vanilla Pre-Mech: Tier-3 ore (`Titanium`/`Adamantite`) or `Frost` armor, Pre-Mech wings (`Pixie`/`Fairy`/`Harpy`/`Frozen`/`Fin`), `Terraspark` or `Amphibian Boots`, Expert/Master `Shield of Cthulhu` (`0` Classic dashes), `Charm of Myths` (`45 s` `pStone`), `Worm Scarf` vs. `Brain of Confusion`, and real vanilla `QuickBuff()` potions (`Lifeforce` `480 HP`, `Greater Healing 150 HP`, `Greater Mana 200 MP`).

Both world evils share `Daedalus Stormbow` + `Holy Arrows`, `Onyx Blaster`, `Clockwork Assault Rifle`, `Shadowflame Bow`, `Shadowflame Knife`, `Sky Fracture`, `Meteor Staff`, `Crystal Serpent`, and `Nimbus Rod`. Corruption gets `Dart Rifle` + `Cursed Darts` and `Cursed Flames` (`Cursed Inferno` DoT); Crimson gets `Dart Pistol` + `Ichor Darts` and `Golden Shower`, inflicting **`Ichor` (`-15` defense)**—a single debuff that ended up writing the plot of our Stage-4 post-mortem.

## Six Pure-Vanilla `tModLoader 1.4.4.9` Sim2Real Autopsies

Refusing mock simulators means confronting every quirk inside `tModLoader 1.4.4.9`'s compiled IL bytecode. Bringing Stage-4 online uncovered **six real Sim2Real bugs** that would have silently poisoned training had we not inspected live engine state frame by frame:

1. **The Guide Died, So Destroyer Vanished on Tick 0 (`AI_037_Destroyer`, `IL_0217` & `IL_00B1`)**: Early Destroyer runs occasionally left a lone floating head with zero body segments. Vanilla Body (`135`) and Tail (`136`) treat `ai[1] <= 0f` as an unset/dead parent sentinel and only bind `realLife = (int)ai[3]` when `ai[3] > 0f`. Whenever the Guide had died in a prior episode and left NPC slot `0` vacant, `Start = 0` spawned Destroyer Head at `whoAmI = 0`, writing `ai[1] = 0f` into Body #1—tripping `0f <= 0f` and **despawning all 81 Body and Tail segments on tick 0**. Passing `Start: 1` to `NPC.NewNPC(...)` for every boss spawn ended it permanently.
2. **The Relief of `PreUpdateMovement()` (`@IL_8232`)**: Hardmode agents kept spawning at `400 HP` instead of `480 HP` even with `Lifeforce` visibly active, while `Charm of Myths` (`45 s` `pStone`) and `+60..100` magic helmet mana vanished right behind it. Vanilla `Player.Update()` clears `statLifeMax2`, `statManaMax2`, and `pStone` before `ModPlayer.ResetEffects()`, reapplies buffs mid-tick, and clamps `statLife`/`statMana` right before `PreUpdateMovement()` (`@IL_8232`). Restoring HP and mana one hook too early let vanilla silently strip every bonus; moving restore into `ModPlayer.PreUpdateMovement()` finally let `480 HP` stick.
3. **`Daedalus Stormbow` Sky-Drop Ballistic Lead**: Arrows materialize ~`600 px` above the target and rain straight down; raw `shootSpeed` systematically trailed fast Twins and Skeletron Prime. Calibrating `BallisticInterceptSolver` to **`10.5f px/tick`** with zero horizontal gravity curvature locked the arrow rain onto moving bosses.
4. **`Player.statDefense` `DefenseStat` Truncation**: tModLoader `1.4.4` wraps defense in a `DefenseStat` struct instead of a plain integer. An improper cast truncated `(int)p.statDefense / 120f`, blinding the policy to its own armor and `Ironskin` state.
5. **`Sky Fracture`'s `17`-Mana Soft-Lock**: Casters occasionally froze mid-air without firing because our original refill trigger sat below `Sky Fracture`'s `17`-mana cast cost. Raising `SurvivalShield` to `MagicCleanManaThreshold = 0.22f` and `MagicSickManaThreshold = 0.14f` cleared the stall.
6. **Skeletron Prime's Decoy Arms**: Early progress shaping summed HP across Prime's four limbs (`128..131`), rewarding the agent for sawing off arms until dawn expired. Tracking victory and HP strictly via Head (`127`, `42k` HP pool), sorting Head to entity slot `0`, and adding `Shadowflame Bow` (`ProjShadowFlameArrow = 495`, pierce `3`) restored crisp single-target focus.

```mermaid
sequenceDiagram
  participant Engine as tModLoader 1.4.4.9 Tick
  participant Reset as ResetEffects
  participant Buffs as Vanilla Buffs & Gear
  participant Hook as PreUpdateMovement (IL_8232)
  participant Boss as Boss Spawn

  Engine->>Reset: Clear statLifeMax2, statManaMax2, pStone
  Reset->>Buffs: Apply QuickBuff Lifeforce, Armor Mana, Charm of Myths
  Buffs->>Hook: Clamp statLife and statMana to real max
  Hook->>Engine: Restore full 480 HP and buffed Mana cleanly
  Engine->>Boss: NPC.NewNPC with Start 1 keeps whoAmI >= 1 (all 82 Destroyer segments live)
```

## Post-Mortem: Why `v2.0.0` `FractalNetV3` Stopped at `17 / 30` Gates

Before redesigning the network, we pushed Stage-3's `v2.0.0` `FractalNetV3` (`2.90M` params) to **`168,007,187` (`168.01M`) steps** on Stage-4 (`2026-12-01T04:18:39Z`). The infra ran smoothly—Gate-0 `2/405 (0.49%)` @ `4,291.6 SPS`, `2,077.9 E2E SPS`, ONNX `0.7468 ms` G4 / `1.392 ms` local (`2.289e-05` max diff), `ONNX_PARITY_27 = 21/27 (77.78%)` vs. PyTorch `81.48%`—yet the final audit stopped at **`17 / 30` release gates (`all_gates_passed = False`)**:

| Suite / Boss (`v2.0.0` `FractalNetV3`, `168.01M` Steps) | Overall | Classic | Expert | Master | Crimson vs. Corruption |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **The Twins (`30`)** | `80.00%` | `93.3%` | `72.7%` | `50.0%` | `92.9%` vs. `68.8%` |
| **The Destroyer (`30`)** | `86.67%` | `100.0%` | `72.7%` | `75.0%` | `93.8%` vs. `78.6%` |
| **Skeletron Prime (`30`)** | `73.33%` | `100.0%` | `63.6%` | **`0.0%`** | `85.7%` vs. `62.5%` |
| **Stage-4 Holdout-90 Combined** | **`72/90 (80.00%)`** | — | — | — | **`40/44 (90.91%)` vs. `32/46 (69.57%)`** |
| **Pre-HM-6 Retention (`170`)** | `87.65%` | — | — | — | `QB 100%`, `Skel 93.33%`, `WoF 90.00%` PASS; **`EoW 73.33%`**, **`BoC 90.00%`**, **`EoC 75.00%`** FAIL |

<figure>
  <img src="/diagrams/en/06-stage4-gap-and-v4-live.svg" alt="Stage-4 Crimson vs Corruption asymmetry gap in FractalNetV3 and live FractalNetV4 MoE-12 balance &amp; Val126 emergence" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: The 21.34 pp Crimson-vs-Corruption win-rate gap that stalled v2.0.0 FractalNetV3 at 17/30 gates (left), contrasted with live v3.0.0 FractalNetV4 MoE-12 expert balance (8.27%–8.38%) and scratch Val126 emergence at 31.10M steps (right).</figcaption>
</figure>

All `13` missed gates traced back to two hard walls:

1. **The `21.34 pp` Ichor Gap**: `FractalNetV3` won **`40/44 (90.91%)`** on Crimson worlds but dropped to **`32/46 (69.57%)`** on Corruption:

$$
\Delta_{\text{evil}} = \text{WR}_{\text{Crimson}} - \text{WR}_{\text{Corruption}} = 90.91\% - 69.57\% = 21.34\text{ pp}
$$

   Without `Ichor`'s `-15` defense shred (`+7` to `+8` damage per rapid-fire hit), Corruption fights dragged deep into the night—exposing `V3`'s sloppy wing-fuel resets against Master Skeletron Prime (`0.0%`).
2. **Dense-Trunk Catastrophic Interference**: Across nine bosses (`All-9 = 85.00%`, `Classic All = 93.85%`, `Rough = 80.00%`), one dense `actor_trunk(384→192)` and `64`-token vocab aliased Mech limbs with Pre-HM bosses, dragging `EoW` to `73.33%`, `BoC` to `90.00%`, and `EoC` to `75.00%`.

That autopsy wrote the blueprint for clean-sheet **`Schema v3.0.0` (`FRC3`)** and **`FractalNetV4`** in [Part 3](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4): `vocab_size = 96`, `entities[128, 36]` with `attack_telegraph_norm`, `boss_context_ids[4]` regime FiLM, `GRU(704→512)`, and a sparse **Top-2 `MoE-12`** trunk so aerial kiting and chasm fights stop overwriting each other.

## Clean-Sheet `Schema v3.0.0` + `FractalNetV4`: Live Training Snapshot

> [!IMPORTANT] Live Snapshot (`2026-12-01T14:36:48Z`)
> These readings come from an **active, in-progress clean-sheet run** (`v3.0.0-stage4-mech-bosses-2026-12-01`, `fresh_v3_scratch`, `bc_weight = 0.0`, `0` teacher calls, `0` frozen weights) on strict Colab `G4` (`NVIDIA RTX PRO 6000 Blackwell 96 GB`, `64` workers `[32+32]`, `11.5 GiB` VRAM). They are live interim telemetry, not a final Holdout scorecard.

Before Update 1, the `v3.0.0` stack cleared both purity and CPU latency checks:

- **Gate-0 `SANITY_405` (`45` seeds × `9` bosses)**: **`1/405 (0.25%)` @ `4,139.5 SPS`** (`1/45` EoW `2.22%`, `0/45` across all other eight bosses, `0` Classic/`EoC` dashes — PASS).
- **Actor-Only Opset-18 ONNX (`3,379,321` exported actor / `3,869,468` total params)**: **`0.5993 ms`** median (`p95 = 0.6073 ms`) on Colab G4 vCPU and **`1.058 ms`** on local host CPU (`init_max_abs_diff = 1.43e-06 < 1e-4`, `0` privileged nodes). Despite `+33%` more total parameters than `V3`, sparse Top-2 routing and dynamic prefix slicing actually cut local ONNX latency down from `1.392 ms` to `1.058 ms` (and `0.7468 ms` to `0.5993 ms` on G4).

At **`Update 1,899 / 3,908`** (**`31,096,665 / 64,000,000` steps = `48.59%`**, `15,112` episodes), throughput holds **`3,537.6 RollSPS`** (`7,075.2` server TPS) and **`2,522.4 E2E SPS`** (`roll = 4.63 s`, `ppo = 1.864 s`)—`+21%` faster end-to-end than `v2.0.0`.

| Live Telemetry Signal (`Update 1,899`, `31.10M` Steps) | Measured Value | Health Band |
| :--- | :--- | :--- |
| **Throughput (`RollSPS` / `E2E SPS`)** | **`3,537.6`** / **`2,522.4`** (`7,075.2` TPS) | Sustained `[32+32]` lockstep |
| **Losses (`PG` / `VF` / `AuxPriv`)** | `-0.0036` / `0.0035` / `0.00969` (`0.0044–0.0135`) | Finite, low-variance |
| **Policy Entropy & Aim Std** | `EntD = 2.9027`, `EntA = 0.7723`, `AimStd ≈ 0.274` | `Frz = 0.2%` |
| **4-Group K3 KL (`mob / trig / ptr / cont`)** | `0.00334` / `0.00244` / `0.00149` / `0.01073` | `< 0.015` disc / `< 0.10` cont |
| **MoE-12 Balance & Share Range** | `balance_loss = 0.12441`, **`8.27%–8.38%`** / expert | Uniform `8.33%` (zero collapse) |
| **81-Bucket PLR Split** | `S4 62.0%` (`Tw 19.3`, `De 22.4`, `Pr 20.4`), `Pre-HM 38.0%` | `Cls 49.3 / Exp 28.7 / Mas 22.0%` |

Every RL engineer who wires up sparse MoE dreads expert collapse by update 100. Halfway through this scratch run, `TacticalMoEActorTrunkV4` sits right against the theoretical maximum Shannon entropy $\ln(12) \approx 2.484907$, with all `12` experts holding **`8.27%–8.38%`** share:

$$
H_{\text{marg}} = 2.4849, \qquad H_{\text{step}} = 2.4845, \qquad H_{\max} = \ln(12) \approx 2.4849
$$

### Watching Skills Wake Up From Scratch (`Val126`, `0M → 30.29M`)

Starting cold from random weights across nine bosses simultaneously produces a clear, layered wake-up on periodic `VAL_SPECS_126` probes. Pre-Hardmode broke open first—`12.28M` (`9.7%`) → `15.55M` (`20.8%`, `QB 75%`, `BoC 50%`) → peak **`23.74M` (`25.0%`**, `QB 66.7%`, `BoC 58.3%`, `Skel 16.7%`, `EoC 8.3%`), holding `19.4%` at `30.29M` (`BoC 66.7%`, `EoC 25.0%`, `QB 16.7%`, `WoF 8.3%`).

Then the Mechanical Trio started falling: Twins broke the ice at `19.65M` (`5.6%`) → `25.38M` (`16.7%`), and by **`29.48M` (`Stage-4 = 7.4%`)**, **all three Mechanical Bosses had been killed from pure random weights** (`Twins 11.1%`, `Destroyer 5.6%`, `Prime 5.6%`). Right now `best_saved_step = 20,467,172` leads on combined 9-boss smooth score (`-1.7965`: `All-9 = 14.29%`, `PreHM-6 = 23.61%`, `Stage-4 = 1.85%`), with the latest Atomic Drive Zero-Loss Resume savepoint committed at `step = 30,294,043` (`Update 1,850`, `2026-12-01T14:26:47Z`, `vm_gen = 1`, `prev_backup = True`).

## Closing the Road to Moon Lord

The next step is clear: finish this `64M`-step `v3.0.0` scratch foundation, then run continual-PLR refinement until `FractalNetV4` clears all `30/30` Stage-4 release gates—cracking Master Skeletron Prime and closing the `21.34 pp` Corruption gap without losing Pre-Hardmode retention.

Paying the clean-sheet protocol tax now means we won't pay it again for the endgame. `Schema v3.0.0` (`FRC3`) already reserves entity tokens `44..64` and `privileged_state[84..95]` for **Plantera, Golem, Empress of Light, Lunatic Cultist, and Moon Lord**. Once `NodeSlayer` finishes that boss ladder and plugs into `FractalRoot` alongside `NodeDelver` and `NodeArchitect`, FirstFractal becomes a complete, zero-cheat, pure-vanilla agent playing Terraria from fresh spawn to Moon Lord on any seed.

## Series Navigation

- **Previous**: [Part 5: From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
- **Next**: *End of series*

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. **FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress** *(Current)*
