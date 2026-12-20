import type { Locale } from '@/i18n';

export type PawshThemeId =
  | 'pawsh-obsidian'
  | 'tokyo-night'
  | 'catppuccin-mocha'
  | 'catppuccin-latte'
  | 'dracula'
  | 'nord'
  | 'rose-pine'
  | 'gruvbox-dark';

export type PawshBackdropMode = 'acrylic' | 'transparent' | 'opaque';

export type PawshOsId = 'macos' | 'windows' | 'linux';

export type PawshTerminalCommand = 'fetch' | 'bench' | 'plugins' | 'meow';

export interface PawshThemeColors {
  bg: string;
  surface: string;
  elevated: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  termBg: string;
  termFg: string;
  cursor: string;
  cursorText: string;
  selectionBg: string;
  selectionFg: string;
}

export interface PawshThemeDefinition {
  id: PawshThemeId;
  name: string;
  isLight: boolean;
  defaultWindowOpacity: number;
  defaultChromeOpacity: number;
  contrastRatio: string;
  colors: PawshThemeColors;
  ansi: readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
}

export interface PawshPluginInfo {
  id: string;
  feature: string;
  nameEn: string;
  nameZh: string;
  shortEn: string;
  shortZh: string;
  descriptionEn: string;
  descriptionZh: string;
  disableBehaviorEn: string;
  disableBehaviorZh: string;
  shortcutMac?: string;
  shortcutWin?: string;
  defaultEnabled: boolean;
}

export interface PawshBenchmarkMetric {
  id: string;
  labelEn: string;
  labelZh: string;
  workload: string;
  before: string;
  after: string;
  improvementEn: string;
  improvementZh: string;
  /** Visual percentage width (0–100) for the "after" bar relative to "before" */
  afterRatioPct: number;
  highlight?: boolean;
}

export interface PawshLayerInfo {
  layer: string;
  titleEn: string;
  titleZh: string;
  crates: readonly string[];
  roleEn: string;
  roleZh: string;
}

export interface PawshCliFlag {
  flag: string;
  owner: string;
  descEn: string;
  descZh: string;
}

export interface PawshShortcut {
  actionEn: string;
  actionZh: string;
  owner: string;
  mac: string;
  winLinux: string;
}

export const PAWSH_RELEASE = {
  name: 'Pawsh',
  version: '0.1.0',
  rustToolchain: '1.100.1+',
  rustEdition: '2024',
  gpuiVersion: '0.3',
  license: 'MIT',
  repoOwner: 'laolarou726',
  repoName: 'Pawsh',
  repoUrl: 'https://github.com/laolarou726/Pawsh',
  releasesUrl: 'https://github.com/laolarou726/Pawsh/releases',
  latestReleaseUrl: 'https://github.com/laolarou726/Pawsh/releases/latest',
  releaseApiPath: '/api/pawsh/release.json',
  canonicalSubdomain: 'https://pawsh.larou.io',
  docs: {
    architecture: 'https://github.com/laolarou726/Pawsh/blob/main/docs/architecture.md',
    pluginApi: 'https://github.com/laolarou726/Pawsh/blob/main/docs/plugin-api.md',
    benchmarks: 'https://github.com/laolarou726/Pawsh/blob/main/docs/benchmarks.md',
    designSpec: 'https://github.com/laolarou726/Pawsh/blob/main/docs/design-spec.md',
  },
} as const;

export const PAWSH_THEME_IDS: readonly PawshThemeId[] = [
  'pawsh-obsidian',
  'tokyo-night',
  'catppuccin-mocha',
  'catppuccin-latte',
  'dracula',
  'nord',
  'rose-pine',
  'gruvbox-dark',
] as const;

export const PAWSH_BACKDROP_MODES: readonly PawshBackdropMode[] = [
  'acrylic',
  'transparent',
  'opaque',
] as const;

/** Exact hex palettes verbatim from E:\GitHub\Pawsh\plugins\pawsh-plugin-themes\src\builtins.rs */
export const PAWSH_THEMES: readonly PawshThemeDefinition[] = [
  {
    id: 'pawsh-obsidian',
    name: 'Pawsh Obsidian',
    isLight: false,
    defaultWindowOpacity: 0.82,
    defaultChromeOpacity: 0.78,
    contrastRatio: '16.5:1 AAA',
    colors: {
      bg: '#0B0E14',
      surface: '#111621',
      elevated: '#1A2130',
      border: '#2A3449',
      text: '#E6EDF7',
      textMuted: '#8492AA',
      accent: '#60A5FA',
      success: '#34D399',
      warning: '#FBBF24',
      danger: '#F87171',
      termBg: '#0B0E14',
      termFg: '#E6EDF7',
      cursor: '#60A5FA',
      cursorText: '#0B0E14',
      selectionBg: '#263B5E',
      selectionFg: '#E6EDF7',
    },
    ansi: [
      '#161B26',
      '#F87171',
      '#34D399',
      '#FBBF24',
      '#60A5FA',
      '#C084FC',
      '#22D3EE',
      '#CBD5E1',
      '#4B5972',
      '#FCA5A5',
      '#6EE7B7',
      '#FDE68A',
      '#93C5FD',
      '#D8B4FE',
      '#67E8F9',
      '#F8FAFC',
    ],
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    isLight: false,
    defaultWindowOpacity: 0.84,
    defaultChromeOpacity: 0.8,
    contrastRatio: '10.6:1 AAA',
    colors: {
      bg: '#1A1B26',
      surface: '#16161E',
      elevated: '#24283B',
      border: '#3B4261',
      text: '#C0CAF5',
      textMuted: '#787C99',
      accent: '#7AA2F7',
      success: '#9ECE6A',
      warning: '#E0AF68',
      danger: '#F7768E',
      termBg: '#1A1B26',
      termFg: '#C0CAF5',
      cursor: '#C0CAF5',
      cursorText: '#1A1B26',
      selectionBg: '#283457',
      selectionFg: '#C0CAF5',
    },
    ansi: [
      '#15161E',
      '#F7768E',
      '#9ECE6A',
      '#E0AF68',
      '#7AA2F7',
      '#BB9AF7',
      '#7DCFFF',
      '#A9B1D6',
      '#414868',
      '#FF899D',
      '#9FE044',
      '#FABA4A',
      '#8DB0FF',
      '#C7A9FF',
      '#A4DAFF',
      '#C0CAF5',
    ],
  },
  {
    id: 'catppuccin-mocha',
    name: 'Catppuccin Mocha',
    isLight: false,
    defaultWindowOpacity: 0.84,
    defaultChromeOpacity: 0.8,
    contrastRatio: '11.4:1 AAA',
    colors: {
      bg: '#1E1E2E',
      surface: '#181825',
      elevated: '#313244',
      border: '#45475A',
      text: '#CDD6F4',
      textMuted: '#A6ADC8',
      accent: '#CBA6F7',
      success: '#A6E3A1',
      warning: '#F9E2AF',
      danger: '#F38BA8',
      termBg: '#1E1E2E',
      termFg: '#CDD6F4',
      cursor: '#F5E0DC',
      cursorText: '#1E1E2E',
      selectionBg: '#45475A',
      selectionFg: '#CDD6F4',
    },
    ansi: [
      '#45475A',
      '#F38BA8',
      '#A6E3A1',
      '#F9E2AF',
      '#89B4FA',
      '#F5C2E7',
      '#94E2D5',
      '#BAC2DE',
      '#585B70',
      '#F38BA8',
      '#A6E3A1',
      '#F9E2AF',
      '#89B4FA',
      '#F5C2E7',
      '#94E2D5',
      '#CDD6F4',
    ],
  },
  {
    id: 'catppuccin-latte',
    name: 'Catppuccin Latte',
    isLight: true,
    defaultWindowOpacity: 0.88,
    defaultChromeOpacity: 0.86,
    contrastRatio: '7.1:1 AAA',
    colors: {
      bg: '#EFF1F5',
      surface: '#E6E9EF',
      elevated: '#F7F8FB',
      border: '#BCC0CC',
      text: '#4C4F69',
      textMuted: '#6C6F85',
      accent: '#8839EF',
      success: '#40A02B',
      warning: '#DF8E1D',
      danger: '#D20F39',
      termBg: '#EFF1F5',
      termFg: '#4C4F69',
      cursor: '#DC8A78',
      cursorText: '#EFF1F5',
      selectionBg: '#CCD0DA',
      selectionFg: '#4C4F69',
    },
    ansi: [
      '#5C5F77',
      '#D20F39',
      '#40A02B',
      '#DF8E1D',
      '#1E66F5',
      '#EA76CB',
      '#179299',
      '#ACB0BE',
      '#6C6F85',
      '#D20F39',
      '#40A02B',
      '#DF8E1D',
      '#1E66F5',
      '#EA76CB',
      '#179299',
      '#BCC0CC',
    ],
  },
  {
    id: 'dracula',
    name: 'Dracula',
    isLight: false,
    defaultWindowOpacity: 0.84,
    defaultChromeOpacity: 0.8,
    contrastRatio: '13.2:1 AAA',
    colors: {
      bg: '#282A36',
      surface: '#21222C',
      elevated: '#343746',
      border: '#44475A',
      text: '#F8F8F2',
      textMuted: '#8B94B8',
      accent: '#BD93F9',
      success: '#50FA7B',
      warning: '#FFB86C',
      danger: '#FF5555',
      termBg: '#282A36',
      termFg: '#F8F8F2',
      cursor: '#F8F8F2',
      cursorText: '#282A36',
      selectionBg: '#44475A',
      selectionFg: '#F8F8F2',
    },
    ansi: [
      '#21222C',
      '#FF5555',
      '#50FA7B',
      '#F1FA8C',
      '#BD93F9',
      '#FF79C6',
      '#8BE9FD',
      '#F8F8F2',
      '#6272A4',
      '#FF6E6E',
      '#69FF94',
      '#FFFFA5',
      '#D6ACFF',
      '#FF92DF',
      '#A4FFFF',
      '#FFFFFF',
    ],
  },
  {
    id: 'nord',
    name: 'Nord',
    isLight: false,
    defaultWindowOpacity: 0.84,
    defaultChromeOpacity: 0.8,
    contrastRatio: '9.4:1 AAA',
    colors: {
      bg: '#2E3440',
      surface: '#272C36',
      elevated: '#3B4252',
      border: '#4C566A',
      text: '#ECEFF4',
      textMuted: '#9AA5B8',
      accent: '#88C0D0',
      success: '#A3BE8C',
      warning: '#EBCB8B',
      danger: '#BF616A',
      termBg: '#2E3440',
      termFg: '#D8DEE9',
      cursor: '#D8DEE9',
      cursorText: '#2E3440',
      selectionBg: '#434C5E',
      selectionFg: '#D8DEE9',
    },
    ansi: [
      '#3B4252',
      '#BF616A',
      '#A3BE8C',
      '#EBCB8B',
      '#81A1C1',
      '#B48EAD',
      '#88C0D0',
      '#E5E9F0',
      '#4C566A',
      '#BF616A',
      '#A3BE8C',
      '#EBCB8B',
      '#81A1C1',
      '#B48EAD',
      '#8FBCBB',
      '#ECEFF4',
    ],
  },
  {
    id: 'rose-pine',
    name: 'Rosé Pine',
    isLight: false,
    defaultWindowOpacity: 0.84,
    defaultChromeOpacity: 0.8,
    contrastRatio: '12.6:1 AAA',
    colors: {
      bg: '#191724',
      surface: '#1F1D2E',
      elevated: '#26233A',
      border: '#403D52',
      text: '#E0DEF4',
      textMuted: '#908CAA',
      accent: '#EBBCBA',
      success: '#9CCFD8',
      warning: '#F6C177',
      danger: '#EB6F92',
      termBg: '#191724',
      termFg: '#E0DEF4',
      cursor: '#EBBCBA',
      cursorText: '#191724',
      selectionBg: '#403D52',
      selectionFg: '#E0DEF4',
    },
    ansi: [
      '#26233A',
      '#EB6F92',
      '#31748F',
      '#F6C177',
      '#9CCFD8',
      '#C4A7E7',
      '#EBBCBA',
      '#E0DEF4',
      '#6E6A86',
      '#EB6F92',
      '#31748F',
      '#F6C177',
      '#9CCFD8',
      '#C4A7E7',
      '#EBBCBA',
      '#E0DEF4',
    ],
  },
  {
    id: 'gruvbox-dark',
    name: 'Gruvbox Dark',
    isLight: false,
    defaultWindowOpacity: 0.85,
    defaultChromeOpacity: 0.82,
    contrastRatio: '10.8:1 AAA',
    colors: {
      bg: '#282828',
      surface: '#1D2021',
      elevated: '#3C3836',
      border: '#504945',
      text: '#EBDBB2',
      textMuted: '#A89984',
      accent: '#FE8019',
      success: '#B8BB26',
      warning: '#FABD2F',
      danger: '#FB4934',
      termBg: '#282828',
      termFg: '#EBDBB2',
      cursor: '#EBDBB2',
      cursorText: '#282828',
      selectionBg: '#504945',
      selectionFg: '#EBDBB2',
    },
    ansi: [
      '#282828',
      '#CC241D',
      '#98971A',
      '#D79921',
      '#458588',
      '#B16286',
      '#689D6A',
      '#A89984',
      '#928374',
      '#FB4934',
      '#B8BB26',
      '#FABD2F',
      '#83A598',
      '#D3869B',
      '#8EC07C',
      '#EBDBB2',
    ],
  },
] as const;

export const PAWSH_PLUGINS: readonly PawshPluginInfo[] = [
  {
    id: 'pawsh.ssh',
    feature: 'plugin-ssh',
    nameEn: 'SSH Client',
    nameZh: 'SSH 客户端',
    shortEn: 'Pure-Rust russh 0.66',
    shortZh: '纯 Rust russh 0.66',
    descriptionEn:
      'Pure-Rust russh 0.66 (ring, zero OpenSSL/libssh2) transport, ~/.ssh/config auto-import, ~/.ssh/known_hosts SHA-256 verification, 264px collapsible sidebar, and Z5 auth/host-key modals.',
    descriptionZh:
      '基于 russh 0.66（ring 后端，零 OpenSSL/libssh2 依赖）的纯 Rust SSH 传输，支持 ~/.ssh/config 自动导入、known_hosts SHA-256 指纹校验、264px 可折叠侧栏与 Z5 安全弹窗。',
    disableBehaviorEn: 'Hides SSH sidebar & unregisters SSH transport hooks with zero overhead.',
    disableBehaviorZh: '隐藏 SSH 侧栏并注销传输钩子，运行时零额外开销。',
    shortcutMac: 'Cmd+B',
    shortcutWin: 'Ctrl+Shift+B',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.split_panes',
    feature: 'plugin-split-panes',
    nameEn: 'Split Panes',
    nameZh: '递归分屏',
    shortEn: 'Nested binary splits',
    shortZh: '嵌套二分分屏布局',
    descriptionEn:
      'Recursive horizontal and vertical split layouts, 6px drag-resizable hairline dividers, conditional 24px pane headers, focus ring, and one-key pane zoom.',
    descriptionZh:
      '支持任意层级水平/垂直二分分屏、6px 拖拽分隔线、仅多窗格显示的 24px 紧凑标题条、焦点光环与一键最大化缩放。',
    disableBehaviorEn: 'Promotes open split panes into standalone tabs without killing shells.',
    disableBehaviorZh: '将当前分屏无损提升为独立标签页，绝不终止任何 Shell 会话。',
    shortcutMac: 'Cmd+D',
    shortcutWin: 'Ctrl+Shift+D',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.status_bar',
    feature: 'plugin-status-bar',
    nameEn: 'Status Bar',
    nameZh: '状态栏',
    shortEn: 'Quiet 26px strip',
    shortZh: '26px 克制底部栏',
    descriptionEn:
      'Quiet 26px bottom status bar hosting live session dot & label, grid dimensions (cols×rows), clickable font zoom reset chip, and left/right plugin segments.',
    descriptionZh:
      '26px 低噪点底部状态栏，实时显示会话状态点、终端网格尺寸（cols×rows）、字号缩放重置胶囊以及插件扩展槽位。',
    disableBehaviorEn: 'Collapses cleanly so the terminal viewport extends edge-to-edge.',
    disableBehaviorZh: '干净收起，让终端网格画布延展至窗口底边。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.themes',
    feature: 'plugin-themes',
    nameEn: 'Themes & Color Studio',
    nameZh: '主题与色彩工坊',
    shortEn: '8 built-in + 32-slot editor',
    shortZh: '8 款预设 + 32 槽位调色',
    descriptionEn:
      '8 curated built-in themes, themes/*.toml persistence, live 32-slot Hex/RGB/HSL editor, WCAG contrast badges, and instant Quick Theme Switcher.',
    descriptionZh:
      '内置 8 款精选主题，支持 themes/*.toml 持久化、32 槽位 Hex/RGB/HSL 实时编辑、WCAG 对比度徽章与快捷主题切换。',
    disableBehaviorEn: 'Falls back to ResolvedTheme::core_default() static opaque palette.',
    disableBehaviorZh: '回退至轻量的 ResolvedTheme::core_default() 静态不透明配色。',
    shortcutMac: 'Cmd+Alt+T',
    shortcutWin: 'Ctrl+Alt+T',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.window_effects',
    feature: 'plugin-window-effects',
    nameEn: 'Window Effects',
    nameZh: '窗口材质特效',
    shortEn: 'Acrylic / Vibrancy / Glass',
    shortZh: '亚克力 / 毛玻璃 / 透明',
    descriptionEn:
      'OS-native Acrylic/Vibrancy/Transparent/Opaque backdrop modes, independent window & chrome opacity sliders, inner padding, focus glow, and unfocused pane dimming.',
    descriptionZh:
      '原生系统级亚克力/毛玻璃/透明/不透明背景模式，支持画布与框架独立透明度滑块、内边距、焦点光环与非活动窗格柔化。',
    disableBehaviorEn: 'Restores solid WindowBackgroundAppearance::Opaque (100% fills).',
    disableBehaviorZh: '即时恢复 100% 不透明的原生纯色窗口合成模式。',
    shortcutMac: 'Cmd+Alt+U',
    shortcutWin: 'Ctrl+Alt+U',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.command_palette',
    feature: 'plugin-command-palette',
    nameEn: 'Command Palette',
    nameZh: '命令面板',
    shortEn: 'Omni-search & Quick Connect',
    shortZh: '全局检索与快速连接',
    descriptionEn:
      'Raycast/Linear-style 560px floating palette fuzzy-searching all active commands and QuickConnect providers—stays useful even when SSH is disabled.',
    descriptionZh:
      'Raycast/Linear 风格的 560px 悬浮面板，模糊搜索全部已激活命令与快速连接提供方——即使禁用 SSH 也能正常使用。',
    disableBehaviorEn: 'Unmounts palette overlay & unbinds Cmd/Ctrl+Shift+K.',
    disableBehaviorZh: '卸载面板浮层并解绑 Cmd/Ctrl+Shift+K 快捷键。',
    shortcutMac: 'Cmd+K',
    shortcutWin: 'Ctrl+Shift+K',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.motion',
    feature: 'plugin-motion',
    nameEn: 'Motion',
    nameZh: '流畅动效',
    shortEn: '30fps cursor & glides',
    shortZh: '30fps 呼吸光标与滑入',
    descriptionEn:
      'Easing curves, gliding drawer/modal/popover animations, and 30fps breathing cursor—automatically respects OS reduce_motion preferences.',
    descriptionZh:
      '缓动曲线、抽屉/弹窗/浮层顺滑入场以及 30fps 呼吸光标，自动遵循操作系统的减少动态效果偏好。',
    disableBehaviorEn: 'Snaps instantly (0ms) with 530ms low-power binary cursor blink.',
    disableBehaviorZh: '零延迟瞬时切换（0ms）并切回 530ms 低功耗二值闪烁光标。',
    defaultEnabled: true,
  },
] as const;

/** Verified metrics verbatim from E:\GitHub\Pawsh\docs\benchmarks.md (Apple M3 Pro, Criterion 0.5) */
export const PAWSH_BENCHMARKS: readonly PawshBenchmarkMetric[] = [
  {
    id: 'snapshot-clone',
    labelEn: '4-Pane Snapshot Clone',
    labelZh: '4 窗格快照克隆',
    workload: '200×60',
    before: '153.70 µs (1.92 MB)',
    after: '15.81 ns (0 B)',
    improvementEn: '9,719× faster',
    improvementZh: '快 9,719×',
    afterRatioPct: 2,
    highlight: true,
  },
  {
    id: 'idle-blink',
    labelEn: 'Idle Cursor Blink Prep',
    labelZh: '空闲光标闪烁准备',
    workload: '200×60',
    before: '169.2 µs (59 shapes)',
    after: '254.5 ns (0 shapes)',
    improvementEn: '665× faster · 0 allocs',
    improvementZh: '快 665× · 0 分配',
    afterRatioPct: 3,
    highlight: true,
  },
  {
    id: 'contended-snapshot',
    labelEn: '120Hz Contended Snapshot (p99)',
    labelZh: '120Hz 竞争快照读取 (p99)',
    workload: 'ArcSwap',
    before: '707.4 µs',
    after: '1.08 µs',
    improvementEn: '655× lower p99',
    improvementZh: 'p99 降低 655×',
    afterRatioPct: 3,
    highlight: true,
  },
  {
    id: 'contended-input',
    labelEn: '60Hz Contended Input Encode (p99)',
    labelZh: '60Hz 竞争输入编码 (p99)',
    workload: 'lock-free',
    before: '960.0 µs',
    after: '6.50 µs',
    improvementEn: '148× lower p99',
    improvementZh: 'p99 降低 148×',
    afterRatioPct: 4,
  },
  {
    id: 'dirty-canvas',
    labelEn: '1-Row Dirty Canvas Prep',
    labelZh: '单行脏区画布准备',
    workload: '200×60',
    before: '169.67 µs (60 shapes)',
    after: '1.28 µs (0 shapes)',
    improvementEn: '132× · 270× less RAM',
    improvementZh: '快 132× · 内存省 270×',
    afterRatioPct: 5,
  },
  {
    id: 'pty-flood',
    labelEn: '31.3 MiB Real PTY Flood',
    labelZh: '31.3 MiB 真实 PTY 洪峰',
    workload: '64 chunks',
    before: '4.21 MiB/s · 29.76 MiB',
    after: '47.92 MiB/s · 0.15 MiB',
    improvementEn: '11.4× · 198× less RAM',
    improvementZh: '快 11.4× · 内存省 198×',
    afterRatioPct: 9,
    highlight: true,
  },
  {
    id: 'scrollback-search',
    labelEn: '50k-Line Scrollback Search (CI)',
    labelZh: '50k 行回滚搜索（忽略大小写）',
    workload: 'memchr',
    before: '27.15 ms',
    after: '5.54 ms',
    improvementEn: '4.90× faster (SIMD)',
    improvementZh: '快 4.90× (SIMD)',
    afterRatioPct: 20,
  },
] as const;

export const PAWSH_LAYERS: readonly PawshLayerInfo[] = [
  {
    layer: 'L0',
    titleEn: 'Domain Core (Zero UI)',
    titleZh: '领域内核（零 UI 依赖）',
    crates: ['crates/pawsh-core'],
    roleEn: 'CompactCell (16B Copy), TerminalSnapshot, LayoutNode, ThemePalette, SessionTransport.',
    roleZh: '16B Copy 紧凑单元格、写时复制快照、布局树、配色板与传输抽象接口。',
  },
  {
    layer: 'L1',
    titleEn: 'Runtime, Engine & Contracts',
    titleZh: '运行时、引擎与插件契约',
    crates: ['pawsh-config', 'pawsh-plugin-api', 'pawsh-term', 'pawsh-ssh'],
    roleEn: 'Atomic TOML config, PluginHost, off-thread VTE worker, pure-Rust SSH (no core link).',
    roleZh: '原子 TOML 配置、故障隔离插件宿主、后台 VTE 工作线程、零核心耦合的纯 Rust SSH。',
  },
  {
    layer: 'L2',
    titleEn: 'GPUI 0.3 Primitives',
    titleZh: 'GPUI 0.3 渲染与界面原语',
    crates: ['crates/pawsh-ui'],
    roleEn: 'ResolvedTheme ([Hsla; 256] LUT), MotionPolicy, 39 SVGs, frameless window chrome.',
    roleZh: 'O(1) 色彩查找表、动效策略、39 枚内置 SVG 图标与跨平台无边框窗口框架。',
  },
  {
    layer: 'L3',
    titleEn: '7 Built-in Toggleable Plugins',
    titleZh: '7 个独立可开关内置插件',
    crates: [
      'ssh',
      'split-panes',
      'status-bar',
      'themes',
      'window-effects',
      'command-palette',
      'motion',
    ],
    roleEn: 'Zero cross-plugin coupling; disable live in Preferences or omit via Cargo features.',
    roleZh: '插件之间零耦合，可在偏好设置中即时开关或通过 Cargo feature 编译期裁剪。',
  },
  {
    layer: 'L4',
    titleEn: 'Thin Application Shell',
    titleZh: '极简应用外壳',
    crates: ['crates/pawsh-app (~150 LOC main.rs)'],
    roleEn: 'Composition root, isolated TerminalPaneView, core Terminal & Plugins preferences.',
    roleZh: '组合根入口、独立窗格实体 TerminalPaneView 与核心终端/插件偏好设置抽屉。',
  },
] as const;

export const PAWSH_CLI_FLAGS: readonly PawshCliFlag[] = [
  {
    flag: '--cmd <command>',
    owner: 'Core',
    descEn: 'Run an initial command in the startup local shell.',
    descZh: '启动时在本地 Shell 中自动执行指定命令。',
  },
  {
    flag: '--no-plugins / --safe-mode',
    owner: 'Core',
    descEn: 'Launch in pure Core-only mode with all 7 plugins disabled.',
    descZh: '以纯核心安全模式启动，禁用全部 7 个内置插件。',
  },
  {
    flag: '--enable-plugin <id>',
    owner: 'Core',
    descEn: 'Force a specific plugin ON for this launch.',
    descZh: '仅在本次启动中强制启用指定插件。',
  },
  {
    flag: '--disable-plugin <id>',
    owner: 'Core',
    descEn: 'Force a specific plugin OFF for this launch.',
    descZh: '仅在本次启动中强制禁用指定插件。',
  },
  {
    flag: '--theme <id>',
    owner: 'pawsh.themes',
    descEn: 'Override the active built-in or custom theme on launch.',
    descZh: '启动时临时指定内置或自定义主题。',
  },
  {
    flag: '--backdrop <mode>',
    owner: 'pawsh.window_effects',
    descEn: 'Set acrylic, transparent, or opaque window backdrop.',
    descZh: '指定亚克力、透明或不透明窗口背景模式。',
  },
  {
    flag: '--open-sidebar / --no-sidebar',
    owner: 'pawsh.ssh',
    descEn: 'Show or hide the SSH & Sessions sidebar on launch.',
    descZh: '启动时展开或隐藏 SSH 与会话侧栏。',
  },
  {
    flag: '--open-quick-connect',
    owner: 'pawsh.command_palette',
    descEn: 'Open Command Palette & Quick Connect modal on launch.',
    descZh: '启动时直接呼出命令面板与快速连接浮窗。',
  },
] as const;

export const PAWSH_SHORTCUTS: readonly PawshShortcut[] = [
  {
    actionEn: 'New Local Shell Tab',
    actionZh: '新建本地 Shell 标签',
    owner: 'Core',
    mac: 'Cmd+T',
    winLinux: 'Ctrl+Shift+T',
  },
  {
    actionEn: 'Preferences (Terminal & Plugins)',
    actionZh: '偏好设置（终端与插件）',
    owner: 'Core',
    mac: 'Cmd+,',
    winLinux: 'Ctrl+,',
  },
  {
    actionEn: 'Split Right / Down',
    actionZh: '向右 / 向下分屏',
    owner: 'pawsh.split_panes',
    mac: 'Cmd+D / Cmd+Shift+D',
    winLinux: 'Ctrl+Shift+D / Ctrl+Shift+E',
  },
  {
    actionEn: 'Zoom Focused Pane',
    actionZh: '缩放当前窗格',
    owner: 'pawsh.split_panes',
    mac: 'Cmd+Shift+Enter',
    winLinux: 'Ctrl+Shift+Enter',
  },
  {
    actionEn: 'Command Palette & Quick Connect',
    actionZh: '命令面板与快速连接',
    owner: 'pawsh.command_palette',
    mac: 'Cmd+K',
    winLinux: 'Ctrl+Shift+K',
  },
  {
    actionEn: 'Toggle SSH Sidebar',
    actionZh: '切换 SSH 侧栏',
    owner: 'pawsh.ssh',
    mac: 'Cmd+B',
    winLinux: 'Ctrl+Shift+B',
  },
  {
    actionEn: 'Quick Theme Switcher',
    actionZh: '快捷切换主题',
    owner: 'pawsh.themes',
    mac: 'Cmd+Alt+T',
    winLinux: 'Ctrl+Alt+T',
  },
  {
    actionEn: 'Cycle Backdrop Mode',
    actionZh: '切换窗口材质模式',
    owner: 'pawsh.window_effects',
    mac: 'Cmd+Alt+U',
    winLinux: 'Ctrl+Alt+U',
  },
] as const;

export const PAWSH_CONFIG_PATHS = [
  { os: 'macOS', path: '~/Library/Application Support/pawsh/' },
  { os: 'Linux', path: '~/.config/pawsh/' },
  { os: 'Windows', path: '%APPDATA%\\pawsh\\' },
] as const;

export const PAWSH_ASCII_CATS = {
  /** Compact peeking cat used near the download card edge */
  peek: ['  /\\_/\\  ', ' ( o.o ) ', '  > ^ <  '].join('\n'),
  /** Calm standing terminal mascot */
  fetch: [
    '   /\\_____/\\',
    '  /  o   o  \\',
    ' ( ==  ^  == )',
    '  )         (',
    ' (           )',
    '( (  )   (  ) )',
    '(__(__)___(__)_)',
  ].join('\n'),
  /** Alert bench-checking cat */
  bench: ['    /\\_/\\     > zzz', '   ( ^.^ )  [15.81ns]', '  /(  _  )\\', '    "   "'].join('\n'),
  /** Modular boxes / plugins cat */
  plugins: ['   /\\_/\\', '  ( =.= )  [+7 crates]', '  /|___|\\  [0 overhead]', '   d   b'].join(
    '\n',
  ),
  /** Playful meow pose */
  meow: ['      /\\_/\\   ~ meow!', '     ( >ω< )', '   o-(  _  )-o', '      "   "'].join('\n'),
  /** Sleeping footer cat */
  nap: [
    '      |\\      _,,,---,,_',
    'ZZZzz /,`.-’`’    -.  ;-;;,_',
    '     |,4-  ) )-,_. ,\\ (  `’-’',
    '    ‘---’‘(_/--’  `-’\\_)  pawsh',
  ].join('\n'),
} as const;

export const PAWSH_PIPELINE_ASCII = [
  'OS PTY / SSH Socket',
  '  ├─ 64 KiB BytesMut slab reader',
  '  ▼  bounded mpsc(64) <= 4 MiB backpressure',
  'Background Tokio Worker (SessionWorkerHandle)',
  '  ├─ 32 KiB cooperative yield -> UI never stalls',
  '  ├─ ArcSwap<TerminalSnapshot> (15.81 ns clone)',
  '  ▼  per-pane Notify (never wakes chrome)',
  'Two-Tier GPU Canvas (GPUI 0.3)',
  '  ├─ Tier 1: [4×95] ASCII atlas (0 shape calls)',
  '  └─ Tier 2: CJK/icon LRU cache (512 + 1,024)',
].join('\n');

export function getPawshTheme(id: PawshThemeId): PawshThemeDefinition {
  return PAWSH_THEMES.find((theme) => theme.id === id) ?? PAWSH_THEMES[0];
}

export function getPawshCopy(locale: Locale) {
  const isZh = locale === 'zh';

  return {
    meta: {
      title: isZh
        ? 'Pawsh · 跨平台 GPU 终端模拟器与纯 Rust SSH 客户端'
        : 'Pawsh · Modular GPU Terminal & Pure-Rust SSH Client',
      description: isZh
        ? '基于 Rust + GPUI 0.3 与通用微内核插件架构打造的高性能跨平台终端模拟器：原生亚克力毛玻璃、纯 Rust SSH、递归分屏、8 款内置主题与零停顿渲染管线。'
        : 'A high-performance, modular, cross-platform GPU terminal emulator built with Rust + GPUI 0.3 on a universal plugin architecture with pure-Rust SSH, layered acrylic, and 8 built-in themes.',
      skipToContent: isZh ? '跳至正文' : 'Skip to content',
    },
    nav: {
      backBlog: isZh ? 'larou.io' : 'larou.io',
      overview: isZh ? '概览' : 'Overview',
      workflow: isZh ? '体验' : 'Workflow',
      plugins: isZh ? '插件' : 'Plugins',
      benchmarks: isZh ? '基准' : 'Benchmarks',
      download: isZh ? '下载' : 'Download',
      themeButton: isZh ? '主题' : 'Theme',
      backdropLabel: isZh ? '背景材质' : 'Backdrop',
      pauseAscii: isZh ? '暂停背景 ASCII 动画' : 'Pause ambient ASCII',
      playAscii: isZh ? '播放背景 ASCII 动画' : 'Play ambient ASCII',
      switchLang: isZh ? 'EN' : '中文',
      switchLangAria: isZh ? '切换到英文版' : 'Switch to Simplified Chinese',
      github: 'GitHub',
      openMenu: isZh ? '打开菜单' : 'Open menu',
      closeMenu: isZh ? '关闭菜单' : 'Close menu',
    },
    hero: {
      eyebrow: isZh
        ? '开源预览 · RUST + GPUI 0.3 · v0.1.0'
        : 'EARLY PREVIEW · RUST + GPUI 0.3 · v0.1.0',
      headlineLead: isZh ? '轻盈如猫，' : 'A GPU terminal with',
      headlineAccent: isZh ? '快如闪电' : 'whisker-sharp',
      headlineTail: isZh ? '的模块化 GPU 终端。' : 'speed & layered glass.',
      summary: isZh
        ? 'Pawsh 将纯 Rust SSH、递归分屏、状态栏、8 款精选主题与 32 槽位调色工坊、原生亚克力材质、命令面板和流畅动效全部解耦为可独立开关的内置插件。一键关闭全部插件，它便退化为零开销、纯净利落的原生终端核心。'
        : 'Every non-core feature — pure-Rust SSH, recursive split panes, status bar, 8-theme Color Studio, native acrylic/vibrancy, command palette, and smooth motion — is an independently toggleable plugin. Disable them all for a lean, opaque, zero-overhead GPU terminal core.',
      primaryCta: isZh ? '获取 Pawsh' : 'Get Pawsh',
      primaryCtaFor: {
        macos: isZh ? '下载 macOS 版' : 'Download for macOS',
        windows: isZh ? '下载 Windows 版' : 'Download for Windows',
        linux: isZh ? '下载 Linux 版' : 'Download for Linux',
      },
      allFormatsLink: isZh ? '全部 6 个平台与格式' : 'All 6 platforms & formats',
      secondaryCta: isZh ? '查看源代码' : 'View on GitHub',
      metaLicense: 'MIT License',
      metaPlatforms: 'macOS · Windows · Linux',
      metaEdition: 'Rust 2024',
      calloutTopTitle: isZh ? '7 个可热开关插件' : '7 toggleable plugins',
      calloutTopSub: isZh ? '禁用后运行时零开销' : 'Zero overhead when off',
      calloutBottomEyebrow: isZh ? '4 窗格快照克隆' : '4-PANE SNAPSHOT CLONE',
      calloutBottomValue: '15.81 ns',
      calloutBottomSub: isZh ? '0 字节堆分配 · M3 Pro' : '0 B alloc · M3 Pro',
      tryCommandsLabel: isZh ? '试试:' : 'Try:',
      meowTip: isZh
        ? '提示：点击底部状态栏的主题胶囊，实时切换 8 款内置主题！'
        : 'Tip: click the theme pill in the status bar below to try all 8 built-in themes live!',
      liveThemeHint: isZh ? '点击切换 8 款主题' : 'Click to cycle 8 themes',
      liveBackdropHint: isZh ? '点击切换背景材质' : 'Click to cycle backdrop',
    },
    pillars: [
      {
        index: '01',
        title: isZh ? '通透亚克力，绝不浑浊' : 'True Layered Acrylic',
        body: isZh
          ? '系统级高斯模糊搭配 Z0–Z5 分层色调与 1px 高光描边，主文字保持 ≥7:1 高对比度。'
          : 'OS-native Gaussian blur sits under a calibrated Z0–Z5 tint stack and crisp 1px specular hairlines (≥7:1 contrast).',
      },
      {
        index: '02',
        title: isZh ? '微内核 + 通用插件平台' : 'Universal Plugin Microkernel',
        body: isZh
          ? 'SSH、分屏、主题、特效、动效全部独立成包；支持运行期热开关与 --no-default-features 编译期裁剪。'
          : 'Toggle SSH, splits, themes, glass, palette, and motion live — or compile them out with --no-default-features.',
      },
      {
        index: '03',
        title: isZh ? '零停顿双层 GPU 渲染' : 'Zero-Stall GPU Hot Path',
        body: isZh
          ? 'VTE 解析与有界 PTY 流控严格跑在后台线程，前台通过 4×95 ASCII 图集与 LRU 缓存实现零整形直绘。'
          : 'Off-thread VTE parsing + bounded backpressure feed a two-tier GPU canvas with a zero-shaping 4×95 ASCII atlas.',
      },
    ],
    workflow: {
      eyebrow: isZh ? '交互式架构体验' : 'INTERACTIVE WORKFLOW',
      heading: isZh
        ? '每项能力，皆可触达与拆解。'
        : 'Everything your shell needs, nothing it doesn’t.',
      subheading: isZh
        ? '点击左侧步骤或在右侧窗口内直接操作，实时体验 Pawsh 的微内核插件、SSH 校验、8 款主题与命令面板。'
        : 'Click any step — or interact directly with the live frosted workbench on the right.',
      steps: [
        {
          num: '01',
          total: '04',
          eyebrow: isZh ? '通用微内核' : 'MICROKERNEL CORE',
          title: isZh ? '7 个内置插件，随时零开销开关' : 'Seven plugins, zero overhead when off',
          subtitle: isZh ? '运行期热切换或编译期零耦合' : 'Live toggle or compile-time strip',
          body: isZh
            ? '在偏好设置 → 插件中任意开关功能：关闭分屏会将窗格无损提升为标签页；关闭窗口特效立即恢复 100% 不透明；关闭动效切回 530ms 低功耗光标。'
            : 'Flip any plugin switch in Preferences → Plugins. Disabling Split Panes promotes open splits to standalone tabs without killing shells; disabling Window Effects restores solid opaque surfaces instantly.',
          actionLabel: isZh ? '阅读插件 API 文档' : 'Explore plugin API',
          actionHref: PAWSH_RELEASE.docs.pluginApi,
        },
        {
          num: '02',
          total: '04',
          eyebrow: isZh ? '纯 RUST SSH 与分屏' : 'SSH & SPLIT PANES',
          title: isZh ? '零 OpenSSL 的安全远程工作台' : 'Pure-Rust SSH without C toolchain pain',
          subtitle: isZh
            ? 'russh 0.66 + ring · SHA-256 指纹校验'
            : 'russh 0.66 + ring · SHA-256 verification',
          body: isZh
            ? '自动导入 ~/.ssh/config，基于 ~/.ssh/known_hosts 校验主机指纹。遇到未知或变更指纹时，仅阻塞当前会话的 Z5 模态框，不影响其他终端窗格。'
            : 'Auto-imports ~/.ssh/config and verifies host keys against ~/.ssh/known_hosts. Unknown or changed fingerprints surface a scoped Z5 modal without freezing any other tab or pane.',
          actionLabel: isZh ? '查看架构总览' : 'Read architecture overview',
          actionHref: PAWSH_RELEASE.docs.architecture,
        },
        {
          num: '03',
          total: '04',
          eyebrow: isZh ? '主题与色彩工坊' : 'THEMES & COLOR STUDIO',
          title: isZh
            ? '8 款内置预设，整页 0ms 实时联动'
            : 'Eight curated themes, zero-latency live preview',
          subtitle: isZh
            ? '32 槽位 Hex/RGB/HSL + WCAG 徽章'
            : '32-slot editor + WCAG contrast badges',
          body: isZh
            ? '点击任意主题卡片或切换亚克力/透明/不透明材质模式，当前整个发布页会同步使用 Pawsh 源码 builtins.rs 中完全一致的十六进制色值重新着色。'
            : 'Click any theme card or backdrop mode below to repaint this entire release page using the exact hex palettes from Pawsh’s builtins.rs source.',
          actionLabel: isZh ? '查看视觉设计规范' : 'Inspect design spec',
          actionHref: PAWSH_RELEASE.docs.designSpec,
        },
        {
          num: '04',
          total: '04',
          eyebrow: isZh ? '跨平台人体工学' : 'CROSS-PLATFORM ERGONOMICS',
          title: isZh ? '命令面板 ⌘K 与原生快捷键' : 'Command Palette & native keybindings',
          subtitle: isZh ? 'macOS Cmd · Win/Linux Ctrl+Shift' : 'macOS Cmd · Win/Linux Ctrl+Shift',
          body: isZh
            ? 'macOS 使用 Cmd 系列快捷键确保 Ctrl+A..Z 原样透传给 Shell；Windows/Linux 使用 Ctrl+Shift 与 Alt 约定，并通过输入 user@host 或 > command 一键直达。'
            : 'macOS binds Cmd so Ctrl+A..Z pass uninterrupted to your shell. Windows and Linux use Ctrl+Shift/Alt conventions. Type user@host or > command right inside the palette.',
          actionLabel: isZh ? '跳转至下载区' : 'Jump to downloads',
          actionHref: '#download',
        },
      ],
      ui: {
        coreMode: isZh ? '纯核心模式' : 'Pure Core Mode',
        fullMode: isZh ? '全部启用' : 'Enable All',
        disableAll: isZh ? '全部禁用' : 'Disable All',
        enabledCount: (active: number, total: number) =>
          isZh ? `${active} / ${total} 已启用` : `${active} / ${total} active`,
        previewHostModal: isZh ? '预览 Z5 指纹校验弹窗' : 'Preview Z5 Host-Key Modal',
        closeModal: isZh ? '关闭弹窗' : 'Close',
        hostModalTitle: isZh ? '验证未知 SSH 主机' : 'Verify Unknown SSH Host',
        hostModalSub: isZh
          ? "无法确认主机 'prod-api-01:22' 的真实性。"
          : "The authenticity of host 'prod-api-01:22' cannot be established.",
        hostModalSave: isZh
          ? '将主机密钥保存至 ~/.ssh/known_hosts'
          : 'Save host key to ~/.ssh/known_hosts',
        hostModalTrust: isZh ? '信任并连接' : 'Trust & Connect',
        palettePlaceholder: isZh
          ? '输入 user@host、搜索主机或键入 > 命令…'
          : 'Connect (user@host), search hosts, or type > command…',
        paletteEmpty: isZh ? '没有匹配的命令或主机。' : 'No matching hosts or commands.',
        ansiLabel: isZh ? '16 色 ANSI 调色板 (0–15)' : '16-Color ANSI Palette (0–15)',
        backdropModes: {
          acrylic: isZh ? '亚克力' : 'Acrylic',
          transparent: isZh ? '透明' : 'Transparent',
          opaque: isZh ? '不透明' : 'Opaque',
        },
      },
    },
    pluginsSection: {
      eyebrow: isZh ? '内置插件清单' : 'BUILT-IN PLUGINS',
      heading: isZh ? '按需装配的七块乐高。' : 'Seven modular crates. Zero bloat.',
      summary: isZh
        ? '每一项增强能力都拥有独立的 Crate、清晰的 Cargo feature 标识与安全的降级行为。'
        : 'Every optional capability lives in its own isolated crate with a matching Cargo feature flag and clean disable semantics.',
      safeModeHint: isZh
        ? '以纯核心模式运行（随时可在偏好设置中重新开启）：'
        : 'Run in pure Core-only mode (re-enable anytime in Preferences):',
    },
    benchmarksSection: {
      eyebrow: isZh ? '性能遥测与架构' : 'PERFORMANCE & ARCHITECTURE',
      heading: isZh ? '数据不说谎，帧率稳如喵。' : 'Engineered for 120Hz silence.',
      subheading: isZh
        ? 'Apple M3 Pro（Criterion 0.5 + TrackingAlloc）前后对比实测数据，完整 41 项基准报告见 GitHub docs/benchmarks.md。'
        : 'Measured before vs. after on Apple M3 Pro via Criterion 0.5 and TrackingAlloc. Full 41-benchmark report lives in docs/benchmarks.md.',
      viewReport: isZh ? '完整基准报告' : 'Full benchmark report',
      kpis: [
        { value: '9,719×', label: isZh ? '快照克隆加速' : 'Snapshot clone' },
        { value: '665×', label: isZh ? '空闲光标准备' : 'Idle blink prep' },
        { value: '655×', label: isZh ? '120Hz 尾延迟下降' : '120Hz p99 drop' },
        { value: '47.92', label: isZh ? 'MiB/s PTY 洪峰' : 'MiB/s PTY flood' },
      ],
      beforeLabel: isZh ? '优化前' : 'Before',
      afterLabel: isZh ? '优化后' : 'After',
      pipelineTitle: isZh ? '双层 GPU 渲染管线' : 'Two-Tier GPU Terminal Pipeline',
      dagTitle: isZh ? '5 层无环工作区架构' : '5-Layer Acyclic Workspace DAG',
      dagProofLabel: isZh
        ? '编译期隔离验证（零 SSH / 插件依赖）：'
        : 'Compile-time isolation proof (zero SSH or plugin crates):',
      dagSealNote: isZh
        ? '16B Copy CompactCell · 512 行级 LRU · 1,024 图标/Emoji LRU'
        : '16B Copy CompactCell · 512-row LRU · 1,024-grapheme LRU',
    },
    download: {
      eyebrow: isZh ? '获取 PAWSH' : 'GET PAWSH',
      heading: isZh ? '准备好迎接你的下一只终端猫了吗？' : 'Ready when your shell is.',
      summary: isZh
        ? '提供 macOS（.dmg）、Windows（.exe / .zip）与 Linux（.AppImage / .deb / .rpm / .tar.gz）的 x86_64 与 ARM64 原生构建，也支持随时从源码零 OpenSSL 编译。'
        : 'Native x86_64 and ARM64 builds for macOS (.dmg), Windows (.exe / .zip), and Linux (.AppImage / .deb / .rpm / .tar.gz) — or build cleanly from source with zero OpenSSL/CMake pain.',
      autoDetectNote: isZh ? '已自动匹配当前平台' : 'AUTO-DETECTED',
      archLabel: isZh ? 'CPU 架构' : 'Architecture',
      latestReleaseBadge: isZh ? '最新正式版' : 'Latest Release',
      prereleaseBadge: isZh ? '预发布版本' : 'Pre-release',
      recommendedBadge: isZh ? '推荐' : 'Recommended',
      publishedLabel: isZh ? '发布于' : 'Published',
      downloadButton: isZh ? '立即下载' : 'Download',
      verifyShaLabel: isZh ? 'SHA-256' : 'SHA-256',
      copyShaAria: isZh ? '复制 SHA-256 校验和' : 'Copy SHA-256 checksum',
      checksumsLabel: isZh ? 'SHA256SUMS.txt' : 'SHA256SUMS.txt',
      releaseNotesLabel: isZh ? '发行说明' : 'Release Notes',
      allReleasesLabel: isZh ? '全部版本' : 'All Releases',
      buildFromSourceToggle: isZh
        ? '从源码构建与运行（高级）'
        : 'Build & run from source (advanced)',
      upcomingTitle: isZh
        ? '预编译安装包由 GitHub Actions 自动构建发布'
        : 'Prebuilt releases are published automatically via GitHub Actions',
      upcomingDesc: isZh
        ? '当前尚未检测到已发布的预编译包。推送首个版本标签（如 v0.1.0）后，此处将自动同步全部 6 个目标平台的 14 个安装包与 SHA-256 校验和。在此之前可直接使用下方命令从源码构建。'
        : 'No published binary release was detected yet. Once a version tag (e.g. v0.1.0) is pushed, all 14 installers across 6 targets and their SHA-256 checksums appear here automatically. In the meantime, build directly from source below.',
      macosUnsignedTip: isZh
        ? '提示：预览版 DMG 采用 ad-hoc 签名，首次打开若被 Gatekeeper 拦截，可执行 xattr -cr /Applications/Pawsh.app。'
        : 'Tip: Early preview DMGs are ad-hoc signed. If macOS Gatekeeper blocks first launch, run xattr -cr /Applications/Pawsh.app.',
      archLabels: {
        macos: {
          arm64: isZh ? 'Apple Silicon (arm64)' : 'Apple Silicon (arm64)',
          x86_64: isZh ? 'Intel (x86_64)' : 'Intel (x86_64)',
        },
        windows: {
          x86_64: isZh ? 'x64 (x86_64)' : 'x64 (x86_64)',
          arm64: isZh ? 'ARM64' : 'ARM64',
        },
        linux: {
          x86_64: isZh ? 'x86_64' : 'x86_64',
          arm64: isZh ? 'ARM64 (aarch64)' : 'ARM64 (aarch64)',
        },
      },
      formats: {
        dmg: {
          title: isZh ? 'macOS 磁盘映像 (.dmg)' : 'Disk Image (.dmg)',
          subtitle: isZh
            ? '拖拽 Pawsh.app 至 Applications 即可完成安装，内含自适应明暗 Liquid Glass 图标。'
            : 'Drag Pawsh.app to Applications. Includes adaptive Light/Dark Liquid Glass icon.',
        },
        exe: {
          title: isZh ? 'Windows 安装程序 (.exe)' : 'Windows Installer (.exe)',
          subtitle: isZh
            ? 'Inno Setup 安装向导，支持无管理员权限按用户安装、开始菜单快捷方式与 PATH 注册。'
            : 'Inno Setup wizard with per-user or all-users install, Start Menu shortcut, and PATH integration.',
        },
        zip: {
          title: isZh ? '便携压缩包 (.zip)' : 'Portable Archive (.zip)',
          subtitle: isZh
            ? '解压即用，无需安装，适合便携环境或自定义目录部署。'
            : 'Extract and run anywhere with zero installation footprint.',
        },
        appimage: {
          title: isZh ? '通用 AppImage (.AppImage)' : 'AppImage (.AppImage)',
          subtitle: isZh
            ? '适用于几乎所有主流 Linux 发行版，赋权即跑，无需包管理器。'
            : 'Runs across most Linux distributions — just chmod +x and launch.',
        },
        deb: {
          title: isZh ? 'Debian / Ubuntu (.deb)' : 'Debian / Ubuntu (.deb)',
          subtitle: isZh
            ? '适用于 Ubuntu、Debian、Linux Mint、Pop!_OS 等 apt 系发行版。'
            : 'Native package for Ubuntu, Debian, Linux Mint, and Pop!_OS.',
        },
        rpm: {
          title: isZh ? 'Fedora / RHEL / openSUSE (.rpm)' : 'Fedora / RHEL (.rpm)',
          subtitle: isZh
            ? '适用于 Fedora、RHEL、CentOS Stream、Rocky Linux 与 openSUSE。'
            : 'Native package for Fedora, RHEL, Rocky Linux, and openSUSE.',
        },
        'tar.gz': {
          title: isZh ? '便携归档包 (.tar.gz)' : 'Portable Tarball (.tar.gz)',
          subtitle: isZh
            ? '内含 pawsh 二进制、hicolor 多尺寸图标、.desktop 入口与一键 install.sh。'
            : 'Includes binary, hicolor icons, .desktop entry, and self-contained install.sh.',
        },
      },
      tabs: {
        macos: 'macOS',
        windows: 'Windows',
        linux: 'Linux',
      },
      prereqLabel: isZh ? '前置要求' : 'Prerequisites',
      buildLabel: isZh ? '下载与安装 Pawsh' : 'Download & install Pawsh',
      copy: isZh ? '复制' : 'Copy',
      copied: isZh ? '已复制' : 'Copied',
      copyFailed: isZh ? '复制失败' : 'Copy failed',
      releaseLinkLabel: isZh ? '查看 GitHub Releases' : 'Open GitHub Releases',
      platforms: {
        macos: {
          title: isZh ? 'macOS · Apple Silicon & Intel' : 'macOS · Apple Silicon & Intel',
          badge: isZh ? 'CoreText + 原生毛玻璃' : 'CoreText + Vibrancy',
          prereqs: isZh
            ? 'Rust 1.100.1+ 与 Xcode Command Line Tools（xcode-select --install）。支持 macOS 26+ Liquid Glass 自适应明暗图标与 macOS 11–15+ .icns。'
            : 'Rust 1.100.1+ and Xcode Command Line Tools (xcode-select --install). Ships with native Light/Dark Liquid Glass Assets.car plus .icns fallback.',
          cards: [
            {
              label: isZh ? '一键运行（全功能插件版）' : 'Run (all built-in plugins)',
              command: 'cargo run --release -p pawsh-app --bin pawsh',
            },
            {
              label: isZh ? '打包原生 Pawsh.app 与 DMG' : 'Bundle native Pawsh.app & DMG',
              command: './scripts/bundle-macos.sh --dmg dist/Pawsh-macos.dmg',
            },
            {
              label: isZh ? '纯核心编译（零 SSH 与插件）' : 'Pure Core build (zero plugins)',
              command: 'cargo run --release -p pawsh-app --no-default-features --bin pawsh',
            },
          ],
        },
        windows: {
          title: isZh ? 'Windows · x64 & ARM64 (MSVC)' : 'Windows · x64 & ARM64 (MSVC)',
          badge: isZh ? 'DWM 亚克力 · 自动内嵌图标' : 'DWM Acrylic · Embedded ICO',
          prereqs: isZh
            ? 'Rust 1.100.1+ 与 Visual Studio Build Tools（MSVC C++ 工作负载）。无需 OpenSSL、libssh2 或 CMake。build.rs 会自动内嵌多分辨率 pawsh.ico。'
            : 'Rust 1.100.1+ and Visual Studio Build Tools (MSVC C++ workload). Zero OpenSSL, libssh2, or CMake required. build.rs auto-embeds multi-res pawsh.ico.',
          cards: [
            {
              label: isZh ? '构建并运行（全功能插件版）' : 'Build & run (all built-in plugins)',
              command: 'cargo run --release -p pawsh-app --bin pawsh',
            },
            {
              label: isZh ? '纯核心安全模式启动' : 'Launch in pure Core safe mode',
              command: 'cargo run -p pawsh-app --bin pawsh -- --no-plugins',
            },
            {
              label: isZh ? '全工作区测试与静态检查' : 'Run workspace tests & clippy',
              command:
                'cargo test --workspace && cargo clippy --workspace --all-targets -- -D warnings',
            },
          ],
        },
        linux: {
          title: isZh
            ? 'Linux · x86_64 & ARM64 (Wayland / X11)'
            : 'Linux · x86_64 & ARM64 (Wayland / X11)',
          badge: isZh ? 'Vulkan + Freedesktop 图标' : 'Vulkan + Freedesktop',
          prereqs: isZh
            ? 'Rust 1.100.1+ 及开发头文件：libxkbcommon-dev、libwayland-dev、libxcb1-dev、libfontconfig1-dev、libvulkan-dev。'
            : 'Rust 1.100.1+ plus dev headers: libxkbcommon-dev, libwayland-dev, libxcb1-dev, libfontconfig1-dev, libvulkan-dev.',
          cards: [
            {
              label: isZh ? '构建并运行（Wayland / X11）' : 'Build & run (Wayland / X11)',
              command: 'cargo run --release -p pawsh-app --bin pawsh',
            },
            {
              label: isZh ? '安装 hicolor 图标与 .desktop 入口' : 'Install icons & .desktop entry',
              command: './scripts/install-linux-icons.sh',
            },
            {
              label: isZh ? '运行 Criterion 渲染性能基准' : 'Run Criterion render benchmarks',
              command: 'cargo bench -p pawsh-app --bench render_prep_bench',
            },
          ],
        },
      },
      cliHeading: isZh ? '常用启动参数' : 'Startup CLI Flags',
      configHeading: isZh ? 'TOML 配置文件位置' : 'Configuration Locations',
      configNote: isZh
        ? '包含 config.toml 与 themes/<theme-id>.toml；首次启动自动平滑迁移旧版 v0 配置。'
        : 'Stores config.toml and themes/<theme-id>.toml. Legacy v0 configs auto-migrate on first launch.',
    },
    footer: {
      tagline: isZh
        ? '由 Rust + GPUI 0.3 驱动的模块化 GPU 终端模拟器与纯 Rust SSH 客户端。'
        : 'A modular, GPU-accelerated terminal emulator and pure-Rust SSH client built with Rust + GPUI 0.3.',
      colProject: isZh ? 'PAWSH' : 'PAWSH',
      colDocs: isZh ? '文档' : 'DOCUMENTATION',
      colMore: isZh ? 'LAOLAROU' : 'LAOLAROU',
      backToBlog: isZh ? '返回博客首页' : 'Back to Blog',
      postsLink: isZh ? '工程文章' : 'Engineering Posts',
      githubProfile: 'GitHub',
      licenseNote: isZh ? '基于 MIT 协议开源' : 'Licensed under the MIT License',
      subdomainNote: 'pawsh.larou.io',
    },
  };
}
