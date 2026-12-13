export type Rgb = readonly [number, number, number];
export type NonEmptyArray<T> = readonly [T, ...T[]];

export type EditorialCoverVariant = 'card' | 'featured' | 'banner' | 'panel';

export type EditorialCoverStyle =
  // Classic (8)
  | 'sumi-ink-wash'
  | 'linocut-topography'
  | 'cyanotype-botanical'
  | 'glass-caustics'
  | 'risograph-overprint'
  | 'gouache-landscape'
  | 'optical-prism'
  | 'icm-horizon'
  // Printmaking (6)
  | 'ukiyo-e-wave'
  | 'copperplate-etching'
  | 'screenprint-constructivist'
  | 'mezzotint-chiaroscuro'
  | 'stipple-pointillism'
  | 'letterpress-blind-deboss'
  // Painting (6)
  | 'watercolor-bloom'
  | 'oil-impasto-knife'
  | 'suminagashi-marbling'
  | 'pastel-chalk-fields'
  | 'fresco-plaster-wash'
  | 'alcohol-ink-veins'
  // Textile & Ceramic (6)
  | 'kintsugi-ceramic'
  | 'terrazzo-aggregate'
  | 'woven-tapestry'
  | 'sashiko-basting'
  | 'stained-glass-lead'
  | 'marquetry-woodgrain'
  // Optics & Cartography (6)
  | 'topographic-atlas'
  | 'celestial-astrolabe'
  | 'moire-interference'
  | 'sol-lewitt-isometric'
  | 'flow-field-ribbon'
  | 'solargraph-trails';

export interface EditorialCoverSeed {
  slug: string;
  category?: string;
  title?: string;
  variant?: EditorialCoverVariant;
  isDark?: boolean;
  style?: EditorialCoverStyle;
}

export interface ResolvedSeed {
  normalizedSlug: string;
  hash: number;
  style: EditorialCoverStyle;
  paletteIndex: number;
  subModeIndex: number;
  variant: EditorialCoverVariant;
}

export interface StyleDefinition {
  readonly id: EditorialCoverStyle;
  readonly render: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    resolved: ResolvedSeed,
    isDark: boolean,
  ) => void;
  readonly fallback: (resolved: ResolvedSeed, isDark: boolean) => string;
}
