---
title: 'RUNNER // 00 (3/5): Anti-Bullet-Spam 4-Layer GPU VFX, Combat Juice & the URP 17 RenderGraph Reflection Burn-In Autopsy'
description: 'Auditing Conv #04–06, #09–11, #13, and #17: replacing generic projectiles with 4-layer GPU VFX Graph combat, reaching a 9.11/10 Phase 2 visual gate, and fixing URP 17 RenderGraph AccessFlags.WriteAll planar reflection VRAM ghosting.'
pubDate: 2026-12-10T08:00:00Z
tags: ['RUNNER // 00', 'URP RenderGraph', 'VFX Graph', 'Shaders', 'Combat Feel', 'LookDev']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series Dispatch: RUNNER // 00
> **Part 3 of 5** — Covering **Conversations #04, #05, #06, #09, #10, #11, #13, and #17**: the visual overhaul from *Edgerunners* anime-cel bullets and V4 combat juice to an anti-bullet-spam **4-layer GPU VFX Graph** pipeline, a **9.11/10** Phase 2 visual sign-off, and two nasty engine/combat-feel autopsies.
>
> 中文版：[阅读中文版（3/5）](/zh/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)

If you scan the timestamps of the 22 conversations, **eight entire sessions** revolved around combat readability, lighting, shaders, and impact feel. Every single shift happened because looking at the actual rendered frames exposed a gap between "functioning code" and a real stylized action game:

- **Conv #04:** *"Gas tank effects are way too plain, VFX don't light surrounding objects, enemies need orange mechanical fluid spray on the floor, and bullets must stop and disappear on impenetrable walls."*
- **Conv #05 (`fde48de`):** *"Bullets still look cheap and image-based—restyle them toward Cyberpunk: Edgerunners anime-cel keyframes."*
- **Conv #06:** Added V4 hierarchical damage numbers, knock-up/wall-slam/armor-break/shock-lock/glitch-freeze hit reactions, and dynamic impact camera beats.
- **Conv #09:** *"Anti-cheapness directive"*—stop making every enemy fire floating spheres. Build distinct **non-projectile** spatial combat choreography over GPU-offloaded **VFX Graph `17.6+`**.
- **Conv #10–11 (`9023015`):** A 6-agent **Phase 2 Visual & Spatial-UI Overhaul** executing 4 full Render → Critique → Fix → Re-Render loops until passing an independent Visual Director Hard Veto Gate at **`9.11 / 10.0`**.
- **Conv #13 & #17:** 3A cel-PBR lighting mood + curing the subtle *"attacks freeze on the last frame and kills stall VFX"* bug.

<figure>
  <img src="/diagrams/en/r00-03-urp-rendergraph-planar-and-vfx.svg" alt="RUNNER // 00 URP 17 RenderGraph single-frame pipeline, AccessFlags.WriteAll planar reflection burn-in autopsy, and Phase 2 7-pillar scores" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 3.1: Single-frame URP 17 RenderGraph pipeline (top), why <code>AccessFlags.WriteAll</code> burned old laser slashes into VRAM (bottom-left), and the 4-loop Phase 2 Visual QA progression from <code>6.88</code> to <code>9.11 / 10</code> (bottom-right).</figcaption>
</figure>

## 1. Anti-Bullet-Spam: 4-Layer GPU VFX & Non-Projectile Spectacle

Soft radial glow sprites blur together the moment 10+ enemies fill an isometric room. In **Conv #09**, we purged soft sprites (`useBaseColorMap = None`) across **8 GPU-offloaded VFX Graph assets** driven by pooled, **0 B GC** `VFXEventAttribute` emits (`GpuVfxGraphBridge.cs`), enforcing a strict **4-layer composition** on every weapon and enemy ability:

1. **Anticipation Glint / Ground Telegraph:** `IndustrialTelegraph.shader` renders razor `~2px` borders, `+` registration ticks, `0 → 1` fill sweeps, and a `0.08s` pure-white HDR snap-flash lock cue.
2. **Hard-Edged HDR Core (`>= 2.0`):** URP Bloom is calibrated to `threshold = 1.15` and `scatter = 0.42` so `#F2F3F5` chalk concrete floors stay razor-crisp white while `>= 2.0` HDR cores pop cleanly.
3. **GPU Compute Detail:** GPU voxel glitch cubes (`VFX_Runner00_GpuGlitchCubes.vfx`), accretion swirls (`VFX_Runner00_GpuAccretionDisk.vfx`), floor-bouncing sparks (`VFX_Runner00_GpuSparks.vfx`), and 3-tone matte charcoal Sakuga dissolve smoke.
4. **Aftermath & Grounding:** Dissolving floor scorch decals (`FloorAftermathDecal.shader`), orange mechanical fluid spray, `0.06s` solid-vermilion `MaterialPropertyBlock` hit flashes, and directional hit-stop/camera kicks.

<figure>
  <img src="/images/runner00/vfx-katana-grav-arc.webp" alt="ThermalKatana 4-layer crescent slash, GRAV_WELL swirling GPU accretion disk, ARC_COIL jagged lightning, and SHOCK popups" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 3.2: <code>ThermalKatana</code> paired with <code>GRAV_WELL</code> and <code>ARC_COIL</code> — wide anime crescent smear, GPU accretion disk pull, instant multi-segment lightning bolts, and crisp V4 damage hierarchy.</figcaption>
</figure>

Instead of generic bullet curtains (`activeProj = 0` during showcase runs at **153–164 FPS**), enemies and Boss `EXECUTOR` claim physical arena geometry:

- **`PhaseStalkerEnemy` / `EnforcerGrunt`:** Locks a narrow `BoxCorridor` telegraph, lunges leaving a GPU point-cloud silhouette trail, and detonates delayed upward plasma wake slashes `0.4s` later.
- **`RiotAegisUnit`:** Emits an expanding cover-ignoring hollow octagonal shockwave ring with erupting monolith spikes you must Phase-Dash through.
- **`NullifierPylon` / `SiegeMortarEnemy`:** Paints 3 staggered `+ TARGET_LOCK` circles and drops sky-to-floor orbital plasma pillars leaving electrified hex hazard grids.
- **`HeliosPrismEnemy`:** Sweeps wall-clipped rotating laser beams that shower GPU sparks across railings and floors.
- **Boss `EXECUTOR`:** Fires zero bullet spam—switching between `DIMENSION_SEVER` (4 criss-cross slash corridors + voxel dissolution + orbiting frosted-glass Wing-Glaive boomerangs) and `SECTOR_PURGE` (a 4×4 graphic floor matrix alternating `SAFE` vs. `PURGE // +` tiles evaluated with shader-matched parity).

<figure>
  <img src="/images/runner00/vfx-boss-dimension-sever.webp" alt="Boss EXECUTOR DIMENSION_SEVER criss-cross energy rifts, GPU voxel dissolution cloud, and orbiting frosted-glass wing glaives" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 3.3: Boss <code>EXECUTOR</code> executing <code>DIMENSION_SEVER</code> — four diagonal energy rifts, dense GPU voxel dissolution, and orbiting frosted-glass Wing-Glaive boomerangs.</figcaption>
</figure>

<figure>
  <img src="/images/runner00/vfx-boss-sector-purge.webp" alt="Boss EXECUTOR SECTOR_PURGE 4x4 checkerboard ground matrix with vertical magenta orbital plasma pillars" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 3.4: <code>SECTOR_PURGE</code> — a crisp 4×4 graphic matrix on non-blooming chalk concrete before synchronized vertical orbital plasma pillars detonate.</figcaption>
</figure>

## 2. Phase 2 Hard Veto Gate: 4 Critique Loops from `6.88` to `9.11 / 10`

In **Conv #10–11**, our 6-agent visual swarm put the entire game under `vfx_art_director_qa`'s **Hard Veto Gate**—requiring every one of 7 visual pillars to reach `>= 8.7 / 10.0` across an 8-state URP CameraStack capture suite (including Rec.709 grayscale luminance verification):

| Visual Pillar | Weight | Baseline | Loop 1 | Loop 2 | Loop 4 (Final) |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **P1 Zero-Void Megastructure Immersion** | 15% | 8.2 | 9.0 | 9.3 | **9.3 / 10** |
| **P2 Diegetic Perimeter & Prop Logic** | 15% | 7.8 | 8.8 | 9.2 | **9.2 / 10** |
| **P3 Marathon Material Tactility & Stencils** | 15% | 7.6 | 8.7 | 9.0 | **9.0 / 10** |
| **P4 Anime Cel Lighting & Grounding** | 15% | 8.0 | 8.8 | 9.1 | **9.1 / 10** |
| **P5 Biomorphic Mecha & Grayscale Contrast** | 15% | 6.8 | 7.4 *(VETO)* | 8.7 | **8.7 / 10** |
| **P6 Crisp Sakuga VFX & Clean Optics** | 10% | 8.1 | 8.6 | 9.0 | **9.0 / 10** |
| **P7 Spatial HUD & Frosted Modal UI** | 15% | 2.0 *(Missing)* | 2.5 *(VETO)* | 3.0 *(VETO)* | **9.4 / 10** |
| **Weighted Composite** | **100%** | **6.88** | **7.64** | **8.26** | **9.11 / 10 (PASS)** |

Automated invariants verified alongside that score: **`0.00%` slab-cliff void** across all 8 states and 12 traversal corner probes, **`0 / 532` scene overlaps**, **`0.000` resting Chromatic Aberration**, **`0 / 5,470` broken shaders**, and legacy `OnGUI` gated strictly behind `F1`.

## 3. Engine Autopsy #1: The URP 17 RenderGraph Reflection "Burn-In" Bug

When **Conv #09** first added **real-time planar floor reflections** (`PlanarFloorReflectionRenderFeature.cs` at `BeforeRenderingOpaques`) and **16-slot zero-GC analytical Karis line-segment laser lights** (`RunnerVfxLighting.hlsl`) to kill fake circular floor polka-dots, the very first user playtest caught an eerie visual artifact:

> *"The reflection is really strange, it gets left on the screen, and it's too obvious."* — **Conv #09**

Old laser beams, katana arcs, and panning shop pedestals were literally **burning into the floor** and staying frozen in VRAM across frames!

Digging into Unity 6's URP `NativePassCompiler.cs:1471` exposed the exact culprit: our render pass registered its transient `0.5x` HDR `R16G16B16A16_SFloat` color target using **`AccessFlags.WriteAll`** (`Write | Discard`). Inside URP 17's RenderGraph compiler, `AccessFlags.WriteAll` translates into `RenderBufferLoadAction.DontCare` and skips clearing pooled render targets between frames!

```csharp
// Assets/_Runner00/Rendering/PlanarFloorReflectionRenderFeature.cs
// IMPORTANT: Use Write / ReadWrite (NEVER WriteAll/Discard!) so NativePassCompiler honors clearBuffer = true
builder.SetRenderAttachment(reflectionRawColor, 0, AccessFlags.Write);
builder.SetRenderAttachmentDepth(reflectionDepth, AccessFlags.ReadWrite);
```

Switching to `AccessFlags.Write` / `AccessFlags.ReadWrite`, adding an explicit Reversed-Z-safe `cmd.ClearRenderTarget(true, true, Color.clear)`, clamping UVs with `_RunnerPlanarReflectionScaleBias`, and dialing in subtle *Marathon* satin epoxy values (`reflectionIntensity: 1.0 → 0.45`, 5-tap Kawase `kawasePreFilterOffset: 0.65 → 1.25`, and a world-Y contact fade from `0.18m` to `2.15m`) cured the ghosting completely across both `Free Aspect` and `1920×1080`.

<figure>
  <img src="/images/runner00/vfx-reflection-sweeping-lasers.webp" alt="Subtle URP RenderGraph planar floor reflections and 16-slot analytical Karis laser specular highlights on satin lab concrete" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 3.5: After fixing <code>AccessFlags.Write</code> and satin calibration — real mirrored planar reflections fade smoothly above <code>0.18m</code> while 16-slot analytical line-segment lights stretch crisp laser speculars across the epoxy floor with zero VRAM burn-in.</figcaption>
</figure>

## 4. Combat Feel Autopsy #2 (Conv #17): Why Swings Froze on the Last Frame

Right before we move into UI and loadout systems in Part 4, **Conv #17** uncovered a super subtle combat-feel killer that any action game dev will recognize: *attack animations seemed to freeze on the last frame, and kills made VFX hang mid-air.*

Two independent quirks conspired together:
1. **60% Early Snap + 0.3s Combo Park:** Each melee swing reached its end pose at roughly `60%` of the animation duration and stayed pinned there waiting out the remaining `~0.3s` of the combo window—looking like the character had locked up after every slash.
2. **Unconditional 1-Frame Hitstop:** Every single connecting hit injected at least 1 frame of global hitstop, so multi-hit or lethal blows stalled active slash/particle timelines right on impact.

Fixing enemy-facing aim snap on attack start, restoring smooth follow-through, and gating hitstop selectively immediately gave melee combat back its fluidity (verified across 49/49 related EditMode tests).

With rendering, VFX, and combat feel firing on all cylinders, [Part 4](/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory) tackles the remaining half of the vertical slice: replacing "PowerPoint menus" with the **BONE / ACID / BLOOD** spatial UI, building the **9-hero Noita trigger-chain deck**, and generating a **4-layer procedural factory**.

---

### Series Navigation

1. [RUNNER // 00 (1/5): Seven Days, 22 AI Swarm Sessions, Concept-Driven Unity 6 Pipeline & Curing HiDPI Blur](/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)
2. [RUNNER // 00 (2/5): Zero-GC Unity 6 Architecture — 19-Library Cysharp Stack, 0-Singleton VContainer, UnityHFSM & Why We Reverted GRD](/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)
3. **RUNNER // 00 (3/5): Anti-Bullet-Spam 4-Layer GPU VFX, Combat Juice & the URP 17 RenderGraph Reflection Burn-In Autopsy** *(This Post)*
4. [RUNNER // 00 (4/5): BONE / ACID / BLOOD Spatial UI, 9-Hero Noita Trigger-Chain Loadout & 4-Layer Procedural Factory](/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)
5. [RUNNER // 00 (5/5): Fixing “Great Visuals, Weak Gameplay” — 3A Core Overhaul, FMOD × Gemini AI Audio & Live Wave 2 Progress](/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)
