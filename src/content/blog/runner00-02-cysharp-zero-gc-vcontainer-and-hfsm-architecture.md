---
title: 'RUNNER // 00 (2/5): Zero-GC Unity 6 Architecture — 19-Library Cysharp Stack, 0-Singleton VContainer, UnityHFSM & Why We Reverted GRD'
description: 'Inside Conv #07–08: refactoring RUNNER // 00 onto ZLogger, ZLinq, UniTask, R3, MessagePipe, VContainer, LitMotion, ZString, ObservableCollections, and UnityHFSM—cutting P99 combat GC by 91–94%, fixing 178.65 MB of native leaks, and empirically reverting Unity 6 GPU Resident Drawer.'
pubDate: 2026-12-09T08:00:00Z
tags: ['RUNNER // 00', 'Unity 6', 'Cysharp', 'VContainer', 'Zero-GC', 'Systems Architecture']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series Dispatch: RUNNER // 00
> **Part 2 of 5** — Covering **Conversations #07 & #08** (`dc4d934..a1068c5`), where we rebuilt the entire Unity 6 codebase around an acyclic 8-assembly DAG, a **19-library** Cysharp + DI + Profiling stack, **0/18** runtime singletons, and empirical RTX 5090 benchmarks.
>
> 中文版：[阅读中文版（2/5）](/zh/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)

Early vertical slices always accumulate architectural debt fast: `static Instance` singletons everywhere, `StartCoroutine` chains, `UnityEngine.Debug.Log` string interpolation in combat loops, `System.Linq` closures, and `FindFirstObjectByType` lookups hiding scene coupling.

In **Conv #07 & #08** (`2026-12-08` to `2026-12-09`), we made a deliberate engineering stop: preserve gameplay behavior 1:1 while methodically migrating the entire repository onto Cysharp's modern .NET stack and Unity 6's profiling/DI tooling across **80+ atomic commits**—all governed by an **890-line** living architecture manual ([`docs/CysharpGuidelines.md`](https://github.com/laolarou726/Runner00/blob/main/docs/CysharpGuidelines.md)).

<figure>
  <img src="/diagrams/en/r00-02-cysharp-stack-and-gc-benchmark.svg" alt="RUNNER // 00 8-assembly DAG, 19-library Cysharp guardrails, Phase 0 vs Stage 3 GC benchmark bars, and GPU Resident Drawer rollback summary" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 2.1: Strict 8-assembly dependency DAG (top-left), Phase 0 vs. Stage 3 RTX 5090 telemetry (top-right), enforced library guardrails (bottom-left), and why GPU Resident Drawer was benchmarked and reverted (bottom-right).</figcaption>
</figure>

## 1. The 8-Assembly DAG & Dual `System.Linq` Ban

Most Unity repos live inside a single `Assembly-CSharp.dll`. In RUNNER // 00, runtime boundaries are hard-enforced by `.asmdef` files plus root `csc.rsp` (`-langversion:10`):

```mermaid
flowchart TB
    Core["Runner00.Core (R3, UniTask, VContainer, MessagePipe, ZLogger)"]
    Rend["Runner00.Rendering (URP 17.7, VFX Graph, Burst)"]
    Comb["Runner00.Combat (Weapons, TriggerChain, Drones, Alchemy)"]
    Prog["Runner00.Progression (14x UnityHFSM, Rooms, AI Navigation)"]
    UI["Runner00.UI (RunnerUIShape, LitMotion, SDF HUD)"]
    Dev["Runner00.DevTools (DEBUG-only: Graphy + IngameDebugConsole)"]
    Core --> Rend
    Core --> Comb
    Rend --> Comb
    Core --> Prog
    Rend --> Prog
    Comb --> Prog
    Core --> UI
    Comb --> UI
    Prog --> UI
    Prog --> Dev
```

Notice two critical design choices in that graph:
1. **`Runner00.DevTools` has `"defineConstraints": ["DEBUG"]`** and `"autoReferenced": false`. Graphy (`v4.0.0`), `IngameDebugConsole` (`v1.9.1`), and all 6 VContainer cheat commands (`spawn`, `give`, `seed`, `room`, `god`, `timescale`) vanish completely from Release builds with **0 bytes** of footprint.
2. **Dual runtime `System.Linq` prohibition:** It is not enough to ask contributors nicely to use `ZLinq` (`1.6.1`) instead of `System.Linq`. We wired **both** `BannedApiAnalyzers 3.3.4` (`RS0030`) at compile time **and** an automated `Mono.Cecil` IL inspection NUnit test that fails the build if a single `System.Linq.Enumerable` call sneaks into any runtime assembly.

## 2. The 19-Library Stack in Practice (Without Over-Engineering)

Every library earned its keep by replacing a measurable bottleneck or leak, while explicitly documenting *"Don't Use Here"* boundaries in `CysharpGuidelines.md`:

- **ZLogger `2.6.2` + ZString `2.6.0`:** Central `RunnerLog` facade with **0** `Debug.Log*` calls left in `_Runner00`, compile-time stripped outside `UNITY_EDITOR || DEBUG` while preserving all 13 CI sentinel markers via `RunnerLog.Sentinel`. `ZString` cut `-93` net lines from `RunnerDebugOverlay` formatting.
- **UniTask `2.5.11`:** Eliminated **100%** of `StartCoroutine` calls. Moving `RunSessionManager` rebirth onto `Channel<RunTransitionRequest>` fixed a real `_isRebirthing` state deadlock, while async `DamagePopupGlyphAtlas.BakeAtlasAsync` dropped `8 MB` of permanent CPU RAM (`non-readable` texture upload) and fixed a missing `'?'` glyph.
- **R3 `1.3.1` + MessagePipe `1.8.2` + ObservableCollections `3.3.4`:** `EventBus<T>` runs over R3 `Subject<T>` (`0 B/publish`) with an explicit Domain-Reload `EventBusRegistry`. Keyed MessagePipe handles `WeaponSlotChangedMessage`, `RoomEncounterSignal`, and `BlackMarketTransactionHandler`; `ObservableList<T>` binds `InstalledKits`, `AliveEnemies`, and `BlackMarketController.ActiveStock` directly to views. Post-exit automated tests assert **`MessagePipe = 0` and `R3.ObservableTracker = 0`**.
- **LitMotion `v2.0.2`:** Drives one-shot juice tweens (ambush pulses, rebirth envelopes, pickup surges, warp materialization) via `RunnerMotionScheduler` backed by `ManualMotionDispatcher` so EditMode capture harnesses stay 100% deterministic—while explicitly *skipping* procedural rigs, camera springs, and Burst loops.
- **VContainer `1.19.0` + SourceGenerator (`0 / 18` Singletons):** Eliminated all **18** `public static T Instance` singletons (**701** runtime call sites → **0**), generated **54** reflection-free `*GeneratedInjector` types, and introduced 4 scoped factories (`IWeaponFactory`, `IDroneFactory`, `IEnemyFactory`, `IPickupFactory`).
  > *Real bug caught in live Play Mode:* `VerticalSliceLifetimeScope.Awake()` had an early-return on `!scene.isLoaded` that silently skipped dependency injection for **`146 / 161` scene objects** across Rooms 1–5 and 7! Catching that and resolving a `RunSessionManager <-> RandomizedEnemyDirector` circular `Lazy<T>` cycle bumped clean injection coverage to `161 / 161`.
- **UnityHFSM `v2.3.0` + `IRunRngService` + Alchemy `v2.1.1`:** Migrated all **14 / 14** enemy classes (including hierarchical `ExecutorBossController` Phase 1/2 `HybridStateMachine`) to zero-alloc `StateMachine<int, int, int>` verified at **`0 B` GC across 120 ticks** (`0.021–0.070 ms/fr`). Replaced 35 `UnityEngine.Random` and 8 `System.Random` calls with 6 deterministic `Unity.Mathematics.Random` streams (`IRunRngService`), and upgraded all 6 config `ScriptableObject` inspectors with Alchemy metadata attributes (**0** `.asset` YAML diffs).
- **Memory Profiler & Project Auditor (`bff7e7c`):** Eliminated **`178.65 MB`** of orphaned native `Texture2D`/`Mesh`/`Material` leaks across Editor domain reloads by wiring `AssemblyReloadEvents.beforeAssemblyReload` across all 17 runtime native asset owners—enforced by `7 / 7` `NativeAssetLeakTests` and **0** compiler warnings repo-wide.

<figure>
  <img src="/images/runner00/workshop-spatial-hud.webp" alt="Live Workshop combat scene in RUNNER // 00 with RiotAegis, EnforcerGrunt, spatial foot ring, and tactical minimap" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 2.2: Worst-case combat stress scenario running over the refactored zero-GC stack: <code>0 / 0 / 0</code> GC collections over 720 consecutive frames with sub-10ms P50 frame times on RTX 5090 DX12.</figcaption>
</figure>

## 3. RTX 5090 Empirical Telemetry: Phase 0 vs. Stage 3 Final (`d90261a`)

Measured on `Runner00_VerticalSlice.unity` (`16` enemies / `12` archetypes, `seed = 20260408`, RTX 5090 D3D12, `2205×1078`) via `Unity.Profiling.ProfilerRecorder`:

| Metric | Phase 0 Baseline | Phase 12 (`861de17`) | Stage 3 Final (`d90261a`) | Delta vs. Phase 0 |
| :--- | ---: | ---: | ---: | :--- |
| **Automated Tests** *(Edit / Play / Custom)* | `0 / 0 / 3` | `66 / 0 / 3` | **`96 / 3 / 3`** | `+99` tests |
| **Compiler Warnings** *(repo-wide)* | `8+` | `8` | **`0`** | **`-100%`** |
| **Runtime Singletons** | `18` (`701` calls) | `18` | **`0`** | **`-100%`** |
| **Win A Idle GC** *(avg / P50 B/fr)* | `21,994 / 25,225` | `10,346 / 9,893` | **`10,968 / 9,885`** | **`-50.1% / -60.8%`** *(~203 FPS)* |
| **Win B Combat GC** *(avg / P50 / P99 B/fr)* | `38,093 / 28,031 / 539,444` | `13,682 / 9,999 / 34,187` | **`15,269 / 9,991 / 47,769`**\* | **`-59.9% / -64.4% / -91.1%`** |
| **Win B Alloc Count P99** *(/fr)* | `13,374` | `280` | **`466`**\* | **`-96.5%`** |
| **Managed Heap Growth** *(Combat)* | `+2.69 MB/s` | `+0.70 MB/s` | **`+0.25 MB/s`** | **`-90.7%`** |
| **Win C (Overlay OFF) P99 GC** *(B/fr)* | `517,274` | `29,849` | **`25,195`** | **`-95.1%`** |
| **`OnGUI` P50 Delta** *(B / allocs / ms)* | `+16,054 B / +110 / +0.383` | `+1,240 B / +10 / +0.146` | **`+1,232 B / +10 / +0.129`** | **`-92.3%` bytes / `-66.3%` ms** |
| **GC Collections** *(720 frames, Gen 0/1/2)* | — | `0 / 0 / 0` | **`0 / 0 / 0`** | Zero hitches |

*\*Stage 3 deterministic RNG ran at `412.6` avg / `698` max concurrent projectiles (~1.8× denser than Phase 12's `233.4` avg), while keeping 100% of 360 combat frames below `15.5 ms` (`> 60 FPS`).*

After subtracting baseline Editor + URP overhead, **total gameplay script GC across `Update` + `LateUpdate` settled at roughly `~99 B/frame`**.

## 4. Honest Autopsy: Why We Benchmarked and Reverted Unity 6 GPU Resident Drawer (GRD)

One of the best decisions in Conv #08 was treating Unity 6's **GPU Resident Drawer (GRD)** as an empirical hypothesis instead of blind hype.

We upgraded all 4 core scene shaders (`CelBase`, `StencilDecal`, `FrostedGlass`, `StylizedMetalGlass`—covering **97.4%** of the scene's `3,177` `MeshRenderer`s) to DOTS Instancing, switched `m_BrgStripping = 2` and `m_GPUResidentDrawerMode = 1`, and ran full A/B frame and pixel-diff benchmarks:

- **What improved:** Draw calls dropped dramatically—Idle `1,403.6 → 835.7` (`-40.5%`), Combat `2,494.2 → 1,961.9` (`-21.3%`)—and Combat GPU frame time fell `0.964 → 0.777 ms` (`-19.4%`).
- **Why it failed CPU:** Total CPU frame time **regressed**: Idle `5.417 → 5.784 ms` (**`+6.8%`**), Combat `10.315 → 10.819 ms` (**`+4.9%`**). `InstanceDataSystem` and BatchRendererGroup bookkeeping added `+0.42–0.59 ms` to the Main Thread—costing more than the SRP Batcher's already featherweight `1.32–1.46 ms` Render Thread cost.
- **Why it failed visuals:** Unity 6 GRD silently ignored `MaterialPropertyBlock` overrides on `InteractableVfxUtility`'s URP Unlit renderers, causing Exit Portal energy discs, laser bars, and capacitor glow rings to vanish completely (`MaxAbsDiff = 207/255`).

Rather than forcing a square peg into a round hole, we cleanly reverted those 6 files back to **SRP Batcher + native URP 17 RenderGraph** and documented the exact empirical threshold in `CysharpGuidelines.md`.

With the CPU and memory foundation rock solid, we could finally unleash heavy GPU rendering and VFX without stuttering. In [Part 3](/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev), we examine the anti-bullet-spam 4-layer GPU VFX overhaul and hunt down a bizarre URP RenderGraph VRAM burn-in bug.

---

### Series Navigation

1. [RUNNER // 00 (1/5): Seven Days, 22 AI Swarm Sessions, Concept-Driven Unity 6 Pipeline & Curing HiDPI Blur](/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)
2. **RUNNER // 00 (2/5): Zero-GC Unity 6 Architecture — 19-Library Cysharp Stack, 0-Singleton VContainer, UnityHFSM & Why We Reverted GRD** *(This Post)*
3. [RUNNER // 00 (3/5): Anti-Bullet-Spam 4-Layer GPU VFX, Combat Juice & the URP 17 RenderGraph Reflection Burn-In Autopsy](/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)
4. [RUNNER // 00 (4/5): BONE / ACID / BLOOD Spatial UI, 9-Hero Noita Trigger-Chain Loadout & 4-Layer Procedural Factory](/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)
5. [RUNNER // 00 (5/5): Fixing “Great Visuals, Weak Gameplay” — 3A Core Overhaul, FMOD × Gemini AI Audio & Live Wave 2 Progress](/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)
