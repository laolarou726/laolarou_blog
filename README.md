# Laolarou's Blog

A personal bilingual (**English & 中文**) blog platform crafted with **Astro 7**, **React 19**, **Tailwind CSS v4**, **shadcn/ui**, **Motion**, **KaTeX**, and **Mermaid**, themed around **2026 Google Material 3 Expressive** color, shape, typography, and spring physics tokens.

Write almost everything in plain Markdown (`.md`) with near-zero shipped JavaScript, and embed interactive React islands in `.mdx` whenever live visual demonstrations add clarity.

---

## Tech Stack

| Layer                   | Technologies                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Framework & Content** | [Astro 7](https://astro.build) (Content Layer + Static Islands), `@astrojs/mdx`, `@astrojs/react`, `@astrojs/rss`, `@astrojs/sitemap`                                    |
| **UI & Styling**        | React 19, Tailwind CSS v4 (`@tailwindcss/vite`, `@tailwindcss/typography`), shadcn/ui (Radix UI primitives + `cva` + `lucide-react`)                                     |
| **Design System**       | 2026 Material 3 Expressive token engine — 4 palettes × Light/Dark modes, tonal surface elevation, expressive shape scale, bilingual CJK + Latin typography               |
| **Motion**              | [Motion](https://motion.dev) (`motion/react`) configured with official Material 3 Expressive & Standard spatial/effects spring tokens                                    |
| **Technical Writing**   | KaTeX (`remark-math` + `rehype-katex`), dynamic theme-aware Mermaid v12 diagrams, dual-theme Shiki syntax highlighting, GitHub-style M3 callouts, CJK-aware reading time |
| **Tooling & Quality**   | `pnpm`, TypeScript 7 (`tsgo` native compiler), [Oxlint](https://oxc.rs) (`--type-aware` with `oxlint-tsgolint`), [Oxfmt](https://oxc.rs)                                 |

---

## Quick Commands

Install dependencies with `pnpm install`, then run any of the scripts below:

| Command             | Description                                                                 |
| ------------------- | --------------------------------------------------------------------------- |
| `pnpm dev`          | Start the local Astro dev server with HMR                                   |
| `pnpm build`        | Build the production static site into `dist/`                               |
| `pnpm preview`      | Preview the production `dist/` build locally                                |
| `pnpm typecheck`    | Run `astro sync && tsc --noEmit` (TypeScript 7 / `tsgo`)                    |
| `pnpm lint`         | Run type-aware linting with `oxlint --type-aware`                           |
| `pnpm format`       | Format source files in-place with `oxfmt --write .`                         |
| `pnpm format:check` | Verify code formatting without writing changes                              |
| `pnpm check`        | Run full verification (`astro sync && tsc --noEmit && oxlint --type-aware`) |

---

## Writing Posts

All blog posts live in `src/content/blog/` as either **`.md`** (standard Markdown) or **`.mdx`** (Markdown + JSX/React islands). Both formats run through the exact same Remark & Rehype pipeline.

- **Use `.md`** for essays, engineering notes, math-heavy derivations, and architecture diagrams — zero JSX overhead and maximum editor portability.
- **Use `.mdx`** when you want to embed interactive React components (`client:visible` or `client:load`) directly inside an article.

### Frontmatter Schema

Every post is validated by Astro's Content Layer schema in [`src/content.config.ts`](src/content.config.ts):

```yaml
---
title: 'Post Title'
description: 'Concise summary shown in post cards, RSS, search, and OpenGraph meta tags.'
pubDate: 2026-11-28
updatedDate: 2026-11-29 # Optional revision date
tags: ['Astro', 'Material 3', '中文排版'] # Unicode & CJK safe!
category: 'Engineering' # Optional category label
draft: false # Set true to hide from published lists & RSS
featured: false # Highlight on the home page
lang: 'bilingual' # 'en' | 'zh' | 'bilingual'
heroImage: '/images/cover.png' # Optional cover image path
toc: true # Show sticky Table of Contents (H2/H3)
---
```

Reading time (`readingTime`, `readingMinutes`) and word count (`wordCount`) are calculated automatically at build time with CJK + Latin weighting (~380 CJK chars/min, ~220 Latin words/min).

### LaTeX Math (KaTeX)

Inline math uses single `$` delimiters (e.g., `$c = 2\zeta\sqrt{km}$`), and display equations use `$$...$$`:

```markdown
$$
\operatorname{Attention}(Q, K, V) = \operatorname{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right)V
$$
```

### Mermaid Diagrams

Write any Mermaid diagram inside a standard fenced ` ```mermaid ` block. Diagrams render lazily on the client using the active Material 3 CSS variables and automatically re-render whenever readers switch Light/Dark mode or Palette:

````markdown
```mermaid
flowchart LR
  MD["Markdown / MDX"] --> Build["Astro 7 Build"]
  Build --> Page["Static HTML + Islands"]
```
````

> Tip: Quote node labels containing parentheses, brackets, or punctuation (e.g. `A["Node (Detail)"]`) for clean Mermaid v12 parsing.

### GitHub-Style Callouts

All five alert types work natively in both `.md` and `.mdx`, with optional custom titles on the first line:

```markdown
> [!NOTE]
> Standard informational callout.

> [!TIP] 排版细节
> Custom-titled callout rendered with Material 3 Expressive tonal surfaces.
```

Supported types: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`.

### Interactive MDX Components

Import built-in React components from `@/components/mdx` inside any `.mdx` post:

```mdx
import { Callout, CodeTabs, InteractiveSpringDemo, M3TokenSwatch } from '@/components/mdx';

<Callout type="important" title="Rich JSX Content">
  Supports Markdown formatting and custom JSX children seamlessly.
</Callout>

<M3TokenSwatch client:visible />

<InteractiveSpringDemo client:visible defaultScheme="expressive" defaultToken="fastSpatial" />

<CodeTabs
  client:visible
  title="Package Managers"
  tabs={[
    { label: 'pnpm', language: 'bash', content: 'pnpm install' },
    { label: 'npm', language: 'bash', content: 'npm install' },
  ]}
/>
```

Prefer `client:visible` so interactive widgets hydrate only when scrolled into view.

---

## Customizing the Material 3 Expressive Theme

The theme engine is centralized in three files plus a live interactive playground:

1. **Site Identity & Defaults — [`src/theme/theme.config.ts`](src/theme/theme.config.ts)**
   - Edit `siteConfig` (`title`, `subtitle`, `description`, `url`, `author`, `nav`).
   - Edit `themeConfig` (`defaultPalette`, `defaultMode`, `defaultMotionScheme`, `storageKeys`, `fonts`).
   - Built-in palettes (`M3_PALETTES`):
     - `expressive-indigo` (_Expressive Indigo · 靛蓝表现_)
     - `botanical-sage` (_Botanical Sage · 植萃鼠尾草_)
     - `coastal-cobalt` (_Coastal Cobalt · 海岸钴蓝_)
     - `berry-coral` (_Berry Coral · 浆果珊瑚_)

2. **Spring Physics & Motion Tokens — [`src/theme/motion.ts`](src/theme/motion.ts)**
   - Defines `M3_SPRINGS` for both `expressive` and `standard` schemes across `fastSpatial`, `defaultSpatial`, `slowSpatial`, `fastEffects`, `defaultEffects`, and `slowEffects`.
   - Exposes `getM3Spring(token, scheme)` and shared `M3_VARIANTS` (`fadeIn`, `fadeUp`, `scaleIn`, `staggerContainer`, `cardInteractive`, `pillInteractive`).

3. **Color Roles, Shapes & Typography — [`src/styles/theme.css`](src/styles/theme.css)**
   - Declares all `--md-sys-color-*`, `--md-sys-shape-*`, `--md-sys-elevation-*`, and bilingual font family CSS custom properties, mapped cleanly to Tailwind CSS v4 (`src/styles/global.css`) and shadcn/ui semantic variables (`--background`, `--card`, `--primary`, `--secondary`, `--accent`, `--border`, etc.).
   - To add a new palette, add a `[data-palette='your-id']` and `.dark[data-palette='your-id']` block in `src/styles/theme.css` and register it in `M3_PALETTES` in `src/theme/theme.config.ts`.

4. **Interactive Theme Studio — `/theme`**
   - Open `/theme` in the browser to preview all 4 Material 3 palettes, toggle Light/Dark/System modes, inspect live color tokens and tonal surface tiers, and test interactive shadcn/ui components and spring physics in real time.

---

## Project Structure

```text
src/
├── components/
│   ├── blog/          # PostCard, PostFilterGrid, TableOfContents
│   ├── layout/        # SiteHeader, SiteFooter
│   ├── mdx/           # Callout, InteractiveSpringDemo, CodeTabs, M3TokenSwatch
│   ├── motion/        # Reusable Motion primitives & ReadingProgress
│   ├── search/        # Cmd+K instant bilingual SearchModal
│   ├── theme/         # ThemeControls & interactive ThemeStudio
│   └── ui/            # shadcn/ui M3 Expressive primitives
├── content/
│   └── blog/          # .md and .mdx articles
├── layouts/           # BaseLayout & PostLayout
├── lib/               # cn(), post queries, CJK-safe slugifyTag(), date formatting
├── pages/             # Home, Posts, Archive, Tags, Theme Studio, About, RSS, Search Index
├── plugins/           # remark-reading-time, remark-callouts, remark-mermaid
├── scripts/           # Client Mermaid theme renderer & code block copy enhancer
├── styles/            # theme.css (M3 tokens) & global.css (Tailwind v4 + .prose-m3)
└── theme/             # theme.config.ts & motion.ts
```
