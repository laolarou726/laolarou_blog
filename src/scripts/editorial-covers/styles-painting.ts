import {
  applyAnisotropicBlur,
  applyCanvasWeave,
  applyFilmGrain35mm,
  applyPaperTexture,
  createPrng,
  createWorkCanvas,
  disposeCanvas,
  fbm2D,
  fbmRidged2D,
  mixRgb,
  pick,
  rgbCss,
  rgbaCss,
  scaleRgb,
  smoothstep,
} from './primitives';
import type { NonEmptyArray, ResolvedSeed, Rgb, StyleDefinition } from './types';

// ============================================================================
// Style 15: Wet-on-Wet Watercolor Cauliflower & Mineral Backrun
// ============================================================================

interface WatercolorPalette {
  name: string;
  paperLight: Rgb;
  paperDark: Rgb;
  pigments: readonly [Rgb, Rgb, Rgb, Rgb];
}

const WATERCOLOR_PALETTES: NonEmptyArray<WatercolorPalette> = [
  {
    name: 'indigo-ochre-wash',
    paperLight: [243, 239, 229],
    paperDark: [27, 33, 44],
    pigments: [
      [56, 94, 138],
      [112, 152, 176],
      [204, 152, 78],
      [172, 98, 72],
    ],
  },
  {
    name: 'rose-sage-botanical',
    paperLight: [244, 239, 232],
    paperDark: [32, 34, 33],
    pigments: [
      [186, 112, 118],
      [116, 156, 134],
      [212, 174, 128],
      [82, 116, 108],
    ],
  },
  {
    name: 'cerulean-sienna-rain',
    paperLight: [241, 238, 231],
    paperDark: [25, 32, 38],
    pigments: [
      [76, 134, 174],
      [188, 108, 72],
      [124, 156, 148],
      [216, 172, 102],
    ],
  },
  {
    name: 'plum-gold-dusk',
    paperLight: [242, 236, 228],
    paperDark: [34, 28, 38],
    pigments: [
      [122, 88, 136],
      [214, 166, 96],
      [172, 112, 122],
      [84, 104, 138],
    ],
  },
];

function renderWatercolorBloom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(WATERCOLOR_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x62d9f1a4);
  const paper = isDark ? pal.paperDark : pal.paperLight;

  const workW = resolved.variant === 'banner' ? 400 : 340;
  const workH = Math.max(140, Math.round((workW * h) / Math.max(1, w)));
  const work = createWorkCanvas(workW, workH, false);
  const rimWork = createWorkCanvas(workW, workH, true);
  if (!work || !rimWork) {
    if (work) disposeCanvas(work.canvas);
    if (rimWork) disposeCanvas(rimWork.canvas);
    return;
  }
  const { canvas: workCanvas, ctx: wCtx } = work;
  const { canvas: rimCanvas, ctx: rCtx } = rimWork;

  // 1. Cold-press paper base
  const pGrad = wCtx.createLinearGradient(0, 0, workW, workH);
  pGrad.addColorStop(0, rgbCss(scaleRgb(paper, isDark ? 1.1 : 1.02)));
  pGrad.addColorStop(1, rgbCss(scaleRgb(paper, isDark ? 0.88 : 0.96)));
  wCtx.fillStyle = pGrad;
  wCtx.fillRect(0, 0, workW, workH);

  // 2. Overlapping wet-on-wet organic pigment blooms
  const bloomCount = resolved.variant === 'banner' ? 9 : 7;
  const minDim = Math.min(workW, workH);

  for (let b = 0; b < bloomCount; b += 1) {
    const cx = workW * (0.1 + rng() * 0.8);
    const cy = workH * (0.12 + rng() * 0.76);
    const baseR = minDim * (0.28 + rng() * 0.28);
    const rawPigment = pal.pigments[b % 4] ?? pal.pigments[0];
    const pigment = isDark ? scaleRgb(rawPigment, 0.82) : rawPigment;
    const edgePigment = scaleRgb(pigment, isDark ? 1.24 : 0.74);

    const verts = 44;
    const ptsX: number[] = [];
    const ptsY: number[] = [];
    const seedB = resolved.hash ^ (b * 997 + 17);

    for (let v = 0; v < verts; v += 1) {
      const theta = (v / verts) * Math.PI * 2;
      const n = fbm2D(Math.cos(theta) * 1.6 + 2.5, Math.sin(theta) * 1.6 + 2.5, seedB);
      const rad = baseR * (0.72 + n * 0.62);
      ptsX.push(cx + Math.cos(theta) * rad * 1.15);
      ptsY.push(cy + Math.sin(theta) * rad * 0.92);
    }

    const tracePolygon = (target: CanvasRenderingContext2D) => {
      target.beginPath();
      for (let v = 0; v < verts; v += 1) {
        const px = ptsX[v] ?? cx;
        const py = ptsY[v] ?? cy;
        if (v === 0) target.moveTo(px, py);
        else target.lineTo(px, py);
      }
      target.closePath();
    };

    // Wet translucent interior wash
    wCtx.save();
    tracePolygon(wCtx);
    const fillGrad = wCtx.createRadialGradient(cx, cy, baseR * 0.1, cx, cy, baseR * 1.15);
    fillGrad.addColorStop(0, rgbaCss(pigment, isDark ? 0.36 : 0.28));
    fillGrad.addColorStop(0.75, rgbaCss(pigment, isDark ? 0.5 : 0.44));
    fillGrad.addColorStop(1, rgbaCss(edgePigment, isDark ? 0.42 : 0.36));
    wCtx.fillStyle = fillGrad;
    wCtx.fill();
    wCtx.restore();

    // Characteristic capillary backrun rim ring drawn onto rimCanvas
    rCtx.save();
    tracePolygon(rCtx);
    rCtx.strokeStyle = rgbaCss(edgePigment, isDark ? 0.48 : 0.54);
    rCtx.lineWidth = 2.4 + rng() * 2.2;
    rCtx.stroke();
    rCtx.restore();
  }

  // Soften wet washes gently
  applyAnisotropicBlur(wCtx, workW, workH, 6, 2, 6, 2);

  // Composite subtle capillary backrun rings
  wCtx.save();
  wCtx.globalCompositeOperation = isDark ? 'screen' : 'multiply';
  wCtx.globalAlpha = isDark ? 0.38 : 0.58;
  wCtx.drawImage(rimCanvas, 0, 0);
  wCtx.restore();

  // Upscale smoothly
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workCanvas, 0, 0, workW, workH, 0, 0, w, h);

  // 3. Mineral pigment granulation flecks along pooled areas
  ctx.save();
  for (let i = 0; i < 380; i += 1) {
    const gx = rng() * w;
    const gy = rng() * h;
    const col = pal.pigments[i % 4] ?? pal.pigments[0];
    ctx.fillStyle = rgbaCss(isDark ? scaleRgb(col, 1.1) : scaleRgb(col, 0.72), 0.08 + rng() * 0.14);
    ctx.beginPath();
    ctx.arc(gx, gy, 0.8 + rng() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x8123, isDark ? 7 : 9.5, 2.2);

  disposeCanvas(workCanvas);
  disposeCanvas(rimCanvas);
}

// ============================================================================
// Style 16: Palette-Knife Oil Impasto Horizon
// ============================================================================

interface ImpastoPalette {
  name: string;
  sky: Rgb;
  horizonGlow: Rgb;
  water: Rgb;
  earth: Rgb;
  accents: readonly [Rgb, Rgb, Rgb];
}

const IMPASTO_PALETTES: NonEmptyArray<ImpastoPalette> = [
  {
    name: 'monet-lilac-gold',
    sky: [164, 178, 206],
    horizonGlow: [236, 202, 148],
    water: [88, 124, 158],
    earth: [62, 86, 108],
    accents: [
      [212, 166, 144],
      [242, 224, 186],
      [126, 138, 178],
    ],
  },
  {
    name: 'canyon-terracotta-teal',
    sky: [188, 206, 208],
    horizonGlow: [238, 196, 142],
    water: [192, 102, 68],
    earth: [92, 62, 54],
    accents: [
      [84, 144, 142],
      [226, 164, 96],
      [152, 78, 56],
    ],
  },
  {
    name: 'nordic-fjord-amber',
    sky: [148, 168, 184],
    horizonGlow: [232, 186, 134],
    water: [56, 84, 108],
    earth: [36, 54, 68],
    accents: [
      [112, 146, 164],
      [216, 152, 98],
      [234, 220, 196],
    ],
  },
  {
    name: 'verdigris-ochre-storm',
    sky: [132, 156, 154],
    horizonGlow: [224, 196, 136],
    water: [66, 114, 104],
    earth: [44, 72, 66],
    accents: [
      [188, 152, 88],
      [118, 168, 154],
      [232, 222, 194],
    ],
  },
];

function renderOilImpastoKnife(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(IMPASTO_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x9c4512e8);
  const scale = isDark ? 0.78 : 1;
  const tone = (c: Rgb): Rgb => (isDark ? scaleRgb(c, scale, -1) : c);

  const sky = tone(pal.sky);
  const glow = tone(pal.horizonGlow);
  const water = tone(pal.water);
  const earth = tone(pal.earth);
  const horizonRatio = 0.48 + (rng() - 0.5) * 0.12;

  // 1. Tonal oil underpainting
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, rgbCss(sky));
  baseGrad.addColorStop(horizonRatio, rgbCss(glow));
  baseGrad.addColorStop(Math.min(0.95, horizonRatio + 0.16), rgbCss(water));
  baseGrad.addColorStop(1, rgbCss(earth));
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Sculptural palette-knife impasto smears (shadow undercut + marbled body + catchlight ridge)
  const strokeCount = resolved.variant === 'banner' ? 240 : 210;

  for (let i = 0; i < strokeCount; i += 1) {
    const u = rng();
    const v = rng();
    const x = u * w;
    const y = v * h;

    const strokeW = (0.08 + rng() * 0.18) * w;
    const strokeH = Math.max(4, (0.016 + rng() * 0.032) * h);
    const tilt = (rng() - 0.5) * 0.18 + Math.sin(u * 3.5) * 0.05;

    let baseCol: Rgb;
    if (v < horizonRatio - 0.12) {
      baseCol = mixRgb(sky, tone(pal.accents[i % 3] ?? sky), rng() * 0.55);
    } else if (v < horizonRatio + 0.1) {
      baseCol = mixRgb(glow, tone(pal.accents[(i + 1) % 3] ?? glow), rng() * 0.6);
    } else if (v < horizonRatio + 0.34) {
      baseCol = mixRgb(water, tone(pal.accents[i % 3] ?? water), rng() * 0.5);
    } else {
      baseCol = mixRgb(earth, water, rng() * 0.55);
    }

    const shadowCol = scaleRgb(baseCol, 0.72);
    const highlightCol = mixRgb(baseCol, [250, 246, 236], isDark ? 0.25 : 0.38);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);

    // Shadow underside from raised paint ridge
    ctx.fillStyle = rgbaCss(shadowCol, 0.38);
    ctx.fillRect(-strokeW * 0.5 + 1, -strokeH * 0.5 + 1.8, strokeW, strokeH);

    // Marbled paint body
    const bodyGrad = ctx.createLinearGradient(-strokeW * 0.5, 0, strokeW * 0.5, 0);
    bodyGrad.addColorStop(0, rgbaCss(baseCol, 0.85));
    bodyGrad.addColorStop(0.55, rgbaCss(mixRgb(baseCol, highlightCol, 0.28), 0.92));
    bodyGrad.addColorStop(1, rgbaCss(mixRgb(baseCol, shadowCol, 0.22), 0.8));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-strokeW * 0.5, -strokeH * 0.45);
    ctx.lineTo(strokeW * 0.48, -strokeH * 0.52);
    ctx.lineTo(strokeW * 0.52, strokeH * 0.46);
    ctx.lineTo(-strokeW * 0.47, strokeH * 0.5);
    ctx.closePath();
    ctx.fill();

    // Catchlight ridge along upper knife bevel
    ctx.strokeStyle = rgbaCss(highlightCol, 0.55);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-strokeW * 0.46, -strokeH * 0.44);
    ctx.lineTo(strokeW * 0.45, -strokeH * 0.5);
    ctx.stroke();

    ctx.restore();
  }

  applyCanvasWeave(ctx, w, h, resolved.hash ^ 0x44f9, isDark ? 6.5 : 8);
}

// ============================================================================
// Style 17: Suminagashi / Ebru Fluid Paper Marbling
// ============================================================================

interface MarblingPalette {
  name: string;
  stops: readonly [Rgb, Rgb, Rgb, Rgb, Rgb];
}

const MARBLING_PALETTES: NonEmptyArray<MarblingPalette> = [
  {
    name: 'indigo-cream-gold',
    stops: [
      [24, 46, 82],
      [74, 114, 152],
      [234, 226, 206],
      [204, 162, 92],
      [34, 62, 102],
    ],
  },
  {
    name: 'terracotta-teal-ivory',
    stops: [
      [168, 76, 56],
      [58, 118, 122],
      [238, 232, 218],
      [212, 148, 86],
      [42, 82, 92],
    ],
  },
  {
    name: 'charcoal-jade-ochre',
    stops: [
      [34, 40, 42],
      [68, 124, 108],
      [228, 222, 204],
      [194, 148, 76],
      [46, 78, 74],
    ],
  },
  {
    name: 'plum-apricot-slate',
    stops: [
      [66, 48, 86],
      [112, 122, 158],
      [238, 226, 214],
      [216, 152, 116],
      [48, 56, 88],
    ],
  },
];

function renderSuminagashiMarbling(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(MARBLING_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x7a21c39f);

  const workW = resolved.variant === 'banner' ? 400 : 340;
  const workH = Math.max(140, Math.round((workW * h) / Math.max(1, w)));
  const work = createWorkCanvas(workW, workH, false);
  if (!work) return;
  const { canvas: workCanvas, ctx: wCtx } = work;

  const stops: readonly [Rgb, Rgb, Rgb, Rgb, Rgb] = isDark
    ? [
        scaleRgb(pal.stops[0], 0.82),
        scaleRgb(pal.stops[1], 0.82),
        scaleRgb(pal.stops[2], 0.82),
        scaleRgb(pal.stops[3], 0.82),
        scaleRgb(pal.stops[4], 0.82),
      ]
    : pal.stops;

  // 4 seeded Lamb-Oseen vortices & 5 concentric drop centers
  const vortices = Array.from({ length: 4 }, () => ({
    x: 0.15 + rng() * 0.7,
    y: 0.15 + rng() * 0.7,
    strength: (rng() > 0.5 ? 1 : -1) * (1.4 + rng() * 1.4),
    sigma2: 0.04 + rng() * 0.05,
  }));

  const drops = Array.from({ length: 5 }, () => ({
    x: 0.12 + rng() * 0.76,
    y: 0.12 + rng() * 0.76,
  }));

  const rakeFreq1 = 5.5 + rng() * 4;
  const rakeFreq2 = 4.2 + rng() * 3.5;
  const rakePhase1 = rng() * Math.PI * 2;
  const rakePhase2 = rng() * Math.PI * 2;
  const noiseSeed = resolved.hash ^ 0x511a;
  const aspect = workW / Math.max(1, workH);

  const img = wCtx.createImageData(workW, workH);
  const data = img.data;

  for (let y = 0; y < workH; y += 1) {
    const ny = y / Math.max(1, workH - 1);
    for (let x = 0; x < workW; x += 1) {
      const nx = x / Math.max(1, workW - 1);
      let u = nx * aspect;
      let v = ny;

      // Inverse comb/rake sinusoidal shears
      u += 0.14 * Math.sin(v * rakeFreq1 + rakePhase1);
      v += 0.11 * Math.sin(u * rakeFreq2 + rakePhase2);

      // Inverse Lamb-Oseen vortex twists
      for (const vor of vortices) {
        const vx = vor.x * aspect;
        const vy = vor.y;
        const dx = u - vx;
        const dy = v - vy;
        const d2 = dx * dx + dy * dy;
        const ang = vor.strength * Math.exp(-d2 / vor.sigma2);
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        u = vx + dx * c - dy * s;
        v = vy + dx * s + dy * c;
      }

      // Gentle FBM fluid drift
      const drift = (fbm2D(u * 1.8, v * 1.8, noiseSeed) - 0.5) * 0.24;
      u += drift;
      v -= drift * 0.7;

      // Minimum distance to ink-drop centers forms concentric suminagashi rings
      let minDist = 999;
      for (const drop of drops) {
        const d = Math.hypot(u - drop.x * aspect, v - drop.y);
        if (d < minDist) minDist = d;
      }

      const phase = (minDist * 11.5) % 5;
      const idx0 = Math.floor(phase) % 5;
      const idx1 = (idx0 + 1) % 5;
      const frac = phase - Math.floor(phase);
      // Crisp ink ribbon boundaries with gentle blend
      const blendT = smoothstep(0.16, 0.84, frac);
      const col = mixRgb(stops[idx0] ?? stops[0], stops[idx1] ?? stops[1], blendT);

      const p = (y * workW + x) * 4;
      data[p] = col[0];
      data[p + 1] = col[1];
      data[p + 2] = col[2];
      data[p + 3] = 255;
    }
  }

  wCtx.putImageData(img, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workCanvas, 0, 0, workW, workH, 0, 0, w, h);

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x7f19, isDark ? 5.5 : 7, 1.4);

  disposeCanvas(workCanvas);
}

// ============================================================================
// Style 18: Rothko / Dry Soft-Pastel Color-Field Wash
// ============================================================================

interface PastelPalette {
  name: string;
  underpaintLight: Rgb;
  underpaintDark: Rgb;
  fields: readonly [Rgb, Rgb, Rgb];
}

const PASTEL_PALETTES: NonEmptyArray<PastelPalette> = [
  {
    name: 'ochre-rust-slate',
    underpaintLight: [224, 206, 174],
    underpaintDark: [44, 36, 32],
    fields: [
      [188, 92, 62],
      [212, 162, 82],
      [62, 82, 102],
    ],
  },
  {
    name: 'sage-amber-indigo',
    underpaintLight: [222, 224, 208],
    underpaintDark: [32, 38, 42],
    fields: [
      [92, 134, 114],
      [208, 164, 96],
      [48, 66, 98],
    ],
  },
  {
    name: 'rose-umber-cream',
    underpaintLight: [232, 222, 208],
    underpaintDark: [42, 34, 34],
    fields: [
      [182, 112, 108],
      [112, 78, 68],
      [218, 198, 166],
    ],
  },
  {
    name: 'cobalt-sand-olive',
    underpaintLight: [228, 218, 196],
    underpaintDark: [30, 35, 40],
    fields: [
      [64, 102, 148],
      [206, 176, 124],
      [88, 108, 74],
    ],
  },
];

function renderPastelChalkFields(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(PASTEL_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x5d82a1c3);
  const isBanner = resolved.variant === 'banner';

  const workW = isBanner ? 440 : 380;
  const workH = Math.max(140, Math.round((workW * h) / Math.max(1, w)));
  const work = createWorkCanvas(workW, workH, false);
  if (!work) return;
  const { canvas: workCanvas, ctx: wCtx } = work;

  const ground = isDark ? pal.underpaintDark : pal.underpaintLight;
  const fields: readonly [Rgb, Rgb, Rgb] = isDark
    ? [scaleRgb(pal.fields[0], 0.82), scaleRgb(pal.fields[1], 0.82), scaleRgb(pal.fields[2], 0.82)]
    : pal.fields;

  // 1. Warm underpainted ground
  const bg = wCtx.createLinearGradient(0, 0, workW * 0.3, workH);
  bg.addColorStop(0, rgbCss(scaleRgb(ground, 1.04)));
  bg.addColorStop(1, rgbCss(scaleRgb(ground, 0.94)));
  wCtx.fillStyle = bg;
  wCtx.fillRect(0, 0, workW, workH);

  // 2. Two or three Rothko-inspired floating color-field strata
  const rects = isBanner
    ? [
        { x: 0.04, y: 0.1, rw: 0.44, rh: 0.8, col: fields[0] },
        { x: 0.5, y: 0.1, rw: 0.46, rh: 0.44, col: fields[1] },
        { x: 0.5, y: 0.57, rw: 0.46, rh: 0.33, col: fields[2] },
      ]
    : [
        { x: 0.07, y: 0.07, rw: 0.86, rh: 0.37, col: fields[0] },
        { x: 0.07, y: 0.47, rw: 0.86, rh: 0.24, col: fields[1] },
        { x: 0.07, y: 0.74, rw: 0.86, rh: 0.19, col: fields[2] },
      ];

  for (const r of rects) {
    const rx = r.x * workW;
    const ry = r.y * workH;
    const rw = r.rw * workW;
    const rh = r.rh * workH;
    wCtx.fillStyle = rgbaCss(r.col, 0.86);
    wCtx.fillRect(rx, ry, rw, rh);
  }

  // Softly feather edges via anisotropic blur
  applyAnisotropicBlur(wCtx, workW, workH, 10, 2, 10, 2);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workCanvas, 0, 0, workW, workH, 0, 0, w, h);

  // 3. Dry-pastel toothy scumble strokes allowing underpainting to glow through
  ctx.save();
  ctx.lineCap = 'round';
  for (const r of rects) {
    const rx = r.x * w;
    const ry = r.y * h;
    const rw = r.rw * w;
    const rh = r.rh * h;
    const lighter = mixRgb(r.col, ground, 0.28);
    const deeper = scaleRgb(r.col, 0.78);

    for (let s = 0; s < 140; s += 1) {
      const sx = rx + rng() * rw;
      const sy = ry + rng() * rh;
      const len = (0.12 + rng() * 0.28) * rw;
      const col = s % 3 === 0 ? lighter : s % 3 === 1 ? deeper : r.col;
      ctx.strokeStyle = rgbaCss(col, 0.09 + rng() * 0.14);
      ctx.lineWidth = 2.5 + rng() * 8;
      ctx.beginPath();
      ctx.moveTo(sx - len * 0.5, sy + (rng() - 0.5) * 3);
      ctx.lineTo(sx + len * 0.5, sy + (rng() - 0.5) * 3);
      ctx.stroke();
    }
  }
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0xa331, isDark ? 10 : 12.5, 2.4);

  disposeCanvas(workCanvas);
}

// ============================================================================
// Style 19: Venetian Limewash & Aged Fresco Murals
// ============================================================================

interface FrescoPalette {
  name: string;
  plasterLight: Rgb;
  plasterDark: Rgb;
  mineralA: Rgb;
  mineralB: Rgb;
  archFresco: Rgb;
  craquelure: Rgb;
}

const FRESCO_PALETTES: NonEmptyArray<FrescoPalette> = [
  {
    name: 'pompeii-ochre-lime',
    plasterLight: [232, 222, 202],
    plasterDark: [44, 39, 34],
    mineralA: [192, 134, 84],
    mineralB: [158, 92, 72],
    archFresco: [176, 114, 72],
    craquelure: [94, 78, 64],
  },
  {
    name: 'tuscan-sage-plaster',
    plasterLight: [228, 226, 212],
    plasterDark: [36, 40, 36],
    mineralA: [132, 152, 128],
    mineralB: [184, 162, 124],
    archFresco: [104, 126, 108],
    craquelure: [78, 82, 72],
  },
  {
    name: 'aegean-cobalt-chalk',
    plasterLight: [234, 232, 224],
    plasterDark: [30, 36, 44],
    mineralA: [94, 128, 164],
    mineralB: [196, 166, 122],
    archFresco: [72, 104, 142],
    craquelure: [74, 82, 92],
  },
  {
    name: 'sienna-travertine',
    plasterLight: [234, 224, 208],
    plasterDark: [46, 36, 30],
    mineralA: [182, 116, 82],
    mineralB: [142, 128, 108],
    archFresco: [154, 92, 66],
    craquelure: [92, 72, 60],
  },
];

function renderFrescoPlasterWash(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(FRESCO_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x3c7e19b2);

  const plaster = isDark ? pal.plasterDark : pal.plasterLight;
  const minA = isDark ? scaleRgb(pal.mineralA, 0.72) : pal.mineralA;
  const minB = isDark ? scaleRgb(pal.mineralB, 0.72) : pal.mineralB;
  const archCol = isDark ? scaleRgb(pal.archFresco, 0.78) : pal.archFresco;
  const crackCol = isDark ? scaleRgb(pal.craquelure, 1.45) : pal.craquelure;

  // 1. Aged limewash trowel base
  ctx.fillStyle = rgbCss(plaster);
  ctx.fillRect(0, 0, w, h);

  // Sweeping mineral efflorescence & plaster trowel clouds
  for (let i = 0; i < 24; i += 1) {
    const cx = rng() * w;
    const cy = rng() * h;
    const rad = Math.max(w, h) * (0.2 + rng() * 0.34);
    const col = i % 3 === 0 ? minA : i % 3 === 1 ? minB : scaleRgb(plaster, isDark ? 1.18 : 0.92);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, rgbaCss(col, 0.22 + rng() * 0.16));
    g.addColorStop(0.65, rgbaCss(col, 0.08));
    g.addColorStop(1, rgbaCss(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Weathered architectural fresco geometry (classical arch + dado + sun disc)
  ctx.save();
  const archX = w * (0.34 + rng() * 0.32);
  const archW = Math.min(w, h) * (resolved.variant === 'banner' ? 0.56 : 0.48);
  const archTopY = h * 0.28;
  ctx.fillStyle = rgbaCss(archCol, isDark ? 0.24 : 0.28);
  ctx.beginPath();
  ctx.arc(archX, archTopY + archW * 0.5, archW * 0.5, Math.PI, 0);
  ctx.lineTo(archX + archW * 0.5, h);
  ctx.lineTo(archX - archW * 0.5, h);
  ctx.closePath();
  ctx.fill();

  // Horizontal weathered fresco dado band
  const dadoY = h * (0.64 + (rng() - 0.5) * 0.1);
  ctx.fillStyle = rgbaCss(minB, isDark ? 0.18 : 0.2);
  ctx.fillRect(0, dadoY, w, h * 0.07);
  ctx.restore();

  // Eroding lime-plaster patches partially veiling the fresco motif
  for (let i = 0; i < 16; i += 1) {
    const px = rng() * w;
    const py = rng() * h;
    const rx = (0.08 + rng() * 0.18) * w;
    const ry = (0.06 + rng() * 0.14) * h;
    const col = i % 2 === 0 ? plaster : scaleRgb(plaster, isDark ? 1.12 : 1.03);
    const g = ctx.createRadialGradient(px, py, 0, px, py, Math.max(rx, ry));
    g.addColorStop(0, rgbaCss(col, 0.45));
    g.addColorStop(0.6, rgbaCss(col, 0.22));
    g.addColorStop(1, rgbaCss(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 3. Delicate organic hairline craquelure fissures
  ctx.save();
  ctx.strokeStyle = rgbaCss(crackCol, isDark ? 0.22 : 0.18);
  ctx.lineWidth = 0.7;
  ctx.lineCap = 'round';
  for (let c = 0; c < 16; c += 1) {
    let x = rng() * w;
    let y = rng() * h;
    let ang = rng() * Math.PI * 2;
    const steps = 10 + Math.floor(rng() * 14);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < steps; s += 1) {
      ang += (rng() - 0.5) * 0.75;
      const stepLen = 8 + rng() * 14;
      x += Math.cos(ang) * stepLen;
      y += Math.sin(ang) * stepLen;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x51b2, isDark ? 8.5 : 10.5, 2.0);
}

// ============================================================================
// Style 20: Fluid Alcohol Ink & Metallic Mineral Veining
// ============================================================================

interface AlcoholInkPalette {
  name: string;
  baseLight: Rgb;
  baseDark: Rgb;
  poolA: Rgb;
  poolB: Rgb;
  veinGold: Rgb;
}

const ALCOHOL_INK_PALETTES: NonEmptyArray<AlcoholInkPalette> = [
  {
    name: 'emerald-gold-jade',
    baseLight: [232, 236, 228],
    baseDark: [18, 28, 26],
    poolA: [42, 114, 96],
    poolB: [98, 162, 138],
    veinGold: [226, 186, 104],
  },
  {
    name: 'cobalt-copper-ink',
    baseLight: [232, 234, 238],
    baseDark: [18, 24, 38],
    poolA: [38, 76, 132],
    poolB: [108, 148, 192],
    veinGold: [218, 144, 96],
  },
  {
    name: 'amethyst-champagne-flow',
    baseLight: [236, 232, 236],
    baseDark: [26, 20, 34],
    poolA: [96, 62, 118],
    poolB: [158, 126, 174],
    veinGold: [232, 204, 146],
  },
  {
    name: 'obsidian-amber-vein',
    baseLight: [235, 230, 220],
    baseDark: [24, 22, 22],
    poolA: [72, 66, 62],
    poolB: [158, 118, 82],
    veinGold: [232, 178, 92],
  },
];

function renderAlcoholInkVeins(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(ALCOHOL_INK_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x88e3a10d);

  const workW = resolved.variant === 'banner' ? 400 : 340;
  const workH = Math.max(140, Math.round((workW * h) / Math.max(1, w)));
  const work = createWorkCanvas(workW, workH, false);
  if (!work) return;
  const { canvas: workCanvas, ctx: wCtx } = work;

  const base = isDark ? pal.baseDark : pal.baseLight;
  const poolA = isDark ? scaleRgb(pal.poolA, 0.92) : pal.poolA;
  const poolB = isDark ? scaleRgb(pal.poolB, 0.85) : pal.poolB;
  const poolRim = scaleRgb(poolA, isDark ? 0.58 : 0.68);
  const gold = pal.veinGold;

  const img = wCtx.createImageData(workW, workH);
  const data = img.data;
  const seed = resolved.hash ^ 0x41b9;
  const ox = rng() * 8;
  const oy = rng() * 8;
  const aspect = workW / Math.max(1, workH);

  for (let y = 0; y < workH; y += 1) {
    const ny = y / Math.max(1, workH - 1);
    for (let x = 0; x < workW; x += 1) {
      const nx = (x / Math.max(1, workW - 1)) * aspect;

      // 2-stage domain-warped FBM fluid potential
      const qx = fbm2D(nx * 1.9 + ox, ny * 1.9 + oy, seed);
      const qy = fbm2D(nx * 1.9 + ox + 4.3, ny * 1.9 + oy + 1.7, seed + 29);
      const density = fbm2D(nx * 1.7 + qx * 1.8, ny * 1.7 + qy * 1.8, seed + 71);

      // Ridged metallic mineral veins where ink currents collide
      const ridge = fbmRidged2D(nx * 2.1 + qx * 1.5, ny * 2.1 + qy * 1.5, seed + 137);
      const veinMask = smoothstep(0.76, 0.94, ridge);

      let col: Rgb;
      if (density < 0.38) {
        col = mixRgb(base, poolB, smoothstep(0.15, 0.38, density));
      } else if (density < 0.62) {
        col = mixRgb(poolB, poolA, smoothstep(0.38, 0.62, density));
      } else {
        // Darkened alcohol-ink pooling edge at high saturation boundary
        const rimT = smoothstep(0.62, 0.82, density);
        col = mixRgb(poolA, poolRim, rimT);
      }

      if (veinMask > 0.01) {
        col = mixRgb(col, gold, veinMask * 0.9);
      }

      const idx = (y * workW + x) * 4;
      data[idx] = col[0];
      data[idx + 1] = col[1];
      data[idx + 2] = col[2];
      data[idx + 3] = 255;
    }
  }

  wCtx.putImageData(img, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workCanvas, 0, 0, workW, workH, 0, 0, w, h);

  // Subtle metallic highlight glow
  const glow = ctx.createRadialGradient(
    w * (0.3 + rng() * 0.4),
    h * (0.3 + rng() * 0.4),
    0,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.55,
  );
  glow.addColorStop(0, rgbaCss(gold, isDark ? 0.1 : 0.14));
  glow.addColorStop(1, rgbaCss(gold, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  applyFilmGrain35mm(ctx, w, h, resolved.hash ^ 0x22c7, isDark ? 7 : 8.5, 0.12);

  disposeCanvas(workCanvas);
}

// ============================================================================
// Exported Painting Style Definitions (6)
// ============================================================================

export const PAINTING_STYLES: readonly StyleDefinition[] = [
  {
    id: 'watercolor-bloom',
    render: renderWatercolorBloom,
    fallback: (resolved, isDark) => {
      const p = pick(WATERCOLOR_PALETTES, resolved.paletteIndex);
      const paper = isDark ? p.paperDark : p.paperLight;
      return `radial-gradient(ellipse 56% 58% at 34% 42%, ${rgbaCss(p.pigments[0], 0.42)}, transparent 70%), radial-gradient(ellipse 54% 58% at 68% 58%, ${rgbaCss(p.pigments[2], 0.36)}, transparent 72%), ${rgbCss(paper)}`;
    },
  },
  {
    id: 'oil-impasto-knife',
    render: renderOilImpastoKnife,
    fallback: (resolved, isDark) => {
      const p = pick(IMPASTO_PALETTES, resolved.paletteIndex);
      const s = isDark ? 0.78 : 1;
      return `linear-gradient(to bottom, ${rgbCss(scaleRgb(p.sky, s))} 0%, ${rgbCss(scaleRgb(p.horizonGlow, s))} 48%, ${rgbCss(scaleRgb(p.water, s))} 72%, ${rgbCss(scaleRgb(p.earth, s))} 100%)`;
    },
  },
  {
    id: 'suminagashi-marbling',
    render: renderSuminagashiMarbling,
    fallback: (resolved, isDark) => {
      const p = pick(MARBLING_PALETTES, resolved.paletteIndex);
      const s = isDark ? 0.82 : 1;
      return `radial-gradient(ellipse 68% 68% at 36% 44%, ${rgbaCss(scaleRgb(p.stops[2], s), 0.55)}, transparent 70%), linear-gradient(135deg, ${rgbCss(scaleRgb(p.stops[0], s))} 0%, ${rgbCss(scaleRgb(p.stops[1], s))} 52%, ${rgbCss(scaleRgb(p.stops[3], s))} 100%)`;
    },
  },
  {
    id: 'pastel-chalk-fields',
    render: renderPastelChalkFields,
    fallback: (resolved, isDark) => {
      const p = pick(PASTEL_PALETTES, resolved.paletteIndex);
      const s = isDark ? 0.82 : 1;
      return `linear-gradient(to bottom, ${rgbCss(scaleRgb(p.fields[0], s))} 0%, ${rgbCss(scaleRgb(p.fields[1], s))} 54%, ${rgbCss(scaleRgb(p.fields[2], s))} 100%)`;
    },
  },
  {
    id: 'fresco-plaster-wash',
    render: renderFrescoPlasterWash,
    fallback: (resolved, isDark) => {
      const p = pick(FRESCO_PALETTES, resolved.paletteIndex);
      const plaster = isDark ? p.plasterDark : p.plasterLight;
      return `radial-gradient(ellipse 60% 56% at 50% 44%, ${rgbaCss(p.mineralA, 0.34)}, transparent 72%), linear-gradient(145deg, ${rgbCss(plaster)} 0%, ${rgbCss(mixRgb(plaster, p.mineralB, 0.25))} 100%)`;
    },
  },
  {
    id: 'alcohol-ink-veins',
    render: renderAlcoholInkVeins,
    fallback: (resolved, isDark) => {
      const p = pick(ALCOHOL_INK_PALETTES, resolved.paletteIndex);
      const base = isDark ? p.baseDark : p.baseLight;
      return `radial-gradient(ellipse 58% 58% at 44% 48%, ${rgbaCss(p.veinGold, 0.32)}, transparent 72%), linear-gradient(135deg, ${rgbCss(base)} 0%, ${rgbCss(p.poolA)} 55%, ${rgbCss(p.poolB)} 100%)`;
    },
  },
];
