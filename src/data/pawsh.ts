import type { Locale } from '@/i18n';

export type PawshThemeId =
  | 'pawsh-obsidian'
  | 'pawsh-porcelain'
  | 'tokyo-night'
  | 'tokyo-night-day'
  | 'catppuccin-mocha'
  | 'catppuccin-latte'
  | 'dracula'
  | 'nord'
  | 'rose-pine'
  | 'gruvbox-dark';

export type PawshBackdropMode = 'acrylic' | 'transparent' | 'opaque';

export type PawshOsId = 'macos' | 'windows' | 'linux';

export type PawshTerminalCommand = 'fetch' | 'bench' | 'plugins' | 'cli' | 'meow';

export type PawshPluginCategory = 'transports' | 'navigation' | 'productivity' | 'appearance';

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
  category: PawshPluginCategory;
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
  highlightTag?: string;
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

export interface PawshCliCommand {
  command: string;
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

export interface PawshCoreHighlight {
  badge: string;
  titleEn: string;
  titleZh: string;
  descEn: string;
  descZh: string;
}

export interface PawshPackagingChannel {
  id: string;
  os: string;
  channel: string;
  identifier: string;
  href: string;
}

export const PAWSH_RELEASE = {
  name: 'Pawsh',
  version: '1.1.0',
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
    changelogEn: 'https://github.com/laolarou726/Pawsh/blob/main/CHANGELOG.md',
    changelogZh: 'https://github.com/laolarou726/Pawsh/blob/main/CHANGELOG_CN.md',
    packaging: 'https://github.com/laolarou726/Pawsh/tree/main/packaging',
    releaseManifest: 'https://github.com/laolarou726/Pawsh/blob/main/docs/release-manifest.md',
  },
} as const;

export const PAWSH_THEME_IDS: readonly PawshThemeId[] = [
  'pawsh-obsidian',
  'pawsh-porcelain',
  'tokyo-night',
  'tokyo-night-day',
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
    id: 'pawsh-porcelain',
    name: 'Pawsh Porcelain',
    isLight: true,
    defaultWindowOpacity: 0.9,
    defaultChromeOpacity: 0.88,
    contrastRatio: '16.9:1 AAA',
    colors: {
      bg: '#F6F8FB',
      surface: '#EDF1F7',
      elevated: '#FFFFFF',
      border: '#CBD5E1',
      text: '#111827',
      textMuted: '#4B5563',
      accent: '#2563EB',
      success: '#059669',
      warning: '#D97706',
      danger: '#DC2626',
      termBg: '#F6F8FB',
      termFg: '#111827',
      cursor: '#2563EB',
      cursorText: '#FFFFFF',
      selectionBg: '#BFDBFE',
      selectionFg: '#111827',
    },
    ansi: [
      '#1F2937',
      '#DC2626',
      '#059669',
      '#B45309',
      '#2563EB',
      '#7C3AED',
      '#0891B2',
      '#6B7280',
      '#4B5563',
      '#EF4444',
      '#10B981',
      '#D97706',
      '#3B82F6',
      '#8B5CF6',
      '#06B6D4',
      '#111827',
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
    id: 'tokyo-night-day',
    name: 'Tokyo Night Day',
    isLight: true,
    defaultWindowOpacity: 0.9,
    defaultChromeOpacity: 0.88,
    contrastRatio: '11.5:1 AAA',
    colors: {
      bg: '#E1E2E7',
      surface: '#D5D6DB',
      elevated: '#ECEEF4',
      border: '#B4B5B9',
      text: '#22263A',
      textMuted: '#555A75',
      accent: '#2E7DE9',
      success: '#387068',
      warning: '#8C6C3E',
      danger: '#C64343',
      termBg: '#E1E2E7',
      termFg: '#22263A',
      cursor: '#2E7DE9',
      cursorText: '#FFFFFF',
      selectionBg: '#B7C1E3',
      selectionFg: '#22263A',
    },
    ansi: [
      '#22263A',
      '#C64343',
      '#387068',
      '#8C6C3E',
      '#2E7DE9',
      '#7847BD',
      '#007197',
      '#6172B0',
      '#555A75',
      '#F52A65',
      '#587539',
      '#B15C00',
      '#3760BF',
      '#9854F1',
      '#07879D',
      '#3760BF',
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

function toLinearChannel(c: number): number {
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/**
 * Computes a high-contrast foreground text color (`#ffffff` or `#0b0e14`) for any 6-digit hex swatch
 * using WCAG 2.x relative luminance.
 */
export function getReadableTextOnHex(hex: string): '#ffffff' | '#0b0e14' {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return '#0b0e14';
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const lum =
    0.2126 * toLinearChannel(r) + 0.7152 * toLinearChannel(g) + 0.0722 * toLinearChannel(b);
  return lum < 0.36 ? '#ffffff' : '#0b0e14';
}

/** All 31 built-in toggleable plugins matching E:\GitHub\Pawsh\crates\pawsh-app\Cargo.toml */
export const PAWSH_PLUGINS: readonly PawshPluginInfo[] = [
  // Transports (9)
  {
    id: 'pawsh.ssh',
    feature: 'plugin-ssh',
    category: 'transports',
    nameEn: 'SSH Client',
    nameZh: 'SSH 客户端',
    shortEn: 'Pure-Rust russh 0.66',
    shortZh: '纯 Rust russh 0.66',
    descriptionEn:
      'Pure-Rust russh 0.66 (ring) transport, live ~/.ssh/config (ProxyJump, ProxyCommand, Match, OpenSSH certs, X11, SetEnv/SendEnv), known_hosts + @cert-authority/@revoked, OS Credential Vault, agents/FIDO2, Key Manager + ssh-copy-id, 6 competitor importers, and multiplexed SshExecTransport.',
    descriptionZh:
      '纯 Rust russh 0.66（ring 后端）传输，实时同步 ~/.ssh/config（ProxyJump、ProxyCommand、Match、OpenSSH 证书、X11、SetEnv/SendEnv）、known_hosts 与 @cert-authority/@revoked、系统凭据库、Agent/FIDO2、密钥管理器与 ssh-copy-id、6 款竞品导入以及多路复用 SshExecTransport。',
    disableBehaviorEn: 'Hides SSH sidebar & unregisters SSH transport hooks cleanly.',
    disableBehaviorZh: '隐藏 SSH 侧边栏并干净注销 SSH 传输钩子。',
    shortcutMac: 'Cmd+B',
    shortcutWin: 'Ctrl+Shift+B',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.sftp',
    feature: 'plugin-sftp',
    category: 'transports',
    nameEn: 'SFTP File Transfer',
    nameZh: 'SFTP 文件传输',
    shortEn: 'Dual-pane SFTP v3',
    shortZh: '双栏 SFTP v3 队列',
    descriptionEn:
      'Pipelined SFTP v3 dual-pane file manager & transfer queue (drawer, tab, or standalone window) with Follow Terminal CWD, remote preview/edit auto-upload, resumable transfers, conflict modal, drag-out download, recursive search & host bookmarks.',
    descriptionZh:
      '流水线式 SFTP v3 双栏文件管理器与传输队列（抽屉、标签页或独立窗口），支持跟随终端工作目录、远程预览与编辑自动回传、断点续传、冲突弹窗、拖出下载、递归搜索与主机书签。',
    disableBehaviorEn: 'Unmounts SFTP drawers/windows and removes transfer bindings.',
    disableBehaviorZh: '卸载 SFTP 抽屉与独立窗口并注销传输快捷键。',
    shortcutMac: 'Cmd+Shift+E',
    shortcutWin: 'Ctrl+Alt+E',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.scp',
    feature: 'plugin-scp',
    category: 'transports',
    nameEn: 'Drag-and-Drop SFTP',
    nameZh: '拖拽 SFTP 上传',
    shortEn: 'Recursive drop upload',
    shortZh: '递归拖拽上传',
    descriptionEn:
      'Drop local files and folders directly onto SSH terminal panes to upload recursively via pipelined SFTP with real-time progress summaries.',
    descriptionZh:
      '将本地文件与文件夹直接拖拽至 SSH 窗格，通过流水线 SFTP 递归上传并显示汇总进度。',
    disableBehaviorEn: 'Disables drag-and-drop file upload interception on terminal panes.',
    disableBehaviorZh: '取消终端窗格的拖拽文件上传拦截。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.ssh_tunnels',
    feature: 'plugin-ssh-tunnels',
    category: 'transports',
    nameEn: 'SSH Tunnels',
    nameZh: 'SSH 端口转发隧道',
    shortEn: '-L / -R / -D forwards',
    shortZh: '-L / -R / -D 转发',
    descriptionEn:
      'Local (-L), Remote (-R), and Dynamic SOCKS5 (-D) port-forwarding tunnel manager with live RX/TX traffic counters, port conflict hints & ~/.ssh/config import.',
    descriptionZh:
      '管理本地（-L）、远程（-R）与动态 SOCKS5（-D）端口转发隧道，内置实时 RX/TX 流量计数、端口冲突提示及 ~/.ssh/config 导入。',
    disableBehaviorEn: 'Stops managed forwards and hides the tunnels manager panel.',
    disableBehaviorZh: '关闭托管转发隧道并隐藏隧道管理面板。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.serial',
    feature: 'plugin-serial',
    category: 'transports',
    nameEn: 'Serial Port',
    nameZh: '串口终端',
    shortEn: 'COM / /dev/tty*',
    shortZh: 'COM / /dev/tty*',
    descriptionEn:
      'Pure-Rust cross-platform COM / /dev/tty* discovery and serial transport with baud, parity, stop bits, flow control, live DTR/RTS toggles & Hex+ASCII view.',
    descriptionZh:
      '纯 Rust 跨平台 COM / /dev/tty* 自动发现与串口传输，支持波特率/校验/停止位/流控、实时 DTR/RTS 切换及 Hex+ASCII 视图。',
    disableBehaviorEn: 'Unregisters serial discovery and removes serial:// Quick Connect.',
    disableBehaviorZh: '注销串口设备发现并移除 serial:// 快速连接。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.containers',
    feature: 'plugin-containers',
    category: 'transports',
    nameEn: 'Containers & Kubernetes',
    nameZh: '容器与 Kubernetes',
    shortEn: 'Local & remote SSH exec',
    shortZh: '本地与远程 SSH 复用',
    descriptionEn:
      'Auto-discovery and multiplexed interactive exec / streaming logs for Docker (docker://), Podman (podman://), and Kubernetes pods (k8s://) — locally or over active SSH sessions with zero re-authentication.',
    descriptionZh:
      '自动发现并通过本地或已认证 SSH 会话复用 Docker（docker://）、Podman（podman://）与 Kubernetes Pod（k8s://）的交互式 exec 及实时 logs，无需二次认证。',
    disableBehaviorEn: 'Hides containers sidebar and unregisters container transports.',
    disableBehaviorZh: '隐藏容器侧边栏并注销容器与 K8s 传输协议。',
    shortcutMac: 'Cmd+Alt+D',
    shortcutWin: 'Ctrl+Alt+D',
    defaultEnabled: true,
    highlightTag: 'v1.1',
  },
  {
    id: 'pawsh.mosh',
    feature: 'plugin-mosh',
    category: 'transports',
    nameEn: 'Mosh',
    nameZh: 'Mosh 漫游连接',
    shortEn: 'UDP roaming + echo',
    shortZh: 'UDP 漫游与预测回显',
    descriptionEn:
      'Mobile Shell (mosh://) UDP roaming wrapper with Windows WSL fallback, profile manager & built-in local predictive echo engine for high-latency links.',
    descriptionZh:
      'Mobile Shell（mosh://）UDP 漫游传输封装，支持 Windows WSL 回退、配置管理与面向高延迟链路的本地预测回显引擎。',
    disableBehaviorEn: 'Removes mosh:// transport and quick-connect shortcut.',
    disableBehaviorZh: '移除 mosh:// 传输协议与快速连接快捷键。',
    shortcutMac: 'Cmd+Alt+M',
    shortcutWin: 'Ctrl+Alt+M',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.telnet',
    feature: 'plugin-telnet',
    category: 'transports',
    nameEn: 'Telnet & Raw TCP',
    nameZh: 'Telnet 与原始 TCP',
    shortEn: 'RFC 854 + raw socket',
    shortZh: 'RFC 854 与原始 TCP',
    descriptionEn:
      'Pure-Rust RFC 854 Telnet (telnet://) with IAC/NAWS/TTYPE/SGA/ECHO/BINARY negotiation and Raw TCP (tcp://) transport with Local Echo toggle & Hex view.',
    descriptionZh:
      '纯 Rust RFC 854 Telnet（telnet://，支持 IAC/NAWS/TTYPE/SGA/ECHO/BINARY 协商）与原始 TCP（tcp://）传输，支持本地回显与 Hex 视图。',
    disableBehaviorEn: 'Unregisters telnet:// and tcp:// transports.',
    disableBehaviorZh: '注销 telnet:// 与 tcp:// 传输协议。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.mux',
    feature: 'plugin-mux',
    category: 'transports',
    nameEn: 'Terminal Multiplexer',
    nameZh: '终端复用器',
    shortEn: 'tmux -CC & pawsh-mux',
    shortZh: 'tmux -CC 与无头 Mux',
    descriptionEn:
      'Native iTerm2-style tmux -CC control-mode layout mapping (tmux-cc://) plus a pure-Rust headless persistent pawsh-mux-server client/server multiplexer (mux://).',
    descriptionZh:
      'iTerm2 风格 tmux -CC 控制模式原生窗格映射（tmux-cc://）及纯 Rust 无头持久化 pawsh-mux-server 客户端/服务端复用引擎（mux://）。',
    disableBehaviorEn: 'Closes control-mode panel and unregisters mux transports.',
    disableBehaviorZh: '关闭复用器控制面板并注销复用传输协议。',
    shortcutMac: 'Cmd+Alt+X',
    shortcutWin: 'Ctrl+Alt+X',
    defaultEnabled: true,
  },

  // Layout & Navigation (4)
  {
    id: 'pawsh.split_panes',
    feature: 'plugin-split-panes',
    category: 'navigation',
    nameEn: 'Split Panes',
    nameZh: '空间分屏窗格',
    shortEn: 'Binary splits & zoom',
    shortZh: '递归分屏与方向操作',
    descriptionEn:
      'Recursive horizontal/vertical binary splits with drag-resizable dividers, directional focus/resize/swap, equalize, break-to-tab & pane zoom.',
    descriptionZh:
      '递归水平/垂直二分屏，支持拖拽分割线、方向聚焦/调尺寸/交换、一键均分、拆分窗格为独立标签页与窗格最大化缩放。',
    disableBehaviorEn: 'Promotes open split panes into standalone tabs without killing shells.',
    disableBehaviorZh: '将当前分屏无损提升为独立标签页，绝不终止任何 Shell 会话。',
    shortcutMac: 'Cmd+D',
    shortcutWin: 'Ctrl+Shift+D',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.command_palette',
    feature: 'plugin-command-palette',
    category: 'navigation',
    nameEn: 'Command Palette',
    nameZh: '命令面板',
    shortEn: 'Omni-search & Quick Connect',
    shortZh: '全局检索与快速连接',
    descriptionEn:
      'Raycast-style 560px omni-search modal fuzzy-searching every active Core/plugin command, Quick Connect targets across all enabled transports & Command Snippets.',
    descriptionZh:
      'Raycast 风格 560px 全局检索弹窗，模糊搜索全部已启用的核心/插件命令、所有传输协议快速连接目标以及命令片段。',
    disableBehaviorEn: 'Unmounts palette overlay & unbinds Cmd+K / Ctrl+Shift+K.',
    disableBehaviorZh: '卸载面板浮层并解绑 Cmd+K / Ctrl+Shift+K 快捷键。',
    shortcutMac: 'Cmd+K',
    shortcutWin: 'Ctrl+Shift+K',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.tabs',
    feature: 'plugin-tabs',
    category: 'navigation',
    nameEn: 'Tab Groups & Tree',
    nameZh: '标签分组与标签树',
    shortEn: 'Groups, pin & sidebar',
    shortZh: '分组、固定与树状侧栏',
    descriptionEn:
      'Chrome-like collapsible colored tab groups, pinned tabs, spring drag-and-drop reordering, context menus, per-session watermarks, unread badges & left tab-tree sidebar.',
    descriptionZh:
      'Chrome 风格可折叠彩色标签分组、固定标签、弹性拖拽排序、右键菜单、独立会话水印、未读徽章及左侧标签树侧边栏。',
    disableBehaviorEn: 'Reverts cleanly to the flat core tab strip.',
    disableBehaviorZh: '平滑回退至极简核心平铺标签栏。',
    shortcutMac: 'Cmd+Alt+B',
    shortcutWin: 'Alt+Shift+B',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.shortcuts_hud',
    feature: 'plugin-shortcuts-hud',
    category: 'navigation',
    nameEn: 'Shortcuts Cheat Sheet HUD',
    nameZh: '快捷键速查浮层',
    shortEn: 'Live modifier overlay',
    shortZh: '实时按键速查浮层',
    descriptionEn:
      'Modifier-hold or toggleable frosted overlay previewing every active Core and plugin keyboard shortcut, reflecting user [keybindings] overrides in real time.',
    descriptionZh:
      '长按修饰键或快捷键呼出的毛玻璃浮层，实时展示全部核心与已启用插件快捷键，并同步用户自定义 [keybindings] 覆盖。',
    disableBehaviorEn: 'Removes the HUD overlay and stops modifier-hold listeners.',
    disableBehaviorZh: '卸载速查浮层并停止修饰键监听。',
    shortcutMac: 'Cmd+/',
    shortcutWin: 'Ctrl+Alt+/',
    defaultEnabled: true,
  },

  // Productivity, Automation & Security (11)
  {
    id: 'pawsh.snippets',
    feature: 'plugin-snippets',
    category: 'productivity',
    nameEn: 'Command Snippets',
    nameZh: '命令片段库',
    shortEn: '{{var}} templates',
    shortZh: '{{var}} 参数模板',
    descriptionEn:
      'Folder-organized command templates with context variables ({{host}}, {{user}}, {{cwd}}, {{date}}), interactive {{var|prompt|default}} modal, fuzzy search, Insert/Execute/Broadcast modes & cloud sync.',
    descriptionZh:
      '文件夹层级管理的命令模板库，支持上下文变量（{{host}}、{{user}}、{{cwd}}、{{date}}）、交互式 {{var|提示|默认值}} 弹窗、模糊搜索、插入/执行/广播模式及云同步。',
    disableBehaviorEn: 'Hides snippets drawer and removes SnippetProvider from Command Palette.',
    disableBehaviorZh: '隐藏片段抽屉并从命令面板移除片段搜索源。',
    shortcutMac: 'Cmd+Shift+S',
    shortcutWin: 'Ctrl+Shift+S',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.triggers',
    feature: 'plugin-triggers',
    category: 'productivity',
    nameEn: 'Output Triggers',
    nameZh: '输出触发器',
    shortEn: 'Aho-Corasick expect',
    shortZh: 'Aho-Corasick 自动化',
    descriptionEn:
      'Microsecond lock-free Aho-Corasick + RegexSet expect-style automation supporting SendText (with cooldown, rate-limit, consecutive-send & one-shot anti-loop guardrails), Notify, HighlightBadge & ToggleSessionLogging.',
    descriptionZh:
      '微秒级无锁 Aho-Corasick + RegexSet Expect 自动化引擎，支持带冷却/限流/连续上限/单次防环护栏的 SendText、Notify、HighlightBadge 与 ToggleSessionLogging。',
    disableBehaviorEn: 'Detaches output observer hook with zero matching overhead.',
    disableBehaviorZh: '卸下输出观察器钩子，匹配开销归零。',
    shortcutMac: 'Cmd+Alt+G',
    shortcutWin: 'Ctrl+Alt+G',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.recorder',
    feature: 'plugin-recorder',
    category: 'productivity',
    nameEn: 'Session Recorder',
    nameZh: '会话录制与导出',
    shortEn: 'Asciinema v2 + redaction',
    shortZh: 'Asciinema v2 与脱敏',
    descriptionEn:
      'One-click .txt/.ans/.html transcript export, per-host streaming auto-logging with pre-write secret redaction (AWS, JWT, PAT, PEM), and Asciinema v2 (.cast) recording with a built-in GPU Replay Viewer.',
    descriptionZh:
      '一键导出 .txt/.ans/.html 记录，按主机流式自动记日志并在落盘前自动脱敏敏感凭据（AWS、JWT、PAT、PEM），支持 Asciinema v2（.cast）录制与内置 GPU 回放查看器。',
    disableBehaviorEn: 'Flushes active logs and closes recorder/replay panels.',
    disableBehaviorZh: '刷新写入活跃日志并关闭录制与回放面板。',
    shortcutMac: 'Cmd+Alt+R',
    shortcutWin: 'Ctrl+Alt+R',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.search',
    feature: 'plugin-search',
    category: 'productivity',
    nameEn: 'Console Search',
    nameZh: '终端内容搜索',
    shortEn: 'SIMD memchr search',
    shortZh: 'SIMD memchr 搜索',
    descriptionEn:
      'Incremental SIMD scrollback search with viewport match highlights, regex, whole-word matching & next/previous match navigation.',
    descriptionZh: 'SIMD 加速增量滚屏搜索，支持视口高亮、正则表达式、全词匹配与上下条匹配跳转。',
    disableBehaviorEn: 'Clears search highlights and unmounts the floating find bar.',
    disableBehaviorZh: '清除匹配高亮并卸载悬浮搜索栏。',
    shortcutMac: 'Cmd+F',
    shortcutWin: 'Ctrl+Shift+F',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.broadcast',
    feature: 'plugin-broadcast',
    category: 'productivity',
    nameEn: 'Command Broadcast',
    nameZh: '命令广播',
    shortEn: 'Multi-window fan-out',
    shortZh: '跨窗口同步广播',
    descriptionEn:
      'Multi-select panes across tabs and windows and broadcast input simultaneously from a single synchronized bar.',
    descriptionZh: '跨标签页与跨窗口多选终端窗格，通过统一输入栏同步广播指令。',
    disableBehaviorEn: 'Exits broadcast mode and restores single-pane keyboard routing.',
    disableBehaviorZh: '退出广播模式并恢复单窗格键盘路由。',
    shortcutMac: 'Cmd+Shift+B',
    shortcutWin: 'Ctrl+Alt+B',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.command_blocks',
    feature: 'plugin-command-blocks',
    category: 'productivity',
    nameEn: 'Command Blocks (OSC 133)',
    nameZh: '命令块（OSC 133）',
    shortEn: 'Exit codes & auto-config',
    shortZh: '退出码与自动集成',
    descriptionEn:
      'Semantic OSC 133 command block gutters, exit codes, duration, collapse/expand, copy actions, managed shell auto-config & optional AI Explain & Fix pill on failed commands.',
    descriptionZh:
      '基于 OSC 133 的语义命令块装订线、退出码、耗时、折叠展开、快速复制、托管式 Shell 自动配置及可选失败命令 AI 诊断修复按钮。',
    disableBehaviorEn: 'Removes block gutters and keeps raw terminal output untouched.',
    disableBehaviorZh: '移除命令块装订线，保留原生终端输出显示。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.intellisense',
    feature: 'plugin-intellisense',
    category: 'productivity',
    nameEn: 'IntelliSense',
    nameZh: '智能补全',
    shortEn: 'Local & remote SSH specs',
    shortZh: '本地与远程 SSH 补全',
    descriptionEn:
      'Async non-blocking cursor-anchored completion popup for CLI specs, multi-shell history, prompt-derived local CWD paths & remote SSH directory/history completions.',
    descriptionZh:
      '异步非阻塞跟随光标补全弹窗，支持 CLI 规范库、多 Shell 历史、提示符本地 CWD 路径及活动 SSH 会话的远程目录与历史补全。',
    disableBehaviorEn: 'Stops completion worker and hides suggestion popup.',
    disableBehaviorZh: '停止补全工作器并隐藏候选建议弹窗。',
    shortcutMac: 'Ctrl+Space',
    shortcutWin: 'Ctrl+Space',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.telemetry',
    feature: 'plugin-telemetry',
    category: 'productivity',
    nameEn: 'System Info Telemetry',
    nameZh: '系统信息监控',
    shortEn: 'CPU / MEM / RX / TX',
    shortZh: 'CPU / 内存 / 网络',
    descriptionEn:
      'Real-time CPU, memory, network RX/TX, load & uptime bar for local and SSH sessions (Top Bar, Bottom Bar, or embedded Status Bar segment).',
    descriptionZh:
      '面向本地与 SSH 会话的实时 CPU、内存、网络 RX/TX、负载与运行时长监控条（支持顶部栏、底部栏或状态栏嵌入）。',
    disableBehaviorEn: 'Halts sysinfo/SSH polling and collapses the telemetry bar.',
    disableBehaviorZh: '停止本地与 SSH 采样并收起系统监控条。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.notifications',
    feature: 'plugin-notifications',
    category: 'productivity',
    nameEn: 'Command Notifications',
    nameZh: '命令完成通知',
    shortEn: 'OS alerts & click-focus',
    shortZh: '原生通知与点击聚焦',
    descriptionEn:
      'Native desktop notifications when long-running commands finish or emit OSC 9/99/777 alerts, with duration thresholds, exit-code filters & click-to-focus.',
    descriptionZh:
      '长耗时命令完成及 OSC 9/99/777 终端告警时发送原生桌面通知，支持耗时阈值、退出码过滤与点击聚焦对应会话。',
    disableBehaviorEn: 'Suppresses desktop alerts and clears observer listeners.',
    disableBehaviorZh: '停止发送桌面通知并移除相关观察器。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.cloud_sync',
    feature: 'plugin-cloud-sync',
    category: 'productivity',
    nameEn: 'Encrypted Cloud & Team Sync',
    nameZh: '加密云同步与团队库',
    shortEn: 'Argon2id + AEAD Vault v2',
    shortZh: 'Argon2id + AEAD v2',
    descriptionEn:
      'Zero-knowledge Argon2id + HKDF-SHA256 + AES-256-GCM / ChaCha20-Poly1305 Vault v2 sync (GitHub Gist, WebDAV, S3, local folder) for settings, SSH credentials, key pairs, snippets & triggers with conflict diff, revision rollback & Team Vaults.',
    descriptionZh:
      '零知识 Argon2id + HKDF-SHA256 + AES-256-GCM / ChaCha20-Poly1305 Vault v2 同步（GitHub Gist、WebDAV、S3、本地目录），支持配置/凭据/密钥/片段/触发器、字段级冲突合并、版本回滚与共享团队保险库。',
    disableBehaviorEn: 'Stops background sync; all local configs & keys stay intact.',
    disableBehaviorZh: '停止后台同步，本地配置与凭据完整保留。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.ai',
    feature: 'plugin-ai',
    category: 'productivity',
    nameEn: 'AI Assistant (Opt-In)',
    nameZh: 'AI 助手（可选）',
    shortEn: 'BYOK · Off by default',
    shortZh: 'BYOK · 默认关闭',
    descriptionEn:
      'Ships disabled by default with zero network or runtime overhead. Supports OpenAI, Anthropic, Gemini, custom OpenAI-compatible endpoints & Ollama, OS Keychain-only keys, and strict never-auto-execute preview cards with PROD/STAGING confirmations.',
    descriptionZh:
      '默认处于关闭状态（零网络与运行时开销）。支持 OpenAI、Anthropic、Gemini、兼容端点与本地 Ollama；密钥仅存于系统凭据库，严格遵循永不自动执行预览与 PROD/STAGING 二次确认护栏。',
    disableBehaviorEn: 'Completely dormant — zero background tasks, observers, or network I/O.',
    disableBehaviorZh: '彻底休眠：零后台任务、零观察器、零网络请求。',
    shortcutMac: 'Cmd+Alt+I',
    shortcutWin: 'Ctrl+Alt+I',
    defaultEnabled: false,
    highlightTag: 'Opt-in',
  },

  // Appearance & Chrome (7)
  {
    id: 'pawsh.themes',
    feature: 'plugin-themes',
    category: 'appearance',
    nameEn: 'Themes & Color Studio',
    nameZh: '主题与配色工作室',
    shortEn: '10 themes + 5 importers',
    shortZh: '10 款主题 + 5 款导入器',
    descriptionEn:
      '10 curated Light/Dark themes, 5 community importers (.itermcolors, Alacritty, Kitty, Base16, Windows Terminal), Follow System appearance, hot-reloaded themes/*.toml, Quick Switcher & 32-slot WCAG editor.',
    descriptionZh:
      '内置 10 款精选深/浅色主题、5 款社区导入器（.itermcolors、Alacritty、Kitty、Base16、Windows Terminal）、跟随系统切换、themes/*.toml 热重载、快速切换器与 32 槽位 WCAG 调色器。',
    disableBehaviorEn: 'Falls back to ResolvedTheme::core_default() static opaque palette.',
    disableBehaviorZh: '回退至轻量的 ResolvedTheme::core_default() 静态不透明配色。',
    shortcutMac: 'Cmd+Alt+T',
    shortcutWin: 'Ctrl+Alt+T',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.window_effects',
    feature: 'plugin-window-effects',
    category: 'appearance',
    nameEn: 'Window Effects & Shaders',
    nameZh: '窗口特效与着色器',
    shortEn: 'Acrylic, wallpaper & CRT',
    shortZh: '亚克力、壁纸与着色器',
    descriptionEn:
      'Linear-light dual-scale vibrant Acrylic/Vibrancy, Transparent & Opaque backdrop modes, custom wallpapers (fit/opacity/blur/tint), GPU shader presets (Subtle CRT, Soft Bloom, Cursor Trail), focus glow & dim unfocused panes.',
    descriptionZh:
      '线性光照双尺度生动亚克力/毛玻璃、透明与纯色背景模式、自定义壁纸（铺放/透明度/模糊/染色）、GPU 着色器预设（Subtle CRT、Soft Bloom、Cursor Trail）、焦点光晕与非焦点窗格暗化。',
    disableBehaviorEn: 'Restores solid WindowBackgroundAppearance::Opaque (100% fills).',
    disableBehaviorZh: '即时恢复 100% 不透明的原生纯色窗口合成模式。',
    shortcutMac: 'Cmd+Alt+U',
    shortcutWin: 'Ctrl+Alt+U',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.env_isolation',
    feature: 'plugin-env-isolation',
    category: 'appearance',
    nameEn: 'Environment Isolation',
    nameZh: '环境视觉隔离',
    shortEn: 'PROD/STAGING guards',
    shortZh: 'PROD/STAGING 高危护栏',
    descriptionEn:
      'Color-coded titlebar washes, highlighted borders, subtle watermarks, pane badges & dangerous-command interception guardrails for PROD, STAGING, DEV, TESTING, SANDBOX & custom host rules.',
    descriptionZh:
      '为 PROD、STAGING、DEV、TESTING、SANDBOX 及自定义主机规则提供顶部栏染色、边框高亮、低干扰水印、窗格徽章与高危命令拦截护栏。',
    disableBehaviorEn: 'Removes environment tints, badges & command interception hooks.',
    disableBehaviorZh: '移除环境染色、徽章与高危命令拦截钩子。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.highlighter',
    feature: 'plugin-highlighter',
    category: 'appearance',
    nameEn: 'Output Highlighting',
    nameZh: '输出高亮',
    shortEn: 'Dual AC + RegexSet',
    shortZh: '双层 AC + RegexSet',
    descriptionEn:
      'Dual Aho-Corasick + RegexSet keyword & regex highlighting with 4 curated presets and live hot-swap — also feeds the v1.1 multi-run colored GPU minimap.',
    descriptionZh:
      '双层 Aho-Corasick + RegexSet 关键字与正则高亮，内置 4 组预设并支持热更新，同时为 v1.1 多段彩色 GPU 小地图提供配色联动。',
    disableBehaviorEn: 'Disables RowHighlighter rules and renders raw ANSI colors.',
    disableBehaviorZh: '关闭 RowHighlighter 规则并还原原始 ANSI 色彩。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.minimap',
    feature: 'plugin-minimap',
    category: 'appearance',
    nameEn: 'Scrollbar & Minimap',
    nameZh: '滚动条与小地图',
    shortEn: 'Multi-run colored GPU',
    shortZh: '多段彩色 GPU 小地图',
    descriptionEn:
      'Theme-resolved multi-run colored GPU scrollback minimap with compact 8-byte MinimapRun segments (up to 12 runs/bucket), bold_as_bright support, RowHighlighter integration & live search match markers.',
    descriptionZh:
      '主题配色的多段彩色 GPU 滚屏小地图，采用紧凑 8 字节 MinimapRun 色段（每行最多 12 段），支持 bold_as_bright、RowHighlighter 联动采样与搜索匹配标记。',
    disableBehaviorEn: 'Hides the minimap track so text runs cleanly to the pane edge.',
    disableBehaviorZh: '隐藏小地图轨道，让终端文本延展至窗格边缘。',
    defaultEnabled: true,
    highlightTag: 'v1.1',
  },
  {
    id: 'pawsh.motion',
    feature: 'plugin-motion',
    category: 'appearance',
    nameEn: 'Smooth Motion',
    nameZh: '平滑动效',
    shortEn: 'Springs & smooth scroll',
    shortZh: '弹簧与亚像素平滑滚动',
    descriptionEn:
      'Analytic springs, easing curves, 5 performance presets (Ultra–Off), hover micro-interactions, sub-pixel smooth scrolling & 30fps breathing cursor — respects OS reduce_motion.',
    descriptionZh:
      '解析式弹簧与缓动曲线、5 档性能预设（Ultra–Off）、悬停微交互、亚像素平滑滚动与 30fps 呼吸光标，自动尊重系统 reduce_motion 设置。',
    disableBehaviorEn: 'Snaps instantly (0ms) with low-power binary cursor blink.',
    disableBehaviorZh: '零延迟瞬时切换（0ms）并切回低功耗二值闪烁光标。',
    defaultEnabled: true,
  },
  {
    id: 'pawsh.status_bar',
    feature: 'plugin-status-bar',
    category: 'appearance',
    nameEn: 'Status Bar',
    nameZh: '状态栏',
    shortEn: 'Quiet 26px strip',
    shortZh: '26px 克制底部栏',
    descriptionEn:
      'Quiet 26px bottom workspace status bar hosting session status dot, OSC 9;4 progress bar, grid dimensions (cols×rows), clickable zoom chip & plugin segments.',
    descriptionZh:
      '26px 低噪点底部工作区状态栏，承载会话状态点、OSC 9;4 进度条、网格尺寸（cols×rows）、缩放重置胶囊与插件扩展槽位。',
    disableBehaviorEn: 'Collapses cleanly so the terminal viewport extends edge-to-edge.',
    disableBehaviorZh: '干净收起，让终端画布延展至窗口底边。',
    defaultEnabled: true,
  },
] as const;

export const PAWSH_CORE_HIGHLIGHTS: readonly PawshCoreHighlight[] = [
  {
    badge: 'GRAPHICS',
    titleEn: 'Inline Graphics & Vector Geometry',
    titleZh: '内联终端图形与精准矢量字形',
    descEn:
      'Pure-Rust Kitty (APC G), Sixel (DCS q) & iTerm2 (OSC 1337) decoders with bounded LRU eviction and cell-aligned vector Box Drawing, Braille & Powerline glyphs.',
    descZh:
      '纯 Rust 解码 Kitty（APC G）、Sixel（DCS q）与 iTerm2（OSC 1337）内联图像，配防解压炸弹 LRU 淘汰及无字体缝隙的盒绘图/盲文/Powerline 矢量绘制。',
  },
  {
    badge: 'PROTOCOLS',
    titleEn: 'Modern Terminal Protocols & Ligatures',
    titleZh: '现代终端协议与编程字体连字',
    descEn:
      'OSC 8 + auto clickable URL/file hyperlinks, Kitty Keyboard (CSI u), modifyOtherKeys, DEC Mode 2026 sync, OSC 9;4 taskbar progress, policy-gated OSC 52 read & OpenType features.',
    descZh:
      '支持 OSC 8 与自动识别 URL/路径超链接、Kitty 键盘协议（CSI u）、DEC 2026 同步输出、OSC 9;4 任务栏进度、策略受控 OSC 52 读取及 OpenType 连字特性。',
  },
  {
    badge: 'SAFETY',
    titleEn: 'Vi Mode, Quick Hints & Paste Guard',
    titleZh: 'Vi 复制模式、快速提示与粘贴防护',
    descEn:
      'Keyboard-first Vi/Copy Mode (Cmd/Ctrl+Shift+Space), Quick Select Hints (Cmd/Ctrl+Shift+O), multi-line paste confirmation modal & PROD/STAGING command interception.',
    descZh:
      '键盘优先的 Vi/复制模式（Cmd/Ctrl+Shift+Space）、快速选择提示（Cmd/Ctrl+Shift+O）、多行粘贴确认弹窗与 PROD/STAGING 高危命令拦截。',
  },
  {
    badge: 'A11Y & IPC',
    titleEn: 'Native Accessibility Tree & pawsh cli',
    titleZh: '原生无障碍树与 pawsh cli 远程控制',
    descEn:
      'Semantic A11yTree with pure-Rust Windows UIA, macOS NSAccessibility & Linux AT-SPI bridges, plus authenticated single-instance IPC powering pawsh cli automation.',
    descZh:
      '语义化 A11yTree 与纯 Rust Windows UIA、macOS NSAccessibility、Linux AT-SPI 无障碍桥接，以及带 256 位令牌鉴权的单实例 pawsh cli IPC 控制。',
  },
] as const;

/** Verified metrics verbatim from E:\GitHub\Pawsh\docs\benchmarks.md (Apple M3 Pro, Criterion) */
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
    id: 'scroll-prep',
    labelEn: '1-Line Scroll Canvas Prep',
    labelZh: '单行滚动像素准备',
    workload: '200×60',
    before: '170.06 µs (60 shapes)',
    after: '2.37 µs (0 shapes)',
    improvementEn: '71.7× · 59/60 LRU hits',
    improvementZh: '快 71.7× · 59/60 命中',
    afterRatioPct: 6,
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

/** Strict 5-layer acyclic workspace DAG (41 pure-Rust crates) */
export const PAWSH_LAYERS: readonly PawshLayerInfo[] = [
  {
    layer: 'L0',
    titleEn: 'Domain Core (Zero UI)',
    titleZh: '领域内核（零 UI 依赖）',
    crates: ['crates/pawsh-core'],
    roleEn:
      'CompactCell (16B Copy), MinimapRun (8B), InlineImageData, LayoutNode, ThemePalette, SessionTransport, lock-free I18nRegistry (en / zh-CN) & RowHighlighter contracts.',
    roleZh:
      'CompactCell（16B Copy）、MinimapRun（8B）、内联图形模型、空间布局树、配色板、传输契约、无锁双语注册表与 RowHighlighter 接口。',
  },
  {
    layer: 'L1',
    titleEn: 'Runtime, Engine & SSH Stack',
    titleZh: '运行时、引擎与 SSH 栈',
    crates: ['pawsh-config', 'pawsh-plugin-api', 'pawsh-term', 'pawsh-ssh'],
    roleEn:
      'Atomic TOML + hot-reload, fault-isolated PluginHost, off-thread VTE + inline graphics + Vi/Hints, pure-Rust SSH/SFTP + SshExecTransport (never depended on by Core).',
    roleZh:
      '原子 TOML 配置与热重载、故障隔离插件宿主、后台 VTE/内联图形/Vi/Hints、纯 Rust SSH/SFTP 与多路复用 SshExecTransport（零核心反向依赖）。',
  },
  {
    layer: 'L2',
    titleEn: 'GPUI Libraries, UI & Sandbox VM',
    titleZh: 'GPUI 基础库、UI 外观与沙箱运行时',
    crates: ['pawsh-motion', 'pawsh-components', 'pawsh-ui', 'pawsh-plugin-runtime'],
    roleEn:
      'Analytic springs & smooth scroll, SettingsGroup/SettingRow component kit + acrylic blur, 42 embedded icons + UIA/NSAccessibility/AT-SPI bridges, pure-Rust WASM & Lua VM.',
    roleZh:
      '解析式弹簧与平滑滚动、SettingsGroup/SettingRow 组件库与亚克力模糊、42 枚内嵌图标与原生无障碍桥接、纯 Rust 沙箱化 WASM & Lua 运行时。',
  },
  {
    layer: 'L3',
    titleEn: '31 Built-in Toggleable Plugins',
    titleZh: '31 个独立可开关内置插件',
    crates: ['9 Transports', '4 Navigation', '11 Productivity & AI', '7 Appearance & Chrome'],
    roleEn:
      'Zero cross-plugin coupling; peer integration uses ServiceRegistry, HostEvent & HostAction. Toggle live or exclude per-feature via Cargo.',
    roleZh:
      '插件间零耦合，仅通过 ServiceRegistry / HostEvent / HostAction 协作；支持实时热开关或按 Cargo feature 编译裁剪。',
  },
  {
    layer: 'L4',
    titleEn: 'Thin Application Shell',
    titleZh: '薄应用外壳与组合根',
    crates: ['crates/pawsh-app'],
    roleEn:
      'Feature-gated bootstrap, authenticated pawsh cli IPC, ExternalPluginHost bridge, TerminalPaneView, CommandGuard, OOBE, auto-updater & headless UI layout audit.',
    roleZh:
      'Feature 隔离组合根、鉴权 pawsh cli IPC、外部插件桥接、TerminalPaneView、CommandGuard、新版 OOBE、自动更新器与无头布局审计。',
  },
] as const;

export const PAWSH_CLI_FLAGS: readonly PawshCliFlag[] = [
  {
    flag: '[DIR] / --cwd <dir>',
    owner: 'Core',
    descEn: 'Start initial local shell in <dir> (--working-directory alias).',
    descZh: '在指定目录 <dir> 启动初始本地 Shell。',
  },
  {
    flag: '--reuse-instance / --new-instance',
    owner: 'Core',
    descEn: 'Forward launch to running instance via IPC or spawn standalone.',
    descZh: '通过本地 IPC 复用运行中实例，或强制启动新实例。',
  },
  {
    flag: '--no-plugins / --safe-mode',
    owner: 'Core',
    descEn: 'Launch pure Core mode with all 31 built-in plugins disabled.',
    descZh: '以纯核心安全模式启动，禁用全部 31 个内置插件。',
  },
  {
    flag: '--settings-tab <slug>',
    owner: 'Core',
    descEn: 'Open Preferences straight to terminal, keybindings, workspace, plugins, etc.',
    descZh: '启动后直达指定设置页（terminal、keybindings、plugins 等）。',
  },
  {
    flag: '--theme <id>',
    owner: 'pawsh.themes',
    descEn: 'Override active theme (e.g. pawsh-porcelain, tokyo-night-day).',
    descZh: '临时覆盖主题（如 pawsh-porcelain、tokyo-night-day）。',
  },
  {
    flag: '--backdrop <mode>',
    owner: 'pawsh.window_effects',
    descEn: 'Set acrylic, transparent, or opaque window backdrop.',
    descZh: '指定亚克力、透明或不透明窗口背景模式。',
  },
  {
    flag: '--motion-preset <preset>',
    owner: 'pawsh.motion',
    descEn: 'Override motion profile (ultra | balanced | low_end | minimal | off).',
    descZh: '覆盖动效预设（ultra | balanced | low_end | minimal | off）。',
  },
  {
    flag: '--open-quick-connect',
    owner: 'pawsh.command_palette',
    descEn: 'Open Command Palette & Quick Connect modal on startup.',
    descZh: '启动时直接呼出命令面板与快速连接浮窗。',
  },
] as const;

export const PAWSH_CLI_COMMANDS: readonly PawshCliCommand[] = [
  {
    command: 'pawsh cli new-tab --cwd /srv/app --cmd "git status"',
    descEn: 'Open a new tab in the running instance.',
    descZh: '在当前运行实例中打开新标签页。',
  },
  {
    command: 'pawsh cli split-pane --direction right --cwd /srv/app',
    descEn: 'Split the focused pane programmatically.',
    descZh: '通过 IPC 将当前窗格向右分屏。',
  },
  {
    command: 'pawsh cli send-text --session <id> "cargo test"',
    descEn: 'Send text or commands to any active session.',
    descZh: '向指定会话发送文本或命令。',
  },
  {
    command: 'pawsh cli get-text --session <id> --scrollback --lines 200',
    descEn: 'Read recent viewport or scrollback text.',
    descZh: '读取指定会话的近期输出或回滚文本。',
  },
  {
    command: 'pawsh cli list-sessions --json',
    descEn: 'Inspect active windows, tabs, and session IDs.',
    descZh: '以 JSON 查询所有活动窗口、标签与会话 ID。',
  },
  {
    command: 'pawsh cli set-theme tokyo-night-day',
    descEn: 'Hot-swap the running app theme instantly.',
    descZh: '实时热切换正在运行的 Pawsh 主题。',
  },
] as const;

export const PAWSH_SHORTCUTS: readonly PawshShortcut[] = [
  {
    actionEn: 'New Local Tab / Reopen Closed',
    actionZh: '新建标签 / 恢复已关闭标签',
    owner: 'Core',
    mac: 'Cmd+T / Cmd+Shift+T',
    winLinux: 'Ctrl+Shift+T / Alt+Shift+T',
  },
  {
    actionEn: 'Split Right / Down',
    actionZh: '向右 / 向下分屏',
    owner: 'pawsh.split_panes',
    mac: 'Cmd+D / Cmd+Shift+D',
    winLinux: 'Ctrl+Shift+D / Ctrl+Shift+E',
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
    actionZh: '切换 SSH 侧边栏',
    owner: 'pawsh.ssh',
    mac: 'Cmd+B',
    winLinux: 'Ctrl+Shift+B',
  },
  {
    actionEn: 'Toggle SFTP Drawer',
    actionZh: '切换 SFTP 抽屉',
    owner: 'pawsh.sftp',
    mac: 'Cmd+Shift+E',
    winLinux: 'Ctrl+Alt+E',
  },
  {
    actionEn: 'Containers & Kubernetes Sidebar',
    actionZh: '容器与 Kubernetes 侧边栏',
    owner: 'pawsh.containers',
    mac: 'Cmd+Alt+D',
    winLinux: 'Ctrl+Alt+D',
  },
  {
    actionEn: 'Vi (Copy) Mode / Quick Hints',
    actionZh: 'Vi 复制模式 / 快速提示',
    owner: 'Core',
    mac: 'Cmd+Shift+Space / O',
    winLinux: 'Ctrl+Shift+Space / O',
  },
  {
    actionEn: 'Quick Theme Switcher',
    actionZh: '快速主题切换器',
    owner: 'pawsh.themes',
    mac: 'Cmd+Alt+T',
    winLinux: 'Ctrl+Alt+T',
  },
] as const;

export const PAWSH_PACKAGING_CHANNELS: readonly PawshPackagingChannel[] = [
  {
    id: 'homebrew',
    os: 'macOS',
    channel: 'Homebrew Cask',
    identifier: 'cask "pawsh"',
    href: 'https://github.com/laolarou726/Pawsh/blob/main/packaging/homebrew/pawsh.rb',
  },
  {
    id: 'winget',
    os: 'Windows',
    channel: 'Winget',
    identifier: 'Pawsh.Pawsh',
    href: 'https://github.com/laolarou726/Pawsh/blob/main/packaging/winget/Pawsh.Pawsh.yaml',
  },
  {
    id: 'scoop',
    os: 'Windows',
    channel: 'Scoop',
    identifier: 'pawsh',
    href: 'https://github.com/laolarou726/Pawsh/blob/main/packaging/scoop/pawsh.json',
  },
  {
    id: 'aur',
    os: 'Arch Linux',
    channel: 'AUR',
    identifier: 'pawsh-bin',
    href: 'https://github.com/laolarou726/Pawsh/blob/main/packaging/aur/PKGBUILD',
  },
  {
    id: 'flatpak',
    os: 'Linux',
    channel: 'Flatpak',
    identifier: 'io.github.pawsh.Pawsh',
    href: 'https://github.com/laolarou726/Pawsh/blob/main/packaging/flatpak/io.github.pawsh.Pawsh.yml',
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
  plugins: [
    '   /\\_/\\',
    '  ( =.= )  [31 + WASM/Lua]',
    '  /|___|\\  [0 overhead off]',
    '   d   b',
  ].join('\n'),
  /** IPC remote control cat */
  cli: [
    '   /\\_/\\   > ipc',
    '  ( o.o )  [256-bit auth]',
    '  /|___|\\  pawsh cli',
    '   "   "',
  ].join('\n'),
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
  'OS PTY / SSH / K8s / Serial / Mux',
  '  ├─ 64 KiB slab reader + SshExecTransport',
  '  ▼  bounded mpsc(64) <= 4 MiB backpressure',
  'Background Tokio Worker (SessionWorkerHandle)',
  '  ├─ VTE + Kitty/Sixel/iTerm2 + ObserverHub',
  '  ├─ ArcSwap<TerminalSnapshot> (15.81 ns clone)',
  '  ├─ 8B MinimapRun + RowHighlighter sampling',
  '  ▼  per-pane Notify (never wakes chrome)',
  'Two-Tier GPU Canvas (GPUI 0.3)',
  '  ├─ Tier 1: [4×95] ASCII atlas (0 shape calls)',
  '  ├─ Tier 2: CJK/ligature LRU (512 + 1,024)',
  '  └─ Vector glyphs + clipped RenderImage + A11y',
].join('\n');

export function getPawshTheme(id: PawshThemeId): PawshThemeDefinition {
  return PAWSH_THEMES.find((theme) => theme.id === id) ?? PAWSH_THEMES[0];
}

export function getPawshCopy(locale: Locale) {
  const isZh = locale === 'zh';

  return {
    meta: {
      title: isZh
        ? 'Pawsh · 跨平台 GPU 终端与纯 Rust 多协议 SSH 工作台'
        : 'Pawsh · GPU Terminal & Pure-Rust Multi-Protocol SSH Workstation',
      description: isZh
        ? '基于 Rust + GPUI 0.3 打造的高性能模块化跨平台终端与纯 Rust 多协议 SSH 工作台：31 个可热开关内置插件 + 沙箱化 WASM/Lua 运行时、10 款深浅主题、远程 SSH Docker/K8s、多段彩色 GPU 小地图与零知识加密保险库同步。'
        : 'A high-performance, modular, cross-platform GPU terminal emulator & pure-Rust multi-protocol SSH workstation built with Rust + GPUI 0.3: 31 toggleable plugins + sandboxed WASM/Lua runtime, 10 Light/Dark themes, remote SSH Docker/K8s, multi-run colored minimap & encrypted Vault v2 sync.',
      skipToContent: isZh ? '跳至正文' : 'Skip to content',
    },
    nav: {
      backBlog: 'larou.io',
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
        ? `开源发布 · RUST + GPUI 0.3 · v${PAWSH_RELEASE.version}`
        : `OPEN SOURCE · RUST + GPUI 0.3 · v${PAWSH_RELEASE.version}`,
      headlineLead: isZh ? '轻盈如猫，' : 'A GPU terminal built for',
      headlineAccent: isZh ? '全协议直达' : 'multi-protocol speed',
      headlineTail: isZh ? '的模块化工作台。' : '& calm precision.',
      summary: isZh
        ? 'Pawsh 将纯 Rust 多协议传输（SSH、SFTP、远程 Docker/Podman/K8s、串口、Mosh、Telnet、tmux -CC）、31 个可独立启停的内置插件与沙箱化 WASM/Lua 外部插件运行时融为一体。一键全部关闭，即可退化为零插件开销的纯粹原生 GPU 终端。'
        : 'Pawsh unites a zero-stall GPU terminal microkernel with 31 independently toggleable built-in plugins and a pure-Rust sandboxed WASM/Lua runtime — covering SSH, SFTP, remote SSH Docker/Podman/K8s, Serial, Mosh, Telnet, and tmux -CC. Disable them all for a lean, zero-overhead native core.',
      primaryCta: isZh ? '获取 Pawsh' : 'Get Pawsh',
      primaryCtaFor: {
        macos: isZh ? '下载 macOS 版' : 'Download for macOS',
        windows: isZh ? '下载 Windows 版' : 'Download for Windows',
        linux: isZh ? '下载 Linux 版' : 'Download for Linux',
      },
      allFormatsLink: isZh ? '全部 6 个平台与 14 种包' : 'All 6 platforms & 14 packages',
      secondaryCta: isZh ? '查看源代码' : 'View on GitHub',
      metaLicense: 'MIT License',
      metaPlatforms: 'macOS · Windows · Linux',
      metaEdition: isZh ? '41 个纯 Rust Crate · Rust 2024' : '41 Pure-Rust Crates · Rust 2024',
      calloutTopTitle: isZh ? '31 个内置插件 + WASM/Lua' : '31 plugins + WASM/Lua',
      calloutTopSub: isZh
        ? 'v1.1 远程 SSH 容器与彩色小地图'
        : 'v1.1 remote SSH K8s & color minimap',
      calloutBottomEyebrow: isZh ? '4 窗格快照克隆' : '4-PANE SNAPSHOT CLONE',
      calloutBottomValue: '15.81 ns',
      calloutBottomSub: isZh ? '0 字节堆分配 · M3 Pro' : '0 B alloc · M3 Pro',
      tryCommandsLabel: isZh ? '试试:' : 'Try:',
      meowTip: isZh
        ? '提示：点击底部状态栏的主题胶囊，实时切换 10 款深浅主题！'
        : 'Tip: click the theme pill in the status bar to cycle all 10 Light/Dark themes live!',
      liveThemeHint: isZh ? '点击切换 10 款主题' : 'Click to cycle 10 themes',
      liveBackdropHint: isZh ? '点击切换背景材质' : 'Click to cycle backdrop',
    },
    pillars: [
      {
        index: '01',
        title: isZh ? '零开销微内核架构' : 'Zero-Overhead Microkernel',
        body: isZh
          ? '31 个内置插件与沙箱化 WASM/Lua 运行时均独立解耦；支持运行期热开关与 --no-default-features 编译期零耦合裁剪。'
          : '31 built-in plugins plus sandboxed WASM/Lua external runtime. Toggle live or strip completely via --no-default-features.',
      },
      {
        index: '02',
        title: isZh ? '100% 纯 Rust 多协议栈' : '100% Pure-Rust Protocols',
        body: isZh
          ? '零 OpenSSL/libssh2/CMake：SSH、SFTP v3、远程 SSH Docker/K8s、串口、Mosh、Telnet/TCP 与 tmux -CC 开箱即用。'
          : 'Zero OpenSSL, libssh2, or CMake: SSH, SFTP v3, remote SSH Docker/K8s, Serial, Mosh, Telnet/TCP & tmux -CC built natively.',
      },
      {
        index: '03',
        title: isZh ? '现代协议与双层 GPU' : 'Modern Protocols & GPU',
        body: isZh
          ? 'Kitty/Sixel/iTerm2 内联图像、多段彩色小地图、矢量盒绘图、编程连字、CSI u 键盘协议与原生平台无障碍树。'
          : 'Kitty/Sixel/iTerm2 graphics, multi-run colored minimap, vector box drawing, ligatures, CSI u keyboard & OS accessibility trees.',
      },
      {
        index: '04',
        title: isZh ? '可脚本化与零信任安全' : 'Scriptable & Zero-Trust Safe',
        body: isZh
          ? '单实例 pawsh cli IPC、零冲突自定义快捷键、多行粘贴与 PROD 命令护栏、以及 Argon2id+AEAD 加密凭据保险库。'
          : 'Authenticated pawsh cli IPC, zero-conflict keybindings, paste & PROD guards, plus Argon2id+AEAD encrypted Vault v2 sync.',
      },
    ],
    workflow: {
      eyebrow: isZh ? '交互式架构体验' : 'INTERACTIVE WORKFLOW',
      heading: isZh
        ? '每项能力，皆可触达与拆解。'
        : 'Everything your shell needs, nothing it doesn’t.',
      subheading: isZh
        ? '点击左侧步骤或在右侧工作台内直接操作，实时体验微内核开关、远程安全护栏、10 款主题与命令面板。'
        : 'Click any step — or interact directly with the frosted Pawsh v1.1 workbench on the right.',
      steps: [
        {
          num: '01',
          total: '04',
          eyebrow: isZh ? '微内核与沙箱插件' : 'MICROKERNEL & PLUGINS',
          title: isZh ? '31 个内置插件 + WASM/Lua' : '31 built-in plugins + WASM/Lua',
          subtitle: isZh
            ? '热开关、零耦合 · AI 默认关闭'
            : 'Live toggle · Opt-in AI off by default',
          body: isZh
            ? '在统一的 SettingsGroup 偏好设置中按需启停。关闭分屏无损提升为标签页；关闭特效恢复纯色不透明；pawsh.ai 默认休眠且绝不自动执行命令。'
            : 'Toggle plugins cleanly inside SettingsGroup preferences. Disabling Split Panes promotes splits to tabs losslessly; pawsh.ai ships dormant with zero overhead until you turn it on.',
          actionLabel: isZh ? '阅读插件 API 文档' : 'Explore plugin API',
          actionHref: PAWSH_RELEASE.docs.pluginApi,
        },
        {
          num: '02',
          total: '04',
          eyebrow: isZh ? '多协议与零信任安全' : 'SSH, CONTAINERS & SAFETY',
          title: isZh ? '复用 SSH 的容器与安全护栏' : 'Remote SSH containers & Z5 guards',
          subtitle: isZh
            ? 'SshExecTransport · Vault v2 · 命令拦截'
            : 'SshExecTransport · Vault v2 · PROD guard',
          body: isZh
            ? 'v1.1 新增多路复用 SshExecTransport，无需二次认证即可在远程 SSH 主机发现并进入 Docker、Podman 与 K8s 容器；配合 Ed25519 指纹校验与 PROD 高危命令拦截。'
            : 'v1.1 adds multiplexed SshExecTransport to discover and exec/logs inside remote Docker, Podman, and K8s targets over active SSH sessions with zero re-auth — backed by scoped Z5 host-key & PROD command guards.',
          actionLabel: isZh ? '查看架构总览' : 'Read architecture overview',
          actionHref: PAWSH_RELEASE.docs.architecture,
        },
        {
          num: '03',
          total: '04',
          eyebrow: isZh ? '主题、壁纸与着色器' : 'THEMES & VISUAL STUDIO',
          title: isZh ? '10 款深浅预设，整页实时联动' : '10 Light/Dark themes, live repaint',
          subtitle: isZh
            ? '5 款社区导入器 · 32 槽位 WCAG 调色'
            : '5 community importers · 32-slot WCAG',
          body: isZh
            ? '新增 Pawsh Porcelain 与 Tokyo Night Day 浅色配对主题，支持跟随系统外观自动切换。点击任意主题或材质模式，整页即刻使用 builtins.rs 同源色值重绘。'
            : 'Now featuring Pawsh Porcelain and Tokyo Night Day light pairs for Follow System switching. Click any card below to repaint this entire page with exact hex values from builtins.rs.',
          actionLabel: isZh ? '查看视觉设计规范' : 'Inspect design spec',
          actionHref: PAWSH_RELEASE.docs.designSpec,
        },
        {
          num: '04',
          total: '04',
          eyebrow: isZh ? '全协议检索与 IPC 控制' : 'PALETTE, CLI & KEYMAPS',
          title: isZh ? '命令面板、pawsh cli 与零冲突按键' : 'Omni-search, pawsh cli & keymaps',
          subtitle: isZh ? 'Quick Connect · 单实例鉴权 IPC' : 'Quick Connect · Authenticated IPC',
          body: isZh
            ? '一个 ⌘K 面板同时搜索命令、命令片段与 SSH/K8s/Docker/Mosh/Serial 快速连接目标；并通过带 256 位令牌鉴权的 pawsh cli 在脚本中操控窗格与主题。'
            : 'One ⌘K palette searches commands, {{var}} snippets, and Quick Connect URLs across SSH/K8s/Docker/Mosh/Serial — paired with zero-conflict keymaps and authenticated pawsh cli automation.',
          actionLabel: isZh ? '跳转至下载区' : 'Jump to downloads',
          actionHref: '#download',
        },
      ],
      ui: {
        coreMode: isZh ? '纯核心模式' : 'Pure Core Mode',
        defaultMode: isZh ? '默认 (30/31)' : 'Default (30/31)',
        fullMode: isZh ? '全部启用' : 'Enable All',
        disableAll: isZh ? '全部禁用' : 'Disable All',
        enabledCount: (active: number, total: number) =>
          isZh ? `当前预览 ${active} / ${total} 开启` : `${active} / ${total} preview toggles on`,
        guardHostTab: isZh ? 'Z5 指纹校验' : 'Z5 Host-Key',
        guardProdTab: isZh ? 'PROD 命令拦截' : 'PROD Guard',
        hostModalTitle: isZh ? '验证未知 SSH 主机' : 'Verify Unknown SSH Host',
        hostModalSub: isZh
          ? "无法确认主机 'prod-api-01:22' 的真实性。"
          : "The authenticity of host 'prod-api-01:22' cannot be established.",
        hostModalSave: isZh ? '保存至 ~/.ssh/known_hosts' : 'Save to ~/.ssh/known_hosts',
        hostModalTrust: isZh ? '信任并连接' : 'Trust & Connect',
        prodModalTitle: isZh ? '已拦截高危 PROD 命令' : 'Blocked Dangerous PROD Command',
        prodModalSub: isZh
          ? '在受保护的生产环境执行回车前触发 ON_COMMAND_INTERCEPT。'
          : 'ON_COMMAND_INTERCEPT paused execution before Enter reached the shell.',
        prodModalCancel: isZh ? '取消执行' : 'Cancel',
        prodModalConfirm: isZh ? '二次确认运行' : 'Confirm & Run',
        palettePlaceholder: isZh
          ? '搜索主机、输入 k8s:// 或 user@host、键入 > 命令…'
          : 'Search hosts, type k8s:// or user@host, or > command…',
        paletteEmpty: isZh
          ? '没有匹配的命令、片段或连接目标。'
          : 'No matching hosts, snippets, or commands.',
        ansiLabel: isZh ? '16 色 ANSI 调色板 (0–15)' : '16-Color ANSI Palette (0–15)',
        themeFilterAll: isZh ? '全部 (10)' : 'All (10)',
        themeFilterDark: isZh ? '深色 (7)' : 'Dark (7)',
        themeFilterLight: isZh ? '浅色 (3)' : 'Light (3)',
        keybindingsTab: isZh ? '零冲突快捷键' : 'Keybindings',
        ipcCliTab: isZh ? 'pawsh cli IPC' : 'pawsh cli IPC',
        backdropModes: {
          acrylic: isZh ? '亚克力' : 'Acrylic',
          transparent: isZh ? '透明' : 'Transparent',
          opaque: isZh ? '不透明' : 'Opaque',
        },
      },
    },
    pluginsSection: {
      eyebrow: isZh ? '31 个内置插件 + 外部运行时' : 'BUILT-IN PLUGINS & RUNTIME',
      heading: isZh ? '按需装配的三十一块积木。' : '31 modular crates. Zero bloat.',
      summary: isZh
        ? '除默认关闭的 pawsh.ai 外，每个内置插件均可在偏好设置中实时热开关，或通过 Cargo feature 在编译期单独排除。'
        : 'Every built-in plugin toggles live in Preferences → Plugins or compiles out cleanly via Cargo features — with pawsh.ai shipping opt-in and completely dormant.',
      searchPlaceholder: isZh
        ? '筛选插件名称、ID、Cargo feature 或功能…'
        : 'Filter by name, plugin ID, Cargo feature, or capability…',
      clearSearch: isZh ? '清除' : 'Clear',
      emptySearch: isZh ? '没有找到匹配的插件。' : 'No plugins match your filter.',
      matchCount: (shown: number, total: number) =>
        isZh ? `显示 ${shown} / ${total}` : `${shown} of ${total}`,
      whenOffLabel: isZh ? '关闭后：' : 'When off:',
      categories: {
        all: isZh ? '全部' : 'All',
        transports: isZh ? '传输协议' : 'Transports',
        navigation: isZh ? '布局与导航' : 'Layout & Nav',
        productivity: isZh ? '效率与安全' : 'Productivity & AI',
        appearance: isZh ? '外观与外框' : 'Appearance',
      },
      externalTitle: isZh ? '沙箱化 WASM & Lua 外部插件' : 'Sandboxed WASM & Lua Runtime',
      externalDesc: isZh
        ? '基于纯 Rust 燃料计量虚拟机运行 <config_dir>/plugins/external/ 中的第三方 .wasm / .lua 插件，支持权限隔离、内存上限与热重载。'
        : 'Pure-Rust fuel-metered WASM 1.0 MVP & Lua AST runtime loading <config_dir>/plugins/external/ with capability checks and mtime+SHA-256 hot-reload.',
      safeModeTitle: isZh ? '纯核心零插件模式' : 'Zero-Plugin Core Mode',
      safeModeHint: isZh
        ? '运行期一键禁用或编译期彻底剔除全部 31 个插件与外部运行时：'
        : 'Disable all 31 plugins & external runtime live, or omit at compile time:',
    },
    benchmarksSection: {
      eyebrow: isZh ? '核心引擎、性能与架构' : 'CORE ENGINE, PERFORMANCE & ARCHITECTURE',
      heading: isZh ? '数据不说谎，帧率稳如喵。' : 'Engineered for 120Hz silence.',
      subheading: isZh
        ? 'Apple M3 Pro（Criterion + TrackingAlloc）优化前后实测对比，完整 41 项基准报告见 GitHub docs/benchmarks.md。'
        : 'Measured before vs. after on Apple M3 Pro via Criterion and TrackingAlloc. Full 41-benchmark report lives in docs/benchmarks.md.',
      coreHeading: isZh
        ? '纯核心始终可用（即使禁用全部 31 个插件）'
        : 'Always-On Core GPU Engine (Even Under --no-plugins)',
      viewReport: isZh ? '完整基准报告' : 'Full benchmark report',
      kpis: [
        { value: '9,719×', label: isZh ? '快照克隆加速' : 'Snapshot clone' },
        { value: '665×', label: isZh ? '空闲光标准备' : 'Idle blink prep' },
        { value: '655×', label: isZh ? '120Hz 尾延迟下降' : '120Hz p99 drop' },
        { value: '47.92', label: isZh ? 'MiB/s PTY 洪峰' : 'MiB/s PTY flood' },
      ],
      beforeLabel: isZh ? '优化前' : 'Before',
      afterLabel: isZh ? '优化后' : 'After',
      pipelineTitle: isZh ? '双层 GPU 与多协议渲染管线' : 'Two-Tier GPU & Multi-Protocol Pipeline',
      dagTitle: isZh ? '5 层无环工作区架构（41 Crates）' : '5-Layer Acyclic DAG (41 Crates)',
      dagProofLabel: isZh
        ? '编译期隔离验证（零 SSH / 插件 / 运行时依赖）：'
        : 'Compile-time isolation proof (zero SSH, runtime, or plugin crates):',
      dagSealNote: isZh
        ? '10 crates/* + 31 plugins/* · 零 OpenSSL / libssh2 / CMake'
        : '10 crates/* + 31 plugins/* · zero OpenSSL / libssh2 / CMake',
    },
    download: {
      eyebrow: isZh ? '获取 PAWSH' : 'GET PAWSH',
      heading: isZh ? '准备好迎接你的下一只终端猫了吗？' : 'Ready when your shell is.',
      summary: isZh
        ? '提供 macOS（.dmg）、Windows（.exe / .zip）与 Linux（.AppImage / .deb / .rpm / .tar.gz）原生双架构构建，同时支持 Homebrew、Winget、Scoop、AUR 与 Flatpak 清单分发。'
        : 'Native x86_64 and ARM64 builds for macOS (.dmg), Windows (.exe / .zip), and Linux (.AppImage / .deb / .rpm / .tar.gz) — plus Homebrew, Winget, Scoop, AUR & Flatpak manifests.',
      autoDetectNote: isZh ? '已自动匹配当前平台' : 'AUTO-DETECTED',
      archLabel: isZh ? 'CPU 架构' : 'Architecture',
      latestReleaseBadge: isZh ? '最新正式版' : 'Latest Release',
      prereleaseBadge: isZh ? '预发布版本' : 'Pre-release',
      recommendedBadge: isZh ? '推荐' : 'Recommended',
      publishedLabel: isZh ? '发布于' : 'Published',
      downloadButton: isZh ? '立即下载' : 'Download',
      verifyShaLabel: 'SHA-256',
      copyShaAria: isZh ? '复制 SHA-256 校验和' : 'Copy SHA-256 checksum',
      checksumsLabel: 'SHA256SUMS.txt',
      releaseNotesLabel: isZh ? '发行说明' : 'Release Notes',
      compareChangesLabel: isZh ? '版本差异' : 'Compare changes',
      allReleasesLabel: isZh ? '全部版本' : 'All Releases',
      whatsNewHeading: (tag: string) => (isZh ? `${tag} 更新亮点` : `What’s new in ${tag}`),
      whatsNewToggle: isZh ? '展开完整双语更新日志' : 'View full release notes',
      packagingToggle: isZh
        ? '包管理器与系统右键菜单（“在此处打开 Pawsh”）'
        : 'Package managers & OS context menus (“Open Pawsh Here”)',
      packagingNote: isZh
        ? 'packaging/ 目录包含 5 大渠道自动发布清单与 macOS 访达 / Linux Nautilus·Dolphin·Thunar 集成脚本；Windows 资源管理器右键菜单已内置于 Inno Setup 双语安装向导。'
        : 'Automated manifests live under packaging/, alongside macOS Finder Quick Action and Linux Nautilus/Dolphin/Thunar installers. Windows Explorer integration is built directly into the Inno Setup wizard.',
      buildFromSourceToggle: isZh
        ? '从源码构建与运行（高级）'
        : 'Build & run from source (advanced)',
      upcomingTitle: isZh
        ? '预编译安装包由 GitHub Actions 自动构建发布'
        : 'Prebuilt releases are published automatically via GitHub Actions',
      upcomingDesc: isZh
        ? '当前尚未检测到已发布的预编译包。推送版本标签（如 v1.1.0）后，此处将自动同步全部 6 个目标平台的 14 个安装包与 SHA-256 校验和。在此之前可直接使用下方命令从源码构建。'
        : 'No published binary release was detected yet. Once a version tag (e.g. v1.1.0) is pushed, all 14 installers across 6 targets and their SHA-256 checksums appear here automatically. In the meantime, build directly from source below.',
      macosUnsignedTip: isZh
        ? '提示：macOS DMG 目前采用 ad-hoc 签名，首次打开若被 Gatekeeper 拦截，可执行 xattr -cr /Applications/Pawsh.app。'
        : 'Tip: macOS DMGs are currently ad-hoc signed. If Gatekeeper blocks first launch, run xattr -cr /Applications/Pawsh.app.',
      archLabels: {
        macos: {
          arm64: 'Apple Silicon (arm64)',
          x86_64: 'Intel (x86_64)',
        },
        windows: {
          x86_64: 'x64 (x86_64)',
          arm64: 'ARM64',
        },
        linux: {
          x86_64: 'x86_64',
          arm64: 'ARM64 (aarch64)',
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
            ? 'Inno Setup 双语安装向导，支持无管理员权限按用户安装、开始菜单、PATH 与资源管理器右键菜单。'
            : 'Bilingual Inno Setup wizard with per-user install, Start Menu, PATH & Explorer “Open Pawsh Here” menu.',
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
          title: isZh ? 'Fedora / RHEL / openSUSE (.rpm)' : 'Fedora / RHEL / openSUSE (.rpm)',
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
          title: 'macOS · Apple Silicon & Intel',
          badge: isZh ? 'CoreText + 原生毛玻璃' : 'CoreText + Vibrancy',
          prereqs: isZh
            ? 'Rust 1.100.1+ 与 Xcode Command Line Tools（xcode-select --install）。内置明暗自适应 Liquid Glass Assets.car 与 .icns 图标。'
            : 'Rust 1.100.1+ and Xcode Command Line Tools (xcode-select --install). Ships with native Light/Dark Liquid Glass Assets.car plus .icns fallback.',
          cards: [
            {
              label: isZh ? '一键运行（全 31 插件 + WASM/Lua）' : 'Run (all 31 plugins + WASM/Lua)',
              command: 'cargo run --release -p pawsh-app --bin pawsh',
            },
            {
              label: isZh ? '安装访达“在此处新建标签”快速操作' : 'Install Finder Quick Action',
              command: './packaging/macos/install-finder-service.sh',
            },
            {
              label: isZh ? '纯核心编译（零插件与外部运行时）' : 'Pure Core build (zero plugins)',
              command: 'cargo run --release -p pawsh-app --no-default-features --bin pawsh',
            },
          ],
        },
        windows: {
          title: 'Windows · x64 & ARM64 (MSVC)',
          badge: isZh ? 'DWM 亚克力 · 全出血 ICO' : 'DWM Acrylic · Full-bleed ICO',
          prereqs: isZh
            ? 'Rust 1.100.1+ 与 Visual Studio Build Tools（MSVC C++）。零 OpenSSL、libssh2 或 CMake 依赖；build.rs 自动内嵌全出血 pawsh.ico。'
            : 'Rust 1.100.1+ and Visual Studio Build Tools (MSVC C++). Zero OpenSSL, libssh2, or CMake required; build.rs auto-embeds full-bleed pawsh.ico.',
          cards: [
            {
              label: isZh
                ? '构建并运行（全 31 插件 + WASM/Lua）'
                : 'Build & run (all 31 plugins + WASM/Lua)',
              command: 'cargo run --release -p pawsh-app --bin pawsh',
            },
            {
              label: isZh ? '纯核心安全模式启动' : 'Launch in pure Core safe mode',
              command: 'cargo run -p pawsh-app --bin pawsh -- --no-plugins',
            },
            {
              label: isZh
                ? '运行全 41-Crate 测试与静态检查'
                : 'Run 41-crate workspace tests & lint',
              command: 'cargo test --workspace; cargo lint',
            },
          ],
        },
        linux: {
          title: 'Linux · x86_64 & ARM64 (Wayland / X11)',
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
              label: isZh
                ? '安装 Nautilus / Dolphin / Thunar 右键菜单'
                : 'Install file-manager context menus',
              command: './packaging/linux/install-context-menu.sh --all',
            },
            {
              label: isZh ? '安装 hicolor 图标与 .desktop 入口' : 'Install icons & .desktop entry',
              command: './scripts/install-linux-icons.sh',
            },
          ],
        },
      },
      cliHeading: isZh ? '启动参数 & pawsh cli' : 'Startup Flags & pawsh cli',
      configHeading: isZh ? '配置、插件与凭据' : 'Config, Plugins & Vault',
      configNote: isZh
        ? '包含 config.toml（支持外部热重载）、workspace.json、themes/*.toml、plugins/external/ 与 logs/。SSH 密码、私钥口令与可选 AI API Key 仅存放于系统原生凭据库（Apple Keychain / Windows Hello / Linux Secret Service），绝不写入明文 TOML。'
        : 'Stores hot-reloaded config.toml, workspace.json, themes/*.toml, plugins/external/, and logs/. SSH passwords, passphrases, and opt-in AI keys live exclusively in OS vaults (Apple Keychain, Windows Hello, Linux Secret Service) — never in plain TOML.',
    },
    footer: {
      tagline: isZh
        ? '基于 Rust + GPUI 0.3 构建的高性能模块化 GPU 终端模拟器与纯 Rust 多协议 SSH 工作台。'
        : 'A high-performance, modular GPU terminal emulator & pure-Rust multi-protocol SSH workstation built with Rust + GPUI 0.3.',
      colProject: 'PAWSH',
      colDocs: isZh ? '文档' : 'DOCUMENTATION',
      colMore: 'LAOLAROU',
      changelogLabel: isZh ? '更新日志' : 'Changelog',
      backToBlog: isZh ? '返回博客首页' : 'Back to Blog',
      postsLink: isZh ? '工程文章' : 'Engineering Posts',
      githubProfile: 'GitHub',
      licenseNote: isZh ? '基于 MIT 协议开源' : 'Licensed under the MIT License',
      subdomainNote: 'pawsh.larou.io',
    },
  };
}
