---
title: 'FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood'
description: 'The real bugs and scars behind keeping pure RL stable across nine Terraria bosses: 4-group PPO, a 3-channel symlog critic, funny RL habits we untangled, an 81-bucket curriculum, and crash-proof Colab saves.'
pubDate: 2026-11-29
tags: ['FirstFractal', 'Reinforcement Learning', 'PPO', 'PyTorch', 'Training Infrastructure']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: FirstFractal
> This is **Part 4 of 6** in the FirstFractal series. [Part 3](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4) walked through our FractalNetV4 redesign; here we open up the training loop that keeps 3.87M parameters steady across nine vanilla Terraria bosses from scratch.
>
> 中文版：[阅读简体中文版](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)

Designing a sleek neural network is the fun weekend part. Keeping it from blowing up once you plug it into 64 live Terraria servers—with zero human demos and zero fake physics—is where the gray hairs come from.

Honestly, our first few multi-boss runs were ugly. One policy has to juggle movement, wings, dashes, grappling hooks, weapon swaps, target locking, and free-aim across fights that barely look like the same game: a twenty-second Classic Eye of Cthulhu skirmish next to a nine-minute Master Mode Mechanical Boss marathon. Feed all of that into textbook PPO and it unravels fast.

Nothing in this training loop exists to look clever on a slide. Every guardrail below is a direct scar from watching a simpler version break on real tModLoader servers.

<figure>
  <img src="/diagrams/en/04-group-ppo-symlog-pipeline.svg" alt="Group-PPO, 3-channel symlog GAE, 81-bucket PLR, and atomic zero-loss training loop" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1: Our pure-RL stability loop—from 81-bucket curriculum sampling and 64 live servers through symlog GAE, 4-group PPO, and crash-safe Google Drive saves.</figcaption>
</figure>

## Why Single-Ratio PPO Fell Apart Across Nine Heads

Standard PPO multiplies every action head's probability into one joint ratio. That works great when an agent only moves left, right, and jumps. It falls apart the moment nine wildly different heads fire on every tick.

Early runs broke in the same maddening way every time: one twitchy head—usually the 129-way target pointer or continuous free-aim—swung past the clip boundary and dragged movement and weapon timing off a cliff with it. Suddenly the agent forgot how to jump just because its aim head had a bumpy step.

Splitting PPO into **four independent groups** calmed everything down:

- **Mobility**: movement, jumping and wing flight, dashes, and grappling.
- **Triggers**: firing or swinging weapons and switching hotbar slots.
- **Pointer Aim**: picking one of 128 tracked targets (or switching to free-aim).
- **Continuous Aim**: raw 2D free-aim coordinates, active only when target lock is off.

Each group keeps its own clipping bound and KL check. If the discrete groups stray past our 0.015 KL budget, we stop the remaining epochs early. Better yet, if continuous free-aim gets noisy on a batch, we freeze *only* free-aim for that update while dodging and weapon timing keep improving.

Two tiny checks also saved days of debugging: a dual-clip floor stops scratch runs from imploding on big negative surprises, and a first-batch ratio check catches silent recurrent-state drift on step one. And on PyTorch 2.15+, we statically `torch.compile` *only* fixed-batch rollout inference—leaving training backward passes eager so Inductor never stalls or quietly skews log-probs.

## Taming Wild Rewards With a 3-Channel Symlog Critic

Think about what a normal scalar critic has to predict during a Terraria fight. For hundreds of frames, the agent collects tiny -0.02 nudges for clean spacing or grazing shots. Then the boss dies and drops a massive +10 terminal reward.

Ask one linear value head to fit both and tiny dodge signals get completely drowned out by the +10 kill spike. Splitting rewards into **three channels**—survival, progress, and terminal outcome—and predicting them in **symlog space** solved it cleanly:

$$
\operatorname{symlog}(x) = \operatorname{sign}(x)\ln(1 + |x|), \qquad
\operatorname{symexp}(y) = \operatorname{sign}(y)\big(\exp(|y|) - 1\big)
$$

It sounds small, but symlog works wonders here. Near zero it stays nearly linear, preserving subtle dodging cues; out in the tails it smoothly compresses big kill rewards so gradients stay calm. We decode predictions back with symexp (softly clamped for safety) to compute GAE, stretching the Hardmode discount horizon to 0.997 (lambda 0.975) so early wing-fuel mistakes still link to dying two minutes later. Finally, we normalize advantages **separately per boss and difficulty**, so brutal Master wipes never drown out subtle polish on Classic fights.

## Two Funny RL Habits (and a Stuck Entropy Knob)

Leave any loophole open in RL and the agent will exploit it before lunch. Watching replays caught two hilarious habits—plus one subtle optimizer trap.

**A handful of free-aim frames hijacking the trunk.** Because ballistic target lock handles almost every shot, free-aim often triggered on just 1 to 5 frames in a 2,048-step minibatch. Normalizing advantages over three noisy frames and giving free-aim a quarter of total PPO loss turned three stray frames into a wrecking ball that slammed noisy gradients into the shared trunk. Waiting until at least **16 active free-aim frames** appear—and scaling free-aim's loss weight down proportionally (capped at 25%)—made those mystery KL spikes vanish overnight.

**Non-stop grapple spamming.** Early agents discovered they could twitch-fire grappling hooks on cooldown for tiny burst-movement jukes, turning fights into caffeinated spider-man chaos. Instead of hacking C# action masks, we slipped a pure-RL **-0.04** survival nudge on repeat grapples inside a 3-second window, explicitly exempting genuine lava or pit-fall rescues. The twitching faded away on its own while emergency saves stayed sharp.

**The stuck entropy knob.** Giving each of our nine heads its own learned entropy temperature makes sense—a two-way grapple is nothing like a 129-way pointer. The surprise was Adam's momentum: when a head stayed noisier than target for hundreds of updates, negative momentum pinned its temperature to the floor. Once entropy later dipped too low, that stale momentum kept holding exploration down while the head collapsed. Resetting momentum whenever the gap flips sign fixed it instantly.

## Keeping Nine Bosses Balanced With 81 Buckets

Training nine bosses at once is a tightrope walk: spend too long on Master Mechanical Bosses and the policy just wipes; neglect solved Pre-Hardmode bosses and catastrophic forgetting quietly eats them alive.

Our **PLR** (Prioritized Level Replay) curriculum slices vanilla Terraria into **81 buckets**—9 bosses × 3 difficulties × 3 arena types (standard multi-tier, hasty single-tier, and rough natural terrain)—steering workers toward active learning frontiers under three guardrails: keep Pre-Hardmode rehearsal between **26% and 38%**, guarantee solved Stage-4 bosses at least an **8% floor**, and cap Master Mode at **22%** so chaotic wipes never crowd out Classic and Expert fundamentals.

## Surviving Colab Disconnects, Honest Evals & Auto-SWA

Multi-day Colab runs *will* disconnect eventually. Every 50 updates (around 819k steps), our trainer writes weights, optimizer states, entropy temperatures, and all 81 PLR buckets into a staging folder on **Google Drive**, verifies SHA-256 checksums, rotates the previous good bundle into a backup slot, and atomically swaps the manifest last. Pull the plug on any byte and you lose zero steps.

Keeping evaluation honest matters just as much. We lock **944 pairwise-disjoint seeds** upfront: **405** for pre-run Gate-0 purity checks, **252** for validation shootouts, **260** sealed Holdout seeds, and **27** for live PyTorch-vs-ONNX parity.

> [!IMPORTANT] Zero Holdout Peeking
> Every model shootout and weight-averaging test stays strictly inside the 252 validation seeds. Only the single chosen winner ever sees the 260 Holdout seeds—once.

Two small upgrades here paid off hugely. First, binary gate-pass bonuses created ugly cliffs where one lucky roll flipping 79.9% to 80.1% beat steadier checkpoints; switching to a smooth, cliff-free score ended the jitter. Second, hashing `.safetensors` files directly missed identical weights whenever metadata headers differed—hashing raw sorted tensor bytes with SHA-256 made deduplication airtight and let us run same-basin **Auto-SWA** safely without ever self-averaging.

With the training loop finally calm, [Part 5](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery) puts it to work—from our first 442k-step Eye of Cthulhu win all the way to sweeping all six Pre-Hardmode bosses.

## Series Navigation

- **Previous**: [Part 3: From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
- **Next**: [Part 5: From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)

1. [FirstFractal (1/6): Design Philosophy, Pure-Vanilla Sim2Real & Fractal Architecture](/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal (2/6): Inside FractalBridge & FractalReflex — 64-Worker Headless Sim2Real](/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal (3/6): From FractalNetV3 to FractalNetV4 — Sparse MoE & Combat-Causal Heads](/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. **FirstFractal (4/6): Group-PPO, Symlog GAE & Continual PLR Under the Hood** *(Current)*
5. [FirstFractal (5/6): From Eye of Cthulhu to 6-Boss Pre-Hardmode Mastery](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. [FirstFractal (6/6): Stage-4 Mechanical Bosses, Sim2Real Autopsies & Live FractalNetV4 Progress](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
