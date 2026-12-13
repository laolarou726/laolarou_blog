---
title: 'RUNNER // 00 (4/5): BONE / ACID / BLOOD Spatial UI, 9-Hero Noita Trigger-Chain Loadout & 4-Layer Procedural Factory'
description: 'Inside Conv #12, #14, and #15 (plus commits 21d591c..6f750bd): replacing PPT menus with analytical-AA chamfered UI and Dual-Kawase frosted glass, building a zero-GC Noita trigger-chain deck across 9 heroes and 30 weapons, and generating a 4-layer procedural factory.'
pubDate: 2026-12-11T08:00:00Z
tags: ['RUNNER // 00', 'UI Architecture', 'Roguelite', 'Procedural Generation', 'Noita', 'Localization']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series Dispatch: RUNNER // 00
> **Part 4 of 5** — Covering **Conversations #12, #14, and #15** plus commits `21d591c..6f750bd`: open-arena lockdown pacing, the **BONE / ACID / BLOOD** UI overhaul, the **9-hero / 30-weapon Noita trigger-chain deck** (`108` ScriptableObjects), and the **4-layer procedural Factory** with post-game telemetry charts and 4-locale localization.
>
> 中文版：[阅读中文版（4/5）](/zh/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)

In **Conv #12 & #14**, the playtest critiques shifted from pixels to flow and layout:

> *"Arena props feel cluttered—give me open combat sightlines guided by caution tape, lock rooms down until cleared, and tone down the dizzying camera shake. Also, the main menu looks really ugly—almost like a PowerPoint deck."*

That feedback kicked off three tightly coupled systems across December 9–10: a **9.5/10** UI/UX overhaul inspired by *Cyberpunk: Edgerunners* × Bungie's *Marathon*, a **Noita-style zero-GC trigger-chain loadout system** spanning 9 playable operatives, and a **4-layer procedural factory generator**.

<figure>
  <img src="/diagrams/en/r00-04-noita-deck-and-factory-loop.svg" alt="RUNNER // 00 TriggerChainEvaluator zero-alloc Noita deck execution flow, 4-layer procedural factory scaling, and 9 operatives roster" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.1: Zero-alloc <code>TriggerChainEvaluator.EvaluatePull()</code> execution flow (top), 4-layer procedural Chapter 01 progression (bottom-left), and the 9-operative / 108-SO content matrix (bottom-right).</figcaption>
</figure>

## 1. BONE / ACID / BLOOD: Curing "PowerPoint Menus" & Building Spatial UI

Instead of dropping static PNG frames onto a Canvas, `Runner00.UI` renders its entire interface procedurally in code over a crisp **BONE / ACID / BLOOD** palette (`RunnerUITheme.cs`) paired with `Barlow Condensed` display type and tabular `JetBrains Mono` telemetry:

- **Color Grammar:** `Ink` (`#07080A`), `Bone` (`#EDE9DF`), `Acid` (`#D4FF00` for primary confirms, active vent sweet-spot, PTS), `Blood` (`#FF2A55` for damage trails, lockdown pills, force-hack hazard), `Volt` (`#00E5FF` for dash charges, overclock, RAM), and `Heat` (`#FFB800`).
- **Procedural Analytical-AA Polygons (`RunnerUIShape`):** A custom `MaskableGraphic` rendering 45-degree chamfered corners (`CutTL/TR/BR/BL`), parallelogram `Skew`, hairline borders, and hazard stripes—mirrored 1:1 into `RunnerUIOffscreenMeshProxy` so EditMode capture tests see the exact same pixels as live Play Mode.
- **Live Dual-Kawase Frosted Glass:** `FrostedBlurRenderFeature.cs` publishes a persistent 1/4-res `_GlobalDualKawaseBlurTex` (`AfterRenderingPostProcessing`) and re-binds it to the Overlay `UI_Camera` with `AllowPassCulling(false)` so `UIFrostedPolycarbonate.shader` blurs the real 3D scene behind modal windows.
- **Spatial Foot Ring (`SpatialFootRingSDF.shader`):** Keeps `>94%` of the combat screen completely unobstructed by projecting dash charges, heat arcs, and the `[R]` Active-Vent sweet-spot bracket directly around the operative's feet.
- **Anti-Misclick Ergonomics:** Two-step `2.0s` confirmation on destructive menu buttons (`UiMenuRail`), a `0.60s` hold-to-confirm bar on `FORCE-HACK`, and a **3-click (`1.2s` window) Dismantle** interaction with animated crack overlays returning `round(price × 0.35)` PTS after safely ejecting slotted cards back to the stash.

<figure>
  <img src="/images/runner00/ui-workbench-trigger-chain.webp" alt="Armory Workbench modal showing HF-7 Thermal Katana 4-slot Noita deck, component stash, and 3-click Dismantle crack overlay" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.2: The <code>[TAB]</code> Armory Workbench — inspect the <code>Trigger-Chain Deck</code> live, slot <code>MUL / ACT / TRG / MOD</code> cards, or 3-click dismantle spares with a red crack-overlay confirmation.</figcaption>
</figure>

<figure>
  <img src="/images/runner00/ui-blackmarket-exchange.webp" alt="Black Market Fixer Exchange modal showing procedural weapon cards, stat comparison deltas, and BONE/ACID/BLOOD styling" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.3: <code>BLACK MARKET // FIXER EXCHANGE</code> — procedural weapon &amp; module cards with live stat-delta comparison against your equipped primary.</figcaption>
</figure>

## 2. 9 Operatives, 30 Weapons & Zero-GC Noita Trigger-Chain Decks (Conv #15)

In **Conv #15 (`c8eb0fe`)**, we retired the placeholder `UNIT_00` rig and expanded the game to **9 distinct operatives** across 3 archetypes—**Melee** (`KAGE "Ronin"`, `BASTION "Bulwark"`, `VIPER "Lash"`), **Ranged** (`HALCYON "Longshot"`, `RIOT "Torque"`, `NOVA "Flux"`), and **Summon** (`ORACLE "Hivemind"`, `FORGE "Wrench"`, `WRAITH "Echo"`).

Two engineering rules stopped content creation from exploding into unmaintainable spaghetti:
1. **Single `RunnerController` + 18-Joint `VisualRoot` Swap:** All 9 heroes share one combat controller; switching characters hot-swaps the 18-joint `CHR_<Id>` visual prefab, stats, starting weapon, and bespoke ability (`Phantom Draw`, `Deadeye` 0.35× slow-mo, `Mirror Legion` holo-decoys, etc.).
2. **3 Classes Power 30 Weapons:** Instead of writing 30 bespoke weapon scripts, the existing 3 behavior engines (`ThermalKatana`, `ModularRailgun`, `DroneBeacon`) read a unified `WeaponBehaviourProfile` across all **30** `WPN_*` assets—accompanied by **30** Trigger-Chain components and **30** Stat Modules (**108 ScriptableObjects total**).

At the heart of weapon customization sits `TriggerChainEvaluator` (`Assets/_Runner00/Scripts/Combat/Loadout/TriggerChain/TriggerChainEvaluator.cs`)—a pure C#, **zero-heap-allocation** Noita deck evaluator using pre-allocated scratch buffers:

```csharp
// Assets/_Runner00/Scripts/Combat/Loadout/TriggerChain/TriggerChainEvaluator.cs
// Reserve Shot 0 for the weapon's guaranteed base attack
plan.ShotCount = 1;
plan.Shots[0] = new CastShot
{
    Component = null,
    ParentShotIndex = -1,
    IsBaseAttack = true,
    IsTriggerCarrier = false,
    Depth = 0,
    DamageMultiplier = 1f
};
```

Look at two subtle invariants baked directly into `EvaluatePull`:
- **Shot 0 Never Starves:** Even if your weapon slots are empty or full of modifiers, your base weapon attack is always `Shots[0]`.
- **Atomic Heat Rollback & Fair Recharge:** If `totalHeat > availableHeat`, the evaluator restores `_cursor = savedCursor` and `_rng = savedRng` without corrupting the deck state—and `RechargeTime` wrap overhead is applied *only* when a multi-pull `Action`/`Trigger` cycle actually wraps, never punishing simple modifier-only starter decks with a half-second reload stall.

## 3. Four-Layer Procedural Factory, Tactical Minimap & Neural Archives (`2d3f790`, `6f750bd`)

Once the core vertical slice worked, commits `2d3f790` and `6f750bd` stitched the rooms into a real roguelite run:
- **Procedural Chapter 01 (Layers `1-1` to `1-4`):** Every run procedurally lays out connected factory sectors (`STR`, `LAB`, `CRY`, `MKT`, `ELV` freight elevator) rendered through a custom **tactical minimap shader HUD** (`ProceduralQACapture` verified).
- **Freight Elevator Transit & Post-Game Telemetry:** Clearing a layer rides the freight elevator through a seamless transit screen into escalating enemy tiers—ending in a multi-chart **Performance Report** plotting a per-room **Combat DPS Timeline**, **Layer Progression bars**, a **6-axis Combat Profile radar**, and a **Damage Type Spectrum donut**, feeding permanent `MetaData` into the **Neural Archives** codex across **4 languages**.

<figure>
  <img src="/images/runner00/procedural-factory-room.webp" alt="Procedural Factory 1-2 Cargo Depot room with tactical minimap shader HUD and caution-tape open arena sightlines" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.4: <code>FACTORY 1-2 // SECTOR CARGO DEPOT</code> — procedurally assembled room layout with open combat sightlines, caution-tape perimeter wayfinding, and the tactical minimap HUD top-right.</figcaption>
</figure>

<figure>
  <img src="/images/runner00/postgame-summary-charts.webp" alt="Post-mission Performance Report screen with Combat DPS Timeline, Layer 1-1 to 1-4 bars, 6-axis radar, and damage spectrum donut" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.5: Post-run telemetry — tracking Combat DPS across <code>1-1 → 1-4</code>, a 6-axis playstyle radar, and kinetic/thermal/electric/void/glitch damage breakdown.</figcaption>
</figure>

On paper, RUNNER // 00 now looked like a polished vertical slice. Then I actually sat down and played Layer 1-1 from start to finish on December 13—and immediately hit a wall. In [Part 5](/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2), we enter the **live December 13 dispatch**: fixing *"great visuals, weak gameplay"*, launching a parallel **FMOD × Gemini/Lyria/Veo AI audio pipeline**, and tracking **Wave 2** as it executes.

---

### Series Navigation

1. [RUNNER // 00 (1/5): Seven Days, 22 AI Swarm Sessions, Concept-Driven Unity 6 Pipeline & Curing HiDPI Blur](/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)
2. [RUNNER // 00 (2/5): Zero-GC Unity 6 Architecture — 19-Library Cysharp Stack, 0-Singleton VContainer, UnityHFSM & Why We Reverted GRD](/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)
3. [RUNNER // 00 (3/5): Anti-Bullet-Spam 4-Layer GPU VFX, Combat Juice & the URP 17 RenderGraph Reflection Burn-In Autopsy](/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)
4. **RUNNER // 00 (4/5): BONE / ACID / BLOOD Spatial UI, 9-Hero Noita Trigger-Chain Loadout & 4-Layer Procedural Factory** *(This Post)*
5. [RUNNER // 00 (5/5): Fixing “Great Visuals, Weak Gameplay” — 3A Core Overhaul, FMOD × Gemini AI Audio & Live Wave 2 Progress](/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)
