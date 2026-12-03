---
title: 'Aegis Beacon (4/4): Deprecating FBX — Blender 5.3.0 OpenUSD, Niagara Weapons, Terminids & Git+DVC'
description: 'Inside Aegis Beacon zero-FBX asset pipeline: headless Blender 5.3.0 Crate .usdc exports into UE 5.8.4 InterchangeOpenUSD, fixing USDConversionUtils ASCII UV sorting, 5 Niagara weapons, RTX 5090 OPTIX sculpted Terminids, and a 17.7 MiB / 4.01 GB Git+DVC split.'
pubDate: 2026-12-03T14:00:00Z
tags: ['Aegis Beacon', 'OpenUSD', 'Blender', 'Unreal Engine 5', 'Niagara', 'DVC', 'Asset Pipeline']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

FBX became an accidental bottleneck across solo and small-team Unreal pipelines years ago: opaque binary revisions, unpredictable normal/smoothing-group splits, broken material slot assignments requiring manual editor drag-and-drop, and coordinate transforms that quietly drift between skeletal rigs and animations.

**Aegis Beacon** (*铁幕信标*) removes FBX from the repository completely. Every single authored asset—**38 canyon structures & Sector 01 meshes**, **5 industrial weapons & pedestals**, and **5 rigged sculpted Terminid creatures**—travels through one automated pipeline: **Blender 5.3.0 `.blend` → OpenUSD Binary Crate (`PXR-USDC`, `.usdc`) → UE 5.8.4 Native `InterchangeOpenUSD`**, governed by **Git (`~17.69 MiB`) + DVC 3.67.1 (`4.01 GB` on Google Drive)**.

<figure>
  <img src="/diagrams/en/ab04-openusd-and-git-dvc.svg" alt="Aegis Beacon OpenUSD Interchange pipeline, UE 5.8 USDConversionUtils ASCII UV fix, three production streams, and 17.69 MiB Git vs 4.01 GB DVC split" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.1: End-to-end Blender 5.3.0 to OpenUSD <code>.usdc</code> pipeline feeding UE 5.8.4 <code>InterchangeOpenUSD</code>, the ASCII UV sorting fix (<code>st</code> / <code>st1</code>), three content streams, and Git + DVC repository separation.</figcaption>
</figure>

## 1. Zero-FBX Pipeline & UE 5.8 `InterchangeOpenUSD` Automation

Instead of interactive editor clicks, UE C++ commandlets import `.usdc` Crate payloads programmatically via `UInterchangeManager::ImportAsset` (`ABMegascansImporter.cpp:1029-1084`) with two paired pipelines:

- **`UInterchangeGenericAssetsPipeline`**: `IFMT_StaticMesh`, `bRecomputeNormals = false`, `bUseMikkTSpace = true`, `bBuildNanite` enabled cleanly, and `bGenerateLightmapUVs = false` (preserving Blender UV maps verbatim without engine auto-repacking).
- **`UInterchangeUsdPipeline`**: `bImportPseudoRoot = false`, `bGeneratePrimvarCompatibleMaterials = false`, and `ImportPrimvars = EInterchangeUsdPrimvar::Bake`, binding Unreal Material Instances automatically by leaf slot name against `/root/_materials/ABMat_*` contracts verified by `verify_manifest.py`.

```mermaid
flowchart LR
    Blend["Blender 5.3.0 Headless (.blend + RTX 5090 Bake)"] --> Guard["Pre-Export Audit: UVMap->st / st1, Rz(+90 deg)"]
    Guard --> USDC["OpenUSD Binary Crate (.usdc / UsdSkel)"]
    USDC --> UE["UE 5.8.4 InterchangeOpenUSD Commandlet"]
    UE --> Bind["Auto-Bind /root/_materials/ABMat_* + Nanite + Niagara"]
```

### Engine Trap Autopsy: `USDConversionUtils.cpp` ASCII UV Lexicographic Sorting

While building our dual-UV `SwarmVAT` meshes (`UV0` for albedo/ORM, `UV1` for normalized vertex column centers) and single-UV skeletal creatures, UV channels mysteriously swapped slots on import—collapsing surface textures and scrabbling VAT rows into gibberish.

Inspecting UE 5.8's USD importer source revealed why: **`USDConversionUtils.cpp:999` (and line `896` for skeletal primvars) collects USD `texCoord2f[]` primvars and sorts them ASCII-lexicographically!**

> [!WARNING]
> **ASCII Character Order Trap (`'U' (85) < 's' (115)`)**: Because uppercase `'U'` comes before lowercase `'s'` in ASCII, enabling Blender's USD `rename_uvmaps=True` converts `UVMap` to `st`, **but leaves any second channel starting with `U` (such as `UVMap_VAT` or leftover `UVMap.001`) sorting strictly *ahead* of `st` and hijacking UV Slot 0!**
>
> - **Dual-UV `SwarmVAT` Fix**: Rename UV1 explicitly to **`st1`** in Blender so `"st" < "st1"` deterministically preserves `UV0 = st` and `UV1 = st1`.
> - **Single-UV `Creatures` Fix**: Run a strict pre-export purge eliminating any spare `UVMap.001` channels so only `primvars:st` exists in the exported `.usdc`.

## 2. Weapons Batch 1: *Wandering Earth* Industrial Hardware & 5 Niagara Systems

Merging cleanly into `main`, **Batch-1 Weapons** introduces **9 OpenUSD `.usdc` hardware assets** (modular weapon pods, base pads, concrete plinths, and ejected shell casings) rendered in a utilitarian matte-charcoal and stark aerospace off-white palette inspired by *The Wandering Earth*, paired with **5 programmatic Niagara VFX systems** authored in `Source/ABFlowFieldEditor/Private/Weapons/ABWeaponNiagaraBuilder.cpp`.

<figure>
  <img src="/images/aegisbeacon/weapons-studio-overview.webp" alt="Studio showcase lineup of all five Aegis Beacon Batch-1 industrial weapons built in Blender 5.3.0 OpenUSD: AttackDrone, HeavyAutocannon, LaserGrid, TeslaChain, and Flamethrower" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.2: Batch-1 weapon arsenal exported natively as OpenUSD <code>.usdc</code> assemblies—unifying utilitarian charcoal alloys, safety stencils, and animated weapon rig sockets across 5 archetypes.</figcaption>
</figure>

| Archetype & Niagara Asset | Mechanical & Shader Highlight | Verified Runtime / Test Behavior |
| :--- | :--- | :--- |
| **`AttackDrone`** (`NS_ABWeapon_AttackDrone`) | Compact twin-rotor drone frame over docked launch gantry | Emits cannon tracer (`Scalar0=0`) & missile blast (`Scalar0=1`) payloads |
| **`HeavyAutocannon`** (`NS_ABWeapon_HeavyAutocannon`) | Rotary heavy kinetic battery with thermal jacket & brass casings | Spin-up kinematics (`Scalar0`) and shell ejection pulse (`Scalar1`) |
| **`LaserGrid`** (`NS_ABWeapon_LaserGrid`) | Paired canyon wall anchor modules spanning `44m` gorge drops | Dynamic beam lock with `bHittingTarget` impact termination flare |
| **`TeslaChain`** (`NS_ABWeapon_TeslaChain`) | High-voltage insulator spire & arc discharger coils | **5-emitter** cascading discharge with **34 Hz / 48 Hz** HLSL midpoint jitter |
| **`Flamethrower`** (`NS_ABWeapon_Flamethrower`) | Pressurized gel manifold & shielded igniter shroud | Volumetric pressurized cone (`Scalar0/1`) spawning `BurningTarget` fire |

Look closely at the **5-emitter architecture** inside `NS_ABWeapon_TeslaChain` (`ABWeaponNiagaraBuilder.cpp`) and how these weapons interact visually with terrain and targets:

<figure>
  <img src="/images/aegisbeacon/weapons-tesla-chain.webp" alt="TeslaChain cascading electrical arcs and Corona jitter jumping across target points" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.3a: <code>NS_ABWeapon_TeslaChain</code> — 5-emitter cascade featuring 34 Hz / 48 Hz HLSL midpoint arc displacement and array-driven <code>User.BranchEndpoints</code>.</figcaption>
</figure>

<figure>
  <img src="/images/aegisbeacon/weapons-laser-grid-beams.webp" alt="LaserGrid parallel interception curtain spanning Sector 01 wall mounts" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.3b: <code>NS_ABWeapon_LaserGrid</code> — Paired canyon wall anchor beams sweeping vertical 44m cliff drop lanes with dynamic interception flares.</figcaption>
</figure>

<figure>
  <img src="/images/aegisbeacon/weapons-flamethrower-jet.webp" alt="Flamethrower volumetric pressurized thermal jet igniting terrain" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.3c: <code>NS_ABWeapon_Flamethrower</code> — Pressurized gel cone jet feeding secondary persistent <code>BurningTarget</code> emitters.</figcaption>
</figure>

<figure>
  <img src="/images/aegisbeacon/weapons-drone-strike.webp" alt="AttackDrone strike pod engaging targets with synchronized kinetic tracers" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.3d: <code>NS_ABWeapon_AttackDrone</code> — Dual cannon tracer and missile blast payload visualization dispatched directly from ECS drone entities.</figcaption>
</figure>

1. **`NS_ABWeapon_TeslaChain` (5 Coupled Emitters)**: `MainArc` + `CoronaArcs` + `ChainBranches` + `PlasmaSparks_GPU` + `ArcFlashLight`, modulated via **34 Hz / 48 Hz HLSL midpoint displacement** and array-fed `User.BranchEndpoints` chaining lightning across clustered cliff climbers.
2. **6 Headless Weapon Tests Verified**: The `WeaponsBatch1.*` suite executes automatically under `-NullRHI -EnsureAsError` (`EXIT CODE: 0`), asserting 5 individual weapon combat behaviors plus **`15,401` zero-NaN payload checks** in `CombinedSnapshotExport_ZeroNaN`.

## 3. Sculpted Terminids: RTX 5090 OPTIX 4K Baking & `UsdSkel` Motion

While swarm bulk renders via VAT instancing, Aegis Beacon builds each insectoid caste as a genuine multi-material sculpted character inside Blender 5.3.0 (`E:\GitHub\AegisBeacon_Creatures`), inspired by *Helldivers 2* tactical silhouette readability: **Hunter**, **Warrior**, **BileSpewer**, **Charger**, and **Stalker**.

<figure>
  <img src="/images/aegisbeacon/creatures-lineup-overview.webp" alt="Full five-species Terminid lineup sculpted in Blender 5.3.0 OpenUSD: Hunter, Warrior, BileSpewer, Charger, and Stalker rendered on grey studio floor" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.3: Complete five-species Terminid lineup ingested via <code>ABTerminidUsdImporter</code>—preserving true biological silhouette hierarchy from lean ambushing Stalkers to armored Chargers.</figcaption>
</figure>

### Sculpt-to-Game Mesh, RTX 5090 OPTIX 4K Bake & Rig Specs (`manifest.json`)

Every creature moves from Blender sculpting through **RTX 5090 hardware `CYCLES / OPTIX` 4K cage baking** producing **DirectX (`-Y`) Normal Maps** and channel-packed **`ORM` textures (`R = AO, G = Roughness, B = 0`)**:

| Species | Skeleton Bones | Low-Poly Triangles | Signature Sculpt & Material Role |
| :--- | :--- | :--- | :--- |
| **`Hunter`** | `39` bones | `~38,000` tris | Agile winged cliff-leaper with jagged obsidian chitin talons |
| **`Warrior`** | `35` bones | `~38,000` tris | Workhorse armored crawler with serrated mandible plates |
| **`BileSpewer`** | `30` bones | `39,650` tris | Distended glowing bioluminescent acid abdomen (`creatures-bilespewer-hero`) |
| **`Charger`** | `28` bones | `37,998` tris | Heavy Siege Juggernaut with layered cranial battering armor |
| **`Stalker`** | `39` bones | `~38,000` tris | Translucent-sheen ambush predator with elongated Mantis scythes |

To bridge Blender's `+Y`-forward `UsdSkel` conventions cleanly into Unreal's **`+X`-forward `USkeletalMesh`** without manual import rotation boxes, `terminid_rig_anim.py` applies an exact **`Rz(+90°)` coordinate transform** prior to `.usdc` emission and bakes four discrete animation clips per species: **`Walk` (`1.0 s`)**, **`Climb` (`1.0 s`)**, **`Attack` (`1.2 s`)**, and **`Death` (`1.333 s`)**.

<figure>
  <img src="/images/aegisbeacon/creatures-bilespewer-hero.webp" alt="BileSpewer closeup showing translucent bioluminescent acid sac and 4K OPTIX baked chitin plates" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.4a: <code>BileSpewer</code> hero detail — distended subsurface acid sac paired with RTX 5090 OPTIX 4K baked obsidian carapace.</figcaption>
</figure>

<figure>
  <img src="/images/aegisbeacon/creatures-anim-climb-lineup.webp" alt="All five sculpted Terminid rigs synchronized in vertical cliff Climb UsdSkel clip" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.4b: Synchronized <code>1.0s</code> <code>Climb</code> <code>UsdSkel</code> clip test across all 5 sculpted Terminid rigs aligned cleanly to UE <code>+X</code> forward via <code>Rz(+90°)</code>.</figcaption>
</figure>

<figure>
  <img src="/images/aegisbeacon/creatures-chitin-closeup.webp" alt="Macro 4K detail of Cycles OPTIX baked chitin scratches, DirectX normal ridges, and ORM roughness variation" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 4.4c: Macro Cycles <code>OPTIX</code> 4K cage bake detail showing crisp DirectX <code>-Y</code> normal striations and packed <code>ORM</code> surface response across ~38k-tri topology.</figcaption>
</figure>

Look at the macro chitin closeup above: `CYCLES / OPTIX` 4K cage baking transfers multi-million-polygon sculpting pores, edge wear, and chitin suture crevices into `38k`-triangle game topology cleanly with zero cage seam artifacts, ready both for `USkeletalMesh` showcase and automated 4-Row VAT generation (`1024 x 64 Float16`) for 10,000-unit battles.

## 4. Git (`17.69 MiB`) + DVC 3.67.1 (`4.01 GB` Google Drive): Keeping UE Repos Fast

Heavy binary blobs inside Git repositories—especially via Git LFS lock contention and bandwidth caps—quietly ruin solo workflows and multi-agent CI automation. Instead, Aegis Beacon enforces strict physical separation:

- **GitHub Code Repository (`git ls-files` working tree = `18,544,466 B` / `~17.69 MiB`; pre-merge Sector 01 `~16.55 MB`)**: Tracks exclusively text sources—C++20/23 modules (`Source/`), Python headless builders (`scripts/`), documentation (`docs/`), asset contracts (`manifest.json`), and sub-100 KB `.dvc` MD5 pointer descriptors. Fresh repository clones take seconds.
- **DVC `3.67.1` + Google Drive Binary Cache (`.dvc/cache = 4.01 GB`, `1,082` content-addressed objects)**:
  - `RawAssets.dvc`: **`1.89 GB`** (`472` files)
  - `Content/Megascans.dvc`: **`1.17 GB`** (`221` files — 202 4K Fab scans)
  - `ArtSource/Blender/Creatures/*.dvc`: **`537 MB`** (`50` files — sculpt `.blend` & 4K bakes)
  - `Content/Creatures.dvc`: **`328 MB`** (`104` files — cooked UE skeletal meshes/anims)
  - `Content/{Meshes,Textures,Maps,Effects,Data/FF_Sector01_TheGorge.uasset}.dvc`: **`36.4 MB`**
  - `ArtSource/Blender/Sector01/*.dvc`: **`32.7 MB`**
  - `Weapons` Blender + UE `.dvc` bundles: **`21.3 MB`**

Every commit pins exact byte-for-byte MD5 hashes of multi-gigabyte binary worlds in Git history without storing a single megabyte of binary payload inside Git objects—giving CI commandlets, headless Blender bakers, and multi-branch feature work (`feat/weapons-batch1`, `feat/creatures-terminids`) deterministic reproducibility end to end.

---

### Series Navigation

- **Part 1**: [Architecture & the 10,000-Entity Cliff Swarm](/posts/aegisbeacon-01-architecture-and-10k-ecs-swarm)
- **Part 2**: [100% Pure C++20 Slate: Remedy *Control*-Inspired Minimalist UI](/posts/aegisbeacon-02-pure-cpp20-slate-control-ui)
- **Part 3**: [Sub-Arctic Gorge Rendering, VSM Guardrails & Engine Autopsies](/posts/aegisbeacon-03-subarctic-gorge-rendering-and-engine-autopsies)
- **Part 4 (This Post)**: [Deprecating FBX: Blender 5.3.0 OpenUSD, Niagara Weapons, Terminids & Git+DVC](/posts/aegisbeacon-04-openusd-pipeline-weapons-creatures-and-dvc)
