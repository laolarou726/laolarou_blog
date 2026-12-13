import {
  applyFilmGrain35mm,
  applyPaperTexture,
  applyVignette,
  clamp,
  createPrng,
  createWorkCanvas,
  curlNoise2D,
  disposeCanvas,
  fbm2D,
  lerp,
  mixRgb,
  pick,
  rgbCss,
  rgbaCss,
  scaleRgb,
  smoothstep,
} from './primitives';
import type { NonEmptyArray, ResolvedSeed, Rgb, StyleDefinition } from './types';

// ============================================================================
// Style 27: Swiss Cartographic Relief & Hypsometric Contours
// ============================================================================

interface TopographicPalette {
  name: string;
  paperLight: Rgb;
  paperDark: Rgb;
  hypsometricLight: readonly [Rgb, Rgb, Rgb, Rgb];
  hypsometricDark: readonly [Rgb, Rgb, Rgb, Rgb];
  contourLight: Rgb;
  contourDark: Rgb;
}

const TOPOGRAPHIC_PALETTES: NonEmptyArray<TopographicPalette> = [
  {
    name: 'swiss-glacier-ochre',
    paperLight: [238, 235, 224],
    paperDark: [28, 34, 38],
    hypsometricLight: [
      [188, 210, 198],
      [216, 218, 194],
      [232, 218, 186],
      [246, 240, 226],
    ],
    hypsometricDark: [
      [34, 52, 54],
      [48, 66, 62],
      [68, 76, 66],
      [96, 98, 86],
    ],
    contourLight: [56, 74, 72],
    contourDark: [188, 198, 182],
  },
  {
    name: 'desert-mesa-terracotta',
    paperLight: [240, 232, 216],
    paperDark: [38, 30, 26],
    hypsometricLight: [
      [232, 216, 188],
      [224, 188, 152],
      [204, 148, 114],
      [182, 112, 82],
    ],
    hypsometricDark: [
      [56, 42, 34],
      [78, 54, 42],
      [104, 68, 52],
      [136, 86, 64],
    ],
    contourLight: [82, 52, 40],
    contourDark: [222, 178, 146],
  },
  {
    name: 'bathymetric-prussian',
    paperLight: [232, 236, 238],
    paperDark: [20, 30, 44],
    hypsometricLight: [
      [66, 108, 148],
      [112, 154, 184],
      [168, 198, 212],
      [224, 232, 230],
    ],
    hypsometricDark: [
      [20, 38, 62],
      [32, 58, 92],
      [48, 84, 118],
      [74, 116, 142],
    ],
    contourLight: [28, 54, 86],
    contourDark: [164, 198, 218],
  },
  {
    name: 'obsidian-brass-atlas',
    paperLight: [234, 230, 220],
    paperDark: [28, 29, 32],
    hypsometricLight: [
      [196, 194, 186],
      [214, 208, 192],
      [228, 220, 198],
      [242, 234, 214],
    ],
    hypsometricDark: [
      [32, 34, 38],
      [44, 46, 52],
      [62, 60, 58],
      [88, 80, 68],
    ],
    contourLight: [72, 62, 48],
    contourDark: [214, 178, 106],
  },
];

function interpEdge(vA: number, vB: number, level: number): number {
  const denom = vB - vA;
  if (Math.abs(denom) < 1e-6) return 0.5;
  return clamp((level - vA) / denom, 0, 1);
}

function renderTopographicAtlas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(TOPOGRAPHIC_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x4182e7b9);
  const hyps = isDark ? pal.hypsometricDark : pal.hypsometricLight;
  const contourCol = isDark ? pal.contourDark : pal.contourLight;

  const cols = resolved.variant === 'banner' ? 128 : 112;
  const rows = resolved.variant === 'banner' ? 44 : 70;
  const elev = new Float32Array((cols + 1) * (rows + 1));

  const ox = rng() * 10;
  const oy = rng() * 10;
  const seed = resolved.hash ^ 0x9183;
  const peakX = 0.25 + rng() * 0.5;
  const peakY = 0.25 + rng() * 0.5;
  const aspect = w / Math.max(1, h);

  for (let r = 0; r <= rows; r += 1) {
    const ny = r / rows;
    for (let c = 0; c <= cols; c += 1) {
      const nx = c / cols;
      const n1 = fbm2D(nx * 2.6 + ox, ny * 2.6 + oy, seed);
      const n2 = fbm2D(nx * 5.4 + ox + 3.1, ny * 5.4 + oy + 2.4, seed + 59) * 0.22;
      const dist = Math.hypot((nx - peakX) * aspect * 0.72, ny - peakY);
      const dome = Math.exp(-dist * dist * 3.8) * 0.36;
      elev[r * (cols + 1) + c] = clamp(n1 * 0.65 + n2 + dome - 0.08, 0, 1);
    }
  }

  // 1. Directional Swiss NW-lit hypsometric relief shading on offscreen buffer
  const hillWork = createWorkCanvas(cols, rows, false);
  if (!hillWork) return;
  const { canvas: hillCanvas, ctx: hCtx } = hillWork;
  const hImg = hCtx.createImageData(cols, rows);
  const hData = hImg.data;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const e0 = elev[r * (cols + 1) + c] ?? 0.5;
      const eR = elev[r * (cols + 1) + Math.min(cols, c + 1)] ?? e0;
      const eD = elev[Math.min(rows, r + 1) * (cols + 1) + c] ?? e0;

      const t = e0 * 3;
      const b0 = clamp(Math.floor(t), 0, 2);
      const baseCol = mixRgb(hyps[b0] ?? hyps[0], hyps[b0 + 1] ?? hyps[3], t - b0);

      // NW sun shading
      const slopeShade = clamp(0.98 - (eR - e0) * 6.5 - (eD - e0) * 6.5, 0.76, 1.18);
      const shaded = scaleRgb(baseCol, slopeShade);
      const p = (r * cols + c) * 4;
      hData[p] = shaded[0];
      hData[p + 1] = shaded[1];
      hData[p + 2] = shaded[2];
      hData[p + 3] = 255;
    }
  }
  hCtx.putImageData(hImg, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(hillCanvas, 0, 0, cols, rows, 0, 0, w, h);

  // 2. Subtle cartographic graticule ticks
  ctx.save();
  ctx.strokeStyle = rgbaCss(contourCol, isDark ? 0.14 : 0.12);
  ctx.lineWidth = 0.7;
  const gridStep = Math.min(w, h) * 0.25;
  for (let gx = gridStep; gx < w; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = gridStep; gy < h; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // 3. Exact Marching Squares topographic contour isolines
  const cellW = w / cols;
  const cellH = h / rows;
  const levels = 15;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let l = 1; l < levels; l += 1) {
    const iso = l / levels;
    const isIndex = l % 4 === 0;
    ctx.strokeStyle = rgbaCss(contourCol, isIndex ? 0.68 : 0.34);
    ctx.lineWidth = isIndex ? 1.35 : 0.7;
    ctx.beginPath();

    for (let r = 0; r < rows; r += 1) {
      const y0 = r * cellH;
      const y1 = y0 + cellH;
      const rowA = r * (cols + 1);
      const rowB = (r + 1) * (cols + 1);

      for (let c = 0; c < cols; c += 1) {
        const v0 = elev[rowA + c] ?? 0; // TL
        const v1 = elev[rowA + c + 1] ?? 0; // TR
        const v2 = elev[rowB + c + 1] ?? 0; // BR
        const v3 = elev[rowB + c] ?? 0; // BL

        const mask =
          (v0 >= iso ? 8 : 0) | (v1 >= iso ? 4 : 0) | (v2 >= iso ? 2 : 0) | (v3 >= iso ? 1 : 0);

        if (mask === 0 || mask === 15) continue;

        const x0 = c * cellW;
        const x1 = x0 + cellW;
        const top = [x0 + interpEdge(v0, v1, iso) * cellW, y0] as const;
        const right = [x1, y0 + interpEdge(v1, v2, iso) * cellH] as const;
        const bottom = [x0 + interpEdge(v3, v2, iso) * cellW, y1] as const;
        const left = [x0, y0 + interpEdge(v0, v3, iso) * cellH] as const;

        const addSeg = (pA: readonly [number, number], pB: readonly [number, number]) => {
          ctx.moveTo(pA[0], pA[1]);
          ctx.lineTo(pB[0], pB[1]);
        };

        switch (mask) {
          case 1:
          case 14:
            addSeg(left, bottom);
            break;
          case 2:
          case 13:
            addSeg(bottom, right);
            break;
          case 3:
          case 12:
            addSeg(left, right);
            break;
          case 4:
          case 11:
            addSeg(top, right);
            break;
          case 5:
            addSeg(left, top);
            addSeg(bottom, right);
            break;
          case 6:
          case 9:
            addSeg(top, bottom);
            break;
          case 7:
          case 8:
            addSeg(left, top);
            break;
          case 10:
            addSeg(top, right);
            addSeg(left, bottom);
            break;
        }
      }
    }
    ctx.stroke();
  }
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x628a, isDark ? 6 : 8, 1.6);

  disposeCanvas(hillCanvas);
}

// ============================================================================
// Style 28: Antique Star Chart & Brass Armillary Planisphere
// ============================================================================

interface CelestialPalette {
  name: string;
  skyTopLight: Rgb;
  skyBotLight: Rgb;
  skyTopDark: Rgb;
  skyBotDark: Rgb;
  nebula: Rgb;
  brassLight: Rgb;
  brassDark: Rgb;
  starLight: Rgb;
  starDark: Rgb;
}

const CELESTIAL_PALETTES: NonEmptyArray<CelestialPalette> = [
  {
    name: 'midnight-brass-chart',
    skyTopLight: [236, 229, 212],
    skyBotLight: [216, 208, 188],
    skyTopDark: [18, 25, 42],
    skyBotDark: [28, 39, 64],
    nebula: [82, 114, 158],
    brassLight: [118, 86, 44],
    brassDark: [214, 178, 102],
    starLight: [56, 48, 38],
    starDark: [246, 238, 214],
  },
  {
    name: 'parchment-sepia-orrery',
    skyTopLight: [240, 233, 216],
    skyBotLight: [222, 210, 186],
    skyTopDark: [30, 27, 26],
    skyBotDark: [46, 40, 36],
    nebula: [164, 134, 96],
    brassLight: [106, 68, 42],
    brassDark: [218, 172, 108],
    starLight: [62, 46, 36],
    starDark: [242, 228, 198],
  },
  {
    name: 'prussian-silver-sky',
    skyTopLight: [232, 235, 238],
    skyBotLight: [210, 218, 226],
    skyTopDark: [19, 32, 52],
    skyBotDark: [32, 54, 82],
    nebula: [108, 148, 188],
    brassLight: [48, 72, 106],
    brassDark: [194, 212, 228],
    starLight: [32, 52, 82],
    starDark: [242, 246, 250],
  },
  {
    name: 'obsidian-vermilion-celestial',
    skyTopLight: [238, 231, 220],
    skyBotLight: [222, 212, 198],
    skyTopDark: [22, 22, 28],
    skyBotDark: [36, 34, 44],
    nebula: [148, 84, 78],
    brassLight: [152, 66, 48],
    brassDark: [218, 122, 92],
    starLight: [46, 38, 36],
    starDark: [244, 232, 216],
  },
];

function renderCelestialAstrolabe(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(CELESTIAL_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x89f2c417);
  const isBanner = resolved.variant === 'banner';

  const skyTop = isDark ? pal.skyTopDark : pal.skyTopLight;
  const skyBot = isDark ? pal.skyBotDark : pal.skyBotLight;
  const brass = isDark ? pal.brassDark : pal.brassLight;
  const starCol = isDark ? pal.starDark : pal.starLight;

  // 1. Celestial chart sky / parchment ground
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, rgbCss(skyTop));
  bg.addColorStop(1, rgbCss(skyBot));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal Milky Way nebula dust wash
  for (let i = 0; i < 8; i += 1) {
    const u = (i + 0.5) / 8;
    const nx = w * u;
    const ny = h * (0.78 - u * 0.56) + (rng() - 0.5) * h * 0.14;
    const rad = Math.min(w, h) * (0.28 + rng() * 0.2);
    const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, rad);
    g.addColorStop(0, rgbaCss(pal.nebula, isDark ? 0.22 : 0.14));
    g.addColorStop(1, rgbaCss(pal.nebula, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Precision astrolabe / armillary planisphere arcs & degree ticks
  const cx = w * (0.42 + rng() * 0.16);
  const cy = h * (0.44 + rng() * 0.12);
  const mainR = Math.min(w, h) * (isBanner ? 0.42 : 0.39);

  ctx.save();
  ctx.strokeStyle = rgbaCss(brass, isDark ? 0.55 : 0.52);

  // Outer brass degree ring with 72 calibration ticks
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(cx, cy, mainR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(cx, cy, mainR * 0.93, 0, Math.PI * 2);
  ctx.stroke();

  for (let t = 0; t < 72; t += 1) {
    const a = (t / 72) * Math.PI * 2;
    const isMajor = t % 6 === 0;
    const r0 = mainR * (isMajor ? 0.89 : 0.93);
    const r1 = mainR;
    ctx.strokeStyle = rgbaCss(brass, isMajor ? 0.68 : 0.36);
    ctx.lineWidth = isMajor ? 1.15 : 0.7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Eccentric ecliptic & stereographic horizon rings
  const eclipticOffX = (rng() - 0.5) * mainR * 0.28;
  const eclipticOffY = (rng() - 0.5) * mainR * 0.24;
  ctx.strokeStyle = rgbaCss(brass, 0.46);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx + eclipticOffX, cy + eclipticOffY, mainR * 0.76, 0, Math.PI * 2);
  ctx.stroke();

  // Tilted armillary ellipses
  for (const tilt of [-0.42, 0.58]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.strokeStyle = rgbaCss(brass, 0.32);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, mainR * 0.92, mainR * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Cardinal crosshair meridians
  ctx.strokeStyle = rgbaCss(brass, 0.24);
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.stroke();

  // 3. Stars & delicate constellation filaments
  const anchorCount = 14;
  const anchorPts: { x: number; y: number }[] = [];
  for (let i = 0; i < anchorCount; i += 1) {
    const sx = w * (0.08 + rng() * 0.84);
    const sy = h * (0.1 + rng() * 0.8);
    anchorPts.push({ x: sx, y: sy });

    const flare = 4 + rng() * 5;
    ctx.fillStyle = rgbaCss(starCol, 0.82);
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5 + rng() * 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 4-point cartographic star flare
    ctx.strokeStyle = rgbaCss(starCol, 0.56);
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(sx - flare, sy);
    ctx.lineTo(sx + flare, sy);
    ctx.moveTo(sx, sy - flare);
    ctx.lineTo(sx, sy + flare);
    ctx.stroke();
  }

  // Connect nearest neighbor anchor stars into subtle constellations
  ctx.strokeStyle = rgbaCss(brass, 0.3);
  ctx.lineWidth = 0.7;
  for (let i = 0; i < anchorCount - 1; i += 1) {
    const a = anchorPts[i];
    const b = anchorPts[i + 1];
    if (!a || !b) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) < Math.min(w, h) * 0.48) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  // Background pinpoint starfield
  for (let i = 0; i < 110; i += 1) {
    const sx = rng() * w;
    const sy = rng() * h;
    ctx.fillStyle = rgbaCss(starCol, 0.25 + rng() * 0.5);
    ctx.beginPath();
    ctx.arc(sx, sy, 0.5 + rng() * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  applyVignette(ctx, w, h, skyBot, isDark ? 0.3 : 0.16, 0.34);
  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x412c, isDark ? 5.5 : 7.5, 1.5);
}

// ============================================================================
// Style 29: Op-Art Silk-Screen Wave Moiré & Phase Interference
// ============================================================================

interface MoirePalette {
  name: string;
  paperLight: Rgb;
  paperDark: Rgb;
  inkA: Rgb;
  inkB: Rgb;
  inkC: Rgb;
}

const MOIRE_PALETTES: NonEmptyArray<MoirePalette> = [
  {
    name: 'cobalt-ochre-paper',
    paperLight: [238, 234, 222],
    paperDark: [26, 30, 38],
    inkA: [52, 88, 146],
    inkB: [198, 138, 66],
    inkC: [84, 128, 142],
  },
  {
    name: 'obsidian-champagne-silk',
    paperLight: [236, 232, 224],
    paperDark: [22, 24, 28],
    inkA: [122, 134, 154],
    inkB: [214, 184, 118],
    inkC: [84, 96, 114],
  },
  {
    name: 'vermilion-teal-linen',
    paperLight: [238, 233, 224],
    paperDark: [28, 30, 32],
    inkA: [48, 118, 122],
    inkB: [194, 86, 62],
    inkC: [98, 138, 132],
  },
  {
    name: 'forest-sand-moire',
    paperLight: [236, 232, 218],
    paperDark: [24, 32, 28],
    inkA: [64, 108, 84],
    inkB: [188, 154, 92],
    inkC: [96, 136, 118],
  },
];

function renderMoireInterference(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(MOIRE_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x1947c5d2);

  const paper = isDark ? pal.paperDark : pal.paperLight;
  const inkA = isDark ? scaleRgb(pal.inkA, 1.15) : pal.inkA;
  const inkB = isDark ? scaleRgb(pal.inkB, 1.05) : pal.inkB;
  const inkC = isDark ? scaleRgb(pal.inkC, 1.12) : pal.inkC;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, rgbCss(scaleRgb(paper, isDark ? 1.08 : 1.02)));
  bg.addColorStop(1, rgbCss(scaleRgb(paper, isDark ? 0.9 : 0.96)));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const subMode = resolved.subModeIndex % 2;
  ctx.save();
  ctx.lineCap = 'round';

  if (subMode === 0) {
    // Superposed phase-warped sine wave families creating silk-screen moiré bands
    const drawWaveFamily = (
      col: Rgb,
      alpha: number,
      lineCount: number,
      amp: number,
      freq: number,
      phaseShift: number,
      tiltOffset: number,
    ) => {
      ctx.strokeStyle = rgbaCss(col, alpha);
      ctx.lineWidth = 1.15;
      for (let i = -8; i < lineCount + 8; i += 1) {
        const baseRatio = i / lineCount;
        ctx.beginPath();
        const steps = 64;
        for (let s = 0; s <= steps; s += 1) {
          const u = s / steps;
          const x = u * w;
          const y =
            baseRatio * h +
            (u - 0.5) * tiltOffset * h +
            Math.sin(u * Math.PI * freq + phaseShift + baseRatio * 3.1) * amp +
            Math.cos(u * Math.PI * (freq * 0.6) - phaseShift) * amp * 0.4;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const count = resolved.variant === 'banner' ? 44 : 58;
    const p0 = rng() * Math.PI * 2;
    drawWaveFamily(inkA, 0.52, count, h * 0.08, 2.2, p0, -0.06);
    drawWaveFamily(inkB, 0.48, count + 5, h * 0.085, 2.38, p0 + 0.45, 0.08);
    drawWaveFamily(inkC, 0.36, count - 3, h * 0.065, 1.9, p0 + 1.1, -0.02);
  } else {
    // Dual eccentric concentric ripple interference centers
    const c1x = w * (0.34 + (rng() - 0.5) * 0.12);
    const c1y = h * (0.48 + (rng() - 0.5) * 0.14);
    const c2x = w * (0.66 + (rng() - 0.5) * 0.12);
    const c2y = h * (0.52 + (rng() - 0.5) * 0.14);
    const maxR = Math.hypot(w, h) * 0.85;

    const drawRings = (cx: number, cy: number, col: Rgb, step: number, alpha: number) => {
      ctx.strokeStyle = rgbaCss(col, alpha);
      ctx.lineWidth = 1.1;
      for (let r = step; r < maxR; r += step) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const stepBase = Math.max(6, Math.min(w, h) * 0.019);
    drawRings(c1x, c1y, inkA, stepBase, 0.52);
    drawRings(c2x, c2y, inkB, stepBase * 1.07, 0.48);
    drawRings((c1x + c2x) * 0.5, (c1y + c2y) * 0.5, inkC, stepBase * 1.15, 0.24);
  }

  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x337a, isDark ? 6 : 8, 1.8);
}

// ============================================================================
// Style 30: Architectural Isometric Axonometric Grid & Shadow Play
// ============================================================================

interface IsometricPalette {
  name: string;
  bgLight: Rgb;
  bgDark: Rgb;
  topFace: Rgb;
  leftFace: Rgb;
  rightFace: Rgb;
  accentTop: Rgb;
  edgeLight: Rgb;
  edgeDark: Rgb;
}

const ISOMETRIC_PALETTES: NonEmptyArray<IsometricPalette> = [
  {
    name: 'mediterranean-sand-cobalt',
    bgLight: [232, 226, 212],
    bgDark: [26, 32, 42],
    topFace: [234, 224, 202],
    leftFace: [152, 174, 194],
    rightFace: [72, 102, 138],
    accentTop: [204, 146, 76],
    edgeLight: [56, 72, 92],
    edgeDark: [204, 212, 222],
  },
  {
    name: 'terracotta-olive-cream',
    bgLight: [236, 229, 214],
    bgDark: [32, 30, 28],
    topFace: [236, 226, 204],
    leftFace: [192, 122, 92],
    rightFace: [108, 124, 92],
    accentTop: [196, 98, 68],
    edgeLight: [64, 52, 42],
    edgeDark: [212, 198, 174],
  },
  {
    name: 'concrete-amber-slate',
    bgLight: [228, 228, 224],
    bgDark: [28, 30, 34],
    topFace: [226, 224, 216],
    leftFace: [156, 162, 168],
    rightFace: [84, 92, 102],
    accentTop: [216, 166, 82],
    edgeLight: [48, 52, 58],
    edgeDark: [196, 200, 206],
  },
  {
    name: 'obsidian-copper-teal',
    bgLight: [230, 232, 228],
    bgDark: [22, 28, 30],
    topFace: [176, 196, 190],
    leftFace: [88, 134, 130],
    rightFace: [44, 72, 76],
    accentTop: [208, 134, 88],
    edgeLight: [34, 48, 52],
    edgeDark: [196, 214, 208],
  },
];

function renderSolLewittIsometric(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(ISOMETRIC_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x7b3e112c);

  const mul = isDark ? 0.58 : 1;
  const bg = isDark ? pal.bgDark : pal.bgLight;
  const topCol = isDark ? scaleRgb(pal.topFace, mul) : pal.topFace;
  const leftCol = isDark ? scaleRgb(pal.leftFace, mul) : pal.leftFace;
  const rightCol = isDark ? scaleRgb(pal.rightFace, mul) : pal.rightFace;
  const accentTop = isDark ? scaleRgb(pal.accentTop, 0.88) : pal.accentTop;
  const edgeCol = isDark ? pal.edgeDark : pal.edgeLight;

  ctx.fillStyle = rgbCss(bg);
  ctx.fillRect(0, 0, w, h);

  const unit = Math.min(w, h) * (resolved.variant === 'banner' ? 0.14 : 0.11);
  const dx = unit * 0.8660254;
  const dy = unit * 0.5;
  const gridRange = 12;
  const originX = w * 0.5;
  const originY = h * 0.12;
  const seed = resolved.hash ^ 0x3314;
  const ox = rng() * 6;
  const oy = rng() * 6;

  ctx.save();
  ctx.lineJoin = 'round';

  // Painter's algorithm back-to-front over isometric (ix + iy)
  for (let ix = -gridRange; ix <= gridRange; ix += 1) {
    for (let iy = -gridRange; iy <= gridRange; iy += 1) {
      const screenX = originX + (ix - iy) * dx;
      const screenY = originY + (ix + iy) * dy;
      if (screenX < -dx * 2 || screenX > w + dx * 2) continue;
      if (screenY < -dy * 6 || screenY > h + unit * 6) continue;

      const n = fbm2D(ix * 0.22 + ox, iy * 0.22 + oy, seed);
      const levels = Math.floor(n * 5) + 1;
      const colHeight = levels * unit * 0.42;
      const topY = screenY - colHeight;
      const isAccent = n > 0.66 || ((ix + iy * 3) % 11 === 0 && n > 0.45);
      const roofCol = isAccent ? accentTop : topCol;

      // Top diamond face
      ctx.beginPath();
      ctx.moveTo(screenX, topY - dy);
      ctx.lineTo(screenX + dx, topY);
      ctx.lineTo(screenX, topY + dy);
      ctx.lineTo(screenX - dx, topY);
      ctx.closePath();
      ctx.fillStyle = rgbCss(roofCol);
      ctx.fill();
      ctx.strokeStyle = rgbaCss(edgeCol, 0.28);
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Left sunlit/mid face
      const dropH = colHeight + unit * 2.5;
      ctx.beginPath();
      ctx.moveTo(screenX - dx, topY);
      ctx.lineTo(screenX, topY + dy);
      ctx.lineTo(screenX, topY + dy + dropH);
      ctx.lineTo(screenX - dx, topY + dropH);
      ctx.closePath();
      ctx.fillStyle = rgbCss(leftCol);
      ctx.fill();
      ctx.stroke();

      // Right shaded face
      ctx.beginPath();
      ctx.moveTo(screenX, topY + dy);
      ctx.lineTo(screenX + dx, topY);
      ctx.lineTo(screenX + dx, topY + dropH);
      ctx.lineTo(screenX, topY + dy + dropH);
      ctx.closePath();
      ctx.fillStyle = rgbCss(rightCol);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x55a9, isDark ? 6 : 7.5, 1.5);
}

// ============================================================================
// Style 31: Generative Perlin Curl-Noise Silk Strands
// ============================================================================

interface FlowFieldPalette {
  name: string;
  paperLight: Rgb;
  paperDark: Rgb;
  strands: readonly [Rgb, Rgb, Rgb, Rgb];
}

const FLOW_FIELD_PALETTES: NonEmptyArray<FlowFieldPalette> = [
  {
    name: 'cobalt-gold-vellum',
    paperLight: [238, 234, 222],
    paperDark: [24, 29, 38],
    strands: [
      [52, 88, 146],
      [104, 144, 178],
      [212, 166, 78],
      [172, 108, 72],
    ],
  },
  {
    name: 'terracotta-sage-linen',
    paperLight: [238, 232, 220],
    paperDark: [28, 32, 30],
    strands: [
      [188, 92, 64],
      [96, 138, 118],
      [212, 168, 98],
      [68, 96, 88],
    ],
  },
  {
    name: 'obsidian-jade-amber',
    paperLight: [234, 234, 226],
    paperDark: [20, 26, 28],
    strands: [
      [66, 142, 124],
      [126, 182, 162],
      [224, 174, 92],
      [48, 96, 108],
    ],
  },
  {
    name: 'plum-ochre-ivory',
    paperLight: [240, 234, 226],
    paperDark: [30, 24, 34],
    strands: [
      [118, 82, 136],
      [178, 126, 144],
      [218, 172, 98],
      [78, 96, 134],
    ],
  },
];

function renderFlowFieldRibbon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(FLOW_FIELD_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x91e4a2b7);

  const paper = isDark ? pal.paperDark : pal.paperLight;
  const strands: readonly [Rgb, Rgb, Rgb, Rgb] = isDark
    ? [
        scaleRgb(pal.strands[0], 1.04),
        scaleRgb(pal.strands[1], 1.04),
        scaleRgb(pal.strands[2], 1.04),
        scaleRgb(pal.strands[3], 1.04),
      ]
    : pal.strands;

  const bg = ctx.createRadialGradient(
    w * 0.48,
    h * 0.45,
    0,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78,
  );
  bg.addColorStop(0, rgbCss(scaleRgb(paper, isDark ? 1.15 : 1.02)));
  bg.addColorStop(1, rgbCss(scaleRgb(paper, isDark ? 0.85 : 0.94)));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const seed = resolved.hash ^ 0x2279;
  const ox = rng() * 6;
  const oy = rng() * 6;
  const strandCount = resolved.variant === 'banner' ? 250 : 210;
  const stepDist = Math.min(w, h) * 0.022;
  const maxSteps = 30;
  const aspect = w / Math.max(1, h);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < strandCount; i += 1) {
    let x = (rng() * 1.16 - 0.08) * w;
    let y = (rng() * 1.16 - 0.08) * h;

    const ptsX: number[] = [x];
    const ptsY: number[] = [y];
    let lastAngle = 0;

    for (let s = 0; s < maxSteps; s += 1) {
      const nx = (x / w) * aspect * 1.6 + ox;
      const ny = (y / h) * 1.6 + oy;
      const [vx, vy] = curlNoise2D(nx, ny, seed, 0.015);
      const len = Math.hypot(vx, vy) || 0.0001;
      const dx = (vx / len) * stepDist;
      const dy = (vy / len) * stepDist;
      lastAngle = Math.atan2(dy, dx);
      x += dx;
      y += dy;
      ptsX.push(x);
      ptsY.push(y);
      if (x < -40 || x > w + 40 || y < -40 || y > h + 40) break;
    }

    if (ptsX.length < 5) continue;

    // Color ribbon according to curl angle & seeded harmonic
    const angleNorm = (lastAngle + Math.PI) / (Math.PI * 2);
    const cIdx = Math.floor((angleNorm * 3.99 + rng() * 0.4) % 4);
    const col = strands[cIdx] ?? strands[0];
    const maxW = 1.6 + rng() * 3.8;
    const baseAlpha = (isDark ? 0.36 : 0.42) + rng() * 0.28;

    for (let s = 0; s < ptsX.length - 1; s += 1) {
      const prog = (s + 0.5) / (ptsX.length - 1);
      const taper = Math.sin(prog * Math.PI);
      ctx.strokeStyle = rgbaCss(col, baseAlpha * (0.4 + taper * 0.6));
      ctx.lineWidth = Math.max(0.5, maxW * taper);
      ctx.beginPath();
      ctx.moveTo(ptsX[s] ?? 0, ptsY[s] ?? 0);
      ctx.lineTo(ptsX[s + 1] ?? 0, ptsY[s + 1] ?? 0);
      ctx.stroke();
    }

    // Occasional luminous silk filament along centerline
    if (i % 6 === 0) {
      ctx.strokeStyle = rgbaCss(mixRgb(col, [252, 248, 236], 0.5), 0.36);
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (let s = 0; s < ptsX.length; s += 1) {
        if (s === 0) ctx.moveTo(ptsX[s] ?? 0, ptsY[s] ?? 0);
        else ctx.lineTo(ptsX[s] ?? 0, ptsY[s] ?? 0);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x6281, isDark ? 6 : 8, 1.8);
}

// ============================================================================
// Style 32: Long-Exposure Pinhole Solargraph & Light Arcs
// ============================================================================

interface SolargraphPalette {
  name: string;
  skyTop: Rgb;
  skyMid: Rgb;
  skyHorizon: Rgb;
  trailCore: Rgb;
  trailWarm: Rgb;
  landSilhouette: Rgb;
}

const SOLARGRAPH_PALETTES: NonEmptyArray<SolargraphPalette> = [
  {
    name: 'nordic-solstice-amber',
    skyTop: [22, 34, 54],
    skyMid: [54, 78, 108],
    skyHorizon: [164, 126, 98],
    trailCore: [252, 224, 158],
    trailWarm: [234, 146, 84],
    landSilhouette: [18, 24, 32],
  },
  {
    name: 'arctic-cyan-rose',
    skyTop: [24, 42, 58],
    skyMid: [66, 112, 134],
    skyHorizon: [194, 148, 138],
    trailCore: [246, 236, 206],
    trailWarm: [228, 146, 128],
    landSilhouette: [20, 32, 42],
  },
  {
    name: 'desert-indigo-copper',
    skyTop: [26, 24, 48],
    skyMid: [76, 66, 104],
    skyHorizon: [186, 112, 78],
    trailCore: [250, 212, 146],
    trailWarm: [224, 124, 78],
    landSilhouette: [24, 20, 28],
  },
  {
    name: 'nocturne-gold-violet',
    skyTop: [24, 28, 44],
    skyMid: [64, 72, 104],
    skyHorizon: [158, 138, 116],
    trailCore: [248, 226, 168],
    trailWarm: [216, 162, 104],
    landSilhouette: [18, 20, 28],
  },
];

function renderSolargraphTrails(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(SOLARGRAPH_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x3b819e2c);
  const scale = isDark ? 0.84 : 1;
  const tone = (c: Rgb): Rgb => (isDark ? scaleRgb(c, scale) : c);

  const skyTop = tone(pal.skyTop);
  const skyMid = tone(pal.skyMid);
  const skyHorizon = tone(pal.skyHorizon);
  const land = tone(pal.landSilhouette);

  // 1. Pinhole long-exposure twilight sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.88);
  skyGrad.addColorStop(0, rgbCss(skyTop));
  skyGrad.addColorStop(0.54, rgbCss(skyMid));
  skyGrad.addColorStop(1, rgbCss(skyHorizon));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Render solar trails onto an offscreen buffer for authentic optical halation bloom
  const trailWork = createWorkCanvas(w, h, true);
  if (!trailWork) return;
  const { canvas: trailCanvas, ctx: tCtx } = trailWork;

  const trailCount = resolved.variant === 'banner' ? 28 : 34;
  const apexX = w * (0.42 + rng() * 0.16);
  const cloudSeed = resolved.hash ^ 0x44f9;

  tCtx.save();
  tCtx.lineCap = 'round';

  for (let i = 0; i < trailCount; i += 1) {
    const t = i / (trailCount - 1);
    const edgeY = h * lerp(0.84, 0.34, t);
    const peakLift = h * lerp(0.24, 0.72, Math.pow(t, 0.88));
    const trailCol = mixRgb(pal.trailWarm, pal.trailCore, t * 0.75 + rng() * 0.25);

    const segs = 64;
    for (let s = 0; s < segs; s += 1) {
      const u0 = s / segs;
      const u1 = (s + 1) / segs;
      const um = (u0 + u1) * 0.5;

      // Authentic solargraph cloud-interruption gaps along each daily sun arc
      const cloudCover = fbm2D(um * 4.2 + i * 0.27, t * 3.8 + 1.2, cloudSeed);
      if (cloudCover < 0.33) continue;

      const intensity = smoothstep(0.33, 0.72, cloudCover);
      const x0 = lerp(-w * 0.05, w * 1.05, u0);
      const x1 = lerp(-w * 0.05, w * 1.05, u1);
      const dx0 = (x0 - apexX) / (w * 0.55);
      const dx1 = (x1 - apexX) / (w * 0.55);
      const y0 = edgeY - peakLift * Math.max(0, 1 - dx0 * dx0 * 0.72);
      const y1 = edgeY - peakLift * Math.max(0, 1 - dx1 * dx1 * 0.72);

      tCtx.strokeStyle = rgbaCss(trailCol, 0.28 + intensity * 0.58);
      tCtx.lineWidth = 1.1 + intensity * 1.8;
      tCtx.beginPath();
      tCtx.moveTo(x0, y0);
      tCtx.lineTo(x1, y1);
      tCtx.stroke();
    }
  }
  tCtx.restore();

  // Soft screen halation halo underneath crisp solar arcs
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.filter = 'blur(5px)';
  ctx.globalAlpha = isDark ? 0.52 : 0.65;
  ctx.drawImage(trailCanvas, 0, 0);
  ctx.filter = 'none';
  ctx.globalAlpha = isDark ? 0.84 : 0.92;
  ctx.drawImage(trailCanvas, 0, 0);
  ctx.restore();

  // 3. Dark foreground horizon mountain / ridge silhouette anchoring the pinhole exposure
  const horizonBaseY = h * 0.82;
  ctx.fillStyle = rgbCss(land);
  ctx.beginPath();
  ctx.moveTo(-8, h + 8);
  const hSteps = 44;
  for (let s = 0; s <= hSteps; s += 1) {
    const u = s / hSteps;
    const ridge = fbm2D(u * 3.6 + 2.1, 4.7, resolved.hash ^ 0x1923) * h * 0.14;
    ctx.lineTo(u * w, horizonBaseY - ridge + h * 0.05);
  }
  ctx.lineTo(w + 8, h + 8);
  ctx.closePath();
  ctx.fill();

  applyVignette(ctx, w, h, land, isDark ? 0.42 : 0.34, 0.24);
  applyFilmGrain35mm(ctx, w, h, resolved.hash ^ 0x9c12, isDark ? 12 : 14, 0.2);

  disposeCanvas(trailCanvas);
}

// ============================================================================
// Exported Optics & Cartography Style Definitions (6)
// ============================================================================

export const OPTICS_CARTOGRAPHY_STYLES: readonly StyleDefinition[] = [
  {
    id: 'topographic-atlas',
    render: renderTopographicAtlas,
    fallback: (resolved, isDark) => {
      const p = pick(TOPOGRAPHIC_PALETTES, resolved.paletteIndex);
      const hyps = isDark ? p.hypsometricDark : p.hypsometricLight;
      return `linear-gradient(145deg, ${rgbCss(hyps[0])} 0%, ${rgbCss(hyps[1])} 42%, ${rgbCss(hyps[2])} 76%, ${rgbCss(hyps[3])} 100%)`;
    },
  },
  {
    id: 'celestial-astrolabe',
    render: renderCelestialAstrolabe,
    fallback: (resolved, isDark) => {
      const p = pick(CELESTIAL_PALETTES, resolved.paletteIndex);
      const top = isDark ? p.skyTopDark : p.skyTopLight;
      const bot = isDark ? p.skyBotDark : p.skyBotLight;
      const brass = isDark ? p.brassDark : p.brassLight;
      return `radial-gradient(circle at 50% 50%, ${rgbaCss(brass, 0.22)}, transparent 62%), linear-gradient(145deg, ${rgbCss(top)} 0%, ${rgbCss(bot)} 100%)`;
    },
  },
  {
    id: 'moire-interference',
    render: renderMoireInterference,
    fallback: (resolved, isDark) => {
      const p = pick(MOIRE_PALETTES, resolved.paletteIndex);
      const paper = isDark ? p.paperDark : p.paperLight;
      return `radial-gradient(ellipse 62% 58% at 36% 48%, ${rgbaCss(p.inkA, 0.24)}, transparent 72%), radial-gradient(ellipse 62% 58% at 64% 52%, ${rgbaCss(p.inkB, 0.22)}, transparent 72%), ${rgbCss(paper)}`;
    },
  },
  {
    id: 'sol-lewitt-isometric',
    render: renderSolLewittIsometric,
    fallback: (resolved, isDark) => {
      const p = pick(ISOMETRIC_PALETTES, resolved.paletteIndex);
      const s = isDark ? 0.58 : 1;
      return `linear-gradient(135deg, ${rgbCss(scaleRgb(p.topFace, s))} 0%, ${rgbCss(scaleRgb(p.leftFace, s))} 52%, ${rgbCss(scaleRgb(p.rightFace, s))} 100%)`;
    },
  },
  {
    id: 'flow-field-ribbon',
    render: renderFlowFieldRibbon,
    fallback: (resolved, isDark) => {
      const p = pick(FLOW_FIELD_PALETTES, resolved.paletteIndex);
      const paper = isDark ? p.paperDark : p.paperLight;
      return `radial-gradient(ellipse 58% 58% at 42% 44%, ${rgbaCss(p.strands[0], 0.28)}, transparent 72%), radial-gradient(ellipse 56% 56% at 66% 56%, ${rgbaCss(p.strands[2], 0.26)}, transparent 72%), ${rgbCss(paper)}`;
    },
  },
  {
    id: 'solargraph-trails',
    render: renderSolargraphTrails,
    fallback: (resolved, isDark) => {
      const p = pick(SOLARGRAPH_PALETTES, resolved.paletteIndex);
      const s = isDark ? 0.84 : 1;
      return `radial-gradient(ellipse 68% 46% at 50% 56%, ${rgbaCss(p.trailWarm, 0.44)}, transparent 70%), linear-gradient(to bottom, ${rgbCss(scaleRgb(p.skyTop, s))} 0%, ${rgbCss(scaleRgb(p.skyMid, s))} 56%, ${rgbCss(scaleRgb(p.skyHorizon, s))} 88%, ${rgbCss(scaleRgb(p.landSilhouette, s))} 100%)`;
    },
  },
];
