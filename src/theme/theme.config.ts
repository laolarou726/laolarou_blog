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
  /** Painterly hero atmosphere gradient stops for light and dark modes */
  heroStops?: {
    light: readonly [string, string, string, string];
    dark: readonly [string, string, string, string];
  };
}

export interface NavItem {
  label: string;
  labelZh: string;
  href: string;
}

export interface AuthorLink {
  id: 'github' | 'bilibili' | 'team';
  label: string;
  labelZh: string;
  kicker: string;
  kickerZh: string;
  description: string;
  descriptionZh: string;
  displayUrl: string;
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
    bilibili?: string;
    team?: {
      name: string;
      nameZh: string;
      url: string;
    };
    links: readonly AuthorLink[];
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
    name: 'Slate & Amber',
    labelZh: '晴岚琥珀',
    description:
      'Muted painterly slate blue paired with warm sunlit amber on editorial ivory and warm obsidian.',
    seedHex: '#3D5A6C',
    darkAccentHex: '#D9A973',
    preview: ['#3D5A6C', '#D9A973', '#E9EFF3'],
    heroStops: {
      light: ['#738B9C', '#DFB584', '#C99D7A', '#566F82'],
      dark: ['#1B2732', '#B88A5A', '#8F6B4E', '#131B24'],
    },
  },
  {
    id: 'fluent-blue',
    name: 'Sky & Dusk',
    labelZh: '天青暮霭',
    description:
      'Clear sky-mist azure and soft golden dusk washes tuned for technical diagrams and prose.',
    seedHex: '#2F5580',
    darkAccentHex: '#8CB7E3',
    preview: ['#2F5580', '#8CB7E3', '#E5ECF6'],
    heroStops: {
      light: ['#627FA1', '#E5C39C', '#A8B7D4', '#456080'],
      dark: ['#192538', '#7B9EC7', '#A98972', '#111927'],
    },
  },
  {
    id: 'fluent-forest',
    name: 'Sage & Pine',
    labelZh: '松影雾岚',
    description:
      'Serene misty pine and warm pale-gold light evoking quiet botanical watercolor studies.',
    seedHex: '#356352',
    darkAccentHex: '#8CC2AC',
    preview: ['#356352', '#8CC2AC', '#E6EFE9'],
    heroStops: {
      light: ['#607F76', '#DFD09E', '#8FB4A3', '#436158'],
      dark: ['#182824', '#94A876', '#527C6E', '#111C19'],
    },
  },
  {
    id: 'fluent-lavender',
    name: 'Twilight Plum',
    labelZh: '暮紫柔光',
    description:
      'Dusky twilight plum and soft champagne warmth crafted for calm editorial contrast.',
    seedHex: '#684B73',
    darkAccentHex: '#C5A3D4',
    preview: ['#684B73', '#C5A3D4', '#EFEAF3'],
    heroStops: {
      light: ['#766A85', '#E0B996', '#B494B8', '#554B66'],
      dark: ['#221D2D', '#B58D74', '#7B608C', '#171320'],
    },
  },
  {
    id: 'fluent-berry',
    name: 'Terracotta & Clay',
    labelZh: '陶土暖赭',
    description:
      'Sun-warmed terracotta and architectural clay tones anchored on warm editorial paper.',
    seedHex: '#944B35',
    darkAccentHex: '#DF9B80',
    preview: ['#944B35', '#DF9B80', '#F5EAE4'],
    heroStops: {
      light: ['#8A6D62', '#E5BE8A', '#C98F73', '#664D44'],
      dark: ['#291E1A', '#C28E5C', '#945D4A', '#1C1412'],
    },
  },
] as const;

export const FLUENT_PALETTE_IDS: readonly FluentPaletteId[] = FLUENT_PALETTES.map(
  (palette) => palette.id,
);

const GITHUB_URL = 'https://github.com/laolarou726';
const BILIBILI_URL = 'https://space.bilibili.com/31267692';
const TEAM_URL = 'https://corona.studio/';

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
    github: GITHUB_URL,
    bilibili: BILIBILI_URL,
    team: {
      name: 'Corona Studio',
      nameZh: '日冕工作室',
      url: TEAM_URL,
    },
    links: [
      {
        id: 'github',
        label: 'GitHub',
        labelZh: 'GitHub',
        kicker: 'Code & Open Source',
        kickerZh: '代码与开源',
        description: 'Repositories, tooling experiments, and open-source contributions.',
        descriptionZh: '开源仓库、开发工具实验与代码记录。',
        displayUrl: 'github.com/laolarou726',
        href: GITHUB_URL,
      },
      {
        id: 'bilibili',
        label: 'Bilibili',
        labelZh: '哔哩哔哩',
        kicker: 'Video Space',
        kickerZh: '个人视频空间',
        description: "llr老腊肉's Bilibili space — videos, demos, and personal updates.",
        descriptionZh: 'llr老腊肉的个人空间与哔哩哔哩视频主页。',
        displayUrl: 'space.bilibili.com/31267692',
        href: BILIBILI_URL,
      },
      {
        id: 'team',
        label: 'Corona Studio',
        labelZh: '日冕工作室',
        kicker: 'Team Website',
        kickerZh: '团队官网',
        description: 'Corona Studio — Minecraft tools and open-source projects.',
        descriptionZh: '日冕工作室 · Minecraft 工具与开源项目。',
        displayUrl: 'corona.studio',
        href: TEAM_URL,
      },
    ],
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
    display: "'Newsreader', 'Noto Serif SC', Georgia, serif",
    body: "'Inter', 'Noto Sans SC', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
};

export function isValidPaletteId(value: unknown): value is FluentPaletteId {
  return typeof value === 'string' && (FLUENT_PALETTE_IDS as readonly string[]).includes(value);
}

/**
 * Safely resolves a stored or external palette identifier to a valid palette preset,
 * falling back cleanly to `fluent-teal` (Slate & Amber) for legacy or unknown values.
 */
export function resolvePaletteId(value: unknown): FluentPaletteId {
  return isValidPaletteId(value) ? value : themeConfig.defaultPalette;
}

export function getPaletteById(id: FluentPaletteId): FluentPaletteDefinition {
  const resolved = resolvePaletteId(id);
  return FLUENT_PALETTES.find((palette) => palette.id === resolved) ?? FLUENT_PALETTES[0];
}
