/**
 * Deterministic 32-style procedural fine-art cover engine for Laolarou's Blog.
 *
 * Synthesizes 32 gallery-grade physical media, printmaking, painting, craft,
 * textile, ceramic, optical, and cartographic styles from a static FNV-1a +
 * Murmur3 hash of `slug|title|category` with coprime series striding:
 *
 * - Classic (8): `sumi-ink-wash`, `linocut-topography`, `cyanotype-botanical`,
 *   `glass-caustics`, `risograph-overprint`, `gouache-landscape`,
 *   `optical-prism`, `icm-horizon`
 * - Printmaking (6): `ukiyo-e-wave`, `copperplate-etching`,
 *   `screenprint-constructivist`, `mezzotint-chiaroscuro`,
 *   `stipple-pointillism`, `letterpress-blind-deboss`
 * - Painting (6): `watercolor-bloom`, `oil-impasto-knife`,
 *   `suminagashi-marbling`, `pastel-chalk-fields`, `fresco-plaster-wash`,
 *   `alcohol-ink-veins`
 * - Textile & Ceramic (6): `kintsugi-ceramic`, `terrazzo-aggregate`,
 *   `woven-tapestry`, `sashiko-basting`, `stained-glass-lead`,
 *   `marquetry-woodgrain`
 * - Optics & Cartography (6): `topographic-atlas`, `celestial-astrolabe`,
 *   `moire-interference`, `sol-lewitt-isometric`, `flow-field-ribbon`,
 *   `solargraph-trails`
 *
 * Features a bounded LRU bitmap cache (`<= 64` canvases), zero-FOUC CSS
 * gradient fallbacks for SSR, RAF-batched DOM painting (`initEditorialCovers`),
 * and idempotent theme-change synchronization with opaque edge-to-edge output.
 */

import { hashString } from './editorial-covers/primitives';
import { CLASSIC_STYLES } from './editorial-covers/styles-classic';
import { OPTICS_CARTOGRAPHY_STYLES } from './editorial-covers/styles-optics-cartography';
import { PAINTING_STYLES } from './editorial-covers/styles-painting';
import { PRINTMAKING_STYLES } from './editorial-covers/styles-printmaking';
import { TEXTILE_CERAMIC_STYLES } from './editorial-covers/styles-textile-ceramic';
import type {
  EditorialCoverSeed,
  EditorialCoverStyle,
  EditorialCoverVariant,
  ResolvedSeed,
  StyleDefinition,
} from './editorial-covers/types';

export type { EditorialCoverSeed, EditorialCoverStyle, EditorialCoverVariant };

const FLUENT_THEME_CHANGE_EVENT = 'fluent-theme-change';
const COVER_CANVAS_SELECTOR = 'canvas[data-editorial-cover]';
const MAX_CACHE_ENTRIES = 64;

export const EDITORIAL_COVER_STYLES: readonly EditorialCoverStyle[] = [
  'sumi-ink-wash',
  'ukiyo-e-wave',
  'kintsugi-ceramic',
  'topographic-atlas',
  'watercolor-bloom',
  'linocut-topography',
  'woven-tapestry',
  'celestial-astrolabe',
  'suminagashi-marbling',
  'copperplate-etching',
  'terrazzo-aggregate',
  'cyanotype-botanical',
  'oil-impasto-knife',
  'moire-interference',
  'screenprint-constructivist',
  'glass-caustics',
  'sashiko-basting',
  'pastel-chalk-fields',
  'sol-lewitt-isometric',
  'risograph-overprint',
  'mezzotint-chiaroscuro',
  'stained-glass-lead',
  'flow-field-ribbon',
  'gouache-landscape',
  'fresco-plaster-wash',
  'stipple-pointillism',
  'marquetry-woodgrain',
  'solargraph-trails',
  'optical-prism',
  'alcohol-ink-veins',
  'letterpress-blind-deboss',
  'icm-horizon',
] as const;

const ALL_STYLE_DEFINITIONS: readonly StyleDefinition[] = [
  ...CLASSIC_STYLES,
  ...PRINTMAKING_STYLES,
  ...PAINTING_STYLES,
  ...TEXTILE_CERAMIC_STYLES,
  ...OPTICS_CARTOGRAPHY_STYLES,
];

const STYLE_MAP = new Map<EditorialCoverStyle, StyleDefinition>(
  ALL_STYLE_DEFINITIONS.map((def) => [def.id, def]),
);

function getStyleDefinition(style: EditorialCoverStyle): StyleDefinition {
  const def = STYLE_MAP.get(style);
  if (def) return def;
  const fallbackDef = CLASSIC_STYLES[0];
  if (!fallbackDef) {
    throw new Error(`Missing style definition for ${style}`);
  }
  return fallbackDef;
}

const STYLE_REGISTRY: Record<EditorialCoverStyle, StyleDefinition> = {
  'sumi-ink-wash': getStyleDefinition('sumi-ink-wash'),
  'linocut-topography': getStyleDefinition('linocut-topography'),
  'cyanotype-botanical': getStyleDefinition('cyanotype-botanical'),
  'glass-caustics': getStyleDefinition('glass-caustics'),
  'risograph-overprint': getStyleDefinition('risograph-overprint'),
  'gouache-landscape': getStyleDefinition('gouache-landscape'),
  'optical-prism': getStyleDefinition('optical-prism'),
  'icm-horizon': getStyleDefinition('icm-horizon'),
  'ukiyo-e-wave': getStyleDefinition('ukiyo-e-wave'),
  'copperplate-etching': getStyleDefinition('copperplate-etching'),
  'screenprint-constructivist': getStyleDefinition('screenprint-constructivist'),
  'mezzotint-chiaroscuro': getStyleDefinition('mezzotint-chiaroscuro'),
  'stipple-pointillism': getStyleDefinition('stipple-pointillism'),
  'letterpress-blind-deboss': getStyleDefinition('letterpress-blind-deboss'),
  'watercolor-bloom': getStyleDefinition('watercolor-bloom'),
  'oil-impasto-knife': getStyleDefinition('oil-impasto-knife'),
  'suminagashi-marbling': getStyleDefinition('suminagashi-marbling'),
  'pastel-chalk-fields': getStyleDefinition('pastel-chalk-fields'),
  'fresco-plaster-wash': getStyleDefinition('fresco-plaster-wash'),
  'alcohol-ink-veins': getStyleDefinition('alcohol-ink-veins'),
  'kintsugi-ceramic': getStyleDefinition('kintsugi-ceramic'),
  'terrazzo-aggregate': getStyleDefinition('terrazzo-aggregate'),
  'woven-tapestry': getStyleDefinition('woven-tapestry'),
  'sashiko-basting': getStyleDefinition('sashiko-basting'),
  'stained-glass-lead': getStyleDefinition('stained-glass-lead'),
  'marquetry-woodgrain': getStyleDefinition('marquetry-woodgrain'),
  'topographic-atlas': getStyleDefinition('topographic-atlas'),
  'celestial-astrolabe': getStyleDefinition('celestial-astrolabe'),
  'moire-interference': getStyleDefinition('moire-interference'),
  'sol-lewitt-isometric': getStyleDefinition('sol-lewitt-isometric'),
  'flow-field-ribbon': getStyleDefinition('flow-field-ribbon'),
  'solargraph-trails': getStyleDefinition('solargraph-trails'),
};

function isEditorialCoverStyle(value: string | undefined): value is EditorialCoverStyle {
  return typeof value === 'string' && Object.hasOwn(STYLE_REGISTRY, value);
}

const bitmapCache = new Map<string, HTMLCanvasElement>();
const paintQueue: HTMLCanvasElement[] = [];
const queuedSet = new Set<HTMLCanvasElement>();
let batchRafId = 0;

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
 * Resolves deterministic 32-style, palette, and sub-mode indices from seed.
 * Uses a coprime stride (`gcd(7, 32) = 1`) across all 32 fine-art styles so
 * consecutive series installments span diverse artistic media without collision.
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
    styleIndex = ((seriesHash >>> 5) + part * 7) % EDITORIAL_COVER_STYLES.length;
    paletteIndex = ((seriesHash >>> 8) + part * 3) >>> 0;
    subModeIndex = ((seriesHash >>> 13) + part) >>> 0;
  } else {
    const slugHash = hashString(normalizedSlug);
    styleIndex = (slugHash >>> 5) % EDITORIAL_COVER_STYLES.length;
    paletteIndex = (slugHash >>> 8) >>> 0;
    subModeIndex = (slugHash >>> 13) >>> 0;
  }

  const resolvedStyle = isEditorialCoverStyle(seed.style)
    ? seed.style
    : (EDITORIAL_COVER_STYLES[styleIndex] ?? 'gouache-landscape');

  return {
    normalizedSlug,
    hash,
    style: resolvedStyle,
    paletteIndex,
    subModeIndex,
    variant,
  };
}

export function resolveEditorialCoverStyle(seed: EditorialCoverSeed): EditorialCoverStyle {
  return resolveSeed(seed).style;
}

/**
 * Pure, SSR-safe inline CSS background string matching the exact artwork's
 * palette and tonal mood for instant zero-FOUC first paint before canvas mount.
 */
export function getEditorialCoverFallbackStyle(seed: EditorialCoverSeed): string {
  const resolved = resolveSeed(seed);
  const isDark = seed.isDark ?? false;
  return STYLE_REGISTRY[resolved.style].fallback(resolved, isDark);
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

  STYLE_REGISTRY[resolved.style].render(ctx, w, h, resolved, isDark);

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
  const renderKey = `${resolved.hash.toString(36)}|${resolved.style}|${resolved.variant}|${isDark ? 'd' : 'l'}`;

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
  const rawOverride = canvas.dataset.coverStyleOverride;
  return {
    slug: canvas.dataset.coverSlug ?? 'laolarou-editorial',
    category: canvas.dataset.coverCategory || undefined,
    title: canvas.dataset.coverTitle || undefined,
    variant: normalizeVariant(canvas.dataset.coverVariant),
    style: isEditorialCoverStyle(rawOverride) ? rawOverride : undefined,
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
