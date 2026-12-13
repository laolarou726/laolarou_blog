---
title: 'RUNNER // 00 (1/5): Seven Days, 22 AI Swarm Sessions, Concept-Driven Unity 6 Pipeline & Curing HiDPI Blur'
description: 'Kicking off the live engineering devlog for RUNNER // 00: mapping all 22 multi-agent conversations over seven days (Dec 7–13), building a Nano Banana -> Blender -> Git+DVC -> Unity 6 critique loop, and diagnosing the 1.5x HiDPI viewport blur.'
pubDate: 2026-12-08T08:00:00Z
tags: ['RUNNER // 00', 'Unity 6', 'URP', 'Multi-Agent Swarm', 'DVC', 'Devlog']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

> [!NOTE] Series Dispatch: RUNNER // 00
> **Part 1 of 5 (Live Serialization)** — This series audits all **22 engineering conversations** and **92 Git commits** behind [**RUNNER // 00**](https://github.com/laolarou726/Runner00), a solo-developed cyberpunk-industrial isometric action roguelite built on **Unity `6000.7.0f1`** and **URP `17.7.0` RenderGraph** from **December 7 to December 13, 2026**.
>
> 中文版：[阅读中文版（1/5）](/zh/posts/runner00-01-genesis-art-pipeline-and-zero-blur-motion)

Seven days. Twenty-two full conversation sessions. Ninety-two Git commits, **226** C# files, **27** `.shader` / `.hlsl` files, **8** GPU VFX Graph assets, **335** `.dvc`-tracked binary pointers, **108** ScriptableObject content definitions (9 playable operatives, 30 weapons, 30 trigger-chain cards, 30 stat modules, 9 cyberware slots), and **230** generated audio files waiting in the wings.

What makes **RUNNER // 00** interesting to dissect isn't just that it reached that scale in a week—it's *how* every major architectural pivot came directly out of blunt playtest feedback inside a multi-agent swarm workflow: *"this doesn't look like the concept art at all"*, *"everything in the Unity preview looks super blurry"*, *"the main menu feels like a PowerPoint"*, *"the visuals are great, but the gameplay feels weak."*

Before we dive into the zero-GC Cysharp architecture, RenderGraph reflection autopsies, Noita trigger-chain decks, and FMOD audio pipelines in Parts 2–5, this opening chapter maps the entire 22-conversation chronology and unpacks the genesis pipeline that kept art, code, and verification honest.

<figure>
  <img src="/images/runner00/main-menu-hero-stage.webp" alt="RUNNER // 00 live 3D perspective hero stage in Unity 6 showing KAGE Ronin in the SHELL_BAY with BONE/ACID/BLOOD typography" class="w-full h-auto" loading="eager" />
  <figcaption>Figure 1.1: Where seven days of iteration landed — the live 3D low-angle <code>SHELL_BAY</code> hero stage in Unity <code>6000.7.0f1</code> featuring <code>KAGE "Ronin"</code>, stylized cel-PBR metal/frosted-glass partitions, and the BONE / ACID / BLOOD UI system.</figcaption>
</figure>

## 1. The Seven-Day Map: All 22 Conversations at a Glance

Reading through all 22 project transcripts side by side with the Git log reveals five distinct engineering arcs—not a neat linear waterfall, but a tight spiral of visual ambition colliding with performance budgets and gameplay feel:

| Arc | Dates (2026) | Conversations | Core Focus & Key Turning Points |
| :--- | :--- | :--- | :--- |
| **Arc 1: Genesis & Clarity** | Dec 07 – Dec 13 | `#01`, `#02`, `#03`, `#16`, `#18` | 7-zone vertical slice (`e4fae95`); Nano Banana concept-driven swarm loop; diagnosing `1.5x` HiDPI `980×479` blur + 4-phase animation overhaul; Google Cloud OAuth DVC fix; Unity `6000.6.12f1 → 6000.7.0f1` upgrade (`9b4c5e1`) |
| **Arc 2: Zero-GC Foundation** | Dec 08 – Dec 09 | `#07`, `#08` | 19-library Cysharp/DI stack (`dc4d934..a1068c5`); eliminating all `18/18` runtime singletons (`701` calls); `178.65 MB` native reload leak fix; `UnityHFSM`; empirical GPU Resident Drawer rollback |
| **Arc 3: VFX & RenderGraph** | Dec 07 – Dec 10 | `#04`, `#05`, `#06`, `#09`, `#10`, `#11`, `#13`, `#17` | *Edgerunners* cel bullets & orange mech fluid; V4 damage popups/hit reactions; anti-bullet-spam 4-layer GPU VFX; `9.11/10` Phase 2 LookDev sign-off; fixing URP `AccessFlags.WriteAll` reflection burn-in |
| **Arc 4: UI, Deck & Factory** | Dec 09 – Dec 10 | `#12`, `#14`, `#15` | Open arenas & room lockdown; replacing PPT menus with BONE / ACID / BLOOD spatial UI; 9 heroes, 30 weapons & Noita `TriggerChainEvaluator` (`c8eb0fe`); 4-layer procedural factory & 4-locale i18n (`6f750bd`) |
| **Arc 5: Gameplay & Audio** | Dec 13 *(Live)* | `#19`, `#20`, `#21`, `#22` | Honest *"great visuals, weak gameplay"* audit; Wave 1 3A overhaul (`67efa3f`, `ITimeScaleArbiter`, starter decks, `13,000 HP` Boss); parallel FMOD 5-Bank + Gemini/Lyria/DSP/Veo audio (`230` raw files); Wave 2 6-agent polish swarm running live |

<figure>
  <img src="/diagrams/en/r00-01-swarm-pipeline-and-timeline.svg" alt="Five-arc chronology across 22 conversations, Concept-Driven Swarm Critique Loop, and HiDPI blur autopsy" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.2: The 22-conversation chronology (top), the Concept-Driven Swarm Critique Loop (bottom-left), and the Conv #02–03 HiDPI viewport blur autopsy (bottom-right).</figcaption>
</figure>

## 2. Why We Stopped Guessing Visuals: The Concept-Driven Swarm Loop

In **Conv #01** (`2026-12-07`), the very first swarm stood up a 7-zone cyberpunk vertical slice (`e4fae95`), complete with a chalk-concrete laboratory palette, frosted glass partitions, and an offscreen Unity render harness. Look at what happened the moment the first real screenshots came back:

> *"This does not look like concept art design at all. Not even close, don't be rush, slow down and recreate a scene which make it as close as the concept art you can get."* — **Conv #01, Step 235**

That blunt rejection changed how every visual feature in RUNNER // 00 was built from that afternoon onward. Instead of letting coding agents invent 3D proportions or shader colors in the blind, we locked in a strict **4-stage production loop** that shows up again in Conv #05, #06, #10, #11, #12, and #15:

```mermaid
flowchart LR
    C["1. Concept Art (Nano Banana 3)"] --> B["2. Procedural Blender Python (18-Joint Rig / FBX)"]
    B --> D["3. Git + DVC (335 Blobs · copy mode)"]
    D --> U["4. Unity 6 URP Offscreen QA Harness"]
    U --> Q{"Read-Only Art Director Gate"}
    Q -- "Veto / Critique" --> B
    Q -- "Score >= 8.7/10" --> M["Merge to main"]
```

1. **2D Concept First:** An art-direction agent generates orthographic sheets, prop references, UI mockups, or VFX keyart (`RawArt/ConceptArt/`, `RawArt/DesignV3/`, `RawArt/DesignV4_CombatJuice/`, `RawArt/UI_Concepts/`).
2. **Procedural Blender Python Second:** Rather than hand-modeling opaque binary files that nobody can diff or regenerate, character, weapon, and megastructure geometry is generated via deterministic Blender Python scripts (`build_unit00_and_weapons.py`, `build_enemies_and_boss.py`, `build_env_megastructure_kit.py`), exporting smooth-normal FBXs conforming to a strict `VisualRoot` 18-joint naming contract.
3. **Read-Only Offscreen Critique:** Every visual swarm reserves an independent, read-only Art/Motion Director agent. It runs headless Unity batch captures (`-batchmode`, `1920×1080` or `1600×900` GameView/CameraStack renders), inspects the actual PNGs—including Rec.709 grayscale luminance passes to verify silhouette readability—and holds hard veto power until every pillar clears the bar.

Look at the difference between the early baseline megastructure (`baseline_07_Overview_Slab_Cliffs`) and the Phase 2 zero-void sign-off render (`final_08_clean_beauty`):

<figure>
  <img src="/images/runner00/baseline-slab-cliffs.webp" alt="Early vertical slice showing exposed floating slab cliffs against a flat mid-gray background" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.3: Before — the early 7-zone layout suffered from exposed floating slab cliffs, flat mid-gray void backgrounds, and washed lighting contrast.</figcaption>
</figure>

<figure>
  <img src="/images/runner00/megastructure-clean-beauty.webp" alt="Post-overhaul megastructure containment sector showing zero-void perimeter, deep cel shadows, frosted glass partitions, and Marathon decals" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.4: After — zero-void 3-ring megastructure framing, two-tone coated deck contrast, URP SSAO, crisp stencil decals, and frosted glass partitions.</figcaption>
</figure>

## 3. Conv #02–03 Autopsy: Why the Unity Preview Was Blurry (and Why Movement Felt Stiff)

Right after Conv #01 landed, **Conv #02** (`2026-12-07`) opened with two painful user observations: character locomotion and combat animations felt disconnected and stiff, *and* the Unity Editor Game View itself looked inexplicably blurry.

Reading `UserSettings/Layouts/default-6000.dwlt` alongside the URP renderer config pinned down the exact culprit behind the blur—and it had nothing to do with texture mipmaps:

> [!IMPORTANT] The 55% Pixel-Loss Equation in Unity's Editor Game View
> On a Windows display running **150% DPI scaling**, Unity's Game View window spanned `1470 × 719` physical pixels, but `Free Aspect` had **`Low Resolution Aspect Ratios`** checked (`m_LowResolutionForAspectRatios`) combined with a **`1.5x`** non-integer viewport zoom (`m_Scale`). Unity was silently rendering the entire 3D scene into a tiny **`980 × 479`** backbuffer and stretching it `1.5×` onto the monitor—destroying **55% of the pixel density** before the eye ever saw it, while zero anti-aliasing and doubled character outline passes smeared thin limbs into dark blobs.

**Conv #03** executed a 4-phase fix (`Runner00EditorViewCrispnessUtility.cs` + URP `4x MSAA` + single-pass cel outlines + `VisualRoot` procedural locomotion/combat overhaul) verified across 6 Unity batchmode capture passes and signed off by an independent read-only `motion-design-qa` director (`Acceptance Gates 1–4: PASS`).

## 4. Pipeline Hygiene: Git + DVC `copy` Mode & the Google Drive OAuth Detour

With **22** `.blend` files, **22** `.fbx` exports, high-res Nano Banana concept sheets, and later **9** upgraded hero rigs (`CHR_*.fbx` / `CHR_*.blend`) piling up, stuffing multi-megabyte binaries straight into Git would bloat history in days.

From the very second commit (`fe35f88`), RUNNER // 00 adopted **Git + DVC (`3.67.1`)**:
- **Strictly `cache.type = copy` (zero Windows symlinks):** Avoids broken Unity `.meta` GUIDs and Developer Mode permission failures on Windows.
- **Zero raw binaries in Git:** `.gitignore` blocks raw `.blend`, `.fbx`, `Logs/`, and binary concept PNGs under `RawArt/`, leaving only lightweight `.dvc` MD5 pointers in Git (currently **335** `.dvc` files).
- **The Conv #16 OAuth Rescue:** On December 10, Google Drive blocked the default public DVC OAuth app mid-push. Rather than abandoning remote sync, Conv #16 provisioned a dedicated Google Cloud project with the Drive API enabled and a private Desktop OAuth client—unblocking `dvc push` cleanly with byte-for-byte verification.
- **Unity `6000.7.0f1` Upgrade (Conv #18, `9b4c5e1`):** Upgraded the engine from `6000.6.12f1` to `6000.7.0f1` (URP `17.7.0`, VFX Graph `17.7.0`) alongside 18 updated hero character `.fbx` and `.blend` files across 356 changed files, keeping DVC and Git cleanly synchronized.

With the art pipeline, viewport clarity, and version-control rails locked down, the next problem hit immediately: **garbage collection spikes and 18 sprawling runtime singletons**. In [Part 2](/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture), we tear down the codebase and rebuild it onto a 19-library zero-GC Cysharp & VContainer foundation.

---

### Series Navigation

1. **RUNNER // 00 (1/5): Seven Days, 22 AI Swarm Sessions, Concept-Driven Unity 6 Pipeline & Curing HiDPI Blur** *(This Post)*
2. [RUNNER // 00 (2/5): Zero-GC Unity 6 Architecture — 19-Library Cysharp Stack, 0-Singleton VContainer, UnityHFSM & Why We Reverted GRD](/posts/runner00-02-cysharp-zero-gc-vcontainer-and-hfsm-architecture)
3. [RUNNER // 00 (3/5): Anti-Bullet-Spam 4-Layer GPU VFX, Combat Juice & the URP 17 RenderGraph Reflection Burn-In Autopsy](/posts/runner00-03-urp-rendergraph-vfx-planar-reflections-and-lookdev)
4. [RUNNER // 00 (4/5): BONE / ACID / BLOOD Spatial UI, 9-Hero Noita Trigger-Chain Loadout & 4-Layer Procedural Factory](/posts/runner00-04-marathon-ui-noita-trigger-chains-and-procedural-factory)
5. [RUNNER // 00 (5/5): Fixing “Great Visuals, Weak Gameplay” — 3A Core Overhaul, FMOD × Gemini AI Audio & Live Wave 2 Progress](/posts/runner00-05-gameplay-overhaul-fmod-ai-audio-and-live-wave2)
