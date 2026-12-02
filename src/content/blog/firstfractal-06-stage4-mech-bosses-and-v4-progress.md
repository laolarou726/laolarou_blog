---
title: 'FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress'
description: 'Entering Hardmode: wild real-Terraria bug stories, why FractalNetV3 hit a 21.3 pp Ichor wall at 17/30 gates, and a live check-in on clean-sheet FractalNetV4 killing all three Mech bosses from scratch.'
pubDate: 2026-12-01
tags: ['FirstFractal', 'Reinforcement Learning', 'Terraria', 'Sim2Real', 'MoE']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> This is **Part 6 of 6**—the finale of the FirstFractal series. Picking up from our Pre-Hardmode sweep in [Part 5](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery), we dive into Hardmode's Mechanical Bosses, share our favorite real-engine bug hunts, unpack why V3 hit a ceiling, and check in live on FractalNetV4 as of **Dec 1, 2026 (14:36 UTC)**.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)

The moment Wall of Flesh falls, Terraria flips genres. Scrappy platforming brawls become sustained aerial bullet-hell—and now you're racing sunrise.

Stage-4 asks one continual RL policy to handle **nine bosses at once**: the Mechanical Trio—**The Twins**, the 82-segment **Destroyer**, and **Skeletron Prime**—while still remembering every single Pre-Hardmode fight. All three Mech duels unfold on high-altitude sky arenas under Terraria's strict **9-minute (540 s) night timer**; hit dawn and the boss simply leaves for an instant loss.

Gear stays strictly authentic Pre-Mech vanilla: Tier-3 Hardmode ore or Frost armor, early wings, fast boots, real `QuickBuff()` potions (including Lifeforce for 480 HP), and world-accurate weapons. Both evils share staples like the **Daedalus Stormbow** with Holy Arrows, Onyx Blaster, Sky Fracture, and Shadowflame Bow. Corruption gets Cursed Flames and Cursed Darts; Crimson gets Golden Shower and Ichor Darts—putting **Ichor**'s -15 defense debuff on the board. Keep an eye on that debuff; it's about to steal the whole plot.

## Wild Debugging Stories Inside Real tModLoader

Refusing mock simulators means inheriting every odd quirk inside Terraria's actual engine. Getting Stage-4 running felt half like RL research and half like detective work.

### The Day the Guide Died and Deleted The Destroyer

Early in Stage-4 testing, every few dozen episodes, The Destroyer spawned as a lone metallic head floating sadly through the sky—with *zero* body behind it.

We stared at the logs for twenty minutes before tracing it into vanilla Destroyer AI and bursting out laughing. Destroyer's body and tail segments check whether their parent index is `<= 0` to decide if the parent is unset or dead. Normally the Guide sits peacefully in NPC slot 0, so bosses spawn higher up. Whenever the Guide died in an earlier episode and left slot 0 empty, spawning Destroyer Head at `whoAmI = 0` handed `0` to the first body segment—instantly **despawning all 81 body and tail segments on tick 0**! Passing `Start: 1` to `NPC.NewNPC` fixed it forever.

### Where Did Our 80 Lifeforce HP Go?

Next mystery: our Hardmode agents drank Lifeforce potions, wore the buff icon proudly, and still started every fight stuck at 400 HP instead of 480 HP (with magic helmet mana and faster potion cooldown quietly missing too).

Turns out Terraria clears temporary max-stat boosts at the start of every tick, reapplies buffs and accessories mid-tick, and clamps current HP and mana right before `PreUpdateMovement()`. Because our reset refilled health one hook too early, the engine politely shaved off all 80 bonus HP before the fight even started. Moving the refill into `PreUpdateMovement()` finally let 480 HP stick.

### Leading Arrows Falling From the Sky

The **Daedalus Stormbow** doesn't fire from the player—its arrows appear roughly 600 pixels overhead and rain straight down. Feeding the bow's raw speed into our ballistic solver left shots trailing behind speedy Twins and Skeletron Prime. Calibrating the vertical sky-drop speed to **10.5 px/tick** with zero horizontal curve finally locked the arrow rain onto moving targets.

Along the way we also squashed a few smaller gremlins: tModLoader wrapping defense in a custom struct that quietly truncated our armor reading, a mana-refill threshold sitting below Sky Fracture's 17-mana cast cost (leaving casters hovering politely without firing), and early shaping that summed Skeletron Prime's four decoy arms—encouraging the agent to saw off limbs until sunrise instead of focusing the 42k-HP Head.

## Why FractalNetV3 Hit a Wall at 17/30 Gates

Before redesigning the backbone, we gave Stage-3's **FractalNetV3** (2.90M parameters) a real shot at Stage-4: **168M steps** (168.01M). Everything under the hood hummed along (2,078 end-to-end steps/sec, Gate-0 2/405 or 0.49%), and V3 won **80.0% (72/90)** across the Mech Trio—yet it stalled at **17/30 release gates**.

<figure>
  <img src="/diagrams/en/06-stage4-gap-and-v4-live.svg" alt="Stage-4 Crimson vs Corruption asymmetry gap in FractalNetV3 and live FractalNetV4 MoE-12 balance &amp; Val126 emergence" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: The 21.3 pp Crimson-vs-Corruption wall that stalled FractalNetV3 at 17/30 gates (left), beside our live FractalNetV4 MoE-12 balance and scratch kills (right).</figcaption>
</figure>

Two hard limits explained every missed gate:

- **The 21.3 pp Ichor gap**: On Crimson worlds, V3 won **90.9% (40/44)** across the Mech Trio. On Corruption worlds, it plunged to **69.6% (32/46)**—a **21.34 pp** cliff. Without **Ichor** shredding -15 defense off every rapid-fire shot, Corruption fights stretched deep into the night and exposed sloppy wing-fuel loops, hitting rock bottom on **Master Skeletron Prime (0%)**.
- **Nine-boss crowding in one dense trunk**: Squeezing aerial Mech duels and underground Pre-Hardmode fights through one dense trunk made old skills slip. Pre-Hardmode retention sagged to 87.65%, pulling **Eater of Worlds down to 73.3%**, **Eye of Cthulhu to 75.0%**, and **Brain of Cthulhu to 90.0%**.

That post-mortem is why we built clean-sheet **FractalNetV4** in [Part 3](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)—adding a wider vocabulary, attack telegraphs, boss-regime conditioning, and a sparse 12-expert MoE trunk so aerial Mech kiting stops trampling underground Pre-Hardmode habits.

## Live Check-In: Watching FractalNetV4 Wake Up From Scratch

> [!IMPORTANT] Live Training Check-In (Dec 1, 2026 · 14:36 UTC)
> These readings come straight from an **active from-scratch run** on 64 workers (zero demos, zero teacher calls, zero frozen weights)—not a finished Holdout scorecard.

Before update one, V4 passed both sanity checks cleanly. On the 405-seed Gate-0 purity test at **4,140 steps per second**, random policy plus full reflexes won just **1/405 (0.25%)**—one lucky Eater of Worlds roll out of 45 and 0/45 on every other boss.

Even better, despite packing 33% more parameters than V3 (3.87M total, 3.38M exported actor), sparse Top-2 routing and active-entity slicing actually made CPU **ONNX** *faster*: **0.60 ms** on Colab CPU and **1.06 ms** on local desktop CPU (down from V3's 1.39 ms, matching PyTorch within 1.43e-06).

As of **Dec 1, 2026 (14:36 UTC)**, the run sits right near halfway: **31.1M / 64M steps (48.6%)** across 15,112 episodes, cruising at **2,522 end-to-end steps per second** (3,538 rollout SPS, over 21% faster than V3) with every KL group calm and green.

The nightmare every RL builder fears with MoE—expert collapse—hasn't appeared at all. Halfway in, all **12 experts** sit nearly dead-even between **8.27% and 8.38%** (right on top of the 8.33% uniform ideal, routing entropy 2.4849 against $\ln(12)$).

Best of all is watching combat instincts wake up from pure random weights across nine bosses at once. Pre-Hardmode broke open first—Queen Bee and Brain of Cthulhu started falling around 12M–15M steps, lifting Pre-Hardmode validation to **25.0%** by 23.7M. Then The Twins fell at 19.65M steps (5.6%), climbing to 16.7% by 25.4M. By **29.5M steps**, **all three Mechanical Bosses had taken from-scratch kills** (11.1% Twins, 5.6% Destroyer, 5.6% Skeletron Prime—7.4% combined Stage-4), with our latest Drive savepoint parked safely at 30.3M steps.

## Next Stop: Finishing the Climb to Moon Lord

From here, the plan is simple: finish this 64M-step V4 foundation, then run continual-PLR refinement to crack Master Skeletron Prime, close the Corruption gap, and sweep all 30/30 Stage-4 gates without dropping Pre-Hardmode retention.

Because we paid the clean-sheet schema upgrade now, slots are already waiting for **Plantera, Golem, Empress of Light, Lunatic Cultist, and Moon Lord**. Once combat finishes climbing that ladder and links up with FirstFractal's exploration, building, and planning modules, a zero-cheat vanilla Terraria agent from spawn to Moon Lord will finally be real. Thanks for reading along.

## Series Navigation

- **Previous**: [Part 5: From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
- **Next**: *End of series*

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood](/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. **FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress** *(Current)*
