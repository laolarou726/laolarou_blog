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
  /** Light-mode brand accent seed (brand[80]) */
  seedHex: string;
  /** Dark-mode luminous accent foreground/stroke (brand[100]) */
  darkAccentHex: string;
  /** Preview swatches: [brandLight, brandDarkLuminous, tintSurface] */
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
    name: 'Fluent Blue',
    labelZh: '微软流光蓝',
    description:
      'Signature Microsoft Fluent Design 2 communication blue with calm Mica neutrality and crisp dark-mode luminance.',
    seedHex: '#0F6CBD',
    darkAccentHex: '#479EF5',
    preview: ['#0F6CBD', '#479EF5', '#EBF3FC'],
  },
  {
    id: 'fluent-teal',
    name: 'Teal',
    labelZh: '青碧苍翠',
    description:
      'Balanced Fluent 2 shared teal pairing mineral cyan clarity with restful neutral canvas surfaces.',
    seedHex: '#038387',
    darkAccentHex: '#4CBFC3',
    preview: ['#03787C', '#4CBFC3', '#E6F6F6'],
  },
  {
    id: 'fluent-lavender',
    name: 'Lavender',
    labelZh: '丁香紫韵',
    description:
      'Refined Fluent 2 collaborative indigo-lavender inspired by Microsoft Teams with luminous dark highlights.',
    seedHex: '#5B5FC7',
    darkAccentHex: '#9299F7',
    preview: ['#5B5FC7', '#9299F7', '#EEEFF9'],
  },
  {
    id: 'fluent-forest',
    name: 'Forest',
    labelZh: '森林松绿',
    description:
      'Grounded Fluent 2 pine green engineered for high legibility and calm, focused long-form reading.',
    seedHex: '#107C10',
    darkAccentHex: '#54B054',
    preview: ['#107C10', '#54B054', '#EAF6EA'],
  },
  {
    id: 'fluent-berry',
    name: 'Berry',
    labelZh: '浆果赤陶',
    description:
      'Expressive Fluent 2 magenta-berry accent balanced against quiet neutral strokes and Acrylic translucency.',
    seedHex: '#B11E67',
    darkAccentHex: '#F07CB4',
    preview: ['#B11E67', '#F07CB4', '#FCEBF4'],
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
  defaultMaterial: 'mica',
  defaultMotionMode: 'fluent',
  storageKeys: {
    mode: 'laolarou-theme-mode',
    palette: 'laolarou-fluent-palette',
    motion: 'laolarou-theme-motion',
  },
  fonts: {
    display:
      "'Segoe UI Variable Display', 'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI', 'Noto Sans CJK SC', 'Noto Sans SC', sans-serif",
    body: "'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI', 'Noto Sans CJK SC', 'Noto Sans SC', sans-serif",
    mono: "'Cascadia Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
};

export function isValidPaletteId(value: unknown): value is FluentPaletteId {
  return typeof value === 'string' && (FLUENT_PALETTE_IDS as readonly string[]).includes(value);
}

/**
 * Safely resolves a stored or external palette identifier to a valid Fluent 2 preset,
 * falling back cleanly to `fluent-blue` for legacy or unknown values.
 */
export function resolvePaletteId(value: unknown): FluentPaletteId {
  return isValidPaletteId(value) ? value : themeConfig.defaultPalette;
}

export function getPaletteById(id: FluentPaletteId): FluentPaletteDefinition {
  const resolved = resolvePaletteId(id);
  return FLUENT_PALETTES.find((palette) => palette.id === resolved) ?? FLUENT_PALETTES[0];
}
