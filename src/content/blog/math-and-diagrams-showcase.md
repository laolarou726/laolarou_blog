---
title: 'Technical Writing with Pure Markdown: LaTeX Math, Mermaid Diagrams & Callouts'
description: 'A practical showcase of KaTeX equations, three dynamic theme-aware Mermaid diagrams, all five GitHub-style editorial callouts, booktabs tables, and syntax-highlighted TypeScript & Python code — authored entirely in pure .md.'
pubDate: 2026-11-22
updatedDate: 2026-12-01
tags: ['LaTeX', 'Mermaid', 'Markdown', 'Algorithms']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

Great technical writing should stay portable. A single plain-text `.md` file should remain readable in a terminal, diff cleanly in Git, and still compile into publication-grade typography with crisp mathematical notation, theme-aware vector diagrams, and structured callouts — without a single line of JSX.

This post is authored as a **pure `.md` file** to exercise every stage of our Remark, Rehype, KaTeX, Shiki, and Mermaid pipeline.

## Mathematical Notation with LaTeX & KaTeX

Inline mathematics blends directly into surrounding prose. For instance, comparison-based sorting carries a lower bound of $\mathcal{O}(n \log n)$ operations, logistic activation maps $\mathbb{R} \to (0, 1)$ via $\sigma(z) = \frac{1}{1 + e^{-z}}$, and Euler's identity $e^{i\pi} + 1 = 0$ links five fundamental constants in one compact expression.

### Scaled Dot-Product Attention

In Transformer architectures, dividing query-key inner products by $\sqrt{d_k}$ keeps variance bounded as embedding dimension $d_k$ grows, preventing softmax gradients from saturating:

$$
\operatorname{Attention}(Q, K, V) = \operatorname{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right)V
$$

### Bayes' Theorem & Posterior Inference

Given a partition of mutually exclusive hypotheses $\{H_1, \dots, H_n\}$ and observed evidence $E$ with $P(E) > 0$, Bayes' theorem updates prior belief $P(H_k)$ into posterior belief $P(H_k \mid E)$:

$$
P(H_k \mid E) = \frac{P(E \mid H_k)\,P(H_k)}{\sum_{i=1}^{n} P(E \mid H_i)\,P(H_i)}
$$

### Maxwell's Equations & Matrix Form

Multi-line aligned systems and matrix notation render cleanly inside horizontally scrollable display containers so wide equations never break mobile layouts:

$$
\begin{aligned}
\nabla \cdot \mathbf{E} &= \frac{\rho}{\varepsilon_0}, &
\nabla \times \mathbf{E} &= -\frac{\partial \mathbf{B}}{\partial t} \\
\nabla \cdot \mathbf{B} &= 0, &
\nabla \times \mathbf{B} &= \mu_0 \mathbf{J} + \mu_0 \varepsilon_0 \frac{\partial \mathbf{E}}{\partial t}
\end{aligned}
$$

### Damped Harmonic Oscillator ODE

Classical mechanical animation and physical simulations model elastic motion using the linear second-order damped harmonic oscillator differential equation with mass $m$, damping coefficient $c$, and stiffness $k$:

$$
m\frac{d^2 x}{dt^2} + c\frac{dx}{dt} + kx = 0
\quad \Longleftrightarrow \quad
\ddot{x} + 2\zeta\omega_0\dot{x} + \omega_0^2 x = 0
$$

where the undamped natural frequency is $\omega_0 = \sqrt{k / m}$ and the damping ratio is $\zeta = \frac{c}{2\sqrt{km}}$. Rewritten in first-order state-space matrix form for numerical integration:

$$
\frac{d}{dt}
\begin{bmatrix} x \\ v \end{bmatrix}
=
\begin{bmatrix}
0 & 1 \\
-\dfrac{k}{m} & -\dfrac{c}{m}
\end{bmatrix}
\begin{bmatrix} x \\ v \end{bmatrix}
$$

## Dynamic Theme-Aware Mermaid Diagrams

Every fenced `mermaid` code block is transformed at build time into a clean container that bypasses Shiki syntax highlighting. On the client, Mermaid loads lazily only on pages containing diagrams, reads the active `--lab-*` tokens through their semantic compatibility properties, and re-renders automatically whenever you toggle Light/Dark mode or switch across the five editorial palettes (**Pine, Prussian, Olive, Fig, Burgundy**).

### 1. Content Build Pipeline (`flowchart LR`)

```mermaid
flowchart LR
  Source["Markdown / MDX (.md, .mdx)"] --> Remark["Remark Plugins (Reading Time, Callouts, Mermaid, Math)"]
  Remark --> Rehype["Rehype Plugins (KaTeX Math + Shiki Dual-Theme)"]
  Rehype --> Astro["Astro 7 Static Compiler"]
  Astro --> StaticHTML["Pre-rendered Semantic HTML"]
  Astro --> Islands["Lazy React Islands (Search, TOC, MDX Demos)"]
  StaticHTML --> Browser["Zero-FOUC Theme Boot + Client Enhancers"]
  Islands --> Browser
```

### 2. Theme & Mermaid Re-Rendering Lifecycle (`sequenceDiagram`)

```mermaid
sequenceDiagram
  actor Reader
  participant Controls as Theme Controls
  participant Root as HTML Document Root
  participant Mermaid as Mermaid Client Runtime

  Reader->>Controls: Switch Light/Dark or Editorial Palette
  Controls->>Root: Update .dark class & data-palette attribute
  Controls->>Root: Persist choice in localStorage
  Controls-->>Mermaid: Dispatch fluent-theme-change event
  Mermaid->>Root: Read computed editorial CSS variables
  Mermaid->>Mermaid: Re-initialize themeVariables & render SVG
  Mermaid-->>Reader: Crisp, palette-matched vector diagram
```

### 3. Blog Post Authoring Lifecycle (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  [*] --> Draft : Create .md or .mdx file
  Draft --> LocalPreview : Run pnpm dev
  LocalPreview --> Draft : Refine prose, math & diagrams
  LocalPreview --> Verification : Run pnpm check && pnpm build
  Verification --> Draft : Fix lint or schema issue
  Verification --> Published : Set draft to false & deploy
  Published --> Updated : Add updatedDate & revisions
  Updated --> Published : Rebuild static bundle
  Published --> [*]
```

## Five Editorial Status Callouts

Our custom `remark-callouts` plugin recognizes standard GitHub alert blockquotes in both `.md` and `.mdx`, mapping each severity level to calm flat-matte tinted blocks (`1px` status borders and `3px` left accent bars) that stay legible across Warm Ivory, Slate Carbon dark mode, and all five editorial accent presets.

> [!NOTE]
> Use `NOTE` callouts for helpful background context, architectural rationales, or side remarks that enrich a section without interrupting the main narrative flow.

> [!TIP]
> Use `TIP` callouts for ergonomic shortcuts — for example, pressing `⌘K` (or `Ctrl+K`) anywhere on this site opens instant bilingual search across titles, tags, headings, and excerpts.

> [!IMPORTANT]
> Use `IMPORTANT` callouts for invariants readers must keep in mind, such as running `remarkMermaid` before Shiki so Mermaid source blocks are preserved for client-side vector rendering.

> [!WARNING]
> Use `WARNING` callouts when an edge case can subtly break behavior — for instance, wrapping Mermaid node labels containing parentheses or brackets in double quotes prevents parser syntax errors.

> [!CAUTION]
> Use `CAUTION` callouts for irreversible or high-impact actions, such as renaming published post filenames without configuring redirects, which will break existing RSS readers and bookmarks.

## Markdown vs. MDX Comparison

Structured comparisons render as crisp academic booktabs tables — horizontal rules only, zero boxy cell grids:

| Capability | Pure Markdown (`.md`) | Interactive MDX (`.mdx`) | Notes |
| --- | --- | --- | --- |
| LaTeX Math (KaTeX) | Full support | Full support | Identical `remark-math` + `rehype-katex` pipeline |
| Mermaid Diagrams | Full support | Full support | Dynamic theme-aware SVG rendering via `remark-mermaid` |
| GitHub-Style Callouts | Full support | Full support | All 5 editorial callout types plus custom titles via `remark-callouts` |
| Syntax Highlighting | Shiki dual-theme | Shiki dual-theme | Zero runtime JS, automatic Light/Dark token colors |
| Embedded React Islands | Not needed | Supported (`client:*`) | Best reserved for interactive labs and live playgrounds |
| Editor Portability | Universal | MDX-aware tooling | Prefer `.md` unless interactive JSX adds clear value |

## Syntax-Highlighted Code Reference

Dual-theme Shiki blocks emit CSS custom properties (`--shiki-light` and `--shiki-dark`) at build time, switching cleanly with `html.dark` without re-tokenizing on the client.

### TypeScript: Semi-Implicit Euler Spring Integrator

```ts
export interface SpringState {
  position: number;
  velocity: number;
}

export interface SpringParams {
  stiffness: number;
  damping: number;
  mass?: number;
}

/**
 * Advances a 1D damped harmonic oscillator toward `target` by `dt` seconds
 * using semi-implicit (symplectic) Euler integration for numerical stability.
 */
export function stepSpring(
  state: SpringState,
  target: number,
  params: SpringParams,
  dt: number,
): SpringState {
  const mass = params.mass ?? 1;
  const displacement = state.position - target;
  const force = -params.stiffness * displacement - params.damping * state.velocity;
  const acceleration = force / mass;

  const velocity = state.velocity + acceleration * dt;
  const position = state.position + velocity * dt;

  return { position, velocity };
}
```

### Python: Scaled Dot-Product Attention (NumPy)

```python
import numpy as np


def softmax(x: np.ndarray, axis: int = -1) -> np.ndarray:
    """Numerically stable softmax along the given axis."""
    shifted = x - np.max(x, axis=axis, keepdims=True)
    exps = np.exp(shifted)
    return exps / np.sum(exps, axis=axis, keepdims=True)


def scaled_dot_product_attention(
    q: np.ndarray,
    k: np.ndarray,
    v: np.ndarray,
    mask: np.ndarray | None = None,
) -> tuple[np.ndarray, np.ndarray]:
    """Computes Attention(Q, K, V) = softmax(QK^T / sqrt(d_k)) V."""
    d_k = q.shape[-1]
    scores = (q @ np.swapaxes(k, -2, -1)) / np.sqrt(d_k)

    if mask is not None:
        scores = np.where(mask == 0, -1e9, scores)

    weights = softmax(scores, axis=-1)
    return weights @ v, weights
```
