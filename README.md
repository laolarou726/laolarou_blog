# Laolarou's Blog

A personal bilingual (**English & 中文**) blog platform crafted with **Astro 7**, **React 19**, **Tailwind CSS v4**, **shadcn/ui**, **Motion**, **KaTeX**, and **Mermaid**, themed around **Microsoft Fluent Design 2** materials (Mica, Mica Alt, Acrylic), semantic color & elevation tokens, `Segoe UI Variable` typography, and calm cubic-bezier motion.

Write almost everything in plain Markdown (`.md`) with near-zero shipped JavaScript, and embed interactive React islands in `.mdx` whenever live visual demonstrations add clarity.

---

## Tech Stack

| Layer                   | Technologies                                                                                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Framework & Content** | [Astro 7](https://astro.build) (Content Layer + Static Islands), `@astrojs/mdx`, `@astrojs/react`, `@astrojs/rss`, `@astrojs/sitemap`                                                                                                |
| **UI & Styling**        | React 19, Tailwind CSS v4 (`@tailwindcss/vite`, `@tailwindcss/typography`), shadcn/ui (Radix UI primitives + `cva` + `lucide-react`)                                                                                                 |
| **Design System**       | Microsoft Fluent Design 2 (`webLightTheme` / `webDarkTheme`) — 5 curated brand presets × Light/Dark/System modes, Mica & Acrylic materials, elevation ramp (`2..64`), `0–12px` radii, bilingual `Segoe UI Variable` + CJK typography |
| **Motion**              | [Motion](https://motion.dev) (`motion/react`) configured with official `@fluentui/tokens` cubic-bezier curves (`decelerateMax`, `easyEaseMax`, `easyEase`, `accelerateMax`) and `50ms–500ms` duration scale                          |
| **Technical Writing**   | KaTeX (`remark-math` + `rehype-katex`), dynamic theme-aware Mermaid v12 diagrams, dual-theme Shiki syntax highlighting, Fluent 2 MessageBar callouts, CJK-aware reading time                                                         |
| **Tooling & Quality**   | `pnpm`, TypeScript 7 (`tsgo` native compiler), [Oxlint](https://oxc.rs) (`--type-aware` with `oxlint-tsgolint`), [Oxfmt](https://oxc.rs)                                                                                             |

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
tags: ['Astro', 'Fluent Design', '中文排版'] # Unicode & CJK safe!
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

Inline math uses single `$` delimiters (e.g., `$E = mc^2$`), and display equations use `$$...$$`:

```markdown
$$
\operatorname{Attention}(Q, K, V) = \operatorname{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right)V
$$
```

### Mermaid Diagrams

Write any Mermaid diagram inside a standard fenced ` ```mermaid ` block. Diagrams render lazily on the client using the active `--fluent-*` CSS custom properties and automatically re-render whenever readers switch Light/Dark mode or brand palette:

````markdown
```mermaid
flowchart LR
  MD["Markdown / MDX"] --> Build["Astro 7 Build"]
  Build --> Page["Static HTML + Islands"]
```
````

> Tip: Quote node labels containing parentheses, brackets, or punctuation (e.g. `A["Node (Detail)"]`) for clean Mermaid v12 parsing.

### GitHub-Style Fluent 2 MessageBar Callouts

All five alert types work natively in both `.md` and `.mdx`, with optional custom titles on the first line:

```markdown
> [!NOTE]
> Standard informational callout.

> [!TIP] 排版细节
> Custom-titled callout rendered as a Fluent Design 2 MessageBar with a 1px status border and 3px left accent bar.
```

Supported types: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`.

### Interactive MDX Components

Import built-in React components from `@/components/mdx` inside any `.mdx` post:

```mdx
import { Callout, CodeTabs, FluentMotionDemo, FluentTokenSwatch } from '@/components/mdx';

<Callout type="important" title="Rich JSX Content">
  Supports Markdown formatting and custom JSX children seamlessly.
</Callout>

<FluentTokenSwatch client:visible />

<FluentMotionDemo client:visible defaultCurve="decelerateMax" defaultDuration="normal" />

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

## Customizing the Microsoft Fluent Design 2 Theme

The theme engine is centralized in three files plus a live interactive playground:

1. **Site Identity & Defaults — [`src/theme/theme.config.ts`](src/theme/theme.config.ts)**
   - Edit `siteConfig` (`title`, `subtitle`, `description`, `url`, `author`, `nav`).
   - Edit `themeConfig` (`defaultPalette`, `defaultMode`, `defaultMaterial`, `defaultMotionMode`, `storageKeys`, `fonts`).
   - Built-in Fluent 2 brand presets (`FLUENT_PALETTES`):
     - `fluent-blue` (_Fluent Blue · 微软流光蓝_, default)
     - `fluent-teal` (_Teal · 青碧苍翠_)
     - `fluent-lavender` (_Lavender · 丁香紫韵_)
     - `fluent-forest` (_Forest · 森林松绿_)
     - `fluent-berry` (_Berry · 浆果赤陶_)

2. **Cubic-Bezier Curves & Duration Tokens — [`src/theme/motion.ts`](src/theme/motion.ts)**
   - Defines `FLUENT_CURVES` / `FLUENT_CURVE_SPECS` (`decelerateMax`, `decelerateMid`, `decelerateMin`, `easyEaseMax`, `easyEase`, `accelerateMax`, `accelerateMid`, `accelerateMin`, `linear`) and `FLUENT_DURATIONS` / `FLUENT_DURATIONS_MS` (`50ms`–`500ms`).
   - Exposes `getFluentTransition(duration, curve)`, curated `FLUENT_TRANSITIONS` (`enter`, `enterGentle`, `exit`, `exitFast`, `hover`, `indicator`, `popover`, `dialog`, `micro`, `reduced`), and shared `FLUENT_VARIANTS`.

3. **Tokens, Materials, Elevation & Typography — [`src/styles/theme.css`](src/styles/theme.css) & [`src/styles/global.css`](src/styles/global.css)**
   - Declares all `--fluent-*` neutral, brand, status, Mica/Acrylic, shadow (`2..64`), radius (`0..12px`), type ramp, and motion CSS custom properties, mapped cleanly to Tailwind CSS v4 (`@theme inline`) and shadcn/ui semantic variables (`--background`, `--card`, `--primary`, `--secondary`, `--accent`, `--border`, `--ring`, etc.).
   - To add a new brand preset, add a `[data-palette='your-id']` and `.dark[data-palette='your-id']` block in `src/styles/theme.css` and register it in `FLUENT_PALETTES` in `src/theme/theme.config.ts`.

4. **Interactive Theme Studio — `/theme`**
   - Open `/theme` in the browser to preview all 5 Fluent Design 2 brand presets, toggle Light/Dark/System modes, inspect live color tokens, Mica/Acrylic materials, elevation shadows, corner radii, interactive shadcn/ui controls, and Fluent motion curves in real time.

---

## Project Structure

```text
src/
├── components/
│   ├── blog/          # PostCard, PostFilterGrid, TableOfContents
│   ├── layout/        # SiteHeader (Mica Alt rail + Acrylic mobile bar), SiteFooter
│   ├── mdx/           # Callout, CodeTabs, FluentMotionDemo, FluentTokenSwatch
│   ├── motion/        # Reusable Fluent Motion primitives & ReadingProgress
│   ├── search/        # Cmd+K instant bilingual Acrylic SearchModal
│   ├── theme/         # ThemeControls, theme-state & interactive ThemeStudio
│   └── ui/            # shadcn/ui primitives styled to Microsoft Fluent Design 2
├── content/
│   └── blog/          # .md and .mdx articles
├── layouts/           # BaseLayout & PostLayout
├── lib/               # cn(), post queries, CJK-safe slugifyTag(), date formatting
├── pages/             # Home, Posts, Archive, Tags, Theme Studio, About, RSS, Search Index
├── plugins/           # remark-reading-time, remark-callouts, remark-mermaid
├── scripts/           # Client Mermaid theme renderer & code block copy enhancer
├── styles/            # theme.css (Fluent 2 tokens) & global.css (Tailwind v4 + .prose-fluent)
└── theme/             # theme.config.ts & motion.ts
```
