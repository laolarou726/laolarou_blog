export type FluentPaletteId =
  | 'fluent-blue'
  | 'fluent-teal'
  | 'fluent-lavender'
  | 'fluent-forest'
  | 'fluent-berry';

export type ColorMode = 'light' | 'dark' | 'system';

export type FluentSurfaceMaterial = 'mica' | 'solid';

export type FluentMotionMode = 'fluent' | 'reduced';

export interface FluentPaletteDefinition {
  id: FluentPaletteId;
  name: string;
  labelZh: string;
  description: string;
  /** Light-mode architectural accent */
  seedHex: string;
  /** Dark-mode high-contrast accent */
  darkAccentHex: string;
  /** Preview swatches: [lightAccent, darkAccent, softBlockBg] */
  preview: readonly [string, string, string];
}

export interface NavItem {
  label: string;
  labelZh: string;
  href: string;
}

export interface SiteConfig {
  title: string;
  subtitle: string;
  description: string;
  url: string;
  author: {
    name: string;
    handle: string;
    bio: string;
    email?: string;
    github?: string;
  };
  locale: string;
  nav: readonly NavItem[];
}

export interface ThemeConfig {
  defaultPalette: FluentPaletteId;
  defaultMode: ColorMode;
  defaultMaterial: FluentSurfaceMaterial;
  defaultMotionMode: FluentMotionMode;
  storageKeys: {
    mode: string;
    palette: string;
    motion: string;
  };
  fonts: {
    display: string;
    body: string;
    mono: string;
  };
}

export const FLUENT_PALETTES: readonly FluentPaletteDefinition[] = [
  {
    id: 'fluent-blue',
    name: 'Research Cobalt',
    labelZh: '科研钴蓝',
    description:
      'High-contrast scientific cobalt anchored on crisp architectural paper and matte obsidian surfaces.',
    seedHex: '#1A56DB',
    darkAccentHex: '#4F8BFF',
    preview: ['#1A56DB', '#4F8BFF', '#EEF4FF'],
  },
  {
    id: 'fluent-teal',
    name: 'Signal Teal',
    labelZh: '光谱青',
    description:
      'Precision mineral cyan designed for diagrams, datasets, and focused technical reading.',
    seedHex: '#0B7285',
    darkAccentHex: '#22B8CF',
    preview: ['#0B7285', '#22B8CF', '#EBF8FA'],
  },
  {
    id: 'fluent-lavender',
    name: 'Neural Indigo',
    labelZh: '神经靛',
    description: 'Measured electric indigo pairing editorial restraint with sharp visual contrast.',
    seedHex: '#4F46E5',
    darkAccentHex: '#818CF8',
    preview: ['#4F46E5', '#818CF8', '#F1F0FF'],
  },
  {
    id: 'fluent-forest',
    name: 'Lab Viridian',
    labelZh: '松石绿',
    description:
      'Calm archival viridian green tuned for extended long-form reading and code legibility.',
    seedHex: '#157347',
    darkAccentHex: '#34D399',
    preview: ['#157347', '#34D399', '#EDF7F1'],
  },
  {
    id: 'fluent-berry',
    name: 'Archival Vermilion',
    labelZh: '朱砂红',
    description:
      'Swiss-style vermilion accent for bold section markers, callouts, and high-priority anchors.',
    seedHex: '#C83E2B',
    darkAccentHex: '#F27059',
    preview: ['#C83E2B', '#F27059', '#FDF1EE'],
  },
] as const;

export const FLUENT_PALETTE_IDS: readonly FluentPaletteId[] = FLUENT_PALETTES.map(
  (palette) => palette.id,
);

export const siteConfig: SiteConfig = {
  title: "Laolarou's Blog",
  subtitle: 'Engineering, Design Systems, and Bilingual Notes',
  description:
    'A personal blog by laolarou exploring software engineering, math, visual systems, and bilingual thoughts in English & 中文.',
  url: 'https://laolarou.dev',
  author: {
    name: 'laolarou',
    handle: '@laolarou',
    bio: 'Software engineer, tinkerer, and visual systems enthusiast writing in English and Chinese.',
    github: 'https://github.com/laolarou726',
  },
  locale: 'en-US',
  nav: [
    { label: 'Home', labelZh: '首页', href: '/' },
    { label: 'Posts', labelZh: '文章', href: '/posts' },
    { label: 'Archive', labelZh: '归档', href: '/archive' },
    { label: 'Tags', labelZh: '标签', href: '/tags' },
    { label: 'About', labelZh: '关于', href: '/about' },
  ],
};

export const themeConfig: ThemeConfig = {
  defaultPalette: 'fluent-blue',
  defaultMode: 'system',
  defaultMaterial: 'solid',
  defaultMotionMode: 'fluent',
  storageKeys: {
    mode: 'laolarou-theme-mode',
    palette: 'laolarou-fluent-palette',
    motion: 'laolarou-theme-motion',
  },
  fonts: {
    display:
      "'Inter Variable', 'Inter', 'Segoe UI Variable Display', 'SF Pro Display', system-ui, -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI', 'Noto Sans CJK SC', 'Noto Sans SC', sans-serif",
    body: "'Inter Variable', 'Inter', 'Segoe UI Variable', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI', 'Noto Sans CJK SC', 'Noto Sans SC', sans-serif",
    mono: "'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
};

export function isValidPaletteId(value: unknown): value is FluentPaletteId {
  return typeof value === 'string' && (FLUENT_PALETTE_IDS as readonly string[]).includes(value);
}

/**
 * Safely resolves a stored or external palette identifier to a valid palette preset,
 * falling back cleanly to `fluent-blue` for legacy or unknown values.
 */
export function resolvePaletteId(value: unknown): FluentPaletteId {
  return isValidPaletteId(value) ? value : themeConfig.defaultPalette;
}

export function getPaletteById(id: FluentPaletteId): FluentPaletteDefinition {
  const resolved = resolvePaletteId(id);
  return FLUENT_PALETTES.find((palette) => palette.id === resolved) ?? FLUENT_PALETTES[0];
}
