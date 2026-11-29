export type M3PaletteId = 'expressive-indigo' | 'botanical-sage' | 'coastal-cobalt' | 'berry-coral';

export type ColorMode = 'light' | 'dark' | 'system';

export interface M3PaletteDefinition {
  id: M3PaletteId;
  name: string;
  labelZh: string;
  description: string;
  seedHex: string;
  /** Preview swatches: [primary, secondary, tertiary] */
  preview: [string, string, string];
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
  defaultPalette: M3PaletteId;
  defaultMode: ColorMode;
  defaultMotionScheme: 'expressive' | 'standard';
  storageKeys: {
    mode: string;
    palette: string;
  };
  fonts: {
    display: string;
    body: string;
    mono: string;
  };
}

export const M3_PALETTES: readonly M3PaletteDefinition[] = [
  {
    id: 'expressive-indigo',
    name: 'Expressive Indigo',
    labelZh: '靛蓝表现',
    description:
      'Signature Material 3 Expressive electric indigo paired with soft orchid and warm rose accents.',
    seedHex: '#5B50D6',
    preview: ['#4F46C5', '#615B78', '#984061'],
  },
  {
    id: 'botanical-sage',
    name: 'Botanical Sage',
    labelZh: '植萃鼠尾草',
    description:
      'Organic forest emerald and mineral sage surfaces balanced with warm terracotta earth.',
    seedHex: '#2E6B4E',
    preview: ['#246A4B', '#4F6356', '#9C4D30'],
  },
  {
    id: 'coastal-cobalt',
    name: 'Coastal Cobalt',
    labelZh: '海岸钴蓝',
    description:
      'Crisp Mediterranean cobalt paired with slate tide neutrals and vibrant golden amber highlights.',
    seedHex: '#0061A4',
    preview: ['#0B5EA8', '#51606F', '#9A5B00'],
  },
  {
    id: 'berry-coral',
    name: 'Berry Coral',
    labelZh: '浆果珊瑚',
    description:
      'Bold expressive berry rose and warm coral clay grounded by plum neutral containers.',
    seedHex: '#B8335A',
    preview: ['#B02E56', '#76565F', '#8C5425'],
  },
] as const;

export const M3_PALETTE_IDS: readonly M3PaletteId[] = M3_PALETTES.map((palette) => palette.id);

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
    { label: 'Theme', labelZh: '主题', href: '/theme' },
    { label: 'About', labelZh: '关于', href: '/about' },
  ],
};

export const themeConfig: ThemeConfig = {
  defaultPalette: 'expressive-indigo',
  defaultMode: 'system',
  defaultMotionScheme: 'expressive',
  storageKeys: {
    mode: 'laolarou-theme-mode',
    palette: 'laolarou-theme-palette',
  },
  fonts: {
    display:
      "'Outfit', 'Plus Jakarta Sans', 'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', system-ui, sans-serif",
    body: "'Plus Jakarta Sans', 'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
};

export function isValidPaletteId(value: unknown): value is M3PaletteId {
  return typeof value === 'string' && (M3_PALETTE_IDS as readonly string[]).includes(value);
}

export function getPaletteById(id: M3PaletteId): M3PaletteDefinition {
  return M3_PALETTES.find((palette) => palette.id === id) ?? M3_PALETTES[0];
}
