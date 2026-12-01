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
  /** Light-mode accent */
  seedHex: string;
  /** Dark-mode accent */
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
    id: 'fluent-teal',
    name: 'Pine',
    labelZh: '松青',
    description:
      'Deep mineral pine anchored on warm ivory parchment and slate carbon for calm editorial contrast.',
    seedHex: '#236B5E',
    darkAccentHex: '#6DC2AE',
    preview: ['#236B5E', '#6DC2AE', '#E3EFEA'],
  },
  {
    id: 'fluent-blue',
    name: 'Prussian',
    labelZh: '普鲁士蓝',
    description:
      'Crisp Prussian slate blue tuned for technical diagrams, tables, and research notes.',
    seedHex: '#2C5E96',
    darkAccentHex: '#78ACE0',
    preview: ['#2C5E96', '#78ACE0', '#E5EEF8'],
  },
  {
    id: 'fluent-forest',
    name: 'Olive',
    labelZh: '橄榄绿',
    description:
      'Muted botanical olive pairing archival paper warmth with calm long-form legibility.',
    seedHex: '#5D7045',
    darkAccentHex: '#9AB07E',
    preview: ['#5D7045', '#9AB07E', '#E9EFE2'],
  },
  {
    id: 'fluent-lavender',
    name: 'Fig',
    labelZh: '无花果紫',
    description:
      'Subdued plum-fig accent crafted for featured research callouts and category markers.',
    seedHex: '#A24A68',
    darkAccentHex: '#D985A2',
    preview: ['#A24A68', '#D985A2', '#F4E6EB'],
  },
  {
    id: 'fluent-berry',
    name: 'Burgundy',
    labelZh: '勃艮第红',
    description: 'Deep editorial burgundy paired with ivory parchment and warm carbon surfaces.',
    seedHex: '#9B3543',
    darkAccentHex: '#E28390',
    preview: ['#9B3543', '#E28390', '#F5E6E8'],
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
  defaultPalette: 'fluent-teal',
  defaultMode: 'system',
  defaultMaterial: 'solid',
  defaultMotionMode: 'fluent',
  storageKeys: {
    mode: 'laolarou-theme-mode',
    palette: 'laolarou-editorial-palette',
    motion: 'laolarou-theme-motion',
  },
  fonts: {
    display:
      "'Newsreader', 'Source Serif 4', 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', Georgia, serif",
    body: "'Inter', 'Segoe UI Variable', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI', 'Noto Sans SC', sans-serif",
    mono: "'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
};

export function isValidPaletteId(value: unknown): value is FluentPaletteId {
  return typeof value === 'string' && (FLUENT_PALETTE_IDS as readonly string[]).includes(value);
}

/**
 * Safely resolves a stored or external palette identifier to a valid palette preset,
 * falling back cleanly to `fluent-teal` (Pine) for legacy or unknown values.
 */
export function resolvePaletteId(value: unknown): FluentPaletteId {
  return isValidPaletteId(value) ? value : themeConfig.defaultPalette;
}

export function getPaletteById(id: FluentPaletteId): FluentPaletteDefinition {
  const resolved = resolvePaletteId(id);
  return FLUENT_PALETTES.find((palette) => palette.id === resolved) ?? FLUENT_PALETTES[0];
}
