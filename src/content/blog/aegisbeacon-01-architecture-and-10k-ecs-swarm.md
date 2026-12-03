---
title: 'Aegis Beacon (1/4): UE 5.8.4 + C++20 + Flecs v4 Architecture & the 10,000-Entity Cliff Swarm'
description: 'How a solo developer architected Aegis Beacon around zero-Engine.h compile isolation, dual-tick async Flecs v4.2.0 synchronization, a 32-byte 354,960-cell cliff flow field, and hybrid 4-Row VAT + Chaos promotion.'
pubDate: 2026-12-03T08:00:00Z
tags: ['Aegis Beacon', 'Unreal Engine 5', 'C++20', 'Flecs', 'ECS', 'Systems Architecture']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

> **Aegis Beacon Engineering Series** — A four-part technical deep dive into building a solo-developer hard-core 3D tactical tower defense on **Unreal Engine 5.8.4**, **C++20**, and **Flecs v4.2.0** ([GitHub](https://github.com/laolarou726/AegisBeacon)). Every frame time, memory layout, shader node, and automation benchmark in this series comes directly from source code and headless `-NullRHI` test runs.

In standard Unreal Engine gameplay code, scaling past a few hundred autonomous enemies usually hits two walls simultaneously: `UObject` / `AActor` traversal overhead on the GameThread, and C++ compile times measured in tens of seconds whenever you touch a core header included transitively from `Engine.h`.

**Aegis Beacon** (*铁幕信标*) sets an aggressive architectural constraint from line one: simulate **10,000+ autonomous chitinous swarm units** scaling vertical **44-meter sub-arctic gorge cliffs**, while defending twin **44.6-meter** Cold War sentinel watchtowers across **244 discrete `4m x 4m` build slots**—and keep core gameplay C++20 iteration rebuilding in **1 to 3 seconds**.

<figure>
  <img src="/images/aegisbeacon/sector01-overview-hud.webp" alt="Aegis Beacon Sector 01 wide canyon overview showing twin Cold War watchtowers, 44-meter gorge cliffs, conifer highland ridges, and Pure C++20 Slate HUD" class="w-full h-auto" loading="eager" />
  <figcaption>Figure 1.1: Live Sector 01 canyon overview in Unreal Engine 5.8.4 — twin 44.6m Cold War watchtowers flank an asymmetric sub-arctic gorge bordered by 244 discrete tactical slots and rendered alongside a zero-UMG Pure C++20 Slate HUD.</figcaption>
</figure>

## 1. Zero-`Engine.h` Compile Isolation & Acyclic Module DAG

Most Unreal projects treat C++ modules merely as folder buckets, letting `"Engine"` leak into `.Build.cs` public dependencies everywhere. One edit to a shared header invalidates precompiled headers across Slate, Niagara, Physics, and Gameplay.

In Aegis Beacon, the module dependency graph (`Source/*.Build.cs`) is a strict directed acyclic graph (DAG) with a hard firewall separating pure simulation and serialization from the Unreal rendering and actor runtime:

- **`ABCoreECS` (`C++20`)** — Pure Flecs v4.2.0 components, SpatialHash grids, 3D cliff flow fields, weapon combat kernels, and double-buffered render snapshot payloads. Depends **exclusively** on `Core`, `Flecs`, `FmtLib`, and `TracyProfiler`.
- **`ABTelemetry` (`C++23`, `NoPCHs`)** — Compile-time C++23 JSON reflection built on `GlazeLib` for performance diagnostics and agent snapshots. Kept strictly free of `Engine`, `CoreUObject`, `Slate`, and UHT so `C++23` features never break Unreal's `C++20` SharedPCH chain.
- **`ABSectorGorge`** — Sector data assets, procedural height/splat metadata, and canyon grid definitions.
- **`ABRenderBridge`** — Read-side Unreal adapter consuming lock-free snapshots into HISM/ISM pools, `M_ABSwarmVAT_Master`, Niagara weapon VFX (`UABWeaponVFXManagerComponent`), and bounded Chaos Geometry Collections.
- **`ABGame`** — Player controller, dual-tick `UABFlecsWorldSubsystem`, 100% Pure C++20 Slate UI, `ABGraphicsSettingsService`, and Doctest/Automation suites.
- **`ABFlowFieldEditor`** — Editor-only headless commandlets (`ABSetupSector01Commandlet`, `ABSwarmVATBaker`, `ABMegascansImporter`, `ABBuildWeaponsCommandlet`) isolating asset generation from runtime builds.

Here is the actual build contract enforced inside `Source/ABCoreECS/ABCoreECS.Build.cs`:

```csharp
// Source/ABCoreECS/ABCoreECS.Build.cs
PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
CppStandard = CppStandardVersion.Cpp20;

// STRICT ARCHITECTURAL CONSTRAINT:
// ABCoreECS depends ONLY on Core, Flecs, FmtLib, and TracyProfiler.
// ZERO Engine, CoreUObject, RenderCore, RHI, or UMG dependencies are permitted.
// This guarantees 1-3 second incremental C++20 compilation for all core gameplay systems.
PublicDependencyModuleNames.AddRange(new string[]
{
    "Core",
    "Flecs",
    "FmtLib",
    "TracyProfiler"
});
```

### Taming UE's `#define ensure` Macro Collision in `ABFlecsCompat.h`

Compiling Flecs v4.2.0 inside an Unreal toolchain reveals an immediate preprocessor hazard: Unreal's `CoreMinimal.h` defines `#define ensure(...)` globally. Inside Flecs headers, `flecs::entity::ensure<T>()` is wrapped in `#ifndef ensure` guards—so when `CoreMinimal.h` precedes `<flecs.h>`, Flecs silently drops the C++ member template from compilation.

Rather than fragile undef/redef include-order hacks scattered across `.cpp` files, `Source/ABCoreECS/Public/ABFlecsCompat.h` provides explicit helper templates (`ABFlecs::TryGet<T>` and `ABFlecs::EnsureRef<T>`) backed directly by Flecs' C API `ecs_ensure_id(StageOrWorld.c_ptr(), Target.id(), CompId, sizeof(T))`. Every system uses uniform, macro-safe access regardless of translation-unit include ordering.

<figure>
  <img src="/diagrams/en/ab01-architecture-and-dod-layout.svg" alt="Aegis Beacon six-module DAG compile isolation, Dual-Tick GameThread/Worker fence, 32-byte FlowFieldCell and 64-byte RenderPayload layout" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.2: Six-module acyclic DAG isolation, dual-tick asynchronous frame synchronization, cache-aligned POD structs, and verified headless <code>-NullRHI</code> simulation benchmarks.</figcaption>
</figure>

## 2. Dual-Tick Asynchronous Concurrency & Double-Buffered Snapshots

Running 10,000 swarm agents synchronously inside `AActor::Tick` would choke the GameThread before Chaos physics, Niagara, or Slate even draw. Conversely, running an asynchronous ECS thread while mutating `UObject` components directly causes race conditions or lock stalls.

`UABFlecsWorldSubsystem` eliminates both failure modes by bisecting every Unreal frame across **two explicit `FTickFunction` phases** anchored to a double-buffered snapshot bridge (`FABDoubleBufferedRenderBridge`):

```mermaid
sequenceDiagram
    autonumber
    participant GT as "GameThread (UE Main)"
    participant Bridge as "Double-Buffered Bridge"
    participant Worker as "Flecs v4.2.0 Worker Pool"

    Note over GT,Bridge: Phase 1 - TG_PrePhysics
    GT->>Bridge: "Consume ReadFrame (Frame N-1)"
    GT->>GT: "Push HISM/VAT, CustomData[0..3], Niagara VFX, 20Hz HUD"
    GT->>Bridge: "Flush EnqueueWorldCommand() inputs (build, EMP, wave)"
    GT->>Worker: "Dispatch FlecsWorld->progress(dt) AsyncTask"

    par Runs in Parallel
        GT->>GT: "Tick UE Physics, Audio, Niagara Sim & Slate UI"
    and
        Worker->>Worker: "OnUpdate: FlowField Steer, SpatialHash, Weapons"
        Worker->>Bridge: "PreStore / OnStore: Lock-Free WriteFrame[WriteIndex]"
    end

    Note over GT,Bridge: Phase 2 - TG_PostUpdateWork
    GT->>Worker: "Wait on FGraphEventRef Fence"
    GT->>Bridge: "FlipBuffers() -> Swap ReadIndex and WriteIndex"
```

> [!IMPORTANT]
> **Why Zero-Mutex Snapshot Isolation Scales Cleanly**: During parallel execution, UE systems (Rendering, Audio, Slate UI) read strictly from `ReadIndex` (Frame $N-1$), while multi-threaded Flecs systems (`ABRenderSnapshotPrepareSystem` in `PreStore`, `ABRenderSnapshotExportSystem` in `OnStore`, and `ABRenderSnapshotFinalizeSystem` in `PostFrame`) write strictly to `WriteIndex = 1 - ReadIndex`. Because index swapping happens exclusively at the `TG_PostUpdateWork` barrier after the worker `FGraphEventRef` completes, hot simulation loops take zero mutex locks.

### POD-Only Frame Transfer Contracts (`ABRenderSnapshotBuffer.h`)

Nothing crosses the ECS-to-Unreal bridge as a pointer, `UObject*`, or `flecs::entity` handle requiring thread-unsafe lookups. Every exported frame (`FABRenderSnapshotFrame`) holds contiguous POD arrays:

```cpp
// Source/ABCoreECS/Public/Bridge/ABRenderSnapshotBuffer.h
struct ABCOREECS_API FABRenderInstancePayload
{
    uint64 EntityId = 0;
    uint32 ArchetypeId = 0;
    FVector3f Position = FVector3f::ZeroVector;
    FQuat4f Rotation = FQuat4f::Identity;
    float Scale = 1.0f;
    float VATAnimIndex = 0.0f;       // CustomData[0] -> 4-Row State [0..3]
    float VATAnimTime = 0.0f;        // CustomData[1] -> Normalized Phase [0..1)
    float IlluminationAlpha = 0.0f;  // CustomData[2] -> Searchlight / Flare Reveal
    float HitOrWetnessAlpha = 0.0f;  // CustomData[3] -> Rain [0..0.5] | HitFlash (0.5..1.0]
};
```

Notice the packing density: **60 bytes of pure value fields** aligned by `uint64` to a clean **64-byte cache-line stride** inside `TArray<FABRenderInstancePayload>`. Exporting 10,000 entities fills roughly **625 KB** of contiguous L2/L3-friendly memory—no pointer chasing, no vtables, no garbage collection tracing.

## 3. Dual-Bank Boom Beach Grid & 32-Byte 3D Cliff Flow Fields

Visually, Sector 01 (*The Gorge*) frames two symmetrical sub-arctic basalt cliffs separated by a shadowed abyss, crowned by twin **44.6-meter** Cold War watchtowers (`SM_ABMainWatchtower_Hero`, extending from `-540 cm` anchor footing up to `4,460 cm` above the rim).

Unlike flat 2D lane tower defense maps, bugs in Aegis Beacon **climb directly up 44-meter near-vertical gorge walls** along continuous surface normals:

1. **Symmetrical 244-Slot Tactical Matrix**: Players manage **244 discrete `4m x 4m` build hardpoints**—**132 cliff-top plateau pads** (for Heavy Autocannons, Tesla Towers, Flamethrowers, Attack Drones, and Searchlights) plus **112 vertical wall sockets** spanning the 44-meter drop for High-Voltage Cliff Laser Grids.
2. **354,960-Cell Baked 3D Surface Flow Field (`ABSurfaceFlowFieldData.h`)**: Rather than computing $10,000$ individual NavMesh paths across vertical granite faces, movement queries a static 3D surface grid of dimensions $68 \times 90 \times 58 = 354,960$ cells (`FF_Sector01_TheGorge`, unpacking `5.42 MB -> 10.83 MB`, containing **`49,191` baked walkable cliff cells**).

Every cell fits strictly inside half a cache line (`static_assert(sizeof(FABFlowFieldCell) == 32)`):

| Byte Offset | Size | Field | Purpose |
| :--- | :--- | :--- | :--- |
| `0 .. 11` | `12 B` | `FlowDirection` (`FVector3f`) | Tangential climb vector projected onto local cliff manifold |
| `12 .. 23` | `12 B` | `SurfaceNormal` (`FVector3f`) | Oriented normal aligning ventral legs to `80°` basalt walls |
| `24 .. 27` | `4 B` | `DistanceToGoal` (`float`) | Geodesic distance remaining to rim breach zone |
| `28` | `1 B` | `MaskFlags` (`uint8`) | Cliff overhang, ledge transition, laser obstruction, walkable bit |
| `29` | `1 B` | `FrictionByte` (`uint8`) | Surface ice / wet-rain traction modulation |
| `30 .. 31` | `2 B` | `LedgeGroupId` (`uint16`) | Cliff stratum ID for jump / lip-vault transition alignment |

<figure>
  <img src="/images/aegisbeacon/sector01-east-tower-build.webp" alt="East Cold War Watchtower overlooking a 4m x 4m cliffside laser grid placement slot and basalt canyon drops in Aegis Beacon" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.3: East bank tactical view from the 44.6m watchtower perimeter, illustrating discrete 4m x 4m rim hardpoints and cliffside laser barrier mounts anchoring the symmetric canyon killzone.</figcaption>
</figure>

## 4. Hybrid 4-Row VAT + Dynamic Chaos Hydration Pool

Animating 10,000 skeletal meshes with bone skins in Unreal would saturate CPU skinning and draw calls almost immediately. Conversely, static meshes alone cannot convey arachnids climbing cliff walls, recoiling under kinetic fire, or shattering on death.

Aegis Beacon bridges both worlds with two hardware-driven tiers inside `ABRenderBridge`:

### Tier A: 4-Row Vertex Animation Textures (`M_ABSwarmVAT_Master`)

For bulk swarm archetypes (`99%+` of active instances), each species packs **4 distinct animation states** (*Walk*, *Climb*, *Attack*, *Death*) of 16 frames each into two **`1024 x 64` Float16** textures (`T_ABVAT_Position`, `T_ABVAT_Normal`). Look at how `ABSwarmVATBaker.cpp` wires the shader UV math:

$$
v_{\text{VAT}} = \frac{\lfloor \operatorname{clamp}(\text{CustomData}_0, 0, 3) \rfloor \cdot 16 + \lfloor \operatorname{frac}(\text{CustomData}_1) \cdot 15.999 \rfloor + 0.5}{64.0}
$$

Two engine-specific details in `ABSwarmVATBaker::BuildSwarmVATMasterMaterial` proved non-negotiable for cliff-climbing HISM correctness:

1. **Vertex-Shader Safe Lookups (`TMVM_MipLevel = 0`)**: Vertex shaders lack implicit screen-space `ddx`/`ddy` gradients; both `VATPositionTex` and `VATNormalTex` force mip level 0 explicitly.
2. **Instance-to-World Offset Rotation (`TRANSFORMSOURCE_Instance -> TRANSFORM_World`)**: A creature scaling an `80°` vertical cliff has a rotated HISM instance transform. Both the VAT displacement delta and baked surface normal must pass through an explicit Instance-to-World transform (`bTangentSpaceNormal = false`), bounded strictly to `MaxWorldPositionOffsetDisplacement = 45 cm` so Virtual Shadow Map bounds remain predictable.

### Tier B: Bounded Chaos Geometry Collection Promotion

When high-caliber autocannons, drone missiles, or shockwave ordnance detonate near close-range defenders, eligible entities transition seamlessly out of the HISM VAT pool into a bounded **Chaos Geometry Collection hydration pool** (`GCChunks = 10`, capping peak active Chaos/hydrated units dynamically at **15 to 48** instances with active rockfall debris pools). You get visceral shattered carapace chunks flying down the gorge without ever exhausting solver budgets.

## 5. Verified Headless Benchmarks (`-NullRHI -EnsureAsError`)

To ensure architectural discipline never regresses across refactoring, Aegis Beacon ships a comprehensive headless automation suite executed under strict `-NullRHI -EnsureAsError` flags (meaning a single UE assertion or NaN immediately fails the build). Across the latest full verification run (`Saved/Logs/AegisBeacon.log`), **all 14 test suites exited with `EXIT CODE: 0`**:

| Automation Suite | Duration / Scope | Key Verified Telemetry | Result |
| :--- | :--- | :--- | :--- |
| **`Milestone1` (10k Async)** | `60 Frames`, `10,000` spawned | `10,021` rendered, `AvgSteadyAsyncSimMs = 16.41 ms`, `LastAsyncSimMs = 15.50 ms`, `ClimberAvgDisp = 289.1 cm` | **Pass** |
| **`Milestone1_5` (FlowField)** | `60 Frames`, baked flow grid | `AvgSteadySimMs = 18.70 ms`, `BakedCliffCells = 49,191`, `TotalTracers60F = 1,659` | **Pass** |
| **`Milestone2` (HUD & Chaos)** | `600 Frames`, Pure Slate HUD | `AvgSteadySimMs = 16.70 ms`, `Rendered = 9,860`, `StateChanges = 216`, `PeakHydratedUnits = 15`, `PeakRockfalls = 1` | **Pass** |
| **`Milestone3` (Nanite/VAT/GC)** | `600 Frames`, full VAT/PCG | `AvgSteadySimMs = 15.41 ms`, `VATTex = (1024x64 / 1024x64)`, `GCChunks = 10`, `PeakUnits = 48`, `PeakRockfalls = 2`, `ClimberAvgDisp = 2,765.4 cm` | **Pass** |

Notice what happens between Milestone 1 and Milestone 3: even with **600 sustained frames** combining live baked flow-field traversal, 244-slot combat simulation, weather state transitions, and Chaos hydration pooling, steady-state simulation drops to **`15.41 ms`** while rendering nearly **10,000 active cliff-scaling swarm units**—leaving clean breathing room for the rest of the Unreal Engine rendering frame.

---

### Series Navigation

- **Part 1 (This Post)**: [Architecture & the 10,000-Entity Cliff Swarm](/posts/aegisbeacon-01-architecture-and-10k-ecs-swarm)
- **Part 2**: [100% Pure C++20 Slate: Remedy *Control*-Inspired Minimalist UI](/posts/aegisbeacon-02-pure-cpp20-slate-control-ui)
- **Part 3**: [Sub-Arctic Gorge Rendering, VSM Guardrails & Engine Autopsies](/posts/aegisbeacon-03-subarctic-gorge-rendering-and-engine-autopsies)
- **Part 4**: [Deprecating FBX: Blender 5.3.0 OpenUSD, Niagara Weapons, Terminids & Git+DVC](/posts/aegisbeacon-04-openusd-pipeline-weapons-creatures-and-dvc)
