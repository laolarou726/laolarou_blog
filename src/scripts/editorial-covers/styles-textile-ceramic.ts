import {
  applyCanvasWeave,
  applyFilmGrain35mm,
  applyPaperTexture,
  applyVignette,
  clamp,
  createPrng,
  createWorkCanvas,
  disposeCanvas,
  fbm2D,
  hash2D,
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
// Style 21: Kintsugi Urushi Lacquer & Gold-Seam Celadon
// ============================================================================

interface KintsugiPalette {
  name: string;
  glazeLight: Rgb;
  glazeMid: Rgb;
  glazeDark: Rgb;
  urushi: Rgb;
  goldBase: Rgb;
  goldBright: Rgb;
}

const KINTSUGI_PALETTES: NonEmptyArray<KintsugiPalette> = [
  {
    name: 'celadon-gold-kiln',
    glazeLight: [168, 194, 180],
    glazeMid: [112, 146, 134],
    glazeDark: [44, 68, 62],
    urushi: [48, 28, 22],
    goldBase: [212, 168, 72],
    goldBright: [248, 224, 146],
  },
  {
    name: 'tenmoku-obsidian-gold',
    glazeLight: [92, 84, 78],
    glazeMid: [54, 48, 44],
    glazeDark: [26, 24, 24],
    urushi: [38, 22, 18],
    goldBase: [218, 174, 74],
    goldBright: [252, 232, 164],
  },
  {
    name: 'porcelain-ivory-gold',
    glazeLight: [236, 231, 218],
    glazeMid: [212, 206, 192],
    glazeDark: [72, 68, 64],
    urushi: [62, 34, 24],
    goldBase: [206, 162, 68],
    goldBright: [246, 220, 142],
  },
  {
    name: 'indigo-glaze-brass',
    glazeLight: [112, 138, 174],
    glazeMid: [58, 84, 122],
    glazeDark: [24, 38, 62],
    urushi: [36, 24, 22],
    goldBase: [214, 178, 88],
    goldBright: [248, 228, 158],
  },
];

function renderKintsugiCeramic(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(KINTSUGI_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x714e82b1);

  const workW = resolved.variant === 'banner' ? 440 : 380;
  const workH = Math.max(140, Math.round((workW * h) / Math.max(1, w)));
  const work = createWorkCanvas(workW, workH, false);
  if (!work) return;
  const { canvas: workCanvas, ctx: wCtx } = work;

  const cols = resolved.variant === 'banner' ? 5 : 4;
  const rows = 3;
  const shardCount = cols * rows;
  const sxArr = new Float32Array(shardCount);
  const syArr = new Float32Array(shardCount);
  const shardTone = new Float32Array(shardCount);
  const aspect = workW / Math.max(1, workH);

  let idx = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      sxArr[idx] = ((c + 0.18 + rng() * 0.64) / cols) * aspect;
      syArr[idx] = (r + 0.18 + rng() * 0.64) / rows;
      shardTone[idx] = (rng() - 0.5) * 0.22;
      idx += 1;
    }
  }

  const glazeA = isDark ? scaleRgb(pal.glazeMid, 0.72) : pal.glazeLight;
  const glazeB = isDark ? pal.glazeDark : pal.glazeMid;
  const warpSeed = resolved.hash ^ 0x993a;

  const img = wCtx.createImageData(workW, workH);
  const data = img.data;

  for (let y = 0; y < workH; y += 1) {
    const ny = y / Math.max(1, workH - 1);
    for (let x = 0; x < workW; x += 1) {
      const nx = (x / Math.max(1, workW - 1)) * aspect;

      // Domain-warped coordinates give realistic organic fracture lines
      const wx = nx + (fbm2D(nx * 3.2, ny * 3.2, warpSeed) - 0.5) * 0.16;
      const wy = ny + (fbm2D(nx * 3.2 + 5.1, ny * 3.2 + 2.3, warpSeed + 41) - 0.5) * 0.16;

      let d1 = 999;
      let d2 = 999;
      let bestShard = 0;

      for (let s = 0; s < shardCount; s += 1) {
        const dx = wx - (sxArr[s] ?? 0);
        const dy = wy - (syArr[s] ?? 0);
        const d = Math.hypot(dx, dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          bestShard = s;
        } else if (d < d2) {
          d2 = d;
        }
      }

      const seamDist = d2 - d1;
      const kilnPool = fbm2D(nx * 2.1 + 1.4, ny * 2.1 + 3.2, warpSeed + 83);
      const toneShift = clamp(kilnPool + (shardTone[bestShard] ?? 0), 0, 1);
      let col = mixRgb(glazeA, glazeB, toneShift);

      // Subtle stoneware iron glaze speckles
      const fleck = hash2D(x, y, warpSeed);
      if (fleck > 0.986) {
        col = scaleRgb(col, 0.72);
      }

      // Gold kintsugi seam & dark urushi lacquer border
      if (seamDist < 0.022) {
        const glint = smoothNoise2D(nx * 14, ny * 14, warpSeed + 121);
        const goldCol = mixRgb(pal.goldBase, pal.goldBright, glint);
        if (seamDist < 0.011) {
          const coreT = 1 - smoothstep(0.004, 0.011, seamDist);
          col = mixRgb(pal.urushi, goldCol, clamp(coreT * 1.15, 0, 1));
        } else {
          const edgeT = 1 - smoothstep(0.011, 0.022, seamDist);
          col = mixRgb(col, pal.urushi, edgeT * 0.55);
        }
      }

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

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x38d2, isDark ? 5 : 6.5, 1.2);

  disposeCanvas(workCanvas);
}

// ============================================================================
// Style 22: Venetian Terrazzo Marble & Mineral Chips
// ============================================================================

interface TerrazzoPalette {
  name: string;
  matrixLight: Rgb;
  matrixDark: Rgb;
  chips: readonly [Rgb, Rgb, Rgb, Rgb, Rgb];
}

const TERRAZZO_PALETTES: NonEmptyArray<TerrazzoPalette> = [
  {
    name: 'travertine-terracotta-sage',
    matrixLight: [234, 228, 216],
    matrixDark: [42, 39, 36],
    chips: [
      [194, 102, 74],
      [112, 146, 126],
      [212, 168, 96],
      [82, 98, 114],
      [244, 240, 232],
    ],
  },
  {
    name: 'charcoal-brass-ivory',
    matrixLight: [228, 226, 220],
    matrixDark: [32, 34, 36],
    chips: [
      [204, 164, 88],
      [86, 94, 104],
      [238, 234, 222],
      [148, 116, 86],
      [54, 62, 72],
    ],
  },
  {
    name: 'blush-ochre-slate',
    matrixLight: [238, 230, 224],
    matrixDark: [42, 34, 36],
    chips: [
      [208, 148, 134],
      [78, 98, 124],
      [218, 178, 112],
      [148, 128, 116],
      [244, 238, 232],
    ],
  },
  {
    name: 'mint-cobalt-cream',
    matrixLight: [232, 234, 228],
    matrixDark: [30, 36, 38],
    chips: [
      [116, 162, 148],
      [58, 94, 142],
      [216, 186, 132],
      [192, 118, 94],
      [242, 242, 236],
    ],
  },
];

function renderTerrazzoAggregate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(TERRAZZO_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x5c2b48e1);
  const matrix = isDark ? pal.matrixDark : pal.matrixLight;

  // 1. Honed cement/travertine matrix base
  ctx.fillStyle = rgbCss(matrix);
  ctx.fillRect(0, 0, w, h);

  // Subtle mineral mottling across the cast slab
  for (let i = 0; i < 12; i += 1) {
    const cx = rng() * w;
    const cy = rng() * h;
    const rad = Math.max(w, h) * (0.2 + rng() * 0.3);
    const tint = scaleRgb(matrix, i % 2 === 0 ? 0.94 : 1.04);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, rgbaCss(tint, 0.35));
    g.addColorStop(1, rgbaCss(tint, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Stratified jittered grid of irregular faceted stone chips
  const cols = resolved.variant === 'banner' ? 16 : 11;
  const rows = resolved.variant === 'banner' ? 6 : 8;
  const cellW = w / cols;
  const cellH = h / rows;

  ctx.save();
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      // Two chips per cell: one primary chunk + one smaller companion shard
      for (let sub = 0; sub < 2; sub += 1) {
        if (sub === 1 && rng() < 0.35) continue;
        const cx = (c + 0.15 + rng() * 0.7) * cellW;
        const cy = (r + 0.15 + rng() * 0.7) * cellH;
        const baseR =
          sub === 0
            ? Math.min(cellW, cellH) * (0.2 + rng() * 0.28)
            : Math.min(cellW, cellH) * (0.09 + rng() * 0.12);

        const sides = 4 + Math.floor(rng() * 4);
        const rot = rng() * Math.PI * 2;
        const stretch = 0.65 + rng() * 0.75;
        const chipBase = pal.chips[Math.floor(rng() * 5)] ?? pal.chips[0];
        const chipCol = isDark ? scaleRgb(chipBase, 0.88) : chipBase;
        const veinCol = scaleRgb(chipCol, isDark ? 1.2 : 0.84);

        ctx.beginPath();
        for (let s = 0; s < sides; s += 1) {
          const a = rot + (s / sides) * Math.PI * 2 + (rng() - 0.5) * 0.35;
          const rad = baseR * (0.68 + rng() * 0.55);
          const vx = cx + Math.cos(a) * rad * stretch;
          const vy = cy + Math.sin(a) * rad;
          if (s === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();

        const grad = ctx.createLinearGradient(cx - baseR, cy - baseR, cx + baseR, cy + baseR);
        grad.addColorStop(0, rgbCss(mixRgb(chipCol, [255, 252, 246], 0.12)));
        grad.addColorStop(0.6, rgbCss(chipCol));
        grad.addColorStop(1, rgbCss(veinCol));
        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp honed stone edge highlight
        ctx.strokeStyle = rgbaCss(scaleRgb(chipCol, 0.75), 0.32);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  }

  // 3. Fine crushed mineral grit flecks throughout the matrix
  for (let i = 0; i < 320; i += 1) {
    const gx = rng() * w;
    const gy = rng() * h;
    const chipCol = pal.chips[i % 5] ?? pal.chips[0];
    ctx.fillStyle = rgbaCss(isDark ? scaleRgb(chipCol, 0.88) : chipCol, 0.65 + rng() * 0.3);
    ctx.beginPath();
    ctx.arc(gx, gy, 0.9 + rng() * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x19a3, isDark ? 6.5 : 8, 1.4);
}

// ============================================================================
// Style 23: Bauhaus / Anni Albers Loom Tapestry & Warp-Weft
// ============================================================================

interface TapestryPalette {
  name: string;
  linenLight: Rgb;
  linenDark: Rgb;
  threads: readonly [Rgb, Rgb, Rgb, Rgb];
}

const TAPESTRY_PALETTES: NonEmptyArray<TapestryPalette> = [
  {
    name: 'albers-ochre-indigo',
    linenLight: [232, 224, 206],
    linenDark: [36, 36, 40],
    threads: [
      [48, 72, 112],
      [204, 148, 66],
      [172, 76, 58],
      [108, 118, 114],
    ],
  },
  {
    name: 'kilim-terracotta-sage',
    linenLight: [234, 226, 212],
    linenDark: [38, 35, 32],
    threads: [
      [182, 86, 62],
      [96, 126, 108],
      [212, 174, 112],
      [64, 62, 66],
    ],
  },
  {
    name: 'nordic-linen-slate',
    linenLight: [232, 230, 222],
    linenDark: [32, 36, 40],
    threads: [
      [68, 92, 114],
      [136, 152, 156],
      [194, 166, 126],
      [46, 58, 74],
    ],
  },
  {
    name: 'botanical-olive-rust',
    linenLight: [230, 224, 208],
    linenDark: [34, 36, 31],
    threads: [
      [88, 112, 72],
      [186, 98, 68],
      [206, 168, 96],
      [62, 78, 68],
    ],
  },
];

function renderWovenTapestry(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(TAPESTRY_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x62a9d31f);
  const baseLinen = isDark ? pal.linenDark : pal.linenLight;
  const threads: readonly [Rgb, Rgb, Rgb, Rgb] = isDark
    ? [
        scaleRgb(pal.threads[0], 0.88),
        scaleRgb(pal.threads[1], 0.88),
        scaleRgb(pal.threads[2], 0.88),
        scaleRgb(pal.threads[3], 0.88),
      ]
    : pal.threads;

  ctx.fillStyle = rgbCss(baseLinen);
  ctx.fillRect(0, 0, w, h);

  const cellW = resolved.variant === 'banner' ? 14 : 16;
  const cellH = 8;
  const cols = Math.ceil(w / cellW) + 1;
  const rows = Math.ceil(h / cellH) + 1;

  // Build structural Anni Albers woven color-block bands
  const bandCount = resolved.variant === 'banner' ? 4 : 6;
  const bandRows = Math.max(4, Math.floor(rows / bandCount));
  const blockSplitA = Math.floor(cols * (0.3 + rng() * 0.2));
  const blockSplitB = Math.floor(cols * (0.6 + rng() * 0.2));

  ctx.save();
  for (let r = 0; r < rows; r += 1) {
    const bandIdx = Math.floor(r / bandRows);
    const bandMod = (bandIdx + Math.floor(rng() * 0.01)) % 3;
    const rowY = r * cellH;
    const rowJitter = (rng() - 0.5) * 0.9;

    for (let c = 0; c < cols; c += 1) {
      const colX = c * cellW;
      // Determine warp vs weft pattern (twill / basket / herringbone weave)
      const isWarpOver =
        bandMod === 0
          ? (r + c) % 2 === 0
          : bandMod === 1
            ? (r + c) % 4 < 2
            : (Math.abs((c % 6) - 3) + r) % 3 === 0;

      // Color block zoning
      let zone = 0;
      if (c < blockSplitA) zone = bandIdx % 4;
      else if (c < blockSplitB) zone = (bandIdx + 1) % 4;
      else zone = (bandIdx + 2) % 4;

      // Accent geometric woven stripe inlays
      const isLoomStripe = r % bandRows === 0 || (bandMod === 2 && (c + r) % 4 === 0);
      const yarnBase = isLoomStripe ? baseLinen : (threads[zone] ?? threads[0]);

      const warpCol = isWarpOver
        ? mixRgb(yarnBase, [252, 248, 240], isDark ? 0.12 : 0.16)
        : scaleRgb(yarnBase, 0.82);

      // Draw soft rounded horizontal weft thread
      ctx.fillStyle = rgbCss(scaleRgb(yarnBase, isWarpOver ? 0.84 : 0.98));
      ctx.fillRect(colX, rowY + rowJitter + 0.6, cellW + 0.4, cellH - 1.2);

      // Draw interlaced vertical warp stitch crest
      if (isWarpOver) {
        const stitchGrad = ctx.createLinearGradient(colX, rowY, colX + cellW, rowY);
        stitchGrad.addColorStop(0, rgbCss(scaleRgb(warpCol, 0.86)));
        stitchGrad.addColorStop(0.5, rgbCss(mixRgb(warpCol, [255, 252, 244], 0.14)));
        stitchGrad.addColorStop(1, rgbCss(scaleRgb(warpCol, 0.82)));
        ctx.fillStyle = stitchGrad;
        ctx.fillRect(colX + 1.5, rowY - 0.6, cellW - 3, cellH + 1.2);
      }

      // Subtle shadow groove between adjacent yarn picks
      ctx.fillStyle = rgbaCss(scaleRgb(yarnBase, 0.55), 0.25);
      ctx.fillRect(colX, rowY + cellH - 1, cellW, 1);
    }
  }
  ctx.restore();

  applyCanvasWeave(ctx, w, h, resolved.hash ^ 0x88e1, isDark ? 5 : 6.5);
}

// ============================================================================
// Style 24: Japanese Indigo Boro & Sashiko Stitched Quilting
// ============================================================================

interface SashikoPalette {
  name: string;
  clothBase: Rgb;
  clothPatchA: Rgb;
  clothPatchB: Rgb;
  thread: Rgb;
}

const SASHIKO_PALETTES: NonEmptyArray<SashikoPalette> = [
  {
    name: 'aizome-indigo-ecru',
    clothBase: [30, 52, 86],
    clothPatchA: [44, 72, 114],
    clothPatchB: [22, 38, 66],
    thread: [236, 228, 208],
  },
  {
    name: 'charcoal-sumi-linen',
    clothBase: [40, 42, 46],
    clothPatchA: [58, 60, 66],
    clothPatchB: [28, 30, 34],
    thread: [228, 220, 204],
  },
  {
    name: 'moss-dyed-hemp',
    clothBase: [44, 68, 56],
    clothPatchA: [64, 92, 76],
    clothPatchB: [30, 48, 40],
    thread: [236, 230, 212],
  },
  {
    name: 'persimmon-kakishibu-cream',
    clothBase: [92, 52, 42],
    clothPatchA: [118, 68, 54],
    clothPatchB: [66, 38, 32],
    thread: [242, 232, 212],
  },
];

function renderSashikoBasting(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(SASHIKO_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x2c8b147a);
  const mul = isDark ? 0.88 : 1;

  const clothBase = scaleRgb(pal.clothBase, mul);
  const patchA = scaleRgb(pal.clothPatchA, mul);
  const patchB = scaleRgb(pal.clothPatchB, mul);
  const thread = isDark ? scaleRgb(pal.thread, 0.9) : pal.thread;

  // 1. Boro patchwork linen ground
  ctx.fillStyle = rgbCss(clothBase);
  ctx.fillRect(0, 0, w, h);

  const patchCount = 4;
  for (let p = 0; p < patchCount; p += 1) {
    const px = rng() * w * 0.65;
    const py = rng() * h * 0.55;
    const pw = w * (0.28 + rng() * 0.36);
    const ph = h * (0.34 + rng() * 0.42);
    const col = p % 2 === 0 ? patchA : patchB;

    ctx.save();
    ctx.fillStyle = rgbaCss(col, 0.72);
    ctx.fillRect(px, py, pw, ph);
    // Soft boro patch edge seam shadow
    ctx.strokeStyle = rgbaCss(scaleRgb(col, 0.65), 0.45);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, py, pw, ph);
    ctx.restore();
  }

  // Subtle fabric fold shadows
  for (let i = 0; i < 6; i += 1) {
    const fx = rng() * w;
    const fy = rng() * h;
    const r = Math.max(w, h) * 0.36;
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, r);
    g.addColorStop(0, rgbaCss(patchB, 0.25));
    g.addColorStop(1, rgbaCss(patchB, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // Apply woven linen texture BEFORE thread stitches so threads sit crisply on top
  applyCanvasWeave(ctx, w, h, resolved.hash ^ 0x771b, isDark ? 7 : 8.5);

  // 2. Crisp unbleached-cotton sashiko running stitches
  const subMode = resolved.subModeIndex % 3;
  const drawRunningDash = (x0: number, y0: number, x1: number, y1: number) => {
    // Thread shadow recess in fabric
    ctx.strokeStyle = rgbaCss(patchB, 0.55);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x0 + 0.6, y0 + 1.0);
    ctx.lineTo(x1 + 0.6, y1 + 1.0);
    ctx.stroke();

    // Bright ecru sashiko cotton thread
    ctx.strokeStyle = rgbaCss(thread, 0.9);
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  ctx.save();
  ctx.lineCap = 'round';

  if (subMode === 0) {
    // Seigaiha concentric stitched wave arcs
    const arcR = Math.min(w, h) * (resolved.variant === 'banner' ? 0.22 : 0.16);
    const stepX = arcR * 1.5;
    const stepY = arcR * 0.52;
    const rows = Math.ceil(h / stepY) + 2;
    const cols = Math.ceil(w / stepX) + 2;

    for (let r = 0; r < rows; r += 1) {
      const stagger = r % 2 === 1 ? stepX * 0.5 : 0;
      const cy = r * stepY;
      for (let c = -1; c < cols; c += 1) {
        const cx = c * stepX + stagger;
        for (let ring = 1; ring <= 3; ring += 1) {
          const rad = (ring / 3) * arcR;
          const dashCount = 4 + ring * 2;
          for (let d = 0; d < dashCount; d += 1) {
            const a0 = Math.PI + (d / dashCount) * Math.PI + 0.05;
            const a1 = Math.PI + ((d + 0.62) / dashCount) * Math.PI;
            drawRunningDash(
              cx + Math.cos(a0) * rad,
              cy + Math.sin(a0) * rad,
              cx + Math.cos(a1) * rad,
              cy + Math.sin(a1) * rad,
            );
          }
        }
      }
    }
  } else if (subMode === 1) {
    // Diamond lattice / Asanoha running-stitch mesh
    const pitch = Math.min(w, h) * (resolved.variant === 'banner' ? 0.18 : 0.13);
    const dashLen = pitch * 0.22;
    const gapLen = pitch * 0.13;
    const step = dashLen + gapLen;

    for (const dir of [-1, 1]) {
      for (let offset = -w; offset < w + h; offset += pitch) {
        const xStart = offset;
        const yStart = dir > 0 ? 0 : h;
        const dx = Math.SQRT1_2;
        const dy = dir * Math.SQRT1_2;
        const total = Math.max(w, h) * 1.6;
        for (let t = 0; t < total; t += step) {
          const x0 = xStart + dx * t;
          const y0 = yStart + dy * t;
          const x1 = x0 + dx * dashLen;
          const y1 = y0 + dy * dashLen;
          if (x1 < -10 || x0 > w + 10 || y1 < -10 || y0 > h + 10) continue;
          drawRunningDash(x0, y0, x1, y1);
        }
      }
    }
  } else {
    // Kaki-no-hana / staggered cross-grid basting stitches
    const step = Math.min(w, h) * (resolved.variant === 'banner' ? 0.13 : 0.1);
    const dashLen = step * 0.54;
    const rows = Math.ceil(h / step) + 1;
    const cols = Math.ceil(w / step) + 1;

    for (let r = 0; r <= rows; r += 1) {
      const y = r * step;
      for (let c = 0; c <= cols; c += 1) {
        const x = c * step;
        if ((r + c) % 2 === 0) {
          drawRunningDash(x - dashLen * 0.5, y, x + dashLen * 0.5, y);
        } else {
          drawRunningDash(x, y - dashLen * 0.5, x, y + dashLen * 0.5);
        }
      }
    }
  }

  ctx.restore();
}

// ============================================================================
// Style 25: Cathedral / Prairie-Style Leaded Architectural Glass
// ============================================================================

interface StainedGlassPalette {
  name: string;
  lead: Rgb;
  panes: readonly [Rgb, Rgb, Rgb, Rgb, Rgb];
}

const STAINED_GLASS_PALETTES: NonEmptyArray<StainedGlassPalette> = [
  {
    name: 'amber-cobalt-cathedral',
    lead: [26, 28, 32],
    panes: [
      [56, 102, 168],
      [226, 174, 88],
      [112, 158, 172],
      [194, 98, 72],
      [238, 224, 188],
    ],
  },
  {
    name: 'prairie-olive-ochre',
    lead: [30, 30, 28],
    panes: [
      [112, 146, 98],
      [218, 168, 86],
      [188, 108, 72],
      [234, 226, 198],
      [78, 112, 104],
    ],
  },
  {
    name: 'twilight-plum-gold',
    lead: [24, 22, 30],
    panes: [
      [98, 76, 134],
      [224, 178, 98],
      [152, 118, 168],
      [64, 92, 136],
      [236, 206, 168],
    ],
  },
  {
    name: 'sea-glass-verdigris',
    lead: [24, 32, 34],
    panes: [
      [88, 152, 148],
      [148, 196, 184],
      [224, 214, 182],
      [56, 104, 126],
      [186, 164, 116],
    ],
  },
];

function renderStainedGlassLead(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(STAINED_GLASS_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x67b2104e);

  const workW = resolved.variant === 'banner' ? 440 : 380;
  const workH = Math.max(140, Math.round((workW * h) / Math.max(1, w)));
  const work = createWorkCanvas(workW, workH, false);
  if (!work) return;
  const { canvas: workCanvas, ctx: wCtx } = work;

  const subMode = resolved.subModeIndex % 2;
  const mul = isDark ? 0.8 : 1;
  const lead = pal.lead;
  const panes: readonly [Rgb, Rgb, Rgb, Rgb, Rgb] = isDark
    ? [
        scaleRgb(pal.panes[0], mul),
        scaleRgb(pal.panes[1], mul),
        scaleRgb(pal.panes[2], mul),
        scaleRgb(pal.panes[3], mul),
        scaleRgb(pal.panes[4], mul),
      ]
    : pal.panes;
  const img = wCtx.createImageData(workW, workH);
  const data = img.data;
  const aspect = workW / Math.max(1, workH);
  const seed = resolved.hash ^ 0x45d1;

  if (subMode === 0) {
    // Organic Voronoi cathedral panes with seeded-glass ripples & patinated lead cames
    const cols = resolved.variant === 'banner' ? 6 : 5;
    const rows = 4;
    const count = cols * rows;
    const pxArr = new Float32Array(count);
    const pyArr = new Float32Array(count);
    const pColor = new Uint8Array(count);

    let i = 0;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        pxArr[i] = ((c + 0.15 + rng() * 0.7) / cols) * aspect;
        pyArr[i] = (r + 0.15 + rng() * 0.7) / rows;
        pColor[i] = Math.floor(rng() * 5);
        i += 1;
      }
    }

    for (let y = 0; y < workH; y += 1) {
      const ny = y / Math.max(1, workH - 1);
      for (let x = 0; x < workW; x += 1) {
        const nx = (x / Math.max(1, workW - 1)) * aspect;
        let d1 = 999;
        let d2 = 999;
        let best = 0;
        for (let k = 0; k < count; k += 1) {
          const d = Math.hypot(nx - (pxArr[k] ?? 0), ny - (pyArr[k] ?? 0));
          if (d < d1) {
            d2 = d1;
            d1 = d;
            best = k;
          } else if (d < d2) {
            d2 = d;
          }
        }

        const seam = d2 - d1;
        const baseCol = panes[pColor[best] ?? 0] ?? panes[0];
        // Seeded glass wavy internal refraction & studio backlight falloff
        const ripple = smoothNoise2D(nx * 11, ny * 11, seed);
        const backlight = 1.08 - d1 * 1.1 + (ripple - 0.5) * 0.22;
        let col = scaleRgb(baseCol, clamp(backlight, 0.68, 1.18));

        // Lead came border with subtle metallic bevel
        if (seam < 0.018) {
          const cameT = 1 - smoothstep(0.01, 0.018, seam);
          col = mixRgb(col, lead, cameT);
        }

        const p = (y * workW + x) * 4;
        data[p] = col[0];
        data[p + 1] = col[1];
        data[p + 2] = col[2];
        data[p + 3] = 255;
      }
    }
    wCtx.putImageData(img, 0, 0);
  } else {
    // Frank Lloyd Wright Prairie-style architectural leaded geometric panes
    wCtx.fillStyle = rgbCss(panes[3]);
    wCtx.fillRect(0, 0, workW, workH);

    const gridCols = resolved.variant === 'banner' ? 10 : 7;
    const gridRows = 5;
    const cw = workW / gridCols;
    const ch = workH / gridRows;

    for (let r = 0; r < gridRows; r += 1) {
      for (let c = 0; c < gridCols; c += 1) {
        const x = c * cw;
        const y = r * ch;
        const col = panes[(r * 3 + c * 2 + Math.floor(rng() * 3)) % 5] ?? panes[0];
        const g = wCtx.createRadialGradient(
          x + cw * 0.45,
          y + ch * 0.45,
          0,
          x + cw * 0.5,
          y + ch * 0.5,
          Math.max(cw, ch) * 0.9,
        );
        g.addColorStop(0, rgbCss(scaleRgb(col, 1.1)));
        g.addColorStop(1, rgbCss(scaleRgb(col, 0.82)));
        wCtx.fillStyle = g;
        wCtx.fillRect(x, y, cw + 0.5, ch + 0.5);

        // Nested Prairie jewel diamond or stepped inset
        if (rng() > 0.45) {
          const insetCol = panes[(r + c + 2) % 5] ?? panes[1];
          wCtx.fillStyle = rgbCss(insetCol);
          wCtx.beginPath();
          wCtx.moveTo(x + cw * 0.5, y + ch * 0.16);
          wCtx.lineTo(x + cw * 0.84, y + ch * 0.5);
          wCtx.lineTo(x + cw * 0.5, y + ch * 0.84);
          wCtx.lineTo(x + cw * 0.16, y + ch * 0.5);
          wCtx.closePath();
          wCtx.fill();
          wCtx.strokeStyle = rgbCss(lead);
          wCtx.lineWidth = 2.4;
          wCtx.stroke();
        }
      }
    }

    // Crisp horizontal & vertical leaded cames
    wCtx.strokeStyle = rgbCss(lead);
    wCtx.lineWidth = 3.2;
    for (let c = 0; c <= gridCols; c += 1) {
      wCtx.beginPath();
      wCtx.moveTo(c * cw, 0);
      wCtx.lineTo(c * cw, workH);
      wCtx.stroke();
    }
    for (let r = 0; r <= gridRows; r += 1) {
      wCtx.beginPath();
      wCtx.moveTo(0, r * ch);
      wCtx.lineTo(workW, r * ch);
      wCtx.stroke();
    }
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workCanvas, 0, 0, workW, workH, 0, 0, w, h);

  applyVignette(ctx, w, h, lead, isDark ? 0.32 : 0.2, 0.3);
  applyFilmGrain35mm(ctx, w, h, resolved.hash ^ 0x993d, isDark ? 6 : 7.5, 0.12);

  disposeCanvas(workCanvas);
}

// ============================================================================
// Style 26: Geometric Wood Marquetry & Parquet Veneer
// ============================================================================

interface MarquetryPalette {
  name: string;
  woods: readonly [Rgb, Rgb, Rgb, Rgb];
  joinery: Rgb;
}

const MARQUETRY_PALETTES: NonEmptyArray<MarquetryPalette> = [
  {
    name: 'walnut-oak-ash',
    woods: [
      [104, 72, 48],
      [172, 134, 88],
      [212, 186, 142],
      [74, 52, 36],
    ],
    joinery: [38, 28, 20],
  },
  {
    name: 'ebony-teak-maple',
    woods: [
      [52, 44, 40],
      [162, 98, 62],
      [218, 194, 154],
      [112, 74, 52],
    ],
    joinery: [26, 22, 20],
  },
  {
    name: 'cedar-birch-slate',
    woods: [
      [158, 92, 64],
      [212, 198, 174],
      [96, 108, 114],
      [118, 86, 66],
    ],
    joinery: [36, 38, 42],
  },
  {
    name: 'olivewood-sand-umber',
    woods: [
      [142, 124, 78],
      [204, 182, 132],
      [88, 72, 52],
      [172, 144, 96],
    ],
    joinery: [34, 28, 22],
  },
];

function renderMarquetryWoodgrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  resolved: ResolvedSeed,
  isDark: boolean,
): void {
  const pal = pick(MARQUETRY_PALETTES, resolved.paletteIndex);
  const rng = createPrng(resolved.hash ^ 0x3b129c77);
  const mul = isDark ? 0.78 : 1;
  const woods: readonly [Rgb, Rgb, Rgb, Rgb] = [
    scaleRgb(pal.woods[0], mul),
    scaleRgb(pal.woods[1], mul),
    scaleRgb(pal.woods[2], mul),
    scaleRgb(pal.woods[3], mul),
  ];
  const joinery = isDark ? scaleRgb(pal.joinery, 0.8) : pal.joinery;

  ctx.fillStyle = rgbCss(woods[0]);
  ctx.fillRect(0, 0, w, h);

  const paintWoodFacet = (
    pts: readonly (readonly [number, number])[],
    baseCol: Rgb,
    grainAngle: number,
    grainSeed: number,
  ) => {
    ctx.save();
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();

    // Base veneer tone
    const darkGrain = scaleRgb(baseCol, 0.78);
    const lightGrain = mixRgb(baseCol, [248, 236, 214], 0.16);
    ctx.fillStyle = rgbCss(baseCol);
    ctx.fill();
    ctx.clip();

    // Compute bounding box for fast localized grain strokes
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;
    for (const [px, py] of pts) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const span = Math.hypot(maxX - minX, maxY - minY) + 12;

    ctx.translate(cx, cy);
    ctx.rotate(grainAngle);

    // Procedural woodgrain fibers & cathedral ring lines
    const fiberCount = 16;
    for (let f = -fiberCount; f <= fiberCount; f += 1) {
      const yOff = (f / fiberCount) * span * 0.55;
      ctx.strokeStyle = rgbaCss(f % 3 === 0 ? lightGrain : darkGrain, f % 2 === 0 ? 0.24 : 0.16);
      ctx.lineWidth = f % 4 === 0 ? 1.8 : 0.9;
      ctx.beginPath();
      const segs = 10;
      for (let s = 0; s <= segs; s += 1) {
        const u = (s / segs - 0.5) * span;
        const wave = Math.sin(u * 0.045 + grainSeed + f * 0.4) * 3.5;
        if (s === 0) ctx.moveTo(u, yOff + wave);
        else ctx.lineTo(u, yOff + wave);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Crisp mitered joinery seam
    ctx.save();
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = rgbaCss(joinery, 0.72);
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  };

  const subMode = resolved.subModeIndex % 2;

  if (subMode === 0) {
    // Tumbling-block isometric parquetry cubes
    const cols = resolved.variant === 'banner' ? 9 : 6;
    const dx = w / cols;
    const dy = dx * 0.57735;
    const rows = Math.ceil(h / (dy * 1.5)) + 2;

    for (let r = -1; r < rows; r += 1) {
      const stagger = (r & 1) !== 0 ? dx * 0.5 : 0;
      for (let c = -1; c <= cols; c += 1) {
        const cx = c * dx + stagger;
        const cy = r * dy * 1.5;
        const rTop: readonly [number, number][] = [
          [cx, cy - dy],
          [cx + dx * 0.5, cy - dy * 0.5],
          [cx, cy],
          [cx - dx * 0.5, cy - dy * 0.5],
        ];
        const rLeft: readonly [number, number][] = [
          [cx - dx * 0.5, cy - dy * 0.5],
          [cx, cy],
          [cx, cy + dy],
          [cx - dx * 0.5, cy + dy * 0.5],
        ];
        const rRight: readonly [number, number][] = [
          [cx, cy],
          [cx + dx * 0.5, cy - dy * 0.5],
          [cx + dx * 0.5, cy + dy * 0.5],
          [cx, cy + dy],
        ];

        paintWoodFacet(rTop, woods[2], 0.1 + rng() * 0.2, r * 7 + c);
        paintWoodFacet(rLeft, woods[1], 0.52, r * 11 + c);
        paintWoodFacet(rRight, woods[0], -0.52, r * 13 + c);
      }
    }
  } else {
    // Architectural chevron / herringbone parquet inlay
    const cols = resolved.variant === 'banner' ? 10 : 7;
    const cw = w / cols;
    const ch = cw * 0.55;
    const rows = Math.ceil(h / ch) + 2;

    for (let c = -1; c <= cols; c += 1) {
      const isRight = (c & 1) === 0;
      const x0 = c * cw;
      const x1 = x0 + cw;
      for (let r = -1; r <= rows; r += 1) {
        const y0 = r * ch;
        const y1 = y0 + ch;
        const slope = isRight ? ch * 0.5 : -ch * 0.5;
        const pts: readonly [number, number][] = [
          [x0, y0 - slope * 0.5],
          [x1, y0 + slope * 0.5],
          [x1, y1 + slope * 0.5],
          [x0, y1 - slope * 0.5],
        ];
        const wIdx = (((r + c * 2) % 4) + 4) % 4;
        const woodCol = woods[wIdx] ?? woods[0];
        paintWoodFacet(pts, woodCol, isRight ? 0.44 : -0.44, r * 17 + c * 5);
      }
    }
  }

  applyPaperTexture(ctx, w, h, resolved.hash ^ 0x51e8, isDark ? 4.5 : 5.5, 1.0);
}

// ============================================================================
// Exported Textile & Ceramic Style Definitions (6)
// ============================================================================

export const TEXTILE_CERAMIC_STYLES: readonly StyleDefinition[] = [
  {
    id: 'kintsugi-ceramic',
    render: renderKintsugiCeramic,
    fallback: (resolved, isDark) => {
      const p = pick(KINTSUGI_PALETTES, resolved.paletteIndex);
      const glazeA = isDark ? scaleRgb(p.glazeMid, 0.72) : p.glazeLight;
      const glazeB = isDark ? p.glazeDark : p.glazeMid;
      return `radial-gradient(ellipse 48% 54% at 54% 48%, ${rgbaCss(p.goldBase, 0.34)}, transparent 68%), linear-gradient(135deg, ${rgbCss(glazeA)} 0%, ${rgbCss(glazeB)} 100%)`;
    },
  },
  {
    id: 'terrazzo-aggregate',
    render: renderTerrazzoAggregate,
    fallback: (resolved, isDark) => {
      const p = pick(TERRAZZO_PALETTES, resolved.paletteIndex);
      const matrix = isDark ? p.matrixDark : p.matrixLight;
      return `radial-gradient(ellipse 46% 46% at 32% 40%, ${rgbaCss(p.chips[0], 0.36)}, transparent 68%), radial-gradient(ellipse 46% 46% at 72% 62%, ${rgbaCss(p.chips[1], 0.32)}, transparent 68%), ${rgbCss(matrix)}`;
    },
  },
  {
    id: 'woven-tapestry',
    render: renderWovenTapestry,
    fallback: (resolved, isDark) => {
      const p = pick(TAPESTRY_PALETTES, resolved.paletteIndex);
      const s = isDark ? 0.88 : 1;
      return `linear-gradient(to bottom, ${rgbCss(scaleRgb(p.threads[0], s))} 0%, ${rgbCss(scaleRgb(p.threads[1], s))} 36%, ${rgbCss(scaleRgb(p.threads[2], s))} 70%, ${rgbCss(scaleRgb(p.threads[3], s))} 100%)`;
    },
  },
  {
    id: 'sashiko-basting',
    render: renderSashikoBasting,
    fallback: (resolved, isDark) => {
      const p = pick(SASHIKO_PALETTES, resolved.paletteIndex);
      const s = isDark ? 0.88 : 1;
      return `radial-gradient(ellipse 56% 52% at 62% 42%, ${rgbaCss(p.thread, 0.14)}, transparent 70%), linear-gradient(145deg, ${rgbCss(scaleRgb(p.clothPatchA, s))} 0%, ${rgbCss(scaleRgb(p.clothBase, s))} 54%, ${rgbCss(scaleRgb(p.clothPatchB, s))} 100%)`;
    },
  },
  {
    id: 'stained-glass-lead',
    render: renderStainedGlassLead,
    fallback: (resolved, isDark) => {
      const p = pick(STAINED_GLASS_PALETTES, resolved.paletteIndex);
      const s = isDark ? 0.8 : 1;
      return `radial-gradient(ellipse 56% 56% at 38% 42%, ${rgbaCss(scaleRgb(p.panes[1], s), 0.72)}, transparent 70%), linear-gradient(135deg, ${rgbCss(scaleRgb(p.panes[0], s))} 0%, ${rgbCss(scaleRgb(p.panes[2], s))} 55%, ${rgbCss(scaleRgb(p.panes[3], s))} 100%)`;
    },
  },
  {
    id: 'marquetry-woodgrain',
    render: renderMarquetryWoodgrain,
    fallback: (resolved, isDark) => {
      const p = pick(MARQUETRY_PALETTES, resolved.paletteIndex);
      const s = isDark ? 0.78 : 1;
      return `linear-gradient(135deg, ${rgbCss(scaleRgb(p.woods[2], s))} 0%, ${rgbCss(scaleRgb(p.woods[1], s))} 48%, ${rgbCss(scaleRgb(p.woods[0], s))} 100%)`;
    },
  },
];
