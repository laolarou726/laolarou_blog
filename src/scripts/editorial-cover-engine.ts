/**
 * Deterministic 8-style procedural fine-art cover engine for Laolarou's Blog.
 *
 * Synthesizes 8 gallery-grade physical media styles with internal hash-selected
 * pattern modes directly from a static FNV-1a + Murmur3 hash of
 * `slug|title|category` with coprime series striding:
 *   1. `risograph-overprint` (`triangle-circle` | `bauhaus-arcs` | `isometric-weave`)
 *   2. `gouache-landscape` (`stepping-trajectory` | `survey-isolines`)
 *   3. `icm-horizon` (Intentional Camera Movement 3-pass horizontal blur + 35mm grain)
 *   4. `optical-prism` (Multi-plane Gaussian diffusion + prism veil + bokeh + 35mm grain)
 *   5. `sumi-ink-wash` (Xuan/washi rice-paper fibers, wet ink peaks + kinpaku gold / vermilion)
 *   6. `cyanotype-botanical` (`flow-fronds` | `harmonic-interference` | `recursive-fern`)
 *   7. `linocut-topography` (Carved thick-and-thin parallel gouge strokes + brayer tooth)
 *   8. `glass-caustics` (Cylindrical fluted/reeded glass refraction + chromatic dispersion)
 *
 * Features an LRU bitmap cache (`<= 48` canvases), zero-FOUC CSS gradient
 * fallbacks for SSR, RAF-batched DOM painting (`initEditorialCovers`), and
 * idempotent theme-change synchronization with opaque edge-to-edge output.
 */

export type EditorialCoverVariant = 'card' | 'featured' | 'banner' | 'panel';
export type EditorialCoverStyle =
  | 'risograph-overprint'
  | 'gouache-landscape'
  | 'icm-horizon'
  | 'optical-prism'
  | 'sumi-ink-wash'
  | 'cyanotype-botanical'
  | 'linocut-topography'
  | 'glass-caustics';

export interface EditorialCoverSeed {
  slug: string;
  category?: string;
  title?: string;
  variant?: EditorialCoverVariant;
  isDark?: boolean;
}

type Rgb = readonly [number, number, number];
type RisographPatternMode = 'triangle-circle' | 'bauhaus-arcs' | 'isometric-weave';
type GouacheMotifMode = 'stepping-trajectory' | 'survey-isolines';
type CyanotypeMotifMode = 'flow-fronds' | 'harmonic-interference' | 'recursive-fern';

interface RisographPalette {
  name: string;
  paperLight: Rgb;
  paperDark: Rgb;
  inkA: Rgb;
  inkB: Rgb;
}

interface GouachePalette {
  name: string;
  sky: Rgb;
  skyLight: Rgb;
  hillMain: Rgb;
  hillHighlight: Rgb;
  hillShadow: Rgb;
  valleyTop: Rgb;
  valleyBottom: Rgb;
  foreground: Rgb;
  foregroundEdge: Rgb;
  foregroundGlow: Rgb;
  tileColors: readonly [Rgb, Rgb, Rgb, Rgb];
  dotColor: Rgb;
}

interface IcmPalette {
  name: string;
  skyTop: Rgb;
  skyMist: Rgb;
  midHaze: Rgb;
  glowUpper: Rgb;
  glowHorizon: Rgb;
  warmSeam: Rgb;
  treeline: Rgb;
  fieldMid: Rgb;
  fieldLight: Rgb;
  fieldDeep: Rgb;
}

interface PrismPalette {
  name: string;
  skyTop: Rgb;
  skyMid: Rgb;
  skyBottom: Rgb;
  cloudA: Rgb;
  cloudB: Rgb;
  cloudC: Rgb;
  bloom: Rgb;
  depth: Rgb;
}

interface SumiPalette {
  name: string;
  paperLight: Rgb;
  paperDark: Rgb;
  inkLight: Rgb;
  inkMid: Rgb;
  inkDeep: Rgb;
  darkPeakMid: Rgb;
  darkPeakHigh: Rgb;
  accent: Rgb;
  accentMode: 'kinpaku-gold' | 'vermilion-sun';
}

interface CyanotypePalette {
  name: string;
  washBase: Rgb;
  washDeep: Rgb;
  washMid: Rgb;
  exposureCream: Rgb;
  haloTint: Rgb;
}

interface LinocutPalette {
  name: string;
  stockLight: Rgb;
  stockDark: Rgb;
  strataLight: readonly [Rgb, Rgb, Rgb, Rgb];
  strataDark: readonly [Rgb, Rgb, Rgb, Rgb];
}

interface GlassCausticsPalette {
  name: string;
  deep: Rgb;
  midCool: Rgb;
  warmMain: Rgb;
  warmAccent: Rgb;
  highlight: Rgb;
}

interface ResolvedSeed {
  normalizedSlug: string;
  hash: number;
  style: EditorialCoverStyle;
  paletteIndex: number;
  subModeIndex: number;
  variant: EditorialCoverVariant;
}

const FLUENT_THEME_CHANGE_EVENT = 'fluent-theme-change';
const COVER_CANVAS_SELECTOR = 'canvas[data-editorial-cover]';
const MAX_CACHE_ENTRIES = 48;

const COVER_STYLES: readonly EditorialCoverStyle[] = [
  'sumi-ink-wash',
  'linocut-topography',
  'cyanotype-botanical',
  'glass-caustics',
  'risograph-overprint',
  'gouache-landscape',
  'optical-prism',
  'icm-horizon',
] as const;

const RISOGRAPH_MODES: readonly RisographPatternMode[] = [
  'triangle-circle',
  'bauhaus-arcs',
  'isometric-weave',
] as const;

const GOUACHE_MODES: readonly GouacheMotifMode[] = [
  'stepping-trajectory',
  'survey-isolines',
] as const;

const CYANOTYPE_MODES: readonly CyanotypeMotifMode[] = [
  'flow-fronds',
  'harmonic-interference',
  'recursive-fern',
] as const;

const RISOGRAPH_PALETTES: readonly RisographPalette[] = [
  {
    name: 'cobalt-vermilion',
    paperLight: [235, 231, 223],
    paperDark: [206, 201, 190],
    inkA: [64, 98, 158],
    inkB: [204, 92, 64],
  },
  {
    name: 'cerulean-emerald',
    paperLight: [232, 231, 226],
    paperDark: [204, 200, 191],
    inkA: [72, 128, 171],
    inkB: [42, 128, 66],
  },
  {
    name: 'teal-ochre',
    paperLight: [233, 230, 223],
    paperDark: [203, 199, 189],
    inkA: [48, 126, 134],
    inkB: [198, 118, 56],
  },
  {
    name: 'slate-olive',
    paperLight: [231, 230, 224],
    paperDark: [201, 198, 188],
    inkA: [70, 102, 128],
    inkB: [104, 138, 62],
  },
  {
    name: 'ultramarine-plum',
    paperLight: [234, 231, 227],
    paperDark: [205, 200, 194],
    inkA: [72, 108, 166],
    inkB: [158, 70, 104],
  },
];

const GOUACHE_PALETTES: readonly GouachePalette[] = [
  {
    name: 'celadon-lemon-pine',
    sky: [223, 224, 174],
    skyLight: [234, 232, 188],
    hillMain: [105, 190, 176],
    hillHighlight: [142, 211, 197],
    hillShadow: [78, 161, 153],
    valleyTop: [116, 158, 202],
    valleyBottom: [145, 154, 210],
    foreground: [63, 126, 86],
    foregroundEdge: [46, 104, 70],
    foregroundGlow: [144, 168, 84],
    tileColors: [
      [78, 114, 148],
      [96, 138, 124],
      [126, 134, 112],
      [88, 116, 136],
    ],
    dotColor: [114, 126, 118],
  },
  {
    name: 'sage-sand-cypress',
    sky: [234, 222, 196],
    skyLight: [243, 234, 212],
    hillMain: [118, 172, 150],
    hillHighlight: [152, 196, 176],
    hillShadow: [86, 140, 122],
    valleyTop: [122, 154, 182],
    valleyBottom: [144, 162, 194],
    foreground: [56, 102, 84],
    foregroundEdge: [42, 82, 68],
    foregroundGlow: [176, 158, 96],
    tileColors: [
      [84, 116, 138],
      [108, 136, 118],
      [148, 134, 110],
      [76, 112, 116],
    ],
    dotColor: [124, 122, 110],
  },
  {
    name: 'mint-apricot-spruce',
    sky: [238, 222, 192],
    skyLight: [246, 234, 210],
    hillMain: [116, 188, 180],
    hillHighlight: [152, 212, 204],
    hillShadow: [84, 154, 152],
    valleyTop: [134, 148, 198],
    valleyBottom: [154, 154, 206],
    foreground: [54, 108, 100],
    foregroundEdge: [39, 86, 82],
    foregroundGlow: [156, 174, 102],
    tileColors: [
      [96, 112, 154],
      [84, 136, 132],
      [142, 132, 116],
      [78, 118, 132],
    ],
    dotColor: [118, 122, 128],
  },
  {
    name: 'seafoam-ochre-moss',
    sky: [228, 214, 172],
    skyLight: [240, 228, 192],
    hillMain: [110, 164, 162],
    hillHighlight: [146, 190, 188],
    hillShadow: [82, 134, 136],
    valleyTop: [134, 140, 180],
    valleyBottom: [150, 146, 188],
    foreground: [70, 112, 78],
    foregroundEdge: [52, 88, 60],
    foregroundGlow: [182, 156, 86],
    tileColors: [
      [88, 108, 138],
      [104, 134, 114],
      [146, 128, 98],
      [92, 116, 126],
    ],
    dotColor: [122, 118, 108],
  },
];

const ICM_PALETTES: readonly IcmPalette[] = [
  {
    name: 'golden-steppe-fog',
    skyTop: [238, 234, 224],
    skyMist: [224, 222, 214],
    midHaze: [174, 186, 180],
    glowUpper: [246, 236, 210],
    glowHorizon: [234, 192, 134],
    warmSeam: [192, 128, 82],
    treeline: [54, 70, 44],
    fieldMid: [96, 124, 72],
    fieldLight: [128, 154, 92],
    fieldDeep: [72, 96, 54],
  },
  {
    name: 'coastal-dawn-tide',
    skyTop: [235, 236, 234],
    skyMist: [218, 224, 228],
    midHaze: [150, 174, 192],
    glowUpper: [244, 232, 212],
    glowHorizon: [234, 190, 148],
    warmSeam: [194, 144, 112],
    treeline: [42, 68, 76],
    fieldMid: [78, 124, 124],
    fieldLight: [112, 156, 148],
    fieldDeep: [54, 96, 100],
  },
  {
    name: 'alpine-dusk-rose',
    skyTop: [228, 225, 234],
    skyMist: [210, 208, 222],
    midHaze: [144, 156, 186],
    glowUpper: [242, 222, 214],
    glowHorizon: [236, 166, 154],
    warmSeam: [184, 118, 108],
    treeline: [40, 50, 74],
    fieldMid: [64, 86, 112],
    fieldLight: [90, 114, 138],
    fieldDeep: [48, 66, 90],
  },
  {
    name: 'portra-sunset-meadow',
    skyTop: [236, 234, 232],
    skyMist: [226, 224, 226],
    midHaze: [164, 178, 194],
    glowUpper: [246, 236, 224],
    glowHorizon: [243, 164, 144],
    warmSeam: [199, 138, 92],
    treeline: [42, 74, 40],
    fieldMid: [76, 136, 70],
    fieldLight: [106, 164, 88],
    fieldDeep: [56, 108, 56],
  },
  {
    name: 'silver-boreal-mist',
    skyTop: [230, 235, 239],
    skyMist: [212, 220, 228],
    midHaze: [146, 166, 182],
    glowUpper: [238, 232, 222],
    glowHorizon: [220, 186, 164],
    warmSeam: [164, 134, 118],
    treeline: [36, 56, 62],
    fieldMid: [66, 96, 98],
    fieldLight: [96, 128, 126],
    fieldDeep: [44, 68, 74],
  },
];

const PRISM_PALETTES: readonly PrismPalette[] = [
  {
    name: 'cerulean-champagne',
    skyTop: [96, 124, 146],
    skyMid: [122, 150, 168],
    skyBottom: [72, 98, 120],
    cloudA: [232, 196, 154],
    cloudB: [214, 162, 130],
    cloudC: [164, 194, 210],
    bloom: [248, 228, 194],
    depth: [44, 62, 78],
  },
  {
    name: 'indigo-apricot',
    skyTop: [68, 76, 118],
    skyMid: [108, 104, 146],
    skyBottom: [52, 62, 98],
    cloudA: [236, 184, 140],
    cloudB: [218, 148, 126],
    cloudC: [164, 152, 202],
    bloom: [248, 218, 180],
    depth: [34, 40, 68],
  },
  {
    name: 'glacier-ochre',
    skyTop: [166, 194, 206],
    skyMid: [130, 168, 180],
    skyBottom: [84, 126, 138],
    cloudA: [238, 204, 148],
    cloudB: [136, 182, 178],
    cloudC: [236, 228, 204],
    bloom: [250, 238, 208],
    depth: [46, 76, 86],
  },
  {
    name: 'plum-amber',
    skyTop: [92, 76, 114],
    skyMid: [132, 106, 142],
    skyBottom: [68, 56, 88],
    cloudA: [234, 188, 134],
    cloudB: [212, 148, 124],
    cloudC: [188, 164, 204],
    bloom: [248, 220, 178],
    depth: [46, 36, 62],
  },
];

const SUMI_PALETTES: readonly SumiPalette[] = [
  {
    name: 'xuan-kinpaku-gold',
    paperLight: [236, 229, 214],
    paperDark: [40, 38, 35],
    inkLight: [148, 152, 152],
    inkMid: [86, 94, 98],
    inkDeep: [44, 50, 54],
    darkPeakMid: [96, 100, 102],
    darkPeakHigh: [152, 150, 144],
    accent: [212, 174, 94],
    accentMode: 'kinpaku-gold',
  },
  {
    name: 'celadon-vermilion-mist',
    paperLight: [236, 232, 221],
    paperDark: [36, 40, 39],
    inkLight: [136, 152, 154],
    inkMid: [76, 98, 104],
    inkDeep: [38, 54, 60],
    darkPeakMid: [88, 106, 108],
    darkPeakHigh: [142, 156, 152],
    accent: [200, 92, 68],
    accentMode: 'vermilion-sun',
  },
  {
    name: 'indigo-washi-champagne',
    paperLight: [232, 231, 226],
    paperDark: [34, 37, 44],
    inkLight: [142, 150, 164],
    inkMid: [80, 92, 112],
    inkDeep: [40, 48, 66],
    darkPeakMid: [88, 98, 118],
    darkPeakHigh: [144, 150, 166],
    accent: [222, 194, 126],
    accentMode: 'kinpaku-gold',
  },
  {
    name: 'tea-paper-cinnabar',
    paperLight: [234, 224, 204],
    paperDark: [42, 37, 32],
    inkLight: [150, 142, 130],
    inkMid: [96, 88, 78],
    inkDeep: [52, 46, 40],
    darkPeakMid: [104, 96, 86],
    darkPeakHigh: [158, 148, 134],
    accent: [188, 88, 62],
    accentMode: 'vermilion-sun',
  },
];

const CYANOTYPE_PALETTES: readonly CyanotypePalette[] = [
  {
    name: 'prussian-blueprint',
    washBase: [29, 68, 116],
    washDeep: [17, 42, 78],
    washMid: [50, 102, 158],
    exposureCream: [240, 236, 224],
    haloTint: [122, 166, 206],
  },
  {
    name: 'nocturnal-indigo',
    washBase: [28, 46, 92],
    washDeep: [16, 28, 60],
    washMid: [52, 78, 138],
    exposureCream: [238, 234, 222],
    haloTint: [118, 144, 196],
  },
  {
    name: 'tannin-steel-teal',
    washBase: [28, 72, 86],
    washDeep: [16, 44, 56],
    washMid: [52, 108, 122],
    exposureCream: [238, 236, 226],
    haloTint: [118, 168, 176],
  },
  {
    name: 'sepia-platinum-vandyke',
    washBase: [76, 55, 42],
    washDeep: [46, 32, 24],
    washMid: [120, 90, 68],
    exposureCream: [242, 234, 218],
    haloTint: [176, 148, 122],
  },
];

const LINOCUT_PALETTES: readonly LinocutPalette[] = [
  {
    name: 'terracotta-slate-ochre',
    stockLight: [237, 231, 218],
    stockDark: [36, 33, 29],
    strataLight: [
      [58, 84, 107],
      [181, 88, 60],
      [200, 148, 72],
      [96, 124, 114],
    ],
    strataDark: [
      [92, 124, 150],
      [196, 108, 78],
      [208, 162, 88],
      [118, 148, 136],
    ],
  },
  {
    name: 'pine-moss-sandstone',
    stockLight: [236, 232, 220],
    stockDark: [34, 36, 32],
    strataLight: [
      [46, 87, 72],
      [111, 135, 78],
      [196, 155, 90],
      [66, 98, 112],
    ],
    strataDark: [
      [78, 126, 108],
      [134, 158, 98],
      [204, 166, 104],
      [98, 130, 144],
    ],
  },
  {
    name: 'prussian-rust-sage',
    stockLight: [234, 230, 220],
    stockDark: [34, 35, 38],
    strataLight: [
      [42, 69, 97],
      [168, 78, 59],
      [107, 140, 126],
      [194, 146, 86],
    ],
    strataDark: [
      [82, 114, 148],
      [188, 98, 78],
      [126, 162, 146],
      [204, 158, 102],
    ],
  },
  {
    name: 'plum-umber-clay',
    stockLight: [237, 230, 220],
    stockDark: [38, 32, 36],
    strataLight: [
      [77, 58, 78],
      [186, 104, 76],
      [200, 160, 98],
      [104, 114, 134],
    ],
    strataDark: [
      [118, 92, 122],
      [202, 120, 92],
      [212, 174, 114],
      [132, 144, 164],
    ],
  },
];

const GLASS_CAUSTICS_PALETTES: readonly GlassCausticsPalette[] = [
  {
    name: 'amber-cerulean-studio',
    deep: [29, 50, 72],
    midCool: [64, 104, 134],
    warmMain: [234, 180, 112],
    warmAccent: [218, 136, 108],
    highlight: [250, 242, 224],
  },
  {
    name: 'sage-champagne-glass',
    deep: [25, 53, 50],
    midCool: [98, 158, 142],
    warmMain: [230, 200, 140],
    warmAccent: [184, 152, 112],
    highlight: [248, 242, 226],
  },
  {
    name: 'violet-apricot-prism',
    deep: [32, 25, 50],
    midCool: [122, 106, 162],
    warmMain: [234, 156, 124],
    warmAccent: [238, 198, 144],
    highlight: [248, 238, 228],
  },
  {
    name: 'cobalt-terracotta-glaze',
    deep: [24, 44, 72],
    midCool: [106, 154, 192],
    warmMain: [218, 134, 92],
    warmAccent: [236, 190, 132],
    highlight: [250, 240, 226],
  },
];

const bitmapCache = new Map<string, HTMLCanvasElement>();
const paintQueue: HTMLCanvasElement[] = [];
const queuedSet = new Set<HTMLCanvasElement>();
let batchRafId = 0;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function scaleRgb(c: Rgb, factor: number, warmShift = 0): Rgb {
  return [
    clampByte(c[0] * factor + warmShift),
    clampByte(c[1] * factor + warmShift * 0.4),
    clampByte(c[2] * factor - warmShift * 0.5),
  ];
}

function rgbCss(c: Rgb): string {
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function rgbaCss(c: Rgb, alpha: number): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

/** FNV-1a 32-bit hash with Murmur3 avalanche finalizer */
function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Deterministic Mulberry32 PRNG returning floats in [0, 1) */
function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 2D value noise in [0, 1] */
function smoothNoise2D(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const n00 = hash2D(xi, yi, seed);
  const n10 = hash2D(xi + 1, yi, seed);
  const n01 = hash2D(xi, yi + 1, seed);
  const n11 = hash2D(xi + 1, yi + 1, seed);

  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
}

/** 3-octave smooth fractal noise in [0, 1] */
function fbm2D(x: number, y: number, seed: number): number {
  let value = 0;
  let amp = 0.56;
  let freq = 1;
  let totalAmp = 0;
  for (let i = 0; i < 3; i += 1) {
    value += amp * smoothNoise2D(x * freq, y * freq, seed + i * 131);
    totalAmp += amp;
    freq *= 2.04;
    amp *= 0.48;
  }
  return value / totalAmp;
}

function normalizeVariant(raw: string | undefined): EditorialCoverVariant {
  if (raw === 'featured' || raw === 'banner' || raw === 'panel') return raw;
  return 'card';
}

function getTargetDimensions(variant: EditorialCoverVariant): { w: number; h: number } {
  switch (variant) {
    case 'featured':
      return { w: 840, h: 525 };
    case 'banner':
      return { w: 840, h: 280 };
    case 'panel':
      return { w: 800, h: 500 };
    case 'card':
    default:
      return { w: 640, h: 400 };
  }
}

/**
 * Resolves deterministic 8-style, palette, and sub-mode indices from seed.
 * Uses a coprime series stride across all 8 fine-art styles so consecutive
 * series installments never collide and the repo's 9 posts cover all 8 styles.
 */
function resolveSeed(seed: EditorialCoverSeed): ResolvedSeed {
  const rawSlug = seed.slug || 'laolarou-editorial';
  const normalizedSlug = rawSlug.replace(/^zh\//i, '').trim();
  const variant = normalizeVariant(seed.variant);
  const hash = hashString(`${normalizedSlug}|${seed.title ?? ''}|${seed.category ?? ''}`);

  const seriesMatch = /^([a-z0-9]+?)[-_](\d+)(?:[-_]|$)/i.exec(normalizedSlug);
  let styleIndex: number;
  let paletteIndex: number;
  let subModeIndex: number;

  if (seriesMatch) {
    const prefix = (seriesMatch[1] ?? '').toLowerCase();
    const part = Number.parseInt(seriesMatch[2] ?? '1', 10);
    const seriesHash = hashString(prefix);
    styleIndex = ((seriesHash >>> 3) + part) % COVER_STYLES.length;
    paletteIndex = ((seriesHash >>> 8) + part * 3) >>> 0;
    subModeIndex = ((seriesHash >>> 13) + part) >>> 0;
  } else {
    const slugHash = hashString(normalizedSlug);
    styleIndex = (slugHash >>> 3) % COVER_STYLES.length;
    paletteIndex = (slugHash >>> 8) >>> 0;
    subModeIndex = (slugHash >>> 13) >>> 0;
  }

  return {
    normalizedSlug,
    hash,
    style: COVER_STYLES[styleIndex] ?? 'gouache-landscape',
    paletteIndex,
    subModeIndex,
    variant,
  };
}

// ============================================================================
// Shared Low-Level Physical Image Processing & Texture Primitives
// ============================================================================

function boxBlurHorizontal(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number,
): void {
  if (radius <= 0 || w <= 1) {
    dst.set(src);
    return;
  }
  const r = Math.min(radius, w - 1);
  const inv = 1 / (r * 2 + 1);

  for (let y = 0; y < h; y += 1) {
    const rowOffset = y * w * 4;
    let sumR = (src[rowOffset] ?? 0) * (r + 1);
    let sumG = (src[rowOffset + 1] ?? 0) * (r + 1);
    let sumB = (src[rowOffset + 2] ?? 0) * (r + 1);

    for (let k = 1; k <= r; k += 1) {
      const idx = rowOffset + k * 4;
      sumR += src[idx] ?? 0;
      sumG += src[idx + 1] ?? 0;
      sumB += src[idx + 2] ?? 0;
    }

    for (let x = 0; x < w; x += 1) {
      const outIdx = rowOffset + x * 4;
      dst[outIdx] = Math.round(sumR * inv);
      dst[outIdx + 1] = Math.round(sumG * inv);
      dst[outIdx + 2] = Math.round(sumB * inv);
      dst[outIdx + 3] = 255;

      const addX = x + r + 1 < w ? x + r + 1 : w - 1;
      const subX = x - r > 0 ? x - r : 0;
      const addIdx = rowOffset + addX * 4;
      const subIdx = rowOffset + subX * 4;

      sumR += (src[addIdx] ?? 0) - (src[subIdx] ?? 0);
      sumG += (src[addIdx + 1] ?? 0) - (src[subIdx + 1] ?? 0);
      sumB += (src[addIdx + 2] ?? 0) - (src[subIdx + 2] ?? 0);
    }
  }
}

function boxBlurVertical(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number,
): void {
  if (radius <= 0 || h <= 1) {
    dst.set(src);
    return;
  }
  const r = Math.min(radius, h - 1);
  const inv = 1 / (r * 2 + 1);
  const rowStride = w * 4;

  for (let x = 0; x < w; x += 1) {
    const colOffset = x * 4;
    let sumR = (src[colOffset] ?? 0) * (r + 1);
    let sumG = (src[colOffset + 1] ?? 0) * (r + 1);
    let sumB = (src[colOffset + 2] ?? 0) * (r + 1);

    for (let k = 1; k <= r; k += 1) {
      const idx = colOffset + k * rowStride;
      sumR += src[idx] ?? 0;
      sumG += src[idx + 1] ?? 0;
      sumB += src[idx + 2] ?? 0;
    }

    for (let y = 0; y < h; y += 1) {
      const outIdx = colOffset + y * rowStride;
      dst[outIdx] = Math.round(sumR * inv);
      dst[outIdx + 1] = Math.round(sumG * inv);
      dst[outIdx + 2] = Math.round(sumB * inv);
      dst[outIdx + 3] = 255;

      const addY = y + r + 1 < h ? y + r + 1 : h - 1;
      const subY = y - r > 0 ? y - r : 0;
      const addIdx = colOffset + addY * rowStride;
      const subIdx = colOffset + subY * rowStride;

      sumR += (src[addIdx] ?? 0) - (src[subIdx] ?? 0);
      sumG += (src[addIdx + 1] ?? 0) - (src[subIdx + 1] ?? 0);
      sumB += (src[addIdx + 2] ?? 0) - (src[subIdx + 2] ?? 0);
    }
  }
}

function applyAnisotropicBlur(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  radiusX: number,
  passesX: number,
  radiusY: number,
  passesY: number,
): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  let bufA = new Uint8ClampedArray(imageData.data);
  let bufB = new Uint8ClampedArray(bufA.length);

  for (let i = 0; i < passesX; i += 1) {
    boxBlurHorizontal(bufA, bufB, w, h, radiusX);
    const swap = bufA;
    bufA = bufB;
    bufB = swap;
  }

  for (let i = 0; i < passesY; i += 1) {
    boxBlurVertical(bufA, bufB, w, h, radiusY);
    const swap = bufA;
    bufA = bufB;
    bufB = swap;
  }

  imageData.data.set(bufA);
  ctx.putImageData(imageData, 0, 0);
}

/** Fast clamped alpha-channel blur used for soft cyanotype chemical halos */
function blurAlphaBuffer(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number,
  passes: number,
): Uint8ClampedArray {
  let a = new Uint8ClampedArray(w * h);
  let b = new Uint8ClampedArray(w * h);
  for (let i = 0; i < w * h; i += 1) {
    a[i] = src[i * 4 + 3] ?? 0;
  }

  const r = Math.max(1, Math.min(radius, Math.min(w, h) - 1));
  const inv = 1 / (r * 2 + 1);

  for (let p = 0; p < passes; p += 1) {
    // Horizontal
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      let sum = (a[row] ?? 0) * (r + 1);
      for (let k = 1; k <= r; k += 1) sum += a[row + k] ?? 0;
      for (let x = 0; x < w; x += 1) {
        b[row + x] = Math.round(sum * inv);
        const addX = x + r + 1 < w ? x + r + 1 : w - 1;
        const subX = x - r > 0 ? x - r : 0;
        sum += (a[row + addX] ?? 0) - (a[row + subX] ?? 0);
      }
    }
    // Vertical
    for (let x = 0; x < w; x += 1) {
      let sum = (b[x] ?? 0) * (r + 1);
      for (let k = 1; k <= r; k += 1) sum += b[k * w + x] ?? 0;
      for (let y = 0; y < h; y += 1) {
        a[y * w + x] = Math.round(sum * inv);
        const addY = y + r + 1 < h ? y + r + 1 : h - 1;
        const subY = y - r > 0 ? y - r : 0;
        sum += (b[addY * w + x] ?? 0) - (b[subY * w + x] ?? 0);
      }
    }
  }

  return a;
}

function applyPaperTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  grainStrength: number,
  fiberStrength: number,
): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const rand = createPrng(seed ^ 0x51a7c3d1);

  const rowWeave = new Float32Array(h);
  const colWeave = new Float32Array(w);
  for (let y = 0; y < h; y += 1) {
    rowWeave[y] = (rand() - 0.5) * fiberStrength + Math.sin(y * 0.65) * fiberStrength * 0.35;
  }
  for (let x = 0; x < w; x += 1) {
    colWeave[x] = (rand() - 0.5) * fiberStrength + Math.cos(x * 0.52) * fiberStrength * 0.3;
  }

  for (let y = 0; y < h; y += 1) {
    const rw = rowWeave[y] ?? 0;
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x += 1) {
      const idx = rowOff + x * 4;
      const tooth = (rand() + rand() - 1) * grainStrength;
      const fleck = rand() > 0.9965 ? -grainStrength * 0.9 : 0;
      const delta = tooth + rw + (colWeave[x] ?? 0) + fleck;

      data[idx] = clampByte((data[idx] ?? 0) + delta * 1.03);
      data[idx + 1] = clampByte((data[idx + 1] ?? 0) + delta);
      data[idx + 2] = clampByte((data[idx + 2] ?? 0) + delta * 0.95);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

function applyFilmGrain35mm(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  strength: number,
  chromaRatio: number,
): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const rand = createPrng(seed ^ 0x35f11b99);

  const halfW = Math.ceil(w / 2);
  const halfH = Math.ceil(h / 2);
  const clumpField = new Float32Array(halfW * halfH);
  for (let i = 0; i < clumpField.length; i += 1) {
    clumpField[i] = rand() + rand() - 1;
  }

  for (let y = 0; y < h; y += 1) {
    const halfRow = (y >>> 1) * halfW;
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x += 1) {
      const idx = rowOff + x * 4;
      const r = data[idx] ?? 0;
      const g = data[idx + 1] ?? 0;
      const b = data[idx + 2] ?? 0;

      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      const midWeight = 0.58 + 0.42 * (4 * lum * (1 - lum));
      const amp = strength * midWeight;

      const fine = rand() + rand() - 1;
      const clump = clumpField[halfRow + (x >>> 1)] ?? 0;
      const lumaNoise = (fine * 0.68 + clump * 0.32) * amp;

      const cR = (rand() - 0.5) * amp * chromaRatio;
      const cG = (rand() - 0.5) * amp * chromaRatio * 0.7;
      const cB = (rand() - 0.5) * amp * chromaRatio * 1.1;

      data[idx] = clampByte(r + lumaNoise + cR);
      data[idx + 1] = clampByte(g + lumaNoise + cG);
      data[idx + 2] = clampByte(b + lumaNoise + cB);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

function applyRisographInkTooth(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const rand = createPrng(seed ^ 0x91e52a17);

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] ?? 0;
    if (a === 0) continue;
    const speckle = 0.85 + (rand() + rand()) * 0.085;
    const pinhole = rand() > 0.992 ? 0.62 : 1;
    data[i + 3] = clampByte(a * speckle * pinhole);
  }

  ctx.putImageData(imageData, 0, 0);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

// ============================================================================
// Style 1: Risograph Overprint (3 Pattern Modes: Triangle-Circle, Bauhaus Arcs, Isometric Weave)
// ============================================================================

function renderRisographOverprint(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const palette =
    RISOGRAPH_PALETTES[resolved.paletteIndex % RISOGRAPH_PALETTES.length] ?? RISOGRAPH_PALETTES[0];
  if (!palette) return;

  const mode = RISOGRAPH_MODES[resolved.subModeIndex % RISOGRAPH_MODES.length] ?? 'triangle-circle';
  const rng = createPrng(resolved.hash ^ 0x1a2b3c4d);
  const paper = isDark ? palette.paperDark : palette.paperLight;
  const paperTop = scaleRgb(paper, 1.02, 2);
  const paperBottom = scaleRgb(paper, 0.95, -1);

  const bgGrad = ctx.createLinearGradient(0, 0, w * 0.25, h);
  bgGrad.addColorStop(0, rgbCss(paperTop));
  bgGrad.addColorStop(0.55, rgbCss(paper));
  bgGrad.addColorStop(1, rgbCss(paperBottom));
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  applyPaperTexture(ctx, w, h, resolved.hash, isDark ? 8.5 : 10, 2.2);

  const isBanner = resolved.variant === 'banner';
  const marginX = Math.round(w * (isBanner ? 0.045 : 0.105));
  const marginY = Math.round(h * (isBanner ? 0.075 : 0.1));
  const printW = w - marginX * 2;
  const printH = h - marginY * 2;

  const inkA = isDark ? scaleRgb(palette.inkA, 0.94) : palette.inkA;
  const inkB = isDark ? scaleRgb(palette.inkB, 0.94) : palette.inkB;

  const layerA = document.createElement('canvas');
  layerA.width = w;
  layerA.height = h;
  const ctxA = layerA.getContext('2d');

  const layerB = document.createElement('canvas');
  layerB.width = w;
  layerB.height = h;
  const ctxB = layerB.getContext('2d');

  if (!ctxA || !ctxB) return;

  const misregX = (rng() > 0.5 ? 1 : -1) * (1.3 + rng() * 1.1);
  const misregY = (rng() > 0.5 ? 1 : -1) * (1.1 + rng() * 1.1);
  const noiseSeedA = resolved.hash ^ 0x3190f2a1;
  const noiseSeedB = resolved.hash ^ 0x77b41c23;
  const oxA = rng() * 14;
  const oyA = rng() * 14;
  const oxB = rng() * 14;
  const oyB = rng() * 14;
  const diagDir = rng() > 0.5 ? 1 : -1;

  ctxA.fillStyle = rgbaCss(inkA, 0.93);
  ctxB.fillStyle = rgbaCss(inkB, 0.94);

  if (mode === 'triangle-circle') {
    const baseCols = isBanner ? 17 : 11 + Math.floor(rng() * 3);
    const triW = printW / baseCols;
    const triH = triW * 0.8660254;
    const rows = Math.max(4, Math.floor(printH / triH));
    const gridW = baseCols * triW;
    const gridH = rows * triH;
    const startX = (w - gridW) * 0.5;
    const startY = (h - gridH) * 0.5;

    const halfW = triW * 0.5;
    const subCols = baseCols * 2 - 1;
    for (let r = 0; r < rows; r += 1) {
      const yTop = startY + r * triH;
      const yBot = yTop + triH;
      for (let c = 0; c < subCols; c += 1) {
        const up = (r + c) % 2 === 0;
        const cxNorm = c / Math.max(1, subCols - 1);
        const cyNorm = r / Math.max(1, rows - 1);
        const field = fbm2D(c * 0.23 + oxA, r * 0.34 + oyA, noiseSeedA);
        const bandBias = 0.08 * Math.sin((cxNorm * 2.4 + diagDir * cyNorm * 1.9) * Math.PI);
        if (field + bandBias < 0.4) continue;

        const xLeft = startX + c * halfW;
        ctxA.beginPath();
        if (up) {
          ctxA.moveTo(xLeft + halfW, yTop);
          ctxA.lineTo(xLeft + triW, yBot);
          ctxA.lineTo(xLeft, yBot);
        } else {
          ctxA.moveTo(xLeft, yTop);
          ctxA.lineTo(xLeft + triW, yTop);
          ctxA.lineTo(xLeft + halfW, yBot);
        }
        ctxA.closePath();
        ctxA.fill();
      }
    }

    const stepX = triW * 0.5;
    const stepY = triH * 0.5;
    const radius = stepX * 0.49;
    const circleCols = Math.floor(gridW / stepX);
    const circleRows = Math.floor(gridH / stepY);

    for (let r = 0; r <= circleRows; r += 1) {
      const stagger = r % 2 === 1 ? stepX * 0.5 : 0;
      const cy = startY + r * stepY + misregY;
      if (cy - radius < startY - 2 || cy + radius > startY + gridH + 2) continue;

      for (let c = 0; c <= circleCols; c += 1) {
        const cx = startX + c * stepX + stagger + misregX;
        if (cx - radius < startX - 2 || cx + radius > startX + gridW + 2) continue;

        const field = fbm2D(c * 0.21 + oxB, r * 0.21 + oyB, noiseSeedB);
        const riverWave = 0.1 * Math.cos((c / Math.max(1, circleCols)) * 4.5 - diagDir * r * 0.32);
        if (field + riverWave < 0.45) continue;

        ctxB.beginPath();
        ctxB.arc(cx, cy, radius, 0, Math.PI * 2);
        ctxB.fill();
      }
    }
  } else if (mode === 'bauhaus-arcs') {
    const cols = isBanner ? 14 : 8 + Math.floor(rng() * 3);
    const cell = Math.min(printW / cols, printH / (isBanner ? 4 : 5));
    const rows = Math.max(3, Math.floor(printH / cell));
    const gridW = cols * cell;
    const gridH = rows * cell;
    const startX = (w - gridW) * 0.5;
    const startY = (h - gridH) * 0.5;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = startX + c * cell;
        const y = startY + r * cell;
        const nA = fbm2D(c * 0.35 + oxA, r * 0.35 + oyA, noiseSeedA);
        const nB = fbm2D(c * 0.32 + oxB, r * 0.32 + oyB, noiseSeedB);

        // Ink A: Modular Swiss quarter-circles, semicircles & solid quadrants
        if (nA > 0.34) {
          const corner = Math.floor(hash2D(c, r, noiseSeedA) * 4);
          ctxA.save();
          ctxA.beginPath();
          ctxA.rect(x, y, cell, cell);
          ctxA.clip();
          if (nA > 0.62) {
            // Bold half-disc
            ctxA.beginPath();
            const halfSide = corner % 2 === 0;
            ctxA.arc(
              halfSide ? x + cell * 0.5 : x + (corner === 1 ? cell : 0),
              halfSide ? y + (corner === 0 ? 0 : cell) : y + cell * 0.5,
              cell * 0.5,
              0,
              Math.PI * 2,
            );
            ctxA.fill();
          } else {
            // Sweeping full quarter-circle wedge
            const ax = corner === 1 || corner === 2 ? x + cell : x;
            const ay = corner === 2 || corner === 3 ? y + cell : y;
            ctxA.beginPath();
            ctxA.moveTo(ax, ay);
            ctxA.arc(ax, ay, cell, 0, Math.PI * 2);
            ctxA.closePath();
            ctxA.fill();
          }
          ctxA.restore();
        }

        // Ink B: Halftone diagonal bars or bold registration dots overprinting Ink A
        if (nB > 0.42) {
          const bx = x + misregX;
          const by = y + misregY;
          if (nB > 0.58) {
            // 3x3 halftone dot block
            const sub = cell / 3;
            const dotR = sub * 0.36;
            for (let dr = 0; dr < 3; dr += 1) {
              for (let dc = 0; dc < 3; dc += 1) {
                ctxB.beginPath();
                ctxB.arc(bx + (dc + 0.5) * sub, by + (dr + 0.5) * sub, dotR, 0, Math.PI * 2);
                ctxB.fill();
              }
            }
          } else {
            // Crisp diagonal print bars clipped to module
            ctxB.save();
            ctxB.beginPath();
            ctxB.rect(bx, by, cell, cell);
            ctxB.clip();
            ctxB.strokeStyle = rgbaCss(inkB, 0.94);
            ctxB.lineWidth = Math.max(2.5, cell * 0.11);
            const step = cell * 0.28;
            for (let d = -cell; d <= cell * 2; d += step) {
              ctxB.beginPath();
              ctxB.moveTo(bx + d, by);
              ctxB.lineTo(bx + d - cell * diagDir, by + cell);
              ctxB.stroke();
            }
            ctxB.restore();
          }
        }
      }
    }
  } else {
    // Isometric tumbling-block / rhombic ribbon weave overprinted with offset circles
    const cols = isBanner ? 14 : 9;
    const dx = printW / cols;
    const dy = dx * 0.57735;
    const rows = Math.max(4, Math.floor(printH / dy));
    const gridW = cols * dx;
    const gridH = rows * dy;
    const startX = (w - gridW) * 0.5;
    const startY = (h - gridH) * 0.5;

    for (let r = 0; r < rows; r += 1) {
      const stagger = r % 2 === 1 ? dx * 0.5 : 0;
      for (let c = 0; c < cols; c += 1) {
        const cx = startX + c * dx + stagger;
        const cy = startY + r * dy;
        if (cx + dx * 0.5 > startX + gridW + 2) continue;

        const fA = fbm2D(c * 0.28 + oxA, r * 0.24 + oyA, noiseSeedA);
        if (fA > 0.39) {
          // Isometric diamond facet
          ctxA.beginPath();
          ctxA.moveTo(cx, cy - dy);
          ctxA.lineTo(cx + dx * 0.5, cy);
          ctxA.lineTo(cx, cy + dy);
          ctxA.lineTo(cx - dx * 0.5, cy);
          ctxA.closePath();
          ctxA.fill();
        }

        const fB = fbm2D(c * 0.25 + oxB, r * 0.25 + oyB, noiseSeedB);
        if (fB > 0.45) {
          const rad = dx * (fB > 0.62 ? 0.36 : 0.24);
          ctxB.beginPath();
          ctxB.arc(cx + misregX, cy + misregY, rad, 0, Math.PI * 2);
          ctxB.fill();
        }
      }
    }
  }

  applyRisographInkTooth(ctxA, w, h, resolved.hash ^ 0x1111);
  applyRisographInkTooth(ctxB, w, h, resolved.hash ^ 0x2222);

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(layerA, 0, 0);
  ctx.drawImage(layerB, 0, 0);
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x7777, 3.8, 0.8);

  layerA.width = 0;
  layerA.height = 0;
  layerB.width = 0;
  layerB.height = 0;
}

// ============================================================================
// Style 2: Gouache Landscape (2 Modes: Stepping Trajectory & Survey Isolines)
// ============================================================================

function paintGouacheBrushField(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseColor: Rgb,
  highlightColor: Rgb,
  shadowColor: Rgb,
  strokeCount: number,
  angleBase: number,
  angleSpread: number,
  rng: () => number,
  yMinRatio: number,
  yMaxRatio: number,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < strokeCount; i += 1) {
    const cx = (rng() * 1.12 - 0.06) * w;
    const cy = lerp(yMinRatio, yMaxRatio, rng()) * h;
    const len = (0.07 + rng() * 0.16) * Math.max(w, h);
    const angle = angleBase + (rng() - 0.5) * angleSpread + Math.sin((cx / w) * 3.1) * 0.18;
    const dx = Math.cos(angle) * len * 0.5;
    const dy = Math.sin(angle) * len * 0.5;
    const bend = (rng() - 0.5) * len * 0.22;
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);

    const tonePick = rng();
    const strokeRgb =
      tonePick < 0.42
        ? mixRgb(baseColor, highlightColor, 0.35 + rng() * 0.55)
        : tonePick < 0.78
          ? mixRgb(baseColor, shadowColor, 0.25 + rng() * 0.5)
          : baseColor;

    const alpha = 0.07 + rng() * 0.13;
    const width = 2.2 + rng() * 7.5;

    ctx.strokeStyle = rgbaCss(strokeRgb, alpha);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(cx - dx, cy - dy);
    ctx.quadraticCurveTo(cx + nx * bend, cy + ny * bend, cx + dx, cy + dy);
    ctx.stroke();

    if (rng() < 0.38) {
      ctx.lineWidth = Math.max(0.8, width * 0.24);
      ctx.strokeStyle = rgbaCss(mixRgb(strokeRgb, highlightColor, 0.4), alpha * 0.85);
      for (let b = 0; b < 3; b += 1) {
        const off = (b - 1) * (width * 0.38);
        ctx.beginPath();
        ctx.moveTo(cx - dx + nx * off, cy - dy + ny * off);
        ctx.quadraticCurveTo(
          cx + nx * (bend + off),
          cy + ny * (bend + off),
          cx + dx + nx * off,
          cy + dy + ny * off,
        );
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function paintMottledBoundary(
  ctx: CanvasRenderingContext2D,
  w: number,
  curveFn: (u: number) => number,
  colorA: Rgb,
  colorB: Rgb,
  dabCount: number,
  spreadPx: number,
  rng: () => number,
): void {
  ctx.save();
  for (let i = 0; i < dabCount; i += 1) {
    const u = rng();
    const x = u * w;
    const y = curveFn(u) + (rng() - 0.5) * spreadPx;
    const rx = 5 + rng() * 16;
    const ry = 3 + rng() * 8;
    const rot = (rng() - 0.5) * 0.8;
    const dabRgb = mixRgb(colorA, colorB, rng());

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = rgbaCss(dabRgb, 0.12 + rng() * 0.16);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function renderGouacheLandscape(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const rawPal =
    GOUACHE_PALETTES[resolved.paletteIndex % GOUACHE_PALETTES.length] ?? GOUACHE_PALETTES[0];
  if (!rawPal) return;

  const motif =
    GOUACHE_MODES[resolved.subModeIndex % GOUACHE_MODES.length] ?? 'stepping-trajectory';
  const darkScale = isDark ? 0.82 : 1;
  const tone = (c: Rgb): Rgb => (isDark ? scaleRgb(c, darkScale, -2) : c);

  const sky = tone(rawPal.sky);
  const skyLight = tone(rawPal.skyLight);
  const hillMain = tone(rawPal.hillMain);
  const hillHighlight = tone(rawPal.hillHighlight);
  const hillShadow = tone(rawPal.hillShadow);
  const valleyTop = tone(rawPal.valleyTop);
  const valleyBottom = tone(rawPal.valleyBottom);
  const foreground = tone(rawPal.foreground);
  const foregroundEdge = tone(rawPal.foregroundEdge);
  const foregroundGlow = tone(rawPal.foregroundGlow);
  const dotColor = tone(rawPal.dotColor);

  const rng = createPrng(resolved.hash ^ 0x5c3a88e1);
  const flip = rng() > 0.65;
  const mapX = (u: number) => (flip ? (1 - u) * w : u * w);

  const phaseA = rng() * Math.PI * 2;
  const phaseB = rng() * Math.PI * 2;
  const hillShift = (rng() - 0.5) * 0.08;

  const upperContourY = (u: number): number => {
    const t = flip ? 1 - u : u;
    const sweep = -0.18 + t * 0.68 + Math.sin(t * 2.5 + phaseA) * 0.055;
    return h * clamp(sweep + hillShift, -0.22, 0.82);
  };

  const valleyTopY = (u: number): number => {
    const t = flip ? 1 - u : u;
    const base = 1.06 - Math.pow(clamp(t, 0, 1), 1.15) * 0.82;
    const undulation = Math.sin(t * 4.2 + phaseB) * 0.045 + Math.cos(t * 2.1) * 0.025;
    return h * (base + undulation);
  };

  const foregroundRidgeY = (u: number): number => {
    const t = flip ? 1 - u : u;
    const rise = 1.32 - Math.pow(clamp((t - 0.34) / 0.68, 0, 1.25), 0.72) * 0.96;
    const curve = Math.sin(t * 3.1 + phaseA * 0.5) * 0.028;
    return h * (rise + curve);
  };

  const traceBelowCurve = (curveFn: (u: number) => number, steps = 40) => {
    ctx.beginPath();
    ctx.moveTo(-10, h + 10);
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      ctx.lineTo(u * w, curveFn(u));
    }
    ctx.lineTo(w + 10, h + 10);
    ctx.closePath();
  };

  // 1. Warm pale sky wash
  const skyGrad = ctx.createLinearGradient(mapX(0.3), 0, mapX(1), h * 0.5);
  skyGrad.addColorStop(0, rgbCss(skyLight));
  skyGrad.addColorStop(1, rgbCss(sky));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  paintGouacheBrushField(
    ctx,
    w,
    h,
    sky,
    skyLight,
    mixRgb(sky, hillHighlight, 0.25),
    100,
    flip ? -0.35 : 0.35,
    0.45,
    rng,
    0,
    0.6,
  );

  // 2. Sweeping celadon main hillside
  ctx.save();
  traceBelowCurve(upperContourY);
  const hillGrad = ctx.createLinearGradient(mapX(0.05), 0, mapX(0.75), h);
  hillGrad.addColorStop(0, rgbCss(hillHighlight));
  hillGrad.addColorStop(0.5, rgbCss(hillMain));
  hillGrad.addColorStop(1, rgbCss(hillShadow));
  ctx.fillStyle = hillGrad;
  ctx.fill();
  ctx.clip();

  paintGouacheBrushField(
    ctx,
    w,
    h,
    hillMain,
    hillHighlight,
    hillShadow,
    220,
    flip ? -1.12 : -2.02,
    0.48,
    rng,
    0,
    1,
  );
  ctx.restore();

  paintMottledBoundary(ctx, w, upperContourY, sky, hillHighlight, 48, h * 0.045, rng);

  // 3. Periwinkle valley ribbon
  ctx.save();
  traceBelowCurve(valleyTopY);
  const valleyGrad = ctx.createLinearGradient(mapX(0.35), h, mapX(0.95), h * 0.25);
  valleyGrad.addColorStop(0, rgbCss(valleyBottom));
  valleyGrad.addColorStop(0.55, rgbCss(mixRgb(valleyTop, valleyBottom, 0.5)));
  valleyGrad.addColorStop(1, rgbCss(valleyTop));
  ctx.fillStyle = valleyGrad;
  ctx.fill();
  ctx.clip();

  paintGouacheBrushField(
    ctx,
    w,
    h,
    valleyTop,
    valleyBottom,
    mixRgb(valleyTop, hillMain, 0.35),
    110,
    flip ? 0.65 : -0.65,
    0.55,
    rng,
    0.2,
    1,
  );
  ctx.restore();

  paintMottledBoundary(ctx, w, valleyTopY, hillMain, valleyTop, 54, h * 0.06, rng);

  // 4. Deep pine foreground hill
  ctx.save();
  traceBelowCurve(foregroundRidgeY);
  const fgGrad = ctx.createLinearGradient(mapX(0.58), h * 0.35, mapX(1), h);
  fgGrad.addColorStop(0, rgbCss(foregroundEdge));
  fgGrad.addColorStop(0.42, rgbCss(foreground));
  fgGrad.addColorStop(1, rgbCss(mixRgb(foreground, foregroundGlow, 0.32)));
  ctx.fillStyle = fgGrad;
  ctx.fill();
  ctx.clip();

  const cornerGlow = ctx.createRadialGradient(
    mapX(0.96),
    h * 0.96,
    0,
    mapX(0.92),
    h * 0.92,
    Math.min(w, h) * 0.42,
  );
  cornerGlow.addColorStop(0, rgbaCss(foregroundGlow, 0.55));
  cornerGlow.addColorStop(1, rgbaCss(foregroundGlow, 0));
  ctx.fillStyle = cornerGlow;
  ctx.fillRect(0, 0, w, h);

  paintGouacheBrushField(
    ctx,
    w,
    h,
    foreground,
    mixRgb(foreground, foregroundGlow, 0.45),
    foregroundEdge,
    120,
    flip ? 0.72 : -0.72,
    0.42,
    rng,
    0.3,
    1,
  );
  ctx.restore();

  paintMottledBoundary(ctx, w, foregroundRidgeY, foregroundEdge, valleyBottom, 34, h * 0.025, rng);

  // 5. Whisper-faint horizontal archival drafting hairlines
  ctx.save();
  ctx.strokeStyle = isDark ? 'rgba(244, 240, 228, 0.08)' : 'rgba(42, 54, 48, 0.09)';
  ctx.lineWidth = 1;
  for (const ry of [0.22, 0.56, 0.89]) {
    const yLine = Math.round(h * ry) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, yLine);
    ctx.lineTo(w, yLine);
    ctx.stroke();
  }
  ctx.restore();

  const trajY = (u: number): number => {
    const base = lerp(0.92, 0.21, Math.pow(u, 0.94));
    const wave = Math.sin(u * Math.PI * 2.2 + phaseB * 0.4) * 0.045;
    return h * clamp(base + wave, 0.14, 0.94);
  };

  if (motif === 'stepping-trajectory') {
    // Meandering swarm of watercolor scatter dots
    const dotCount = resolved.variant === 'banner' ? 140 : 112;
    ctx.save();
    for (let i = 0; i < dotCount; i += 1) {
      const u = Math.pow(rng(), 0.76);
      const x = mapX(u) + (rng() - 0.5) * w * 0.04;
      const spread = (0.03 + 0.065 * Math.sin(u * Math.PI)) * h;
      const y = trajY(u) + (rng() + rng() - 1) * spread;
      const r = 1.5 + rng() * 2.2;
      const alpha = 0.18 + rng() * 0.26;
      const dotTint = mixRgb(dotColor, tone(rawPal.tileColors[i % 4] ?? dotColor), rng() * 0.45);

      const dab = ctx.createRadialGradient(x, y, 0, x, y, r * 1.25);
      dab.addColorStop(0, rgbaCss(dotTint, alpha));
      dab.addColorStop(0.75, rgbaCss(dotTint, alpha * 0.65));
      dab.addColorStop(1, rgbaCss(dotTint, 0));
      ctx.fillStyle = dab;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 11–13 mottled translucent rounded stepping squares
    const tileCount = resolved.variant === 'banner' ? 13 : 11;
    const tileSize = Math.round(Math.min(w * 0.052, h * 0.095));

    for (let i = 0; i < tileCount; i += 1) {
      const u = 0.045 + (i / (tileCount - 1)) * 0.91;
      const jitterX = (rng() - 0.5) * tileSize * 0.35;
      const stepWave = (i % 2 === 0 ? -1 : 1) * tileSize * (0.28 + rng() * 0.26);
      const cx = mapX(u) + jitterX;
      const cy = clamp(trajY(u) + stepWave, tileSize * 0.75, h - tileSize * 0.75);
      const sx = cx - tileSize * 0.5;
      const sy = cy - tileSize * 0.5;

      const c1 = tone(rawPal.tileColors[i % 4] ?? hillShadow);
      const c2 = tone(rawPal.tileColors[(i + 2) % 4] ?? valleyTop);
      const c3 = mixRgb(c1, sky, 0.35);

      ctx.save();
      drawRoundedRectPath(ctx, sx, sy, tileSize, tileSize, Math.max(3, tileSize * 0.14));
      ctx.clip();

      ctx.fillStyle = rgbaCss(c1, 0.46 + rng() * 0.18);
      ctx.fillRect(sx, sy, tileSize, tileSize);

      for (let m = 0; m < 4; m += 1) {
        const mx = sx + rng() * tileSize;
        const my = sy + rng() * tileSize;
        const mr = tileSize * (0.45 + rng() * 0.45);
        const mColor = m % 2 === 0 ? c2 : c3;
        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
        grad.addColorStop(0, rgbaCss(mColor, 0.55));
        grad.addColorStop(1, rgbaCss(mColor, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(sx, sy, tileSize, tileSize);
      }

      ctx.restore();
    }
  } else {
    // Mode B: Soft curved topographic survey isolines + delicate elevation pin marks
    const lineCount = 11;
    const inkTone = isDark ? mixRgb(skyLight, [245, 240, 228], 0.5) : foregroundEdge;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < lineCount; i += 1) {
      const offsetRatio = (i - (lineCount - 1) * 0.5) * 0.055;
      const isMajor = i % 3 === 1;
      ctx.strokeStyle = rgbaCss(inkTone, isMajor ? 0.34 : 0.18);
      ctx.lineWidth = isMajor ? 1.35 : 0.85;
      ctx.beginPath();
      const steps = 44;
      for (let s = 0; s <= steps; s += 1) {
        const u = -0.03 + (1.06 * s) / steps;
        const x = mapX(u);
        const contourNoise =
          (fbm2D(u * 2.6 + i * 0.14, i * 0.38, resolved.hash ^ 0x9931) - 0.5) * h * 0.08;
        const y = trajY(clamp(u, 0, 1)) + offsetRatio * h + contourNoise;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 6 delicate survey elevation pin marks along the valleys
    for (let p = 0; p < 6; p += 1) {
      const u = 0.14 + (p / 5) * 0.72 + (rng() - 0.5) * 0.04;
      const px = mapX(u);
      const py = trajY(u) + (rng() - 0.5) * h * 0.14;
      const pinRgb = tone(rawPal.tileColors[p % 4] ?? foregroundEdge);

      ctx.fillStyle = rgbaCss(pinRgb, 0.24);
      ctx.beginPath();
      ctx.arc(px, py, 9.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = rgbaCss(inkTone, 0.48);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = rgbaCss(inkTone, 0.65);
      ctx.beginPath();
      ctx.arc(px, py, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x44a2, isDark ? 6.5 : 8.0, 1.8);
}

// ============================================================================
// Style 3: ICM Horizontal Motion-Blurred Landscape + 35mm Film Grain (Ref 3)
// ============================================================================

function renderIcmHorizon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = ICM_PALETTES[resolved.paletteIndex % ICM_PALETTES.length] ?? ICM_PALETTES[0];
  if (!pal) return;

  const rng = createPrng(resolved.hash ^ 0x6f23a9b7);

  const workW = resolved.variant === 'banner' ? 540 : 460;
  const workH = Math.max(160, Math.round((workW * h) / Math.max(1, w)));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = workW;
  workCanvas.height = workH;
  const wCtx = workCanvas.getContext('2d', { alpha: false });
  if (!wCtx) return;

  const expScale = isDark ? 0.84 : 1;
  const tone = (c: Rgb, boost = 1): Rgb => (isDark ? scaleRgb(c, expScale * boost, -1) : c);

  const skyTop = tone(pal.skyTop, 0.94);
  const skyMist = tone(pal.skyMist, 0.96);
  const midHaze = tone(pal.midHaze);
  const glowUpper = tone(pal.glowUpper, 0.96);
  const glowHorizon = tone(pal.glowHorizon, 1.02);
  const warmSeam = tone(pal.warmSeam, 1.02);
  const treeline = tone(pal.treeline, 1.05);
  const fieldMid = tone(pal.fieldMid, 1.02);
  const fieldLight = tone(pal.fieldLight, 1.02);
  const fieldDeep = tone(pal.fieldDeep, 1.04);

  const horizonY = workH * (0.55 + (rng() - 0.5) * 0.1);
  const mistBandY = workH * (0.24 + (rng() - 0.5) * 0.06);

  const skyGrad = wCtx.createLinearGradient(0, 0, 0, workH);
  skyGrad.addColorStop(0, rgbCss(skyTop));
  skyGrad.addColorStop(0.2, rgbCss(skyMist));
  skyGrad.addColorStop(0.28, rgbCss(midHaze));
  skyGrad.addColorStop(0.39, rgbCss(glowUpper));
  skyGrad.addColorStop(0.51, rgbCss(glowHorizon));
  skyGrad.addColorStop(0.58, rgbCss(warmSeam));
  skyGrad.addColorStop(0.61, rgbCss(treeline));
  skyGrad.addColorStop(0.7, rgbCss(fieldMid));
  skyGrad.addColorStop(0.84, rgbCss(fieldLight));
  skyGrad.addColorStop(1, rgbCss(fieldDeep));
  wCtx.fillStyle = skyGrad;
  wCtx.fillRect(0, 0, workW, workH);

  for (let i = 0; i < 16; i += 1) {
    const cx = rng() * workW;
    const cy = mistBandY + (rng() - 0.5) * workH * 0.24;
    const rx = workW * (0.14 + rng() * 0.24);
    const ry = workH * (0.025 + rng() * 0.06);
    const cloudCol = i % 3 === 0 ? midHaze : i % 3 === 1 ? glowUpper : skyTop;
    const grad = wCtx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, rgbaCss(cloudCol, 0.42 + rng() * 0.3));
    grad.addColorStop(1, rgbaCss(cloudCol, 0));
    wCtx.save();
    wCtx.translate(cx, cy);
    wCtx.scale(1, ry / rx);
    wCtx.fillStyle = grad;
    wCtx.beginPath();
    wCtx.arc(0, 0, rx, 0, Math.PI * 2);
    wCtx.fill();
    wCtx.restore();
  }

  const sunCenterX = workW * (0.26 + rng() * 0.48);
  for (let i = 0; i < 10; i += 1) {
    const cx = sunCenterX + (rng() - 0.5) * workW * 0.72;
    const cy = horizonY - workH * (0.04 + rng() * 0.14);
    const rx = workW * (0.16 + rng() * 0.28);
    const ry = workH * (0.04 + rng() * 0.08);
    const glowCol = i % 2 === 0 ? glowHorizon : glowUpper;
    const grad = wCtx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, rgbaCss(glowCol, 0.52 + rng() * 0.28));
    grad.addColorStop(1, rgbaCss(glowCol, 0));
    wCtx.save();
    wCtx.translate(cx, cy);
    wCtx.scale(1, ry / rx);
    wCtx.fillStyle = grad;
    wCtx.beginPath();
    wCtx.arc(0, 0, rx, 0, Math.PI * 2);
    wCtx.fill();
    wCtx.restore();
  }

  wCtx.fillStyle = rgbaCss(treeline, 0.92);
  wCtx.beginPath();
  wCtx.moveTo(-10, workH);
  const steps = 36;
  const treePhase = rng() * Math.PI * 2;
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    const x = u * workW;
    const canopy =
      Math.sin(u * 14 + treePhase) * workH * 0.018 +
      Math.cos(u * 29 + treePhase * 1.4) * workH * 0.01 +
      (rng() - 0.5) * workH * 0.022;
    wCtx.lineTo(x, horizonY + canopy);
  }
  wCtx.lineTo(workW + 10, workH);
  wCtx.closePath();
  wCtx.fill();

  for (let i = 0; i < 28; i += 1) {
    const cx = rng() * workW;
    const cy = horizonY + workH * (0.05 + rng() * 0.42);
    const rx = workW * (0.12 + rng() * 0.25);
    const ry = workH * (0.018 + rng() * 0.048);
    const patchCol = i % 3 === 0 ? fieldLight : i % 3 === 1 ? fieldMid : fieldDeep;
    const grad = wCtx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, rgbaCss(patchCol, 0.58 + rng() * 0.3));
    grad.addColorStop(1, rgbaCss(patchCol, 0));
    wCtx.save();
    wCtx.translate(cx, cy);
    wCtx.scale(1, ry / rx);
    wCtx.fillStyle = grad;
    wCtx.beginPath();
    wCtx.arc(0, 0, rx, 0, Math.PI * 2);
    wCtx.fill();
    wCtx.restore();
  }

  const radiusX = Math.round(36 + rng() * 18);
  const radiusY = Math.round(3 + rng() * 2.5);
  applyAnisotropicBlur(wCtx, workW, workH, radiusX, 3, radiusY, 2);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workCanvas, 0, 0, workW, workH, 0, 0, w, h);

  const halation = ctx.createRadialGradient(
    w * (sunCenterX / workW),
    h * (horizonY / workH - 0.04),
    0,
    w * (sunCenterX / workW),
    h * (horizonY / workH),
    Math.max(w, h) * 0.52,
  );
  halation.addColorStop(0, rgbaCss(glowUpper, isDark ? 0.14 : 0.2));
  halation.addColorStop(0.55, rgbaCss(glowHorizon, isDark ? 0.06 : 0.09));
  halation.addColorStop(1, rgbaCss(glowHorizon, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = halation;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  applyFilmGrain35mm(ctx, w, h, resolved.hash ^ 0x35c011, isDark ? 15.5 : 17.5, 0.22);

  workCanvas.width = 0;
  workCanvas.height = 0;
}

// ============================================================================
// Style 4: Optical Prism & Soft Bokeh Atmospheric Study
// ============================================================================

function renderOpticalPrism(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = PRISM_PALETTES[resolved.paletteIndex % PRISM_PALETTES.length] ?? PRISM_PALETTES[0];
  if (!pal) return;

  const rng = createPrng(resolved.hash ^ 0x9b4d12f3);

  const workW = resolved.variant === 'banner' ? 420 : 360;
  const workH = Math.max(120, Math.round((workW * h) / Math.max(1, w)));
  const workCanvas = document.createElement('canvas');
  workCanvas.width = workW;
  workCanvas.height = workH;
  const wCtx = workCanvas.getContext('2d', { alpha: false });
  if (!wCtx) return;

  const tone = (c: Rgb): Rgb => (isDark ? scaleRgb(c, 0.78, -2) : c);
  const skyTop = tone(pal.skyTop);
  const skyMid = tone(pal.skyMid);
  const skyBottom = tone(pal.skyBottom);
  const cloudA = tone(pal.cloudA);
  const cloudB = tone(pal.cloudB);
  const cloudC = tone(pal.cloudC);
  const bloom = tone(pal.bloom);
  const depth = tone(pal.depth);

  const baseGrad = wCtx.createLinearGradient(0, 0, workW, workH);
  baseGrad.addColorStop(0, rgbCss(skyTop));
  baseGrad.addColorStop(0.52, rgbCss(skyMid));
  baseGrad.addColorStop(1, rgbCss(skyBottom));
  wCtx.fillStyle = baseGrad;
  wCtx.fillRect(0, 0, workW, workH);

  const clouds: readonly Rgb[] = [cloudA, cloudB, cloudC, depth, cloudA, bloom];
  for (let i = 0; i < 7; i += 1) {
    const cx = workW * (0.08 + rng() * 0.84);
    const cy = workH * (0.08 + rng() * 0.84);
    const rx = workW * (0.28 + rng() * 0.34);
    const ry = workH * (0.3 + rng() * 0.34);
    const col = clouds[i % clouds.length] ?? cloudA;
    const grad = wCtx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, rgbaCss(col, 0.74));
    grad.addColorStop(0.55, rgbaCss(col, 0.32));
    grad.addColorStop(1, rgbaCss(col, 0));

    wCtx.save();
    wCtx.translate(cx, cy);
    wCtx.rotate((rng() - 0.5) * 0.9);
    wCtx.scale(1, ry / rx);
    wCtx.fillStyle = grad;
    wCtx.beginPath();
    wCtx.arc(0, 0, rx, 0, Math.PI * 2);
    wCtx.fill();
    wCtx.restore();
  }

  const lightSide = rng() > 0.5 ? 1 : -1;
  wCtx.save();
  wCtx.translate(workW * 0.5, workH * 0.5);
  wCtx.rotate(lightSide * (0.26 + rng() * 0.24));
  const prismGrad = wCtx.createLinearGradient(-workW * 0.35, 0, workW * 0.35, 0);
  prismGrad.addColorStop(0, rgbaCss(bloom, 0));
  prismGrad.addColorStop(0.45, rgbaCss(bloom, 0.56));
  prismGrad.addColorStop(0.65, rgbaCss(cloudA, 0.35));
  prismGrad.addColorStop(1, rgbaCss(bloom, 0));
  wCtx.fillStyle = prismGrad;
  wCtx.fillRect(-workW * 0.38, -workH, workW * 0.76, workH * 2);
  wCtx.restore();

  applyAnisotropicBlur(wCtx, workW, workH, 24, 3, 24, 3);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workCanvas, 0, 0, workW, workH, 0, 0, w, h);

  const bloomX = w * (lightSide > 0 ? 0.72 + rng() * 0.14 : 0.14 + rng() * 0.16);
  const bloomY = h * (0.16 + rng() * 0.22);
  const sunBloom = ctx.createRadialGradient(
    bloomX,
    bloomY,
    0,
    bloomX,
    bloomY,
    Math.max(w, h) * 0.62,
  );
  sunBloom.addColorStop(0, rgbaCss(bloom, isDark ? 0.36 : 0.52));
  sunBloom.addColorStop(0.42, rgbaCss(cloudA, isDark ? 0.14 : 0.2));
  sunBloom.addColorStop(1, rgbaCss(bloom, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = sunBloom;
  ctx.fillRect(0, 0, w, h);

  const bokehCount = resolved.variant === 'banner' ? 14 : 11;
  for (let i = 0; i < bokehCount; i += 1) {
    const bx = w * (0.08 + rng() * 0.84);
    const by = h * (0.12 + rng() * 0.76);
    const rHalo = 10 + rng() * 24;
    const alpha = 0.08 + rng() * 0.16;
    const bokeh = ctx.createRadialGradient(bx, by, 0, bx, by, rHalo);
    bokeh.addColorStop(0, rgbaCss([255, 251, 244], alpha * 1.45));
    bokeh.addColorStop(0.45, rgbaCss(bloom, alpha * 0.65));
    bokeh.addColorStop(1, rgbaCss(bloom, 0));
    ctx.fillStyle = bokeh;
    ctx.beginPath();
    ctx.arc(bx, by, rHalo, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.25,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78,
  );
  vig.addColorStop(0, rgbaCss(depth, 0));
  vig.addColorStop(1, rgbaCss(depth, isDark ? 0.36 : 0.24));
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  applyFilmGrain35mm(ctx, w, h, resolved.hash ^ 0x88b10c, isDark ? 11.5 : 13, 0.18);

  workCanvas.width = 0;
  workCanvas.height = 0;
}

// ============================================================================
// Style 5: Sumi-e / Shuimo Wet Ink Wash & Gold-Leaf Mist on Xuan Paper
// ============================================================================

function renderSumiInkWash(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = SUMI_PALETTES[resolved.paletteIndex % SUMI_PALETTES.length] ?? SUMI_PALETTES[0];
  if (!pal) return;

  const rng = createPrng(resolved.hash ^ 0x2f81b603);
  const paper = isDark ? pal.paperDark : pal.paperLight;
  const paperLighter = scaleRgb(paper, isDark ? 1.14 : 1.03, 2);
  const paperDeeper = scaleRgb(paper, isDark ? 0.86 : 0.94, -1);

  // Intermediate buffer for silky wet-on-wet sumi ink diffusion
  const workW = resolved.variant === 'banner' ? 500 : 420;
  const workH = Math.max(150, Math.round((workW * h) / Math.max(1, w)));
  const workCanvas = document.createElement('canvas');
  workCanvas.width = workW;
  workCanvas.height = workH;
  const wCtx = workCanvas.getContext('2d', { alpha: false });
  if (!wCtx) return;

  // 1. Warm Xuan / washi rice-paper gradient ground
  const paperGrad = wCtx.createLinearGradient(0, 0, workW * 0.2, workH);
  paperGrad.addColorStop(0, rgbCss(paperLighter));
  paperGrad.addColorStop(0.55, rgbCss(paper));
  paperGrad.addColorStop(1, rgbCss(paperDeeper));
  wCtx.fillStyle = paperGrad;
  wCtx.fillRect(0, 0, workW, workH);

  // Optional vermilion sun glow partially veiled in upper mist
  if (pal.accentMode === 'vermilion-sun') {
    const sunX = workW * (0.24 + rng() * 0.52);
    const sunY = workH * (0.26 + rng() * 0.16);
    const sunR = Math.min(workW, workH) * (0.14 + rng() * 0.06);
    const sunGlow = wCtx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 2.2);
    sunGlow.addColorStop(0, rgbaCss(pal.accent, isDark ? 0.65 : 0.58));
    sunGlow.addColorStop(0.4, rgbaCss(pal.accent, isDark ? 0.34 : 0.26));
    sunGlow.addColorStop(1, rgbaCss(pal.accent, 0));
    wCtx.fillStyle = sunGlow;
    wCtx.beginPath();
    wCtx.arc(sunX, sunY, sunR * 2.2, 0, Math.PI * 2);
    wCtx.fill();
  }

  const inkFar = isDark ? pal.darkPeakMid : pal.inkLight;
  const inkMid = isDark ? pal.darkPeakHigh : pal.inkMid;
  const inkNear = isDark ? scaleRgb(pal.paperDark, 0.58) : pal.inkDeep;
  const mistVeil = isDark ? scaleRgb(pal.paperDark, 1.32) : paperLighter;

  const paintPeakRange = (
    target: CanvasRenderingContext2D,
    tw: number,
    th: number,
    baseY: number,
    amp: number,
    seedOff: number,
    crestRgb: Rgb,
    baseRgb: Rgb,
    alpha: number,
  ) => {
    const steps = 48;
    const ptsY = new Float32Array(steps + 1);
    const phase = rng() * Math.PI * 2;
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const ridge =
        fbm2D(u * 3.4 + seedOff, seedOff * 0.7, resolved.hash ^ 0x5521) * amp +
        Math.sin(u * Math.PI * (1.2 + rng() * 0.2) + phase) * amp * 0.35;
      ptsY[i] = th * baseY - ridge * th;
    }

    target.save();
    target.beginPath();
    target.moveTo(-8, th + 8);
    for (let i = 0; i <= steps; i += 1) {
      target.lineTo((i / steps) * tw, ptsY[i] ?? th * baseY);
    }
    target.lineTo(tw + 8, th + 8);
    target.closePath();

    const mGrad = target.createLinearGradient(0, th * (baseY - amp), 0, th * (baseY + 0.38));
    mGrad.addColorStop(0, rgbaCss(crestRgb, alpha));
    mGrad.addColorStop(0.52, rgbaCss(baseRgb, alpha * 0.72));
    mGrad.addColorStop(1, rgbaCss(mistVeil, alpha * 0.14));
    target.fillStyle = mGrad;
    target.fill();

    // Subtle darker wet-edge pigment pooling along ridge crest
    target.strokeStyle = rgbaCss(crestRgb, alpha * 0.55);
    target.lineWidth = Math.max(1.5, th * 0.012);
    target.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const x = (i / steps) * tw;
      const y = ptsY[i] ?? th * baseY;
      if (i === 0) target.moveTo(x, y);
      else target.lineTo(x, y);
    }
    target.stroke();
    target.restore();
  };

  // 2. Distant misty mountain ranges + valley fog clouds (feathered via separable blur)
  paintPeakRange(wCtx, workW, workH, 0.54, 0.28, 1.4, inkFar, inkFar, isDark ? 0.52 : 0.42);

  // Horizontal calligraphic valley mist belt
  const fog1 = wCtx.createRadialGradient(
    workW * (0.45 + (rng() - 0.5) * 0.3),
    workH * 0.56,
    0,
    workW * 0.5,
    workH * 0.58,
    workW * 0.58,
  );
  fog1.addColorStop(0, rgbaCss(mistVeil, isDark ? 0.46 : 0.78));
  fog1.addColorStop(1, rgbaCss(mistVeil, 0));
  wCtx.fillStyle = fog1;
  wCtx.fillRect(0, 0, workW, workH);

  paintPeakRange(wCtx, workW, workH, 0.72, 0.3, 4.7, inkMid, inkFar, isDark ? 0.64 : 0.68);

  // Wet-on-wet ink diffusion into rice paper
  applyAnisotropicBlur(wCtx, workW, workH, 6, 2, 5, 2);

  // Second drifting mist veil separating midground & near foreground slope
  const fog2 = wCtx.createLinearGradient(0, workH * 0.52, 0, workH * 0.82);
  fog2.addColorStop(0, rgbaCss(mistVeil, 0));
  fog2.addColorStop(0.5, rgbaCss(mistVeil, isDark ? 0.35 : 0.56));
  fog2.addColorStop(1, rgbaCss(mistVeil, 0));
  wCtx.fillStyle = fog2;
  wCtx.fillRect(0, workH * 0.48, workW, workH * 0.38);

  // 3. Upscale diffused wet ink washes onto full canvas
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workCanvas, 0, 0, workW, workH, 0, 0, w, h);

  // 4. Crisper near-foreground ink ridge + calligraphic dry-brush sweep
  paintPeakRange(ctx, w, h, 0.9, 0.22, 8.9, inkNear, inkMid, isDark ? 0.82 : 0.76);

  // 5. Long organic translucent Xuan / washi rice-paper fibers
  ctx.save();
  ctx.lineCap = 'round';
  const fiberRgb = isDark ? ([210, 204, 192] as Rgb) : ([168, 158, 140] as Rgb);
  for (let f = 0; f < 64; f += 1) {
    const fx = rng() * w;
    const fy = rng() * h;
    const len = 10 + rng() * 34;
    const ang = rng() * Math.PI * 2;
    const ctrlAng = ang + (rng() - 0.5) * 0.85;
    ctx.strokeStyle = rgbaCss(fiberRgb, 0.06 + rng() * 0.08);
    ctx.lineWidth = 0.6 + rng() * 0.7;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(
      fx + Math.cos(ctrlAng) * len * 0.55,
      fy + Math.sin(ctrlAng) * len * 0.55,
      fx + Math.cos(ang) * len,
      fy + Math.sin(ang) * len,
    );
    ctx.stroke();
  }
  ctx.restore();

  // 6. Torn gold-leaf (kinpaku) flecks OR subtle vermilion mist glow & seal accent
  if (pal.accentMode === 'kinpaku-gold') {
    const goldLight = mixRgb(pal.accent, [252, 240, 198], 0.48);
    const goldDeep = scaleRgb(pal.accent, 0.76, 6);
    const fleckCount = resolved.variant === 'banner' ? 56 : 44;

    ctx.save();
    for (let i = 0; i < fleckCount; i += 1) {
      const u = rng();
      const fx = u * w;
      const driftBandY = h * (0.28 + 0.34 * Math.sin(u * Math.PI * 1.4 + 0.6));
      const fy = clamp(driftBandY + (rng() + rng() - 1) * h * 0.3, 6, h - 6);
      const size = 2.2 + Math.pow(rng(), 2.2) * 9.5;
      const sides = 4 + Math.floor(rng() * 3);

      const gGrad = ctx.createLinearGradient(fx - size, fy - size, fx + size, fy + size);
      gGrad.addColorStop(0, rgbaCss(goldLight, 0.62 + rng() * 0.3));
      gGrad.addColorStop(1, rgbaCss(goldDeep, 0.52 + rng() * 0.3));
      ctx.fillStyle = gGrad;

      ctx.beginPath();
      for (let s = 0; s < sides; s += 1) {
        const a = (s / sides) * Math.PI * 2 + rng() * 0.55;
        const rad = size * (0.55 + rng() * 0.55);
        const vx = fx + Math.cos(a) * rad;
        const vy = fy + Math.sin(a) * rad;
        if (s === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Soft luminous mineral vermilion mist shimmer
    const glow = ctx.createRadialGradient(
      w * 0.68,
      h * 0.36,
      0,
      w * 0.68,
      h * 0.36,
      Math.min(w, h) * 0.38,
    );
    glow.addColorStop(0, rgbaCss(pal.accent, isDark ? 0.18 : 0.16));
    glow.addColorStop(1, rgbaCss(pal.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x41ce, isDark ? 6.5 : 8.5, 2.0);

  workCanvas.width = 0;
  workCanvas.height = 0;
}

// ============================================================================
// Style 6: Cyanotype Botanical & Harmonic Sun-Printed Blueprint Photogram
// ============================================================================

function drawRecursiveBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
  depth: number,
  width: number,
  rng: () => number,
): void {
  if (depth <= 0 || length < 4) return;
  const ex = x + Math.cos(angle) * length;
  const ey = y + Math.sin(angle) * length;
  const mx = (x + ex) * 0.5 - Math.sin(angle) * length * (rng() - 0.5) * 0.18;
  const my = (y + ey) * 0.5 + Math.cos(angle) * length * (rng() - 0.5) * 0.18;

  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx, my, ex, ey);
  ctx.stroke();

  // Delicate translucent botanical leaf blades along upper branches
  if (depth <= 3) {
    for (const side of [-1, 1]) {
      const leafAng = angle + side * (0.48 + rng() * 0.25);
      const leafLen = length * (0.42 + rng() * 0.25);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(leafAng);
      ctx.beginPath();
      ctx.ellipse(leafLen * 0.5, 0, leafLen * 0.55, Math.max(1.6, width * 1.4), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const spread = 0.34 + rng() * 0.24;
  drawRecursiveBranch(
    ctx,
    ex,
    ey,
    length * (0.72 + rng() * 0.08),
    angle - spread,
    depth - 1,
    width * 0.72,
    rng,
  );
  drawRecursiveBranch(
    ctx,
    ex,
    ey,
    length * (0.72 + rng() * 0.08),
    angle + spread,
    depth - 1,
    width * 0.72,
    rng,
  );
  if (depth >= 4 && rng() > 0.35) {
    drawRecursiveBranch(
      ctx,
      mx,
      my,
      length * 0.58,
      angle + (rng() > 0.5 ? 0.65 : -0.65),
      depth - 2,
      width * 0.65,
      rng,
    );
  }
}

function renderCyanotypeBotanical(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal =
    CYANOTYPE_PALETTES[resolved.paletteIndex % CYANOTYPE_PALETTES.length] ?? CYANOTYPE_PALETTES[0];
  if (!pal) return;

  const motif = CYANOTYPE_MODES[resolved.subModeIndex % CYANOTYPE_MODES.length] ?? 'flow-fronds';
  const rng = createPrng(resolved.hash ^ 0x4b120e77);
  const darkMul = isDark ? 0.86 : 1;

  const washBase = scaleRgb(pal.washBase, darkMul);
  const washDeep = scaleRgb(pal.washDeep, darkMul);
  const washMid = scaleRgb(pal.washMid, darkMul);
  const cream = isDark ? scaleRgb(pal.exposureCream, 0.92) : pal.exposureCream;

  // 1. Hand-coated ferric-salt cyanotype wash with mottled darkroom exposure
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, rgbCss(washMid));
  grad.addColorStop(0.45, rgbCss(washBase));
  grad.addColorStop(1, rgbCss(washDeep));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Uneven hand-brushed ferric emulsion clouds
  for (let i = 0; i < 9; i += 1) {
    const cx = rng() * w;
    const cy = rng() * h;
    const rad = Math.max(w, h) * (0.28 + rng() * 0.38);
    const col = i % 2 === 0 ? washDeep : washMid;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, rgbaCss(col, 0.38));
    g.addColorStop(1, rgbaCss(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Render sun-exposed photogram silhouette onto an offscreen mask canvas
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) return;

  mCtx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  mCtx.fillStyle = 'rgba(255, 255, 255, 0.56)';
  mCtx.lineCap = 'round';
  mCtx.lineJoin = 'round';

  if (motif === 'flow-fronds') {
    const frondCount = resolved.variant === 'banner' ? 11 : 8;
    const fieldSeed = resolved.hash ^ 0x33a1;
    for (let f = 0; f < frondCount; f += 1) {
      let x = w * (0.06 + (f / Math.max(1, frondCount - 1)) * 0.88) + (rng() - 0.5) * w * 0.08;
      let y = h * (0.96 - rng() * 0.14);
      const segs = 34;
      const stepLen = (h * 0.95) / segs;

      mCtx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      mCtx.lineWidth = 1.6 + rng() * 1.1;
      mCtx.beginPath();
      mCtx.moveTo(x, y);

      for (let s = 0; s < segs; s += 1) {
        const n = fbm2D((x / w) * 2.4, (y / h) * 2.4, fieldSeed);
        const angle = -Math.PI * 0.5 + (n - 0.5) * 1.35;
        const nx = x + Math.cos(angle) * stepLen;
        const ny = y + Math.sin(angle) * stepLen;
        mCtx.lineTo(nx, ny);

        // Paired translucent pressed botanical blades along stem
        if (s > 3 && s < segs - 2) {
          const progress = s / segs;
          const taper = Math.sin(progress * Math.PI);
          const leafLen = (12 + taper * 32) * (0.7 + rng() * 0.45);
          const leafW = 3.2 + taper * 5.2;
          mCtx.fillStyle = `rgba(255, 255, 255, ${(0.24 + taper * 0.34).toFixed(3)})`;
          for (const side of [-1, 1]) {
            const la = angle + side * (0.62 + (rng() - 0.5) * 0.25);
            mCtx.save();
            mCtx.translate(nx, ny);
            mCtx.rotate(la);
            mCtx.beginPath();
            mCtx.ellipse(leafLen * 0.5, 0, leafLen * 0.5, leafW * 0.5, 0, 0, Math.PI * 2);
            mCtx.fill();
            mCtx.restore();
          }
        }
        x = nx;
        y = ny;
      }
      mCtx.stroke();
    }
  } else if (motif === 'harmonic-interference') {
    const cx = w * (0.36 + rng() * 0.28);
    const cy = h * (0.36 + rng() * 0.28);
    const maxR = Math.min(w, h) * 0.48;
    const freqA = 3 + Math.floor(rng() * 4);
    const freqB = 5 + Math.floor(rng() * 5);
    const phase = rng() * Math.PI * 2;

    // Layered Fourier harmonic standing-wave rings
    for (let ring = 0; ring < 18; ring += 1) {
      const t = (ring + 1) / 18;
      const baseR = maxR * (0.12 + t * 0.98);
      const amp = maxR * (0.025 + 0.045 * Math.sin(t * Math.PI));
      const alpha = 0.22 + 0.55 * Math.sin(t * Math.PI);

      mCtx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      mCtx.lineWidth = ring % 4 === 0 ? 1.8 : 0.95;
      mCtx.beginPath();
      const steps = 140;
      for (let s = 0; s <= steps; s += 1) {
        const theta = (s / steps) * Math.PI * 2;
        const mod =
          Math.sin(theta * freqA + phase + ring * 0.25) * amp +
          Math.cos(theta * freqB - phase * 0.7) * amp * 0.45;
        const rad = baseR + mod;
        const px = cx + Math.cos(theta) * rad * 1.18;
        const py = cy + Math.sin(theta) * rad * 0.96;
        if (s === 0) mCtx.moveTo(px, py);
        else mCtx.lineTo(px, py);
      }
      mCtx.closePath();
      mCtx.stroke();
    }

    // Secondary offset interference center for rich moiré bloom
    const cx2 = w - cx * 0.82;
    const cy2 = h - cy * 0.78;
    for (let ring = 0; ring < 10; ring += 1) {
      const r = maxR * (0.14 + (ring / 10) * 0.72);
      mCtx.strokeStyle = `rgba(255, 255, 255, ${(0.18 + (1 - ring / 10) * 0.34).toFixed(3)})`;
      mCtx.lineWidth = 0.9;
      mCtx.beginPath();
      mCtx.arc(cx2, cy2, r, 0, Math.PI * 2);
      mCtx.stroke();
    }
  } else {
    // Recursive botanical branching silhouettes (2–3 pressed sprigs)
    const sprigCount = resolved.variant === 'banner' ? 4 : 3;
    for (let s = 0; s < sprigCount; s += 1) {
      const sx = w * (0.18 + (s / Math.max(1, sprigCount - 1)) * 0.64) + (rng() - 0.5) * w * 0.08;
      const sy = h * 1.02;
      const initLen = h * (0.23 + rng() * 0.07);
      const initAng = -Math.PI * 0.5 + (rng() - 0.5) * 0.38;
      mCtx.strokeStyle = 'rgba(255, 255, 255, 0.84)';
      mCtx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      drawRecursiveBranch(mCtx, sx, sy, initLen, initAng, 5, 3.2, rng);
    }
  }

  // 3. Soft cyanotype chemical haloing + crisp sun-exposed cream photogram composite
  const maskImage = mCtx.getImageData(0, 0, w, h);
  const haloAlpha = blurAlphaBuffer(maskImage.data, w, h, 7, 2);

  const destImage = ctx.getImageData(0, 0, w, h);
  const dst = destImage.data;
  const src = maskImage.data;

  for (let i = 0; i < w * h; i += 1) {
    const p = i * 4;
    const halo = (haloAlpha[i] ?? 0) / 255;
    const crisp = (src[p + 3] ?? 0) / 255;
    if (halo < 0.004 && crisp < 0.004) continue;

    let r = dst[p] ?? 0;
    let g = dst[p + 1] ?? 0;
    let b = dst[p + 2] ?? 0;

    // Soft chemical diffusion halo in bright cyan/platinum midtone
    const hMix = clamp(halo * 0.72, 0, 1);
    r = lerp(r, pal.haloTint[0], hMix);
    g = lerp(g, pal.haloTint[1], hMix);
    b = lerp(b, pal.haloTint[2], hMix);

    // Crisp sun-blocked ivory photogram print
    const cMix = clamp(crisp * 0.92, 0, 1);
    dst[p] = clampByte(lerp(r, cream[0], cMix));
    dst[p + 1] = clampByte(lerp(g, cream[1], cMix));
    dst[p + 2] = clampByte(lerp(b, cream[2], cMix));
    dst[p + 3] = 255;
  }

  ctx.putImageData(destImage, 0, 0);

  // Subtle darkroom edge exposure vignette + tactile cotton-rag paper grain
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.25,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78,
  );
  vig.addColorStop(0, rgbaCss(washDeep, 0));
  vig.addColorStop(1, rgbaCss(washDeep, 0.42));
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x29c7, 9.0, 2.2);

  maskCanvas.width = 0;
  maskCanvas.height = 0;
}

// ============================================================================
// Style 7: Linocut Topography (Carved Relief Woodblock / Mokuhanga Print)
// ============================================================================

function renderLinocutTopography(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal =
    LINOCUT_PALETTES[resolved.paletteIndex % LINOCUT_PALETTES.length] ?? LINOCUT_PALETTES[0];
  if (!pal) return;

  const rng = createPrng(resolved.hash ^ 0x7c45e19a);
  const stock = isDark ? pal.stockDark : pal.stockLight;
  const strata = isDark ? pal.strataDark : pal.strataLight;

  const elevSeed = resolved.hash ^ 0x18e4d;
  const ox = rng() * 9;
  const oy = rng() * 9;
  const tiltX = (rng() - 0.5) * 0.42;
  const tiltY = 0.28 + rng() * 0.24;

  const evalElevation = (nx: number, ny: number): number => {
    const n1 = fbm2D(nx * 2.5 + ox, ny * 2.2 + oy, elevSeed);
    const wave = 0.14 * Math.sin(nx * 4.2 + ny * 2.4 + ox);
    return clamp(n1 * 0.76 + ny * tiltY + nx * tiltX + wave, 0, 1);
  };

  // 1. Matte archival paper stock base
  ctx.fillStyle = rgbCss(stock);
  ctx.fillRect(0, 0, w, h);

  // 2. Render quantized mineral-ink topographic strata with subtle hand-inked brayer texture
  const mapW = Math.round(w * 0.5);
  const mapH = Math.round(h * 0.5);
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = mapW;
  mapCanvas.height = mapH;
  const mCtx = mapCanvas.getContext('2d', { alpha: false });
  if (!mCtx) return;

  const mImg = mCtx.createImageData(mapW, mapH);
  const mData = mImg.data;
  const brayerRand = createPrng(resolved.hash ^ 0x62a9);

  for (let y = 0; y < mapH; y += 1) {
    const ny = y / Math.max(1, mapH - 1);
    for (let x = 0; x < mapW; x += 1) {
      const nx = x / Math.max(1, mapW - 1);
      const e = evalElevation(nx, ny);
      // 5 elevation bands: -1 exposes raw archival stock, 0..3 are mineral relief inks
      const band = e < 0.28 ? -1 : e < 0.45 ? 0 : e < 0.62 ? 1 : e < 0.78 ? 2 : 3;
      const col = band === -1 ? stock : strata[band];

      // Subtle dry-ink brayer stipple variation
      const brayerNoise = (brayerRand() + brayerRand() - 1) * (band === -1 ? 5 : 10);
      const idx = (y * mapW + x) * 4;
      mData[idx] = clampByte(col[0] + brayerNoise);
      mData[idx + 1] = clampByte(col[1] + brayerNoise);
      mData[idx + 2] = clampByte(col[2] + brayerNoise);
      mData[idx + 3] = 255;
    }
  }
  mCtx.putImageData(mImg, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(mapCanvas, 0, 0, mapW, mapH, 0, 0, w, h);

  // 3. Hundreds of carved thick-and-thin parallel linocut gouge strokes following terrain contours
  const strokeCount = resolved.variant === 'banner' ? 420 : 360;
  const eps = 0.008;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < strokeCount; i += 1) {
    let nx = rng();
    let ny = rng();
    const e0 = evalElevation(nx, ny);
    const band = e0 < 0.28 ? -1 : e0 < 0.45 ? 0 : e0 < 0.62 ? 1 : e0 < 0.78 ? 2 : 3;

    // On inked bands, carve luminous negative-space stock lines; on bare stock, cut subtle ink lines
    const isCarvedWhite = band !== -1 ? rng() < 0.76 : rng() < 0.2;
    const strokeRgb = isCarvedWhite
      ? stock
      : band === -1
        ? strata[0]
        : scaleRgb(strata[band], isDark ? 1.28 : 0.68);
    const strokeAlpha = isCarvedWhite ? 0.72 + rng() * 0.24 : 0.42 + rng() * 0.3;

    const segs = 9 + Math.floor(rng() * 8);
    const step = 0.011 + rng() * 0.006;
    const maxW = 1.3 + rng() * 2.4;
    const dir = rng() > 0.5 ? 1 : -1;

    const ptsX: number[] = [nx * w];
    const ptsY: number[] = [ny * h];

    for (let s = 0; s < segs; s += 1) {
      const gx =
        evalElevation(clamp(nx + eps, 0, 1), ny) - evalElevation(clamp(nx - eps, 0, 1), ny);
      const gy =
        evalElevation(nx, clamp(ny + eps, 0, 1)) - evalElevation(nx, clamp(ny - eps, 0, 1));
      const len = Math.hypot(gx, gy) || 0.0001;
      // Tangent perpendicular to elevation gradient -> hugs contour isoline
      const tx = (-gy / len) * dir;
      const ty = (gx / len) * dir;

      nx += tx * step;
      ny += ty * step * (w / Math.max(1, h));
      if (nx < -0.02 || nx > 1.02 || ny < -0.02 || ny > 1.02) break;
      ptsX.push(nx * w);
      ptsY.push(ny * h);
    }

    if (ptsX.length < 3) continue;

    // Draw chisel-tapered gouge segments (pinched ends, bold carved belly)
    ctx.strokeStyle = rgbaCss(strokeRgb, strokeAlpha);
    for (let s = 0; s < ptsX.length - 1; s += 1) {
      const progress = (s + 0.5) / (ptsX.length - 1);
      const chiselProfile = Math.sin(progress * Math.PI);
      ctx.lineWidth = Math.max(0.55, maxW * chiselProfile);
      ctx.beginPath();
      ctx.moveTo(ptsX[s] ?? 0, ptsY[s] ?? 0);
      ctx.lineTo(ptsX[s + 1] ?? 0, ptsY[s + 1] ?? 0);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 4. Matte archival print tooth & ink-brayer grain
  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x50e1, isDark ? 7.5 : 9.0, 1.9);

  mapCanvas.width = 0;
  mapCanvas.height = 0;
}

// ============================================================================
// Style 8: Glass Caustics (Fluted / Reeded Architectural Glass Refraction)
// ============================================================================

function renderGlassCaustics(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal =
    GLASS_CAUSTICS_PALETTES[resolved.paletteIndex % GLASS_CAUSTICS_PALETTES.length] ??
    GLASS_CAUSTICS_PALETTES[0];
  if (!pal) return;

  const rng = createPrng(resolved.hash ^ 0x8d31f40b);
  const darkMul = isDark ? 0.8 : 1;
  const tone = (c: Rgb): Rgb => (isDark ? scaleRgb(c, darkMul, -1) : c);

  const deep = tone(pal.deep);
  const midCool = tone(pal.midCool);
  const warmMain = tone(pal.warmMain);
  const warmAccent = tone(pal.warmAccent);
  const highlight = tone(pal.highlight);

  // 1. Paint lush, high-contrast studio light scene behind the fluted architectural glass
  const workW = resolved.variant === 'banner' ? 480 : 420;
  const workH = Math.max(150, Math.round((workW * h) / Math.max(1, w)));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = workW;
  srcCanvas.height = workH;
  const sCtx = srcCanvas.getContext('2d', { alpha: false });
  if (!sCtx) return;

  const bgGrad = sCtx.createLinearGradient(0, 0, workW, workH);
  bgGrad.addColorStop(0, rgbCss(deep));
  bgGrad.addColorStop(0.5, rgbCss(midCool));
  bgGrad.addColorStop(1, rgbCss(deep));
  sCtx.fillStyle = bgGrad;
  sCtx.fillRect(0, 0, workW, workH);

  // Bold ambient light orbs & diagonal warm shafts that refract dramatically through glass flutes
  const orbs: readonly { cx: number; cy: number; r: number; col: Rgb; alpha: number }[] = [
    { cx: 0.28 + rng() * 0.16, cy: 0.34 + rng() * 0.2, r: 0.42, col: warmMain, alpha: 0.92 },
    { cx: 0.66 + rng() * 0.16, cy: 0.52 + rng() * 0.2, r: 0.46, col: warmAccent, alpha: 0.88 },
    { cx: 0.5 + (rng() - 0.5) * 0.2, cy: 0.24 + rng() * 0.2, r: 0.32, col: highlight, alpha: 0.82 },
    { cx: 0.16 + rng() * 0.14, cy: 0.78, r: 0.36, col: midCool, alpha: 0.85 },
    { cx: 0.84, cy: 0.18, r: 0.34, col: deep, alpha: 0.78 },
  ];

  for (const orb of orbs) {
    const cx = orb.cx * workW;
    const cy = orb.cy * workH;
    const r = orb.r * Math.max(workW, workH);
    const g = sCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, rgbaCss(orb.col, orb.alpha));
    g.addColorStop(0.55, rgbaCss(orb.col, orb.alpha * 0.42));
    g.addColorStop(1, rgbaCss(orb.col, 0));
    sCtx.fillStyle = g;
    sCtx.fillRect(0, 0, workW, workH);
  }

  // Smooth the scene behind the glass before cylindrical lens refraction
  applyAnisotropicBlur(sCtx, workW, workH, 16, 2, 16, 2);

  // 2. True per-strip cylindrical fluted glass pixel-displacement + chromatic dispersion
  const srcData = sCtx.getImageData(0, 0, workW, workH).data;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = workW;
  outCanvas.height = workH;
  const oCtx = outCanvas.getContext('2d', { alpha: false });
  if (!oCtx) return;

  const outImg = oCtx.createImageData(workW, workH);
  const outData = outImg.data;

  const fluteCount = resolved.variant === 'banner' ? 28 : 19 + Math.floor(rng() * 8);
  const flutePeriod = workW / fluteCount;
  // Vertical flutes with occasional subtle architectural ±6deg tilt
  const tiltRad = rng() > 0.45 ? (rng() - 0.5) * 0.18 : 0;
  const cosA = Math.cos(tiltRad);
  const sinA = Math.sin(tiltRad);
  const refractAmp = flutePeriod * (0.78 + rng() * 0.32);
  const dispScale = 0.085; // Chromatic dispersion between R, G, B channels

  const sampleChannel = (sx: number, sy: number, channel: number): number => {
    const x0 = clamp(Math.floor(sx), 0, workW - 1);
    const x1 = x0 + 1 < workW ? x0 + 1 : workW - 1;
    const y0 = clamp(Math.floor(sy), 0, workH - 1);
    const fx = sx - x0;
    const i0 = (y0 * workW + x0) * 4 + channel;
    const i1 = (y0 * workW + x1) * 4 + channel;
    return lerp(srcData[i0] ?? 0, srcData[i1] ?? 0, fx);
  };

  for (let y = 0; y < workH; y += 1) {
    const rowOff = y * workW * 4;
    for (let x = 0; x < workW; x += 1) {
      const u = x * cosA + y * sinA;
      const wrapped = ((u % flutePeriod) + flutePeriod) % flutePeriod;
      const s = (wrapped / flutePeriod) * 2 - 1; // [-1, 1] across cylindrical glass rib

      // Cylindrical lens refraction bend (strongest near flute shoulders)
      const lensBend = Math.sin(s * Math.PI) * 0.85 + s * 0.25;
      const baseDisp = lensBend * refractAmp;
      const verticalWarp = Math.cos(s * Math.PI * 0.5) * 4.5;

      const sxR = x + baseDisp * (1 - dispScale) * cosA;
      const sxG = x + baseDisp * cosA;
      const sxB = x + baseDisp * (1 + dispScale) * cosA;
      const sy = y + verticalWarp;

      let r = sampleChannel(sxR, sy, 0);
      let g = sampleChannel(sxG, sy, 1);
      let b = sampleChannel(sxB, sy, 2);

      // Subtle vertical specular glass sheen on one rib shoulder + soft groove shadow
      const sheenPeak = Math.max(0, 1 - Math.abs(s - 0.34) * 3.1);
      const spec = sheenPeak * sheenPeak * (isDark ? 26 : 36);
      const groove = smoothstep(0.8, 1.0, Math.abs(s)) * (isDark ? 0.22 : 0.16);

      r = r * (1 - groove) + spec * 1.02;
      g = g * (1 - groove) + spec;
      b = b * (1 - groove) + spec * 0.96;

      const outIdx = rowOff + x * 4;
      outData[outIdx] = clampByte(r);
      outData[outIdx + 1] = clampByte(g);
      outData[outIdx + 2] = clampByte(b);
      outData[outIdx + 3] = 255;
    }
  }

  oCtx.putImageData(outImg, 0, 0);

  // 3. Upscale refracted glass field smoothly & add sandblasted frosted-glass micro-grain
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(outCanvas, 0, 0, workW, workH, 0, 0, w, h);

  applyFilmGrain35mm(ctx, w, h, resolved.hash ^ 0xca0571, isDark ? 8.5 : 10, 0.1);

  srcCanvas.width = 0;
  srcCanvas.height = 0;
  outCanvas.width = 0;
  outCanvas.height = 0;
}

// ============================================================================
// Public API: Zero-FOUC SSR Fallback, LRU-Cached Canvas Painter & Batch Init
// ============================================================================

/**
 * Pure, SSR-safe inline CSS background string matching the exact artwork's
 * palette and tonal mood for instant zero-FOUC first paint before canvas mount.
 */
export function getEditorialCoverFallbackStyle(seed: EditorialCoverSeed): string {
  const resolved = resolveSeed(seed);
  const isDark = seed.isDark ?? false;

  switch (resolved.style) {
    case 'risograph-overprint': {
      const p =
        RISOGRAPH_PALETTES[resolved.paletteIndex % RISOGRAPH_PALETTES.length] ??
        RISOGRAPH_PALETTES[0];
      if (!p) return '#e8e7e2';
      const paper = isDark ? p.paperDark : p.paperLight;
      return `radial-gradient(ellipse 68% 68% at 38% 42%, ${rgbaCss(p.inkA, 0.22)}, transparent 72%), radial-gradient(ellipse 62% 62% at 64% 58%, ${rgbaCss(p.inkB, 0.2)}, transparent 72%), ${rgbCss(paper)}`;
    }
    case 'gouache-landscape': {
      const p =
        GOUACHE_PALETTES[resolved.paletteIndex % GOUACHE_PALETTES.length] ?? GOUACHE_PALETTES[0];
      if (!p) return '#69beb0';
      const s = isDark ? 0.82 : 1;
      return `radial-gradient(ellipse 65% 58% at 80% 15%, ${rgbCss(scaleRgb(p.sky, s))}, transparent 70%), radial-gradient(ellipse 64% 58% at 82% 88%, ${rgbCss(scaleRgb(p.foreground, s))}, transparent 68%), linear-gradient(135deg, ${rgbCss(scaleRgb(p.hillMain, s))} 0%, ${rgbCss(scaleRgb(p.valleyTop, s))} 100%)`;
    }
    case 'icm-horizon': {
      const p = ICM_PALETTES[resolved.paletteIndex % ICM_PALETTES.length] ?? ICM_PALETTES[0];
      if (!p) return '#4c8846';
      const s = isDark ? 0.84 : 1;
      return `linear-gradient(to bottom, ${rgbCss(scaleRgb(p.skyTop, s))} 0%, ${rgbCss(scaleRgb(p.midHaze, s))} 28%, ${rgbCss(scaleRgb(p.glowHorizon, s))} 52%, ${rgbCss(scaleRgb(p.treeline, s))} 61%, ${rgbCss(scaleRgb(p.fieldMid, s))} 100%)`;
    }
    case 'sumi-ink-wash': {
      const p = SUMI_PALETTES[resolved.paletteIndex % SUMI_PALETTES.length] ?? SUMI_PALETTES[0];
      if (!p) return '#ece5d6';
      const paper = isDark ? p.paperDark : p.paperLight;
      const peak = isDark ? p.darkPeakMid : p.inkMid;
      return `radial-gradient(ellipse 56% 48% at 64% 34%, ${rgbaCss(p.accent, 0.26)}, transparent 70%), linear-gradient(to bottom, ${rgbCss(paper)} 0%, ${rgbCss(paper)} 48%, ${rgbCss(peak)} 100%)`;
    }
    case 'cyanotype-botanical': {
      const p =
        CYANOTYPE_PALETTES[resolved.paletteIndex % CYANOTYPE_PALETTES.length] ??
        CYANOTYPE_PALETTES[0];
      if (!p) return '#1d4474';
      const s = isDark ? 0.86 : 1;
      return `radial-gradient(ellipse 58% 58% at 52% 48%, ${rgbaCss(p.haloTint, 0.28)}, transparent 70%), linear-gradient(145deg, ${rgbCss(scaleRgb(p.washMid, s))} 0%, ${rgbCss(scaleRgb(p.washBase, s))} 50%, ${rgbCss(scaleRgb(p.washDeep, s))} 100%)`;
    }
    case 'linocut-topography': {
      const p =
        LINOCUT_PALETTES[resolved.paletteIndex % LINOCUT_PALETTES.length] ?? LINOCUT_PALETTES[0];
      if (!p) return '#ede7da';
      const stock = isDark ? p.stockDark : p.stockLight;
      const strata = isDark ? p.strataDark : p.strataLight;
      return `radial-gradient(ellipse 68% 60% at 32% 44%, ${rgbaCss(strata[0], 0.55)}, transparent 72%), radial-gradient(ellipse 64% 58% at 74% 66%, ${rgbaCss(strata[1], 0.52)}, transparent 72%), ${rgbCss(stock)}`;
    }
    case 'glass-caustics': {
      const p =
        GLASS_CAUSTICS_PALETTES[resolved.paletteIndex % GLASS_CAUSTICS_PALETTES.length] ??
        GLASS_CAUSTICS_PALETTES[0];
      if (!p) return '#2d4b6a';
      const s = isDark ? 0.8 : 1;
      return `radial-gradient(ellipse 56% 62% at 36% 42%, ${rgbaCss(scaleRgb(p.warmMain, s), 0.75)}, transparent 70%), radial-gradient(ellipse 56% 62% at 72% 58%, ${rgbaCss(scaleRgb(p.warmAccent, s), 0.68)}, transparent 70%), linear-gradient(135deg, ${rgbCss(scaleRgb(p.deep, s))} 0%, ${rgbCss(scaleRgb(p.midCool, s))} 52%, ${rgbCss(scaleRgb(p.deep, s))} 100%)`;
    }
    case 'optical-prism':
    default: {
      const p = PRISM_PALETTES[resolved.paletteIndex % PRISM_PALETTES.length] ?? PRISM_PALETTES[0];
      if (!p) return '#607c92';
      const s = isDark ? 0.78 : 1;
      return `radial-gradient(ellipse 62% 58% at 72% 24%, ${rgbaCss(scaleRgb(p.bloom, s), 0.72)}, transparent 70%), linear-gradient(145deg, ${rgbCss(scaleRgb(p.skyTop, s))} 0%, ${rgbCss(scaleRgb(p.skyMid, s))} 54%, ${rgbCss(scaleRgb(p.skyBottom, s))} 100%)`;
    }
  }
}

function getOrRenderBitmap(resolved: ResolvedSeed, isDark: boolean): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const { w, h } = getTargetDimensions(resolved.variant);
  const cacheKey = `${resolved.hash.toString(36)}|${resolved.style}|${resolved.paletteIndex}|${resolved.subModeIndex}|${resolved.variant}|${isDark ? 'd' : 'l'}`;

  const cached = bitmapCache.get(cacheKey);
  if (cached) {
    bitmapCache.delete(cacheKey);
    bitmapCache.set(cacheKey, cached);
    return cached;
  }

  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const ctx = offscreen.getContext('2d', { alpha: false });
  if (!ctx) return null;

  switch (resolved.style) {
    case 'risograph-overprint':
      renderRisographOverprint(ctx, w, h, resolved, isDark);
      break;
    case 'gouache-landscape':
      renderGouacheLandscape(ctx, w, h, resolved, isDark);
      break;
    case 'icm-horizon':
      renderIcmHorizon(ctx, w, h, resolved, isDark);
      break;
    case 'sumi-ink-wash':
      renderSumiInkWash(ctx, w, h, resolved, isDark);
      break;
    case 'cyanotype-botanical':
      renderCyanotypeBotanical(ctx, w, h, resolved, isDark);
      break;
    case 'linocut-topography':
      renderLinocutTopography(ctx, w, h, resolved, isDark);
      break;
    case 'glass-caustics':
      renderGlassCaustics(ctx, w, h, resolved, isDark);
      break;
    case 'optical-prism':
    default:
      renderOpticalPrism(ctx, w, h, resolved, isDark);
      break;
  }

  if (bitmapCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = bitmapCache.keys().next().value;
    if (typeof oldestKey === 'string') {
      const evicted = bitmapCache.get(oldestKey);
      bitmapCache.delete(oldestKey);
      if (evicted) {
        evicted.width = 0;
        evicted.height = 0;
      }
    }
  }

  bitmapCache.set(cacheKey, offscreen);
  return offscreen;
}

/**
 * Paints a deterministic fine-art cover into `canvas` using the bounded LRU
 * bitmap cache. Safe to call repeatedly across theme switches or prop updates.
 */
export function paintEditorialCover(canvas: HTMLCanvasElement, seed: EditorialCoverSeed): void {
  if (typeof document === 'undefined') return;

  const resolved = resolveSeed(seed);
  const isDark = seed.isDark ?? document.documentElement.classList.contains('dark');
  const renderKey = `${resolved.hash.toString(36)}|${resolved.variant}|${isDark ? 'd' : 'l'}`;

  if (canvas.dataset.coverRendered === renderKey && canvas.width > 0 && canvas.height > 0) {
    return;
  }

  const bitmap = getOrRenderBitmap(resolved, isDark);
  if (!bitmap) return;

  if (canvas.width !== bitmap.width || canvas.height !== bitmap.height) {
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  ctx.drawImage(bitmap, 0, 0);
  canvas.dataset.coverStyle = resolved.style;
  canvas.dataset.coverRendered = renderKey;
}

function readCanvasSeed(canvas: HTMLCanvasElement): EditorialCoverSeed {
  return {
    slug: canvas.dataset.coverSlug ?? 'laolarou-editorial',
    category: canvas.dataset.coverCategory || undefined,
    title: canvas.dataset.coverTitle || undefined,
    variant: normalizeVariant(canvas.dataset.coverVariant),
  };
}

function flushPaintQueue(): void {
  batchRafId = 0;
  let paintedThisFrame = 0;
  const maxPerFrame = 3;

  while (paintQueue.length > 0 && paintedThisFrame < maxPerFrame) {
    const canvas = paintQueue.shift();
    if (!canvas) continue;
    queuedSet.delete(canvas);
    if (!canvas.isConnected) continue;

    paintEditorialCover(canvas, readCanvasSeed(canvas));
    paintedThisFrame += 1;
  }

  if (paintQueue.length > 0) {
    batchRafId = requestAnimationFrame(flushPaintQueue);
  }
}

function bindGlobalThemeListeners(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const win = window as Window & { editorialCoversThemeBound?: boolean };
  if (win.editorialCoversThemeBound) return;
  win.editorialCoversThemeBound = true;

  let lastDarkState = document.documentElement.classList.contains('dark');

  const handleThemeSync = () => {
    const nextDark = document.documentElement.classList.contains('dark');
    if (nextDark === lastDarkState) return;
    lastDarkState = nextDark;
    initEditorialCovers(document);
  };

  window.addEventListener(FLUENT_THEME_CHANGE_EVENT, handleThemeSync);

  const observer = new MutationObserver(handleThemeSync);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
}

/**
 * Discovers and paints all `[data-editorial-cover]` canvases inside `root`
 * (defaults to `document`). Cached bitmaps paint instantaneously while uncached
 * canvases batch smoothly across animation frames to keep page loads jank-free.
 */
export function initEditorialCovers(root?: ParentNode): void {
  if (typeof document === 'undefined') return;
  bindGlobalThemeListeners();

  const scope: ParentNode = root ?? document;
  const canvases = scope.querySelectorAll<HTMLCanvasElement>(COVER_CANVAS_SELECTOR);
  if (canvases.length === 0) return;

  const isDark = document.documentElement.classList.contains('dark');
  let immediateCount = 0;

  for (const canvas of canvases) {
    // React islands manage their own EditorialCover painting in useEffect; mutating
    // canvas attributes inside astro-island before hydration causes React 19 mismatches.
    if (canvas.closest('astro-island')) continue;
    const seed = readCanvasSeed(canvas);
    const resolved = resolveSeed(seed);
    const cacheKey = `${resolved.hash.toString(36)}|${resolved.style}|${resolved.paletteIndex}|${resolved.subModeIndex}|${resolved.variant}|${isDark ? 'd' : 'l'}`;

    const wasCached = bitmapCache.has(cacheKey);
    if (wasCached || immediateCount < 2) {
      paintEditorialCover(canvas, seed);
      if (!wasCached) {
        immediateCount += 1;
      }
      continue;
    }

    if (!queuedSet.has(canvas)) {
      queuedSet.add(canvas);
      paintQueue.push(canvas);
    }
  }

  if (paintQueue.length > 0 && batchRafId === 0) {
    batchRafId = requestAnimationFrame(flushPaintQueue);
  }
}
