---
title: 'Aegis Beacon (2/4): 100% Pure C++20 Slate — A Remedy Control-Inspired Minimalist UI'
description: 'Replacing UMG, CommonUI, and Blueprint MVVM with 100% Pure C++20 Slate: Remedy Control Swiss chrome, 10-layer quadratic progressive blur, 48 settings descriptors, F9 Glaze telemetry, and a zero-3D-render front-end gallery.'
pubDate: 2026-12-03T10:00:00Z
tags: ['Aegis Beacon', 'Unreal Engine 5', 'Slate', 'C++20', 'UI Architecture', 'Control']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

For many Unreal Engine teams, UMG Widget Blueprints feel inevitable—until you hit the realities of version control on binary `.uasset` layouts, `CommonUI` plugin entanglement, Blueprint VM binding boilerplate, and subtle Slate-to-UObject tick storms when thousands of entities update HUD counters every frame.

**Aegis Beacon** (*铁幕信标*) deletes the entire UMG layer cleanly. Across `Source/ABGame/Public/UI/` and `Private/UI/`—spanning the tactical HUD, progressive blur media kit, 5-tab Field Manual, System Menu, 48-entry Settings screen, Front-End gallery, and live `[F9]` performance profiler—there are **zero UMG `.uasset` widgets, zero `CommonUI` dependencies, and zero UMG MVVM viewmodels**. Every pixel is authored directly in **100% Pure C++20 Slate**.

<figure>
  <img src="/images/aegisbeacon/ui-field-manual.webp" alt="Aegis Beacon [H] Field Manual rendered in 100% Pure C++20 Slate with Control-inspired typography, dark frosted glass, 7px corner L-ticks, and 5 tabbed dossier sections" class="w-full h-auto" loading="eager" />
  <figcaption>Figure 2.1: The <code>1240 x 740</code> in-game <code>SABFieldManual</code> dossier modal (<code>[H]</code>)—zero border radius, hairline dividers, keyed scannable index rail (<code>01..05</code>), and sharp emergency-red status accents authored entirely in Slate C++20.</figcaption>
</figure>

## 1. Visual Grammar: Remedy *Control* Swiss Typography in C++20

Inspired by Remedy Entertainment's *Control* Federal Bureau of Control dossier aesthetic and classical Swiss typographic grids, Aegis Beacon treats tactical UI as **brutalist glass instrumentation** rather than ornate game chrome:

- **Strict `0px` Corner Geometry**: Zero rounded capsules on cards or modals; visual hierarchy comes strictly from `1px` perimeter hairlines, horizontal dividers, and typographic scale.
- **Monolithic Color Discipline (`ABTacticalStyle.cpp`)**:
  - `GlassFill`: `sRGB(10, 11, 13)` at `0.64` alpha (`GlassFillDense` at `0.82` alpha for dense overlays)
  - `Ink`: `sRGB(237, 237, 234)` off-white ink with high-contrast `SelectionFill = Ink @ 0.94`
  - `Accent`: `sRGB(228, 48, 38)` stark beacon red reserved strictly for active emergencies, hazard indicators, and key selection rails
  - `Miasma`: `sRGB(143, 163, 176)` cold desaturated steel tint echoing sub-arctic gorge fog
- **`SABGlassChromeOverlay` Surface Primitive (`ABTacticalSlatePrimitives.cpp`)**: Composites four thin vector layers inside every interactive glass frame—a vertical charcoal gradient fill, a **`1px` top glass sheen**, a **`1px` perimeter hairline**, and **`7px` L-shaped calibration corner ticks** (`alpha = 0.45`) anchoring panels onto the viewport like precision optics.

## 2. Unidirectional POD Telemetry & Custom `SLeafWidget` Radar

Because our Flecs simulation steps asynchronously on UE's worker pool, widgets never touch ECS entities or poll actor components in `Tick()`. Instead, UI state flows through a strict four-stage closed loop:

```mermaid
flowchart LR
    ECS["FABHudTelemetrySnapshot (Zero-Alloc POD)"] --> Model["FABTacticalHUDModel (20 Hz Diff Pump)"]
    Model --> Delegates["Multicast Delegates (Delta Only)"]
    Delegates --> Slate["Pure C++20 Slate HUD + SLeafWidget Radar"]
    Slate --> Cmd["EnqueueWorldCommand (Build / EMP / Wave)"]
    Cmd --> Worker["Flecs World Command Queue"]
```

Inside `ABRenderSnapshotBuffer.h`, `FABHudTelemetrySnapshot` packages scalar counters, drone squadron readiness (`FABDroneHudStatus Drones[8]`), and vertical gorge defense metrics into a **zero-heap-allocation POD buffer**—specifically including **32 height bins (`ProfileBinCount = 32`, `uint16`)** tracking active swarm density and beacon illumination from elevation `0 cm` up to `11,000 cm` (`110m`).

On the Unreal side:

1. **`FABTacticalHUDModel` (`TSharedFromThis`)** runs a conservative **20 Hz pump** inside `AABGorgePlayerController`, diffs scalar/profile fields against cached values, and triggers multicast Slate delegates *only when values change*.
2. **`SABGorgeProfileRadar` (`SLeafWidget`)** bypasses child slot hierarchies completely, overriding `OnPaint(...)` with direct `FSlateDrawElement::MakeLines` and `MakeBox` calls to plot vertical infiltration heat across the cliff height column with sub-millisecond Slate layout cost.
3. Player clicks never mutate world memory directly—buttons push typed command structs through `EnqueueWorldCommand(...)` back into Flecs on the next `TG_PrePhysics` boundary.

<figure>
  <img src="/diagrams/en/ab02-pure-slate-ui-stack.svg" alt="Aegis Beacon Pure C++20 Slate architecture diagram showing 20Hz POD telemetry flow, 10-band quadratic progressive blur weights, Control chrome anatomy, and 4 UI surfaces" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 2.2: Unidirectional ECS POD telemetry to Pure C++20 Slate, the 10-band <code>SABKitProgressiveBlur</code> quadratic attenuation curve, chrome layer tokens, and the four core UI surfaces.</figcaption>
</figure>

## 3. Why a Single `SBackgroundBlur` Breaks Over Snow — 10-Layer Progressive Blur

Over bright sub-arctic sky breaks and icy basalt highlights, UE's stock `SBackgroundBlur` produces a sharp rectangular discontinuity—a noisy frosted brick stamped clumsily onto the viewport.

Inside `Source/ABGame/Private/UI/Kit/SABKitMedia.cpp`, `SABKitProgressiveBlur` eliminates that hard edge optically by nesting **10 concentric `SBackgroundBlur` bands** paired with a smooth scrim gradient (`SABKitGradientOverlay`):

- **Viewport Coverage Fractions (`BandFractions`)**: `{1.00, 0.90, 0.80, 0.70, 0.60, 0.50, 0.40, 0.30, 0.20, 0.10}` shrinking progressively from the outer vignette perimeter toward the modal focal core.
- **Quadratic Blur Escalation (`BandBlurScale`)**: `{0.04, 0.09, 0.16, 0.25, 0.36, 0.49, 0.64, 0.78, 0.90, 1.00}` smoothly ramping Gaussian strength along $(t)^2$ across those bands.

Because outer bands apply barely `4%` blur across `100%` of the frame while deeper concentric bands compound smoothly up to `100%` behind menu typography, modal edges melt effortlessly into the cold fog of the gorge without muddy double-halos or boxy cut lines.

<figure>
  <img src="/images/aegisbeacon/ui-system-menu.webp" alt="Aegis Beacon [F10] System Menu overlay demonstrating smooth progressive frosted blur over live 3D sub-arctic gorge lighting" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 2.3: The <code>[F10]</code> System Menu floating seamlessly over Sector 01—notice how <code>SABKitProgressiveBlur</code> transitions across the right vignette boundary into pure dark-glass legibility under the Swiss menu stack.</figcaption>
</figure>

## 4. Schema-Driven 48-Descriptor Settings Backend & Baseline Conservation

Instead of hand-wiring 48 separate slider/toggle widgets, `ABGraphicsSettings.cpp` acts as a declarative registry of **`FABSettingDescriptor` items—currently `48` registered controls (`6` Display, `38` Graphics, `4` Interface)** driving `SABSettingsPage` cleanly:

1. **Automated Widget Hydration**: `SABSettingsPage` iterates descriptor metadata (`Display`, `Graphics`, `Interface`) to generate segmented selectors, sliders, tooltips, and dynamic engine console variable bindings uniformly, verified by **278 automated assertions** in `UI.KitSettingsAndFrontEnd`.
2. **Baseline Protection (`HasSavedUserSettings()`)**: An insidious Unreal engine bug occurs when a naive settings service blasts low/default CVar presets onto startup *before* a player ever touches the settings screen—silently wiping Sector 01's custom Lumen skylight bounces and Volumetric Fog CVars. `FABGraphicsSettingsService::ApplySavedOnStartup(World)` checks `HasSavedUserSettings()` explicitly before overriding engine defaults, preserving curated art-direction baselines out of the box.

<figure>
  <img src="/images/aegisbeacon/ui-ingame-settings.webp" alt="In-game Pure Slate Settings panel displaying categorized Graphics descriptors with crisp Swiss alignment and segmented toggles" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 2.4: <code>SABSettingsPage</code> rendered in-game—48 declarative <code>FABSettingDescriptor</code> entries rendered in tight tabular tracking with zero UMG widget blueprints.</figcaption>
</figure>

## 5. Zero-Render Front-End Gallery & `[F9]` C++23 Glaze Telemetry

Two more architectural touches round out the pure-code UI stack:

### Eliminating Menu GPU Waste (`ABFrontEndGameMode.cpp`)

Why spin a GPU burning `Lumen` and `Virtual Shadow Maps` behind an opaque 2D front-end menu? In `Source/ABGame/Private/FrontEnd/ABFrontEndGameMode.cpp`, `AABFrontEndPlayerController::BeginPlay` attaches `SABFrontEndRoot` (rendering our `SABMapSelectPage` 16:9 sector art gallery) and sets:

```cpp
// Source/ABGame/Private/FrontEnd/ABFrontEndGameMode.cpp (BeginPlay / EndPlay)
GameViewport->bDisableWorldRendering = true;  // Inside L_FrontEnd BeginPlay
// ...
GameViewport->bDisableWorldRendering = false; // Restored cleanly in EndPlay before map travel
```

While browsing sectors, loadouts, and settings in `L_FrontEnd`, 3D scene pass overhead drops to literally zero—letting fans spin down completely while Slate renders smooth 120+ FPS frosted chrome at idle thermals.

### Live `[F9]` Profiler & C++23 `GlazeLib` JSON Export

Hitting `[F9]` during live combat toggles `SABPerformanceDebugPanel`, displaying real-time GameThread vs. Flecs Worker frame budgets, active unit counts, Chaos hydration headroom, and subsystem breakdowns backed by `ABPerformanceMonitor`. Crucially, when automated QA or profiling harnesses snapshot diagnostics to disk, **`ABTelemetry`**—compiled strictly in isolated **C++23** via `GlazeLib` with zero UHT/Engine entanglement—serializes **`173,199 bytes` of Performance JSON in `1,059.1 us`** and **`54,490 bytes` of full Agent Snapshot telemetry in `739.5 us`** (`Diagnostics.*` automation suite: 3/3 pass).

> [!TIP]
> **Why Pure C++20 Slate Won for a Solo Project**: Zero `.uasset` merge conflicts, instant `Select-String` / IDE refactoring across all 48 settings and modals, predictable initialization order inside `-NullRHI` CI tests (`278` UI assertions passing automatically), and zero blueprint deserialization tax on level load.

---

### Series Navigation

- **Part 1**: [Architecture & the 10,000-Entity Cliff Swarm](/posts/aegisbeacon-01-architecture-and-10k-ecs-swarm)
- **Part 2 (This Post)**: [100% Pure C++20 Slate: Remedy *Control*-Inspired Minimalist UI](/posts/aegisbeacon-02-pure-cpp20-slate-control-ui)
- **Part 3**: [Sub-Arctic Gorge Rendering, VSM Guardrails & Engine Autopsies](/posts/aegisbeacon-03-subarctic-gorge-rendering-and-engine-autopsies)
- **Part 4**: [Deprecating FBX: Blender 5.3.0 OpenUSD, Niagara Weapons, Terminids & Git+DVC](/posts/aegisbeacon-04-openusd-pipeline-weapons-creatures-and-dvc)
