---
title: 'RUNNER // 00 (5/5): Fixing “Great Visuals, Weak Gameplay” — 3A Core Overhaul, FMOD × Gemini AI Audio & Live Wave 2 Progress'
description: 'Live Dec 13 dispatch (Conv #19–22): diagnosing why a 9.11/10-visual vertical slice still felt flat to play, landing Wave 1 (commit 67efa3f: ITimeScaleArbiter, starter trigger-chains, decoupled Boss math), building a 5-bank FMOD + Gemini/Lyria/Veo audio pipeline (230 raw files), and launching Wave 2.'
pubDate: 2026-12-13T09:30:00Z
tags: ['RUNNER // 00', 'Gameplay Systems', 'Game Balance', 'FMOD', 'Gemini API', 'Devlog']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

> [!NOTE] Series Dispatch: RUNNER // 00 (Live Dec 13 Update)
> **Part 5 of 5 (Series Ongoing)** — Covering **Conversations #19, #20, #21, and #22** from **December 13, 2026**: the brutal "great visuals, weak gameplay" audit, **Wave 1** (`67efa3f`, 141 files), the parallel **FMOD × Gemini API** audio pipeline (`230` raw files on disk), and **Wave 2** currently executing in parallel.
>
> 中文版：[阅读中文版（5/5）](/zh/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)

After six days of chasing zero-GC frame times, `9.11/10` visual sign-offs, and 108 ScriptableObjects, **Conv #19** (`2026-12-13`) opened with the most important sentence in the entire 22-conversation history:

> *"Look at the current project and the first level—tell me everything that's lacking or missing, prioritized. Honestly, the gameplay feels terrible right now."* — **Conv #19**

That audit revealed a classic trap: **high production polish can hide broken core loops until you play Level 1-1 end to end.** Here is what a full read-only autopsy uncovered—and how two parallel, file-isolated swarms immediately went to work on it today.

<figure>
  <img src="/diagrams/en/r00-05-timescale-arbiter-and-fmod-audio.svg" alt="RUNNER // 00 ITimeScaleArbiter 6-layer zero-GC lease hierarchy and FMOD 5-bank mixing and Gemini AI audio pipeline" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 5.1: Dec 13 dual-track engineering — <code>ITimeScaleArbiter</code> replacing 9 competing <code>Time.timeScale</code> writers (left) alongside the 5-bank FMOD + Gemini/Lyria/DSP/Veo audio architecture (right).</figcaption>
</figure>

## 1. What the Gameplay Audit Found (Why Level 1-1 Felt Flat)

The read-only audit surfaced seven concrete mechanical disconnects:
1. **9 Competing `Time.timeScale` Writers:** `IsometricCameraRig.Update()` unconditionally wrote `Time.timeScale = 1f` when hitstop expired—**unpausing combat right behind open Workbench/Black Market modals** and clipping `Halcyon`'s `2.5s` Deadeye slow-mo at `1.25s`. Meanwhile, modals snapshotted `_savedTimeScale`, **permanently locking the game at `0.05×`–`0.35×` speed** if opened during hitstop!
2. **Broken Weapon Math & Empty Layer 1-1 Decks:** `Beam` weapons sat at `54–72 DPS` (`R08` epic dealt half the DPS of a starter gun) while `R10 Hydra` double-dipped its `0.75×` splash to `256.7 DPS`. Worse, every hero spawned in Layer 1-1 with **empty weapon slots**, hiding the entire Noita trigger-chain gimmick until deep into a run.
3. **Hostile Heat Math:** `Longwatch`, `Scatter`, `Mortar`, and `DroneBeacon` generated *negative net heat*, making it literally impossible to ever enter the `[60..88]` Active-Vent sweet spot!
4. **Coupled Scaling & 1-Second Trash Mobs:** Linearly coupling enemy HP and Damage (`S = 1.76–2.024`) let Layer 1-4 mobs hit for `45–56.7` (two-shotting a 100 HP player) while `ExecutorBoss` melted in 10 seconds at `2,328 HP`—and enemies died before their `req = 3 / 8.5–13.5s` ultimates ever fired.
5. **Missing Roguelite Loop & Zero Sound:** No room-clear 3-choice rewards, no mid-run healing, broken procedural Black Market, and complete silence.

To fix everything fast without merge collisions, we split December 13 into **two strictly isolated parallel swarms**:
- **Track A (Gameplay Wave 1 & 2):** Touches `Assets/_Runner00/` and `Assets/Resources/Localization/` only—strictly forbidden from touching `RawAudio/`, `Tools/Audio/`, or `docs/Audio/`.
- **Track B (FMOD × Gemini Audio):** Owns `RawAudio/`, `Tools/Audio/`, and `docs/Audio/`, consuming the discrete, **0 B GC** `EventBus<T>` and MessagePipe contracts locked in Track A's Milestone 0.

## 2. Track A — Wave 1 Core Overhaul (`67efa3f`, 141 Files, `+22,541 / -1,664`)

Completed and pushed today in **Conv #21 (`67efa3f`)**:

### Single `ITimeScaleArbiter` (`TimeScaleArbiter.cs`)
Instead of 9 scripts fighting over `Time.timeScale`, `TimeScaleArbiter` maintains a fixed **`LeaseEntry[32]`** value-type array (`0 B` GC) with strict layer dominance:
`HardPause (0f) == Modal (0f) > HitStop > TacticalSlowMo > DevOverride > Normal (1.0f)`.

```csharp
// Assets/_Runner00/Scripts/Core/TimeScaleArbiter.cs
// Freeze all unscaled HitStop / TacticalSlowMo countdowns & ease-outs while hard-paused or inside a modal.
if (_isHardPaused || dt <= 0f)
{
    return;
}
```

Whenever `IsHardPaused` is true, `UnscaledGameplayDeltaTime` returns `0f` (so `Deadeye` and `CounterPulse` never bleed out in menus), `Time.fixedDeltaTime` scales safely, and closing a modal recomputes live active leases instead of restoring a stale snapshot.

<figure>
  <img src="/images/runner00/combat-active-vent-sweetspot.webp" alt="Melee combat around the rebalanced [60..88] Active-Vent sweet spot bracket and spatial foot ring" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 5.2: Active-Vent combat rebalanced — all 30 weapons now generate <code>18–26 Heat/s</code> into a <code>[60..88]</code> sweet-spot window with dynamic cool delay and zero high-heat deck lockups.</figcaption>
</figure>

### Instant Buildcraft, Decoupled Scaling & Rebuilt `EXECUTOR`
- **All 9 Heroes Pre-Slotted (`0` New SOs):** Every operative now drops into Layer 1-1 with 2 curated `StartingComponents` matching their archetype (`NOVA` opens with `C11 On-Hit Relay + C01 Spark Bolt`, `KAGE` with `C13 Shockwave Edge + C14 Riposte Coil`, `FORGE` with `C27 Link Beam + C29 Repair Nanites`), preserving the `108`-SO invariant.
- **Decoupled Floor Curves (`1-1` → `1-4`):** Enemy `HpScale` climbs steadily (`1.00 → 1.38 → 1.85 → 2.40`) while `DmgScale` stays softly capped (`1.00 → 1.08 → 1.18 → 1.28`, max `1.35×`) so late rooms feel intense without unfair two-shots.
- **`EXECUTOR` Boss Rebuilt (`13,000 HP`, 50–70s Fight):** Tuned to `2.50×` HP scale and max `36 dmg` hits with capped Phase 2 reinforcements (`<= 2`), plus 3-choice room rewards (`RoomRewardOfferEvent`, 0 B GC), `NanoRepair` healing, Protocol Lv.0–10, Loop 2+, and **17** discrete 0-B `EventBus<T>` hooks ready for audio.

<figure>
  <img src="/images/runner00/boss-intro-executor.webp" alt="EXECUTOR Sector Warden Threat Class Omega boss intro card in RUNNER // 00" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 5.3: <code>EXECUTOR // SECTOR WARDEN</code> — rebuilt around a <code>13,000 HP</code> two-phase duel with capped burst damage and skippable intro choreography.</figcaption>
</figure>

## 3. Track B — FMOD × Gemini API (`google-genai`) Audio Pipeline (Conv #20)

Running alongside Gameplay Wave 1, **Conv #20** stood up a complete interactive audio architecture documented in [`RUNNER00_FMOD_Audio_Bible.md`](https://github.com/laolarou726/Runner00/blob/main/docs/Audio/RUNNER00_FMOD_Audio_Bible.md) (`v1.5.0`) and `Tools/Audio/audio_manifest.json`:

- **5-Bank / 12-Bus / 4-VCA Topology (`< 58 MB` Total RAM):** `Master`, `UI_And_VO` (`26` assets), `Core_Combat` (`92`, all `FADPCM`), `Chapter01_Factory` (`28`), and streaming `Music_Chapter01` (`15`, `<= 5.5 MB` RAM)—covering **161** manifest entries (**230** raw WAV/cached files already generated on disk across `Ambient`, `BGM`, `SFX`, `Stingers`, and `VO`).
- **`2.2–4.8 kHz` Readability Mixing:** Every BGM track carves a `-4.0 dB` EQ pocket at `3.2 kHz` (`Q = 1.0`) so `-10.0 LUFS` Hostile 3-Tier Telegraphs (`bus:/SFX/Telegraphs`) and `-14.0 LUFS` AI System VO (`bus:/VO`) stay crystal-clear—backed by real-time FMOD sidechain ducking (`SC-01`: `4.5:1`, **`6 ms` attack**, `160 ms` release, `-6.5 dB` max GR).
- **Iterative AI + DSP Synthesis (Not One-Shot Prompts):**
  - **Lyria 3.5 BGM (`generate_bgm_lyria.py`):** Went through 6 candid revisions after ear-testing: *"too heavy"* → *"sounds like a stock trailer template, reference Terraria OST"* → *"a bit too cheerful"* → locked on a crisp, zero-distortion D-minor Terraria-inspired synth game OST (`9` tracks + `39` raw iterations).
  - **Modular 3-Layer DSP + Veo 3.1 Foley (`generate_sfx_dsp.py`, `veo_foley_prompts.md`):** Pure `numpy + scipy` 3-layer synthesis produced **160** combat/UI SFX variants, paired with **18** Veo 3.1 physical foley prompts and **12** cold English AI Announcer lines via Gemini TTS (`generate_announcer_tts.py`).

## 4. Live Status as of This Post & What Comes Next (Wave 2)

While `67efa3f` landed the Wave 1 overhaul, an immediate deep read-only post-Wave-1 audit (**Conv #19**) caught **14 P0 + 11 P1 + P2** edge-case regressions (combat math interactions, status lifecycle leaks, UI modal lock edge cases, and test pollution).

Right now, **Conv #22 (`Runner00 Wave 2`)**—a 6-worker parallel swarm with an independent monitor—is actively clearing every P0/P1 item while **Track B** prepares Stage 4/5 (offline `-1.0 dBTP` / `48 kHz 16-bit WAV` mastering + the `FmodAudioService` UniTask/R3/MessagePipe runtime bridge).

That brings this 22-conversation audit right up to the present moment. When Wave 2 lands and FMOD goes live in-engine, we'll be back with **Part 6**!

---

### Series Navigation

1. [RUNNER // 00 (1/5): Seven Days, 22 AI Swarm Sessions, Concept-Driven Unity 6 Pipeline & Curing HiDPI Blur](/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)
2. [RUNNER // 00 (2/5): Zero-GC Unity 6 Architecture — 19-Library Cysharp Stack, 0-Singleton VContainer, UnityHFSM & Why We Reverted GRD](/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)
3. [RUNNER // 00 (3/5): Anti-Bullet-Spam 4-Layer GPU VFX, Combat Juice & the URP 17 RenderGraph Reflection Burn-In Autopsy](/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)
4. [RUNNER // 00 (4/5): BONE / ACID / BLOOD Spatial UI, 9-Hero Noita Trigger-Chain Loadout & 4-Layer Procedural Factory](/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)
5. **RUNNER // 00 (5/5): Fixing “Great Visuals, Weak Gameplay” — 3A Core Overhaul, FMOD × Gemini AI Audio & Live Wave 2 Progress** *(This Post — Ongoing)*
