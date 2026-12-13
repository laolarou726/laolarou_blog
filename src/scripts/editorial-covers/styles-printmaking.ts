import {
  applyFilmGrain35mm,
  applyPaperTexture,
  applyRisographInkTooth,
  applyVignette,
  clamp,
  createPrng,
  createWorkCanvas,
  disposeCanvas,
  fbm2D,
  lerp,
  mixRgb,
  pick,
  rgbCss,
  rgbaCss,
  scaleRgb,
  smoothNoise2D,
  smoothstep,
} from './primitives';
import type { NonEmptyArray, ResolvedSeed, Rgb, StyleDefinition } from './types';

// ============================================================================
// Style 9: Ukiyo-e Woodblock Wave & Seigaiha
// ============================================================================

interface UkiyoePalette {
  name: string;
  skyTopLight: Rgb;
  skyMidLight: Rgb;
  skyTopDark: Rgb;
  skyMidDark: Rgb;
  sun: Rgb;
  waveBody: readonly [Rgb, Rgb, Rgb, Rgb];
  foamLight: Rgb;
  foamDark: Rgb;
  keyblock: Rgb;
}

const UKIYOE_PALETTES: NonEmptyArray<UkiyoePalette> = [
  {
    name: 'hokusai-prussian-ochre',
    skyTopLight: [218, 206, 178],
    skyMidLight: [236, 228, 208],
    skyTopDark: [28, 36, 52],
    skyMidDark: [48, 58, 76],
    sun: [208, 128, 86],
    waveBody: [
      [112, 146, 172],
      [68, 108, 146],
      [40, 74, 114],
      [24, 48, 82],
    ],
    foamLight: [244, 239, 224],
    foamDark: [216, 212, 198],
    keyblock: [22, 32, 46],
  },
  {
    name: 'hiroshige-twilight-vermilion',
    skyTopLight: [204, 134, 106],
    skyMidLight: [236, 214, 184],
    skyTopDark: [46, 32, 40],
    skyMidDark: [76, 52, 58],
    sun: [224, 102, 74],
    waveBody: [
      [118, 138, 152],
      [74, 102, 126],
      [48, 72, 98],
      [30, 48, 70],
    ],
    foamLight: [242, 234, 216],
    foamDark: [214, 204, 190],
    keyblock: [26, 28, 38],
  },
  {
    name: 'seigaiha-jade-sand',
    skyTopLight: [214, 218, 198],
    skyMidLight: [236, 234, 216],
    skyTopDark: [28, 42, 40],
    skyMidDark: [44, 64, 60],
    sun: [212, 172, 104],
    waveBody: [
      [126, 162, 152],
      [82, 128, 122],
      [48, 94, 92],
      [28, 64, 66],
    ],
    foamLight: [242, 240, 228],
    foamDark: [208, 212, 202],
    keyblock: [20, 38, 38],
  },
  {
    name: 'night-indigo-gold',
    skyTopLight: [168, 180, 196],
    skyMidLight: [222, 218, 204],
    skyTopDark: [20, 26, 44],
    skyMidDark: [36, 46, 70],
    sun: [222, 184, 108],
    waveBody: [
      [98, 122, 156],
      [62, 86, 124],
      [38, 58, 94],
      [22, 36, 66],
    ],
    foamLight: [240, 236, 220],
    foamDark: [212, 206, 190],
    keyblock: [16, 22, 38],
  },
];

function renderUkiyoeWave(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(UKIYOE_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x55a1c903);
  const isBanner = resolved.variant === 'banner';

  const skyTop = isDark ? pal.skyTopDark : pal.skyTopLight;
  const skyMid = isDark ? pal.skyMidDark : pal.skyMidLight;
  const foam = isDark ? pal.foamDark : pal.foamLight;
  const keyblock = isDark ? scaleRgb(pal.keyblock, 0.85) : pal.keyblock;

  // 1. Bokashi atmospheric sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  skyGrad.addColorStop(0, rgbCss(skyTop));
  skyGrad.addColorStop(0.58, rgbCss(skyMid));
  skyGrad.addColorStop(1, rgbCss(mixRgb(skyMid, pal.waveBody[0], 0.28)));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle woodblock baren horizontal sky striations
  ctx.save();
  for (let i = 0; i < 28; i += 1) {
    const y = rng() * h * 0.65;
    ctx.strokeStyle = rgbaCss(skyTop, 0.08 + rng() * 0.1);
    ctx.lineWidth = 1 + rng() * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + (rng() - 0.5) * 4);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Rising sun / low moon veiled behind soft cloud bands
  const sunX = w * (0.22 + rng() * 0.56);
  const sunY = h * (isBanner ? 0.34 : 0.28 + rng() * 0.1);
  const sunR = Math.min(w, h) * (isBanner ? 0.16 : 0.13);
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 1.4);
  sunGrad.addColorStop(0, rgbaCss(pal.sun, isDark ? 0.85 : 0.78));
  sunGrad.addColorStop(0.7, rgbaCss(pal.sun, isDark ? 0.42 : 0.35));
  sunGrad.addColorStop(1, rgbaCss(pal.sun, 0));
  ctx.fillStyle = rgbaCss(pal.sun, isDark ? 0.76 : 0.72);
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // 3. Sculpted overlapping woodblock wave swells
  const waveCount = 5;
  const flipDir = rng() > 0.5 ? 1 : -1;
  const basePhase = rng() * Math.PI * 2;

  for (let layer = 0; layer < waveCount; layer += 1) {
    const t = layer / (waveCount - 1);
    const baseY = h * lerp(0.38, 0.84, t);
    const amp = h * lerp(0.085, 0.14, t);
    const freq = (isBanner ? 2.4 : 1.75) + layer * 0.35;
    const phase = basePhase + layer * 1.15 * flipDir;

    const bodyColor = isDark
      ? scaleRgb(pal.waveBody[Math.min(3, layer)] ?? pal.waveBody[0], 0.82)
      : (pal.waveBody[Math.min(3, layer)] ?? pal.waveBody[0]);
    const deepColor = scaleRgb(bodyColor, 0.65);

    const steps = 64;
    const crestX: number[] = [];
    const crestY: number[] = [];

    for (let s = 0; s <= steps; s += 1) {
      const u = s / steps;
      const x = u * w;
      const mainWave = Math.sin(u * Math.PI * freq + phase);
      const sharpCrest = Math.pow(Math.max(0, mainWave), 1.6) * amp;
      const trough = Math.min(0, mainWave) * amp * 0.52;
      const micro =
        (fbm2D(u * 4.2 + layer * 1.7, layer * 0.9, resolved.hash ^ 0x331) - 0.5) * amp * 0.45;
      const y = baseY - sharpCrest - trough + micro;
      crestX.push(x);
      crestY.push(y);
    }

    // Wave body gradient fill
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-10, h + 10);
    for (let s = 0; s <= steps; s += 1) {
      ctx.lineTo(crestX[s] ?? 0, crestY[s] ?? baseY);
    }
    ctx.lineTo(w + 10, h + 10);
    ctx.closePath();

    const wGrad = ctx.createLinearGradient(0, baseY - amp, 0, h);
    wGrad.addColorStop(0, rgbCss(mixRgb(bodyColor, foam, 0.14)));
    wGrad.addColorStop(0.45, rgbCss(bodyColor));
    wGrad.addColorStop(1, rgbCss(deepColor));
    ctx.fillStyle = wGrad;
    ctx.fill();
    ctx.clip();

    // Interior woodblock flow striations following the wave swell
    ctx.lineCap = 'round';
    for (let r = 1; r <= 7; r += 1) {
      const offset = r * (h * 0.022 + layer * 1.8);
      ctx.strokeStyle = rgbaCss(r % 2 === 0 ? deepColor : foam, r % 2 === 0 ? 0.36 : 0.16);
      ctx.lineWidth = r % 3 === 0 ? 1.5 : 0.9;
      ctx.beginPath();
      for (let s = 0; s <= steps; s += 1) {
        const x = crestX[s] ?? 0;
        const y = (crestY[s] ?? baseY) + offset + Math.sin(s * 0.25 + r) * 2.5;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Scalloped foam lace near peaks
    if (layer >= 1) {
      ctx.fillStyle = rgbaCss(foam, isDark ? 0.72 : 0.88);
      for (let s = 2; s < steps - 2; s += 2) {
        const yCur = crestY[s] ?? baseY;
        const yPrev = crestY[s - 1] ?? baseY;
        const yNext = crestY[s + 1] ?? baseY;
        if (yCur < baseY - amp * 0.42 && yCur <= yPrev + 1.5 && yCur <= yNext + 1.5) {
          const cx = crestX[s] ?? 0;
          const clawR = 5 + rng() * 7;
          ctx.beginPath();
          ctx.arc(cx, yCur + 2, clawR, 0, Math.PI * 2);
          ctx.arc(cx + flipDir * clawR * 0.85, yCur + 5, clawR * 0.68, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Crisp Sumi-sen keyblock outline along the crest
    ctx.save();
    ctx.strokeStyle = rgbaCss(keyblock, isDark ? 0.78 : 0.86);
    ctx.lineWidth = 1.6 + t * 0.9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let s = 0; s <= steps; s += 1) {
      const x = crestX[s] ?? 0;
      const y = crestY[s] ?? baseY;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x9921, isDark ? 7 : 8.5, 2.1);
}

// ============================================================================
// Style 10: Copperplate Guilloche / Cross-Hatch Engraving
// ============================================================================

interface CopperplatePalette {
  name: string;
  paperLight: Rgb;
  paperDark: Rgb;
  inkLight: Rgb;
  inkDark: Rgb;
  plateToneLight: Rgb;
  plateToneDark: Rgb;
}

const COPPERPLATE_PALETTES: NonEmptyArray<CopperplatePalette> = [
  {
    name: 'sepia-bistre-rag',
    paperLight: [238, 231, 216],
    paperDark: [35, 31, 28],
    inkLight: [56, 42, 33],
    inkDark: [216, 198, 172],
    plateToneLight: [222, 209, 186],
    plateToneDark: [48, 41, 36],
  },
  {
    name: 'prussian-engraving',
    paperLight: [235, 236, 232],
    paperDark: [26, 32, 42],
    inkLight: [28, 52, 82],
    inkDark: [184, 206, 228],
    plateToneLight: [212, 220, 228],
    plateToneDark: [38, 48, 64],
  },
  {
    name: 'obsidian-silverpoint',
    paperLight: [234, 232, 228],
    paperDark: [28, 30, 34],
    inkLight: [48, 52, 58],
    inkDark: [204, 206, 210],
    plateToneLight: [216, 216, 212],
    plateToneDark: [42, 45, 50],
  },
  {
    name: 'sanguine-chalk-plate',
    paperLight: [240, 232, 220],
    paperDark: [38, 28, 26],
    inkLight: [122, 54, 42],
    inkDark: [214, 152, 134],
    plateToneLight: [228, 210, 194],
    plateToneDark: [56, 40, 36],
  },
];

function renderCopperplateEtching(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(COPPERPLATE_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x3b8142ef);

  const paper = isDark ? pal.paperDark : pal.paperLight;
  const plateTone = isDark ? pal.plateToneDark : pal.plateToneLight;
  const ink = isDark ? pal.inkDark : pal.inkLight;

  // 1. Archival cotton rag ground + subtle plate bevel wash
  const bg = ctx.createRadialGradient(
    w * 0.45,
    h * 0.42,
    Math.min(w, h) * 0.1,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.8,
  );
  bg.addColorStop(0, rgbCss(paper));
  bg.addColorStop(1, rgbCss(plateTone));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const elevSeed = resolved.hash ^ 0x7712;
  const domeX1 = 0.28 + rng() * 0.24;
  const domeY1 = 0.35 + rng() * 0.3;
  const domeX2 = 0.58 + rng() * 0.24;
  const domeY2 = 0.32 + rng() * 0.36;
  const ox = rng() * 6;
  const oy = rng() * 6;

  const evalHeight = (nx: number, ny: number): number => {
    const d1 = Math.hypot((nx - domeX1) * 1.15, ny - domeY1);
    const d2 = Math.hypot((nx - domeX2) * 1.15, ny - domeY2);
    const form = Math.exp(-d1 * d1 * 6.2) * 0.85 + Math.exp(-d2 * d2 * 7.2) * 0.72;
    const terrain = fbm2D(nx * 3.1 + ox, ny * 2.6 + oy, elevSeed) * 0.78;
    return clamp(form + terrain * 0.75, 0, 1.5);
  };

  const evalShade = (nx: number, ny: number): number => {
    const eps = 0.012;
    const gx = evalHeight(nx + eps, ny) - evalHeight(nx - eps, ny);
    const gy = evalHeight(nx, ny + eps) - evalHeight(nx, ny - eps);
    // Dramatic NW engraving illumination spanning deep cross-hatched troughs to sunlit crests
    return clamp(0.54 - gx * 3.4 - gy * 3.1, 0.05, 0.96);
  };

  // 2. Primary parallel burin contour lines deflected by 3D relief
  const lineCount = resolved.variant === 'banner' ? 48 : 60;
  const segs = 72;
  const deflectAmp = h * 0.24;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = -3; i < lineCount + 3; i += 1) {
    const baseNy = i / lineCount;
    for (let s = 0; s < segs; s += 1) {
      const u0 = s / segs;
      const u1 = (s + 1) / segs;
      const um = (u0 + u1) * 0.5;

      const h0 = evalHeight(u0, baseNy);
      const h1 = evalHeight(u1, baseNy);
      const shade = evalShade(um, baseNy);

      const x0 = u0 * w;
      const y0 = baseNy * h - (h0 - 0.45) * deflectAmp;
      const x1 = u1 * w;
      const y1 = baseNy * h - (h1 - 0.45) * deflectAmp;

      // Burin swells thicker in shaded valleys, whispers thin on sunlit crests
      const shadowWeight = 1 - shade;
      ctx.strokeStyle = rgbaCss(ink, 0.22 + shadowWeight * 0.64);
      ctx.lineWidth = 0.45 + shadowWeight * 1.45;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }

  // 3. Secondary diagonal cross-hatch pass strictly in shadowed valleys
  const diagCount = resolved.variant === 'banner' ? 76 : 64;
  for (let i = -diagCount; i < diagCount * 2; i += 1) {
    const startU = i / diagCount;
    const steps = 42;
    for (let s = 0; s < steps; s += 1) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const tm = (t0 + t1) * 0.5;
      const u0 = startU - t0 * 0.48;
      const u1 = startU - t1 * 0.48;
      const um = (u0 + u1) * 0.5;
      if (um < -0.02 || um > 1.02) continue;

      const shade = evalShade(clamp(um, 0, 1), tm);
      if (shade > 0.46) continue;

      const h0 = evalHeight(clamp(u0, 0, 1), t0);
      const h1 = evalHeight(clamp(u1, 0, 1), t1);
      const intensity = smoothstep(0.46, 0.14, shade);

      ctx.strokeStyle = rgbaCss(ink, 0.18 + intensity * 0.48);
      ctx.lineWidth = 0.4 + intensity * 0.85;
      ctx.beginPath();
      ctx.moveTo(u0 * w, t0 * h - (h0 - 0.45) * deflectAmp);
      ctx.lineTo(u1 * w, t1 * h - (h1 - 0.45) * deflectAmp);
      ctx.stroke();
    }
  }

  // 4. Fine stipple etching dots in deepest troughs
  for (let i = 0; i < 650; i += 1) {
    const nx = rng();
    const ny = rng();
    const shade = evalShade(nx, ny);
    if (shade > 0.34) continue;
    const hv = evalHeight(nx, ny);
    const x = nx * w;
    const y = ny * h - (hv - 0.45) * deflectAmp;
    ctx.fillStyle = rgbaCss(ink, 0.35 + (0.34 - shade) * 1.1);
    ctx.beginPath();
    ctx.arc(x, y, 0.7 + rng() * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  applyVignette(ctx, w, h, ink, isDark ? 0.18 : 0.12, 0.36);
  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x44f1, isDark ? 6.5 : 8.5, 2.0);
}

// ============================================================================
// Style 11: Mid-Century Swiss / Constructivist Silkscreen
// ============================================================================

interface ScreenprintPalette {
  name: string;
  paperLight: Rgb;
  paperDark: Rgb;
  inkPrimary: Rgb;
  inkAccent: Rgb;
  inkKey: Rgb;
}

const SCREENPRINT_PALETTES: NonEmptyArray<ScreenprintPalette> = [
  {
    name: 'bauhaus-ochre-cobalt',
    paperLight: [238, 234, 222],
    paperDark: [32, 33, 38],
    inkPrimary: [44, 84, 146],
    inkAccent: [212, 148, 56],
    inkKey: [34, 34, 38],
  },
  {
    name: 'zurich-vermilion-charcoal',
    paperLight: [240, 236, 228],
    paperDark: [30, 30, 32],
    inkPrimary: [198, 72, 52],
    inkAccent: [92, 114, 128],
    inkKey: [30, 30, 32],
  },
  {
    name: 'olive-terracotta-cream',
    paperLight: [236, 230, 214],
    paperDark: [34, 36, 31],
    inkPrimary: [82, 112, 74],
    inkAccent: [192, 102, 68],
    inkKey: [42, 38, 34],
  },
  {
    name: 'nordic-slate-mustard',
    paperLight: [234, 234, 230],
    paperDark: [28, 34, 42],
    inkPrimary: [56, 86, 112],
    inkAccent: [204, 162, 68],
    inkKey: [26, 32, 40],
  },
];

function renderScreenprintConstructivist(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(SCREENPRINT_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x61a8d2c5);
  const isBanner = resolved.variant === 'banner';

  const paper = isDark ? pal.paperDark : pal.paperLight;
  const ink1 = isDark ? scaleRgb(pal.inkPrimary, 1.05) : pal.inkPrimary;
  const ink2 = isDark ? scaleRgb(pal.inkAccent, 0.96) : pal.inkAccent;
  const ink3 = isDark ? ([222, 216, 202] as Rgb) : pal.inkKey;

  ctx.fillStyle = rgbCss(paper);
  ctx.fillRect(0, 0, w, h);

  const screenA = createWorkCanvas(w, h, true);
  const screenB = createWorkCanvas(w, h, true);
  const screenC = createWorkCanvas(w, h, true);
  if (!screenA || !screenB || !screenC) {
    if (screenA) disposeCanvas(screenA.canvas);
    if (screenB) disposeCanvas(screenB.canvas);
    if (screenC) disposeCanvas(screenC.canvas);
    return;
  }

  const ctxA = screenA.ctx;
  const ctxB = screenB.ctx;
  const ctxC = screenC.ctx;

  const pad = Math.min(w, h) * (isBanner ? 0.08 : 0.09);
  const flip = rng() > 0.5;
  const mapX = (u: number) => (flip ? (1 - u) * w : u * w);
  const minDim = Math.min(w, h);

  // Screen A: Bold architectural blocks & giant sliced arc
  ctxA.fillStyle = rgbaCss(ink1, 0.94);
  const blockW = w * (0.34 + rng() * 0.14);
  const blockX = flip ? w - pad - blockW : pad;
  ctxA.fillRect(blockX, pad, blockW, h - pad * 2);

  const arcCx = mapX(0.64 + rng() * 0.1);
  const arcCy = h * (0.48 + (rng() - 0.5) * 0.16);
  const arcR = minDim * (isBanner ? 0.42 : 0.36);
  ctxA.beginPath();
  ctxA.arc(arcCx, arcCy, arcR, 0, Math.PI * 1.5);
  ctxA.lineTo(arcCx, arcCy);
  ctxA.closePath();
  ctxA.fill();

  // Screen B: Cantilevered warm accent disc & diagonal wedge
  const offBx = (rng() > 0.5 ? 1 : -1) * 1.6;
  const offBy = (rng() > 0.5 ? 1 : -1) * 1.4;
  ctxB.fillStyle = rgbaCss(ink2, 0.92);
  ctxB.beginPath();
  ctxB.arc(mapX(0.36) + offBx, h * 0.44 + offBy, minDim * (isBanner ? 0.32 : 0.28), 0, Math.PI * 2);
  ctxB.fill();

  ctxB.beginPath();
  ctxB.moveTo(mapX(0.48) + offBx, h - pad + offBy);
  ctxB.lineTo(mapX(0.92) + offBx, h - pad + offBy);
  ctxB.lineTo(mapX(0.76) + offBx, h * 0.34 + offBy);
  ctxB.closePath();
  ctxB.fill();

  // Screen C: Crisp parallel constructivist bars & architectural stepped rules
  const offCx = -offBx * 0.9;
  const offCy = offBy * 0.9;
  ctxC.fillStyle = rgbaCss(ink3, 0.9);
  ctxC.strokeStyle = rgbaCss(ink3, 0.9);

  const barCount = 5;
  const barThickness = Math.max(4, minDim * 0.028);
  const barYStart = h * 0.24 + offCy;
  for (let i = 0; i < barCount; i += 1) {
    const bw = w * (0.28 + ((i * 17) % 10) * 0.015);
    const bx = flip ? mapX(0.72) : mapX(0.18);
    ctxC.fillRect(bx + offCx, barYStart + i * barThickness * 2.1, bw, barThickness);
  }

  // Swiss circle-grid registration detail
  const dotGridX = mapX(0.78) + offCx;
  const dotGridY = h * 0.2 + offCy;
  const dotStep = Math.max(8, minDim * 0.04);
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if ((r + c) % 2 === 0 || rng() > 0.35) {
        ctxC.beginPath();
        ctxC.arc(dotGridX + c * dotStep, dotGridY + r * dotStep, dotStep * 0.22, 0, Math.PI * 2);
        ctxC.fill();
      }
    }
  }

  applyRisographInkTooth(ctxA, w, h, resolved.hash ^ 0x101);
  applyRisographInkTooth(ctxB, w, h, resolved.hash ^ 0x202);
  applyRisographInkTooth(ctxC, w, h, resolved.hash ^ 0x303);

  ctx.save();
  ctx.globalCompositeOperation = isDark ? 'screen' : 'multiply';
  ctx.drawImage(screenA.canvas, 0, 0);
  ctx.drawImage(screenB.canvas, 0, 0);
  ctx.restore();

  // Key screen drawn with subtle translucency so crisp structural lines hold
  ctx.save();
  ctx.globalAlpha = isDark ? 0.85 : 0.9;
  ctx.drawImage(screenC.canvas, 0, 0);
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x55b2, isDark ? 6 : 8, 1.5);

  disposeCanvas(screenA.canvas);
  disposeCanvas(screenB.canvas);
  disposeCanvas(screenC.canvas);
}

// ============================================================================
// Style 12: Mezzotint Velvety Chiaroscuro Stipple
// ============================================================================

interface MezzotintPalette {
  name: string;
  velvetDeep: Rgb;
  midTone: Rgb;
  burnishedLight: Rgb;
  highlight: Rgb;
}

const MEZZOTINT_PALETTES: NonEmptyArray<MezzotintPalette> = [
  {
    name: 'charcoal-ivory-velvet',
    velvetDeep: [24, 24, 26],
    midTone: [98, 94, 88],
    burnishedLight: [194, 186, 170],
    highlight: [238, 232, 218],
  },
  {
    name: 'umber-amber-candle',
    velvetDeep: [28, 22, 19],
    midTone: [112, 82, 58],
    burnishedLight: [204, 158, 104],
    highlight: [242, 218, 172],
  },
  {
    name: 'midnight-silver-moon',
    velvetDeep: [19, 25, 38],
    midTone: [74, 92, 118],
    burnishedLight: [164, 182, 204],
    highlight: [228, 234, 242],
  },
  {
    name: 'forest-sage-mist',
    velvetDeep: [20, 30, 26],
    midTone: [74, 102, 88],
    burnishedLight: [166, 188, 170],
    highlight: [226, 234, 222],
  },
];

function renderMezzotintChiaroscuro(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(MEZZOTINT_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x8273619c);

  const workW = resolved.variant === 'banner' ? 440 : 380;
  const workH = Math.max(140, Math.round((workW * h) / Math.max(1, w)));
  const work = createWorkCanvas(workW, workH, false);
  if (!work) return;
  const { canvas: workCanvas, ctx: wCtx } = work;

  const img = wCtx.createImageData(workW, workH);
  const data = img.data;

  const deep = pal.velvetDeep;
  const mid = pal.midTone;
  const light = isDark ? scaleRgb(pal.burnishedLight, 0.84) : pal.burnishedLight;
  const hi = isDark ? scaleRgb(pal.highlight, 0.84) : pal.highlight;

  const c1x = 0.34 + rng() * 0.24;
  const c1y = 0.42 + (rng() - 0.5) * 0.18;
  const c2x = 0.62 + rng() * 0.2;
  const c2y = 0.52 + (rng() - 0.5) * 0.22;
  const beamAng = (rng() - 0.5) * 0.9;
  const cosB = Math.cos(beamAng);
  const sinB = Math.sin(beamAng);
  const noiseSeed = resolved.hash ^ 0x9e123;
  const ox = rng() * 10;
  const oy = rng() * 10;

  for (let y = 0; y < workH; y += 1) {
    const ny = y / Math.max(1, workH - 1);
    for (let x = 0; x < workW; x += 1) {
      const nx = x / Math.max(1, workW - 1);

      // Soft sculptural chiaroscuro forms + folded velvet drapery light
      const d1 = Math.hypot((nx - c1x) * (workW / Math.max(1, workH)) * 0.85, (ny - c1y) * 1.25);
      const d2 = Math.hypot((nx - c2x) * (workW / Math.max(1, workH)) * 0.9, (ny - c2y) * 1.15);
      const form1 = Math.exp(-d1 * d1 * 11.5) * 0.78;
      const form2 = Math.exp(-d2 * d2 * 13.0) * 0.62;

      // Diagonal chiaroscuro drapery folds & burnished ribbon beam
      const rotU = (nx - 0.5) * cosB + (ny - 0.5) * sinB;
      const rotV = -(nx - 0.5) * sinB + (ny - 0.5) * cosB;
      const folds = (0.5 + 0.5 * Math.sin(rotU * 14 + rotV * 4)) * 0.28;
      const beam = Math.exp(-rotV * rotV * 18) * smoothstep(-0.55, 0.35, rotU) * 0.48;

      const organicDrift = fbm2D(nx * 2.8 + ox, ny * 2.8 + oy, noiseSeed) * 0.3;
      const baseLum = clamp(form1 + form2 + beam + folds * 0.65 + organicDrift - 0.28, 0, 1);

      // Characteristic mezzotint multi-directional rocker tooth & burnisher streaks
      const rockerA = smoothNoise2D(x * 0.55 + y * 0.22, y * 0.55 - x * 0.22, noiseSeed + 17);
      const rockerB = smoothNoise2D(x * 0.42 - y * 0.35, y * 0.42 + x * 0.35, noiseSeed + 53);
      const fineTooth = (rng() + rng() - 1) * 0.16;
      const rockerMod = (rockerA * 0.5 + rockerB * 0.5 - 0.5) * 0.32 + fineTooth;

      const tone = clamp(baseLum + rockerMod * (0.4 + 0.6 * (1 - baseLum)), 0, 1);

      let col: Rgb;
      if (tone < 0.38) {
        col = mixRgb(deep, mid, tone / 0.38);
      } else if (tone < 0.76) {
        col = mixRgb(mid, light, (tone - 0.38) / 0.38);
      } else {
        col = mixRgb(light, hi, (tone - 0.76) / 0.24);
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

  applyVignette(ctx, w, h, deep, isDark ? 0.34 : 0.22, 0.24);
  applyFilmGrain35mm(ctx, w, h, resolved.hash ^ 0x11c4, isDark ? 9 : 11, 0.12);

  disposeCanvas(workCanvas);
}

// ============================================================================
// Style 13: Seurat / Botanical Pen-and-Ink Pointillism
// ============================================================================

interface PointillismPalette {
  name: string;
  groundLight: Rgb;
  groundDark: Rgb;
  zones: readonly [readonly [Rgb, Rgb, Rgb], readonly [Rgb, Rgb, Rgb], readonly [Rgb, Rgb, Rgb]];
}

const POINTILLISM_PALETTES: NonEmptyArray<PointillismPalette> = [
  {
    name: 'lagoon-apricot-dots',
    groundLight: [238, 234, 222],
    groundDark: [28, 34, 42],
    zones: [
      [
        [102, 148, 178],
        [142, 180, 198],
        [206, 178, 142],
      ],
      [
        [78, 134, 124],
        [124, 168, 132],
        [214, 152, 108],
      ],
      [
        [52, 92, 118],
        [88, 132, 146],
        [176, 138, 98],
      ],
    ],
  },
  {
    name: 'violet-ochre-meadow',
    groundLight: [238, 232, 222],
    groundDark: [32, 29, 38],
    zones: [
      [
        [148, 132, 176],
        [214, 184, 134],
        [182, 156, 188],
      ],
      [
        [114, 138, 92],
        [186, 164, 92],
        [98, 108, 142],
      ],
      [
        [76, 98, 72],
        [134, 128, 84],
        [92, 78, 116],
      ],
    ],
  },
  {
    name: 'cobalt-sienna-dunes',
    groundLight: [240, 234, 220],
    groundDark: [30, 31, 36],
    zones: [
      [
        [106, 142, 186],
        [168, 190, 210],
        [220, 188, 144],
      ],
      [
        [194, 132, 86],
        [218, 168, 104],
        [136, 118, 144],
      ],
      [
        [146, 86, 60],
        [178, 118, 74],
        [76, 98, 132],
      ],
    ],
  },
  {
    name: 'sage-coral-mist',
    groundLight: [236, 234, 226],
    groundDark: [28, 34, 32],
    zones: [
      [
        [132, 168, 156],
        [184, 202, 184],
        [222, 174, 154],
      ],
      [
        [98, 142, 118],
        [210, 136, 114],
        [166, 178, 138],
      ],
      [
        [58, 94, 84],
        [134, 108, 96],
        [86, 124, 112],
      ],
    ],
  },
];

function renderStipplePointillism(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(POINTILLISM_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x4e7a19d2);
  const ground = isDark ? pal.groundDark : pal.groundLight;

  // 1. Subtle tonal wash underpainting
  const washGrad = ctx.createLinearGradient(0, 0, w, h);
  washGrad.addColorStop(0, rgbCss(scaleRgb(ground, isDark ? 1.08 : 1.01)));
  washGrad.addColorStop(1, rgbCss(scaleRgb(ground, isDark ? 0.9 : 0.95)));
  ctx.fillStyle = washGrad;
  ctx.fillRect(0, 0, w, h);

  const seedNoise = resolved.hash ^ 0x710c;
  const phase = rng() * Math.PI * 2;
  const ridge1Y = (u: number) => 0.36 + Math.sin(u * 3.2 + phase) * 0.08 + (u - 0.5) * 0.1;
  const ridge2Y = (u: number) => 0.66 + Math.cos(u * 2.8 - phase) * 0.09 - (u - 0.5) * 0.08;

  // Soft underwash hints so ground peeks warmly between dots without looking sparse
  for (let z = 0; z < 3; z += 1) {
    const baseCol = pal.zones[z]?.[0] ?? ground;
    const tinted = isDark ? scaleRgb(baseCol, 0.45) : mixRgb(ground, baseCol, 0.24);
    const cy = h * (0.2 + z * 0.32);
    const g = ctx.createLinearGradient(0, cy - h * 0.2, 0, cy + h * 0.25);
    g.addColorStop(0, rgbaCss(tinted, 0));
    g.addColorStop(0.5, rgbaCss(tinted, 0.55));
    g.addColorStop(1, rgbaCss(tinted, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Stratified optical dot placement (Seurat divisionism)
  const cols = resolved.variant === 'banner' ? 88 : 66;
  const rows = resolved.variant === 'banner' ? 30 : 42;
  const cellW = w / cols;
  const cellH = h / rows;

  ctx.save();
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const u = (c + 0.15 + rng() * 0.7) / cols;
      const v = (r + 0.15 + rng() * 0.7) / rows;
      const x = u * w;
      const y = v * h;

      const y1 = ridge1Y(u) + (fbm2D(u * 3, v * 3, seedNoise) - 0.5) * 0.08;
      const y2 = ridge2Y(u) + (fbm2D(u * 3.5 + 4, v * 3.5, seedNoise) - 0.5) * 0.08;
      const zoneIdx = v < y1 ? 0 : v < y2 ? 1 : 2;
      const zoneColors = pal.zones[zoneIdx] ?? pal.zones[0];

      const lightField = fbm2D(u * 4.2 + 2.1, v * 4.2 + 1.3, seedNoise + 99);
      const colorPick = rng();
      const baseDot =
        colorPick < 0.46 ? zoneColors[0] : colorPick < 0.8 ? zoneColors[1] : zoneColors[2];

      const dotCol = isDark
        ? scaleRgb(mixRgb(baseDot, pal.zones[0][1], lightField * 0.35), 0.92)
        : mixRgb(baseDot, ground, lightField * 0.15);

      const radius = Math.min(cellW, cellH) * (0.28 + rng() * 0.28);
      const alpha = 0.68 + rng() * 0.28;

      ctx.fillStyle = rgbaCss(dotCol, alpha);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Secondary micro-shimmer accent dots along ridges
  for (let i = 0; i < 480; i += 1) {
    const u = rng();
    const v = rng();
    const zoneIdx = v < ridge1Y(u) ? 0 : v < ridge2Y(u) ? 1 : 2;
    const zoneColors = pal.zones[zoneIdx] ?? pal.zones[0];
    const dotCol = isDark ? scaleRgb(zoneColors[2], 0.95) : zoneColors[2];
    ctx.fillStyle = rgbaCss(dotCol, 0.62);
    ctx.beginPath();
    ctx.arc(u * w, v * h, 1.1 + rng() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x19d2, isDark ? 6 : 8, 1.8);
}

// ============================================================================
// Style 14: Tactile Blind-Debossed Architectural Paper Relief
// ============================================================================

interface DebossPalette {
  name: string;
  baseLight: Rgb;
  highlightLight: Rgb;
  shadowLight: Rgb;
  baseDark: Rgb;
  highlightDark: Rgb;
  shadowDark: Rgb;
}

const DEBOSS_PALETTES: NonEmptyArray<DebossPalette> = [
  {
    name: 'cotton-chalk-warm',
    baseLight: [232, 227, 216],
    highlightLight: [248, 244, 236],
    shadowLight: [188, 180, 166],
    baseDark: [44, 42, 39],
    highlightDark: [72, 68, 63],
    shadowDark: [22, 21, 19],
  },
  {
    name: 'limestone-sand',
    baseLight: [226, 217, 199],
    highlightLight: [244, 238, 224],
    shadowLight: [176, 164, 144],
    baseDark: [48, 44, 38],
    highlightDark: [78, 72, 62],
    shadowDark: [24, 22, 18],
  },
  {
    name: 'celadon-plaster',
    baseLight: [216, 224, 217],
    highlightLight: [238, 244, 238],
    shadowLight: [164, 178, 168],
    baseDark: [36, 44, 41],
    highlightDark: [62, 74, 70],
    shadowDark: [18, 23, 21],
  },
  {
    name: 'slate-graphite-paper',
    baseLight: [220, 224, 228],
    highlightLight: [240, 242, 245],
    shadowLight: [168, 174, 182],
    baseDark: [38, 42, 48],
    highlightDark: [66, 72, 82],
    shadowDark: [18, 20, 25],
  },
];

function renderLetterpressDeboss(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(DEBOSS_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x3f91b4e7);

  const workW = resolved.variant === 'banner' ? 440 : 380;
  const workH = Math.max(140, Math.round((workW * h) / Math.max(1, w)));
  const work = createWorkCanvas(workW, workH, false);
  if (!work) return;
  const { canvas: workCanvas, ctx: wCtx } = work;

  const base = isDark ? pal.baseDark : pal.baseLight;
  const hi = isDark ? pal.highlightDark : pal.highlightLight;
  const sh = isDark ? pal.shadowDark : pal.shadowLight;

  const subMode = resolved.subModeIndex % 3;
  const aspect = workW / Math.max(1, workH);
  const cx = 0.36 + rng() * 0.28;
  const cy = 0.36 + rng() * 0.28;
  const tilt = (rng() - 0.5) * 0.55;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);

  const heightBuf = new Float32Array(workW * workH);

  for (let y = 0; y < workH; y += 1) {
    const ny = y / Math.max(1, workH - 1);
    for (let x = 0; x < workW; x += 1) {
      const nx = x / Math.max(1, workW - 1);
      const dx = (nx - cx) * aspect;
      const dy = ny - cy;
      let elev = 0;

      if (subMode === 0) {
        // Concentric stepped amphitheater rings + bevelled radial ribs
        const dist = Math.hypot(dx, dy);
        const stepped = Math.floor(dist * 9.5) / 9.5;
        const frac = dist * 9.5 - Math.floor(dist * 9.5);
        const bevel = smoothstep(0, 0.14, frac) * (1 - smoothstep(0.86, 1, frac));
        elev = (1 - stepped) * 0.45 + bevel * 0.22;
      } else if (subMode === 1) {
        // Diagonal fluted architectural ribs + sunken circular portal
        const u = dx * cosT + dy * sinT;
        const flute = Math.cos(u * 26);
        const portalDist = Math.hypot(dx, dy);
        const portal = 1 - smoothstep(0.24, 0.28, portalDist);
        elev = flute * 0.25 * (1 - portal * 0.85) - portal * 0.55;
      } else {
        // Intersecting terraced modernist monoliths
        const b1 = nx > 0.16 && nx < 0.62 && ny > 0.16 && ny < 0.84 ? 0.38 : 0;
        const b2 = nx > 0.38 && nx < 0.86 && ny > 0.28 && ny < 0.72 ? 0.42 : 0;
        const disc = Math.hypot((nx - 0.52) * aspect, ny - 0.5) < 0.24 ? -0.35 : 0;
        elev = b1 + b2 + disc;
      }

      // Subtle paper warp undulation
      elev += (fbm2D(nx * 2.2, ny * 2.2, resolved.hash ^ 0x1823) - 0.5) * 0.08;
      heightBuf[y * workW + x] = elev;
    }
  }

  // Smooth heightfield slightly for crisp press-bevel edges
  const img = wCtx.createImageData(workW, workH);
  const data = img.data;
  // Top-left raking light vector (-0.65, -0.65, 0.4)
  const lx = -0.62;
  const ly = -0.66;
  const lz = 0.42;

  for (let y = 0; y < workH; y += 1) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(workH - 1, y + 1);
    for (let x = 0; x < workW; x += 1) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(workW - 1, x + 1);

      const hL = heightBuf[y * workW + xm] ?? 0;
      const hR = heightBuf[y * workW + xp] ?? 0;
      const hU = heightBuf[ym * workW + x] ?? 0;
      const hD = heightBuf[yp * workW + x] ?? 0;
      const hC = heightBuf[y * workW + x] ?? 0;

      const gx = (hR - hL) * 4.8;
      const gy = (hD - hU) * 4.8;
      const invLen = 1 / Math.hypot(gx, gy, 1);
      const dot = (-gx * lx - gy * ly + lz) * invLen;
      const diffuse = clamp((dot - lz) * 2.3 + 0.5 + hC * 0.14, 0, 1);

      const col =
        diffuse < 0.5 ? mixRgb(sh, base, diffuse * 2) : mixRgb(base, hi, (diffuse - 0.5) * 2);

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

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x61e9, isDark ? 8 : 10.5, 2.3);

  disposeCanvas(workCanvas);
}

// ============================================================================
// Exported Printmaking Style Definitions (6)
// ============================================================================

export const PRINTMAKING_STYLES: readonly StyleDefinition[] = [
  {
    id: 'ukiyo-e-wave',
    render: renderUkiyoeWave,
    fallback: (resolved, isDark) => {
      const p = pick(UKIYOE_PALETTES, resolved.paletteIndex);
      const sky = isDark ? p.skyTopDark : p.skyMidLight;
      const wave = isDark ? scaleRgb(p.waveBody[1], 0.82) : p.waveBody[1];
      const deep = isDark ? scaleRgb(p.waveBody[3], 0.82) : p.waveBody[3];
      return `radial-gradient(circle at 64% 30%, ${rgbaCss(p.sun, 0.35)}, transparent 56%), linear-gradient(to bottom, ${rgbCss(sky)} 0%, ${rgbCss(wave)} 58%, ${rgbCss(deep)} 100%)`;
    },
  },
  {
    id: 'copperplate-etching',
    render: renderCopperplateEtching,
    fallback: (resolved, isDark) => {
      const p = pick(COPPERPLATE_PALETTES, resolved.paletteIndex);
      const paper = isDark ? p.paperDark : p.paperLight;
      const plate = isDark ? p.plateToneDark : p.plateToneLight;
      const ink = isDark ? p.inkDark : p.inkLight;
      return `radial-gradient(ellipse 64% 62% at 45% 45%, ${rgbaCss(ink, 0.16)}, transparent 72%), linear-gradient(145deg, ${rgbCss(paper)} 0%, ${rgbCss(plate)} 100%)`;
    },
  },
  {
    id: 'screenprint-constructivist',
    render: renderScreenprintConstructivist,
    fallback: (resolved, isDark) => {
      const p = pick(SCREENPRINT_PALETTES, resolved.paletteIndex);
      const paper = isDark ? p.paperDark : p.paperLight;
      return `radial-gradient(ellipse 56% 56% at 35% 44%, ${rgbaCss(p.inkAccent, 0.34)}, transparent 70%), radial-gradient(ellipse 62% 62% at 68% 55%, ${rgbaCss(p.inkPrimary, 0.34)}, transparent 72%), ${rgbCss(paper)}`;
    },
  },
  {
    id: 'mezzotint-chiaroscuro',
    render: renderMezzotintChiaroscuro,
    fallback: (resolved, isDark) => {
      const p = pick(MEZZOTINT_PALETTES, resolved.paletteIndex);
      const light = isDark ? scaleRgb(p.burnishedLight, 0.84) : p.burnishedLight;
      return `radial-gradient(ellipse 52% 56% at 44% 46%, ${rgbaCss(light, 0.65)}, transparent 72%), linear-gradient(135deg, ${rgbCss(p.velvetDeep)} 0%, ${rgbCss(p.midTone)} 60%, ${rgbCss(p.velvetDeep)} 100%)`;
    },
  },
  {
    id: 'stipple-pointillism',
    render: renderStipplePointillism,
    fallback: (resolved, isDark) => {
      const p = pick(POINTILLISM_PALETTES, resolved.paletteIndex);
      const ground = isDark ? p.groundDark : p.groundLight;
      const s = isDark ? 0.55 : 0.85;
      return `linear-gradient(to bottom, ${rgbCss(mixRgb(ground, p.zones[0][0], s * 0.45))} 0%, ${rgbCss(mixRgb(ground, p.zones[1][1], s * 0.48))} 52%, ${rgbCss(mixRgb(ground, p.zones[2][0], s * 0.52))} 100%)`;
    },
  },
  {
    id: 'letterpress-blind-deboss',
    render: renderLetterpressDeboss,
    fallback: (resolved, isDark) => {
      const p = pick(DEBOSS_PALETTES, resolved.paletteIndex);
      const base = isDark ? p.baseDark : p.baseLight;
      const hi = isDark ? p.highlightDark : p.highlightLight;
      const sh = isDark ? p.shadowDark : p.shadowLight;
      return `linear-gradient(135deg, ${rgbCss(hi)} 0%, ${rgbCss(base)} 52%, ${rgbCss(sh)} 100%)`;
    },
  },
];
