type Rgb = readonly [number, number, number];

interface DomeColors {
  base: Rgb;
  deepArc: Rgb;
  midArc: Rgb;
  brightArc: Rgb;
  core: Rgb;
  glyphTint: Rgb;
  glyphCrest: Rgb;
}

interface ResolvedTheme {
  isDark: boolean;
  paletteId: string;
  dome: DomeColors;
  glyphBuckets: readonly string[];
  scrambleColor: string;
}

/** Authentic React Bits Gradient ASCII character density ramp */
const ASCII_RAMP = '  ·:+xX0S8#@';
const SCRAMBLE_GLYPHS = '8S0Xx+#@·:=';
const ALPHA_BUCKETS = 8;
const SCRAMBLE_RADIUS = 144;
const SCRAMBLE_RADIUS_SQ = SCRAMBLE_RADIUS * SCRAMBLE_RADIUS;
/** Calm, unhurried ASCII character update cadence (~6.5 Hz / 155ms per glyph tick) */
const GLYPH_STEP_SECONDS = 0.155;
/** Slow cinematic wave drift speed multiplier */
const DRIFT_SPEED = 0.28;
const STATIC_SNAPSHOT_TIME = 1.6;
/** Adaptive frame intervals: ~11 FPS idle ambient drift, 30 FPS active pointer */
const IDLE_FRAME_INTERVAL_MS = 90;
const INTERACTIVE_FRAME_INTERVAL_MS = 33;
const POINTER_ACTIVE_WINDOW_MS = 220;
const BG_SCALE = 0.5;
const BG_DRIFT_RATIO = 0.03;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function rgba(c: Rgb, alpha: number): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha.toFixed(3)})`;
}

function rgbCss(c: Rgb): string {
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

/** Deterministic integer hash in [0, 1) for organic contour breakup & calm scrambling */
function cellHash(col: number, row: number, seed: number): number {
  let h = (col * 374761393 + row * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 2D value noise for gentle organic ASCII horizon bands */
function smoothNoise2D(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const n00 = cellHash(xi, yi, 11);
  const n10 = cellHash(xi + 1, yi, 11);
  const n01 = cellHash(xi, yi + 1, 11);
  const n11 = cellHash(xi + 1, yi + 1, 11);

  const nx0 = n00 + (n10 - n00) * u;
  const nx1 = n01 + (n11 - n01) * u;
  return nx0 + (nx1 - nx0) * v;
}

function getPaletteDomeColors(paletteId: string, isDark: boolean): DomeColors {
  if (isDark) {
    switch (paletteId) {
      case 'fluent-teal':
        return {
          base: [8, 13, 18],
          deepArc: [7, 42, 66],
          midArc: [10, 114, 146],
          brightArc: [26, 212, 200],
          core: [216, 255, 250],
          glyphTint: [148, 240, 236],
          glyphCrest: [236, 255, 253],
        };
      case 'fluent-lavender':
        return {
          base: [10, 10, 20],
          deepArc: [28, 22, 92],
          midArc: [78, 66, 214],
          brightArc: [142, 136, 255],
          core: [236, 232, 255],
          glyphTint: [188, 186, 255],
          glyphCrest: [246, 244, 255],
        };
      case 'fluent-forest':
        return {
          base: [8, 14, 12],
          deepArc: [9, 48, 36],
          midArc: [16, 124, 78],
          brightArc: [46, 212, 132],
          core: [220, 255, 234],
          glyphTint: [152, 240, 192],
          glyphCrest: [238, 255, 245],
        };
      case 'fluent-berry':
        return {
          base: [14, 8, 16],
          deepArc: [64, 14, 62],
          midArc: [166, 30, 118],
          brightArc: [242, 96, 174],
          core: [255, 226, 244],
          glyphTint: [255, 174, 218],
          glyphCrest: [255, 242, 250],
        };
      default:
        return {
          base: [9, 11, 20],
          deepArc: [16, 34, 118],
          midArc: [26, 72, 216],
          brightArc: [38, 184, 242],
          core: [222, 248, 255],
          glyphTint: [162, 222, 255],
          glyphCrest: [240, 252, 255],
        };
    }
  }

  switch (paletteId) {
    case 'fluent-teal':
      return {
        base: [243, 247, 248],
        deepArc: [198, 236, 236],
        midArc: [84, 198, 200],
        brightArc: [158, 238, 232],
        core: [246, 255, 254],
        glyphTint: [10, 108, 116],
        glyphCrest: [6, 78, 86],
      };
    case 'fluent-lavender':
      return {
        base: [245, 245, 251],
        deepArc: [216, 214, 248],
        midArc: [134, 132, 232],
        brightArc: [192, 188, 252],
        core: [250, 249, 255],
        glyphTint: [76, 74, 176],
        glyphCrest: [54, 52, 138],
      };
    case 'fluent-forest':
      return {
        base: [243, 248, 245],
        deepArc: [204, 238, 216],
        midArc: [78, 188, 126],
        brightArc: [160, 238, 192],
        core: [246, 255, 249],
        glyphTint: [16, 112, 62],
        glyphCrest: [11, 82, 45],
      };
    case 'fluent-berry':
      return {
        base: [249, 244, 247],
        deepArc: [244, 208, 228],
        midArc: [218, 98, 162],
        brightArc: [250, 178, 216],
        core: [255, 246, 251],
        glyphTint: [158, 28, 96],
        glyphCrest: [120, 18, 72],
      };
    default:
      return {
        base: [243, 246, 251],
        deepArc: [204, 224, 252],
        midArc: [96, 164, 244],
        brightArc: [162, 226, 255],
        core: [246, 253, 255],
        glyphTint: [18, 94, 178],
        glyphCrest: [14, 68, 142],
      };
  }
}

function resolveCurrentTheme(): ResolvedTheme {
  const root = document.documentElement;
  const isDark = root.classList.contains('dark');
  const paletteId = root.dataset.palette ?? 'fluent-blue';
  const dome = getPaletteDomeColors(paletteId, isDark);

  const minAlpha = isDark ? 0.08 : 0.07;
  const maxAlpha = isDark ? 0.27 : 0.21;
  const glyphBuckets: string[] = [];

  for (let i = 0; i < ALPHA_BUCKETS; i += 1) {
    const t = i / (ALPHA_BUCKETS - 1);
    const color = mixRgb(dome.glyphTint, dome.glyphCrest, Math.pow(t, 1.35));
    const alpha = minAlpha + (maxAlpha - minAlpha) * t;
    glyphBuckets.push(rgba(color, alpha));
  }

  const scrambleColor = rgba(dome.glyphCrest, isDark ? 0.42 : 0.34);
  return { isDark, paletteId, dome, glyphBuckets, scrambleColor };
}

function checkReducedMotion(): boolean {
  return (
    document.documentElement.dataset.motion === 'reduced' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Mounts the zero-React, sprite-atlas-accelerated Gradient ASCII background
 * onto `#fluent-ascii-bg` with `transition:persist` protection.
 */
export function mountAsciiBackground(): void {
  const wrapper = document.getElementById('fluent-ascii-bg');
  if (!(wrapper instanceof HTMLElement)) return;
  if (wrapper.dataset.asciiMounted === 'true') return;

  const canvas = wrapper.querySelector('canvas');
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  wrapper.dataset.asciiMounted = 'true';

  const bgCanvas = document.createElement('canvas');
  const bgCtx = bgCanvas.getContext('2d', { alpha: false });
  const atlasCanvas = document.createElement('canvas');
  const atlasCtx = atlasCanvas.getContext('2d');
  const glyphCanvas = document.createElement('canvas');
  const glyphCtx = glyphCanvas.getContext('2d');
  if (!bgCtx || !atlasCtx || !glyphCtx) return;

  let theme = resolveCurrentTheme();
  let isReduced = checkReducedMotion();

  let width = 0;
  let height = 0;
  let dpr = 1;
  let cols = 0;
  let rows = 0;
  let cellW = 14.5;
  let cellH = 18;
  let offsetX = 0;
  let offsetY = 0;
  let fontSize = 12.5;

  // Sprite atlas geometry in strictly non-overlapping integer device pixels
  const rampCount = ASCII_RAMP.length - 1;
  const scrambleLen = SCRAMBLE_GLYPHS.length;
  const atlasCols = Math.max(rampCount, scrambleLen);
  let slotW = 24;
  let slotH = 24;

  // Offscreen backdrop margins for smooth horizontal breathing pan
  let bgMarginPx = 0;
  let bgLogicalW = 0;

  // Precomputed per-cell static geometry, cached glyph state & LUTs
  let totalCells = 0;
  let nxArr = new Float32Array(0);
  let nyArr = new Float32Array(0);
  let pxArr = new Float32Array(0);
  let pyArr = new Float32Array(0);
  let destX = new Int16Array(0);
  let destY = new Int16Array(0);
  let staticBandEnergy = new Float32Array(0);
  let staticBottomMask = new Float32Array(0);
  let cellJitter = new Float32Array(0);
  let scrambleHeat = new Float32Array(0);
  let cachedBaseEnergy = new Float32Array(0);
  let cachedBaseRamp = new Uint8Array(0);
  let cachedBaseBucket = new Uint8Array(0);
  let paintedState = new Uint16Array(0);
  let inHeatedSet = new Uint8Array(0);
  let heatedList = new Int32Array(0);
  let heatedCount = 0;
  let lastGlyphTick = -1;
  let glyphLayerDirty = true;
  let heatAnimating = false;
  let hasPaintedFirstFrame = false;

  // 256-entry LUTs replace per-cell Math.pow calls
  const rampMax = rampCount;
  const rampLut = new Uint8Array(256);
  const bucketLut = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) {
    const n = i / 255;
    rampLut[i] = Math.max(1, Math.min(rampMax, Math.round(Math.pow(n, 1.15) * rampMax)));
    bucketLut[i] = Math.min(ALPHA_BUCKETS - 1, Math.floor(Math.pow(n, 1.05) * ALPHA_BUCKETS));
  }

  const pointer = {
    x: -9999,
    y: -9999,
    prevX: -9999,
    prevY: -9999,
    speed: 0,
    active: false,
    lastMoveTime: 0,
  };

  let rafId = 0;
  let resizeRafId = 0;
  let elapsed = STATIC_SNAPSHOT_TIME;
  let lastTimestamp = 0;
  let lastDrawNow = 0;

  const clearGlyphLayer = () => {
    if (glyphCanvas.width > 0 && glyphCanvas.height > 0) {
      glyphCtx.clearRect(0, 0, glyphCanvas.width, glyphCanvas.height);
    }
    paintedState.fill(0);
    glyphLayerDirty = true;
  };

  const baseCodeAt = (idx: number): number => {
    const rampIdx = cachedBaseRamp[idx] ?? 0;
    if (rampIdx === 0) return 0;
    const bucketIdx = cachedBaseBucket[idx] ?? 0;
    return ((bucketIdx + 1) << 8) | (rampIdx - 1);
  };

  const paintCell = (idx: number, nextCode: number) => {
    const prevCode = paintedState[idx] ?? 0;
    if (prevCode === nextCode) return;
    paintedState[idx] = nextCode;
    const dx = destX[idx] ?? 0;
    const dy = destY[idx] ?? 0;
    if (prevCode !== 0) {
      glyphCtx.clearRect(dx, dy, slotW, slotH);
    }
    if (nextCode !== 0) {
      const atlasRow = (nextCode >>> 8) - 1;
      const atlasCol = nextCode & 0xff;
      glyphCtx.drawImage(
        atlasCanvas,
        atlasCol * slotW,
        atlasRow * slotH,
        slotW,
        slotH,
        dx,
        dy,
        slotW,
        slotH,
      );
    }
  };

  const syncBaseGlyphLayer = () => {
    for (let idx = 0; idx < totalCells; idx += 1) {
      if (inHeatedSet[idx] !== 0) continue;
      paintCell(idx, baseCodeAt(idx));
    }
    glyphLayerDirty = false;
  };

  const bakeBackdropCanvas = () => {
    if (width <= 0 || height <= 0) return;

    bgMarginPx = Math.ceil(width * BG_DRIFT_RATIO);
    bgLogicalW = width + bgMarginPx * 2;
    const bw = Math.max(1, Math.round(bgLogicalW * BG_SCALE));
    const bh = Math.max(1, Math.round(height * BG_SCALE));

    bgCanvas.width = bw;
    bgCanvas.height = bh;
    bgCtx.setTransform(BG_SCALE, 0, 0, BG_SCALE, 0, 0);

    const { dome, isDark } = theme;
    const cx = bgLogicalW * 0.5;
    const topY = height * -0.06;

    // 1. Base fill
    bgCtx.fillStyle = rgbCss(dome.base);
    bgCtx.fillRect(0, 0, bgLogicalW, height);

    // 2. Broad sweeping mid-arc wash
    bgCtx.save();
    bgCtx.translate(cx, height * 0.14);
    bgCtx.scale(1.38, 0.86);
    const outerRadius = Math.max(width, height) * 0.68;
    const outerGrad = bgCtx.createRadialGradient(0, 0, 0, 0, 0, outerRadius);
    if (isDark) {
      outerGrad.addColorStop(0, rgba(dome.brightArc, 0.88));
      outerGrad.addColorStop(0.36, rgba(dome.midArc, 0.82));
      outerGrad.addColorStop(0.68, rgba(dome.deepArc, 0.62));
      outerGrad.addColorStop(1, rgba(dome.base, 0));
    } else {
      outerGrad.addColorStop(0, rgba(dome.brightArc, 0.55));
      outerGrad.addColorStop(0.42, rgba(dome.midArc, 0.28));
      outerGrad.addColorStop(0.74, rgba(dome.deepArc, 0.2));
      outerGrad.addColorStop(1, rgba(dome.base, 0));
    }
    bgCtx.fillStyle = outerGrad;
    bgCtx.fillRect(-outerRadius * 1.4, -outerRadius, outerRadius * 2.8, outerRadius * 2.2);
    bgCtx.restore();

    // 3. Left & right side wings
    const wingAlpha = isDark ? 0.52 : 0.18;
    const wingRadius = Math.max(width * 0.48, height * 0.52);

    const leftWing = bgCtx.createRadialGradient(
      bgMarginPx + width * 0.02,
      height * 0.44,
      0,
      bgMarginPx + width * 0.04,
      height * 0.48,
      wingRadius,
    );
    leftWing.addColorStop(0, rgba(dome.midArc, wingAlpha));
    leftWing.addColorStop(0.55, rgba(dome.deepArc, wingAlpha * 0.5));
    leftWing.addColorStop(1, rgba(dome.base, 0));
    bgCtx.fillStyle = leftWing;
    bgCtx.fillRect(0, 0, bgLogicalW, height);

    const rightWing = bgCtx.createRadialGradient(
      bgMarginPx + width * 0.98,
      height * 0.44,
      0,
      bgMarginPx + width * 0.96,
      height * 0.48,
      wingRadius,
    );
    rightWing.addColorStop(0, rgba(dome.midArc, wingAlpha));
    rightWing.addColorStop(0.55, rgba(dome.deepArc, wingAlpha * 0.5));
    rightWing.addColorStop(1, rgba(dome.base, 0));
    bgCtx.fillStyle = rightWing;
    bgCtx.fillRect(0, 0, bgLogicalW, height);

    // 4. Radiant top-center core dome
    bgCtx.save();
    bgCtx.translate(cx, topY);
    bgCtx.scale(1.55, 0.72);
    const coreRadius = Math.max(width, height) * 0.46;
    const coreGrad = bgCtx.createRadialGradient(0, 0, 0, 0, 0, coreRadius);
    if (isDark) {
      coreGrad.addColorStop(0, rgba(dome.core, 0.96));
      coreGrad.addColorStop(0.26, rgba(mixRgb(dome.core, dome.brightArc, 0.48), 0.9));
      coreGrad.addColorStop(0.58, rgba(dome.brightArc, 0.62));
      coreGrad.addColorStop(0.84, rgba(dome.midArc, 0.24));
      coreGrad.addColorStop(1, rgba(dome.base, 0));
    } else {
      coreGrad.addColorStop(0, rgba(dome.core, 0.92));
      coreGrad.addColorStop(0.32, rgba(dome.brightArc, 0.56));
      coreGrad.addColorStop(0.66, rgba(dome.midArc, 0.22));
      coreGrad.addColorStop(1, rgba(dome.base, 0));
    }
    bgCtx.fillStyle = coreGrad;
    bgCtx.fillRect(-coreRadius * 1.4, -coreRadius, coreRadius * 2.8, coreRadius * 2.2);
    bgCtx.restore();

    // 5. Smooth dark bottom-center eclipse arch
    bgCtx.save();
    bgCtx.translate(cx, height * 1.16);
    bgCtx.scale(1.18, 0.76);
    const eclipseRadius = Math.max(width, height) * 0.68;
    const eclipseGrad = bgCtx.createRadialGradient(0, 0, 0, 0, 0, eclipseRadius);
    eclipseGrad.addColorStop(0, rgbCss(dome.base));
    eclipseGrad.addColorStop(0.54, rgba(dome.base, isDark ? 0.96 : 0.92));
    eclipseGrad.addColorStop(0.8, rgba(dome.base, isDark ? 0.52 : 0.44));
    eclipseGrad.addColorStop(1, rgba(dome.base, 0));
    bgCtx.fillStyle = eclipseGrad;
    bgCtx.fillRect(
      -eclipseRadius * 1.4,
      -eclipseRadius * 1.4,
      eclipseRadius * 2.8,
      eclipseRadius * 2.4,
    );
    bgCtx.restore();
  };

  const bakeGlyphAtlas = () => {
    // Strictly non-overlapping device-pixel slots so incremental clearRect never clips neighbors
    slotW = Math.max(8, Math.floor(cellW * dpr));
    slotH = Math.max(8, Math.floor(cellH * dpr));

    atlasCanvas.width = atlasCols * slotW;
    atlasCanvas.height = (ALPHA_BUCKETS + 1) * slotH;

    atlasCtx.setTransform(1, 0, 0, 1, 0, 0);
    atlasCtx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);

    // Draw in scaled font coordinates centered inside each integer device-pixel slot
    atlasCtx.font = `500 ${(fontSize * dpr).toFixed(2)}px "Cascadia Code", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    atlasCtx.textAlign = 'center';
    atlasCtx.textBaseline = 'middle';

    const halfW = slotW * 0.5;
    const halfH = slotH * 0.5;

    for (let b = 0; b < ALPHA_BUCKETS; b += 1) {
      atlasCtx.fillStyle =
        theme.glyphBuckets[b] ?? theme.glyphBuckets[0] ?? 'rgba(162, 222, 255, 0.2)';
      const rowY = b * slotH + halfH;
      for (let g = 1; g <= rampCount; g += 1) {
        const ch = ASCII_RAMP.charAt(g);
        if (ch === ' ') continue;
        atlasCtx.fillText(ch, (g - 1) * slotW + halfW, rowY);
      }
    }

    // Row ALPHA_BUCKETS: scramble glyphs
    atlasCtx.fillStyle = theme.scrambleColor;
    const scrambleY = ALPHA_BUCKETS * slotH + halfH;
    for (let g = 0; g < scrambleLen; g += 1) {
      const ch = SCRAMBLE_GLYPHS.charAt(g);
      if (ch === ' ') continue;
      atlasCtx.fillText(ch, g * slotW + halfW, scrambleY);
    }

    // Recompute integer destination coordinates whenever slot dimensions change
    for (let i = 0; i < totalCells; i += 1) {
      destX[i] = Math.round((pxArr[i] ?? 0) * dpr - halfW);
      destY[i] = Math.round((pyArr[i] ?? 0) * dpr - halfH);
    }

    clearGlyphLayer();
  };

  const rebuildGrid = () => {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;
    if (nextWidth <= 0 || nextHeight <= 0) return;

    dpr = Math.min(window.devicePixelRatio || 1, nextWidth < 768 ? 1 : 1.5);
    width = nextWidth;
    height = nextHeight;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    glyphCanvas.width = canvas.width;
    glyphCanvas.height = canvas.height;
    glyphCtx.setTransform(1, 0, 0, 1, 0, 0);

    const compact = width < 640;
    cellW = compact ? 15 : 14.5;
    cellH = compact ? 19 : 18;
    fontSize = compact ? 11.5 : 12.5;

    cols = Math.ceil(width / cellW) + 1;
    rows = Math.ceil(height / cellH) + 1;
    offsetX = (width - (cols - 1) * cellW) * 0.5;
    offsetY = (height - (rows - 1) * cellH) * 0.5;

    totalCells = cols * rows;
    nxArr = new Float32Array(totalCells);
    nyArr = new Float32Array(totalCells);
    pxArr = new Float32Array(totalCells);
    pyArr = new Float32Array(totalCells);
    destX = new Int16Array(totalCells);
    destY = new Int16Array(totalCells);
    staticBandEnergy = new Float32Array(totalCells);
    staticBottomMask = new Float32Array(totalCells);
    cellJitter = new Float32Array(totalCells);
    scrambleHeat = new Float32Array(totalCells);
    cachedBaseEnergy = new Float32Array(totalCells);
    cachedBaseRamp = new Uint8Array(totalCells);
    cachedBaseBucket = new Uint8Array(totalCells);
    paintedState = new Uint16Array(totalCells);
    inHeatedSet = new Uint8Array(totalCells);
    heatedList = new Int32Array(totalCells);
    heatedCount = 0;
    lastGlyphTick = -1;
    glyphLayerDirty = true;
    heatAnimating = false;

    for (let r = 0; r < rows; r += 1) {
      const py = offsetY + r * cellH;
      const ny = py / height;
      const rowOffset = r * cols;
      const dyBot = (ny - 1.06) * 1.45;
      const dyBotSq = dyBot * dyBot * 2.2;

      for (let c = 0; c < cols; c += 1) {
        const px = offsetX + c * cellW;
        const nx = px / width;
        const idx = rowOffset + c;

        nxArr[idx] = nx;
        nyArr[idx] = ny;
        pxArr[idx] = px;
        pyArr[idx] = py;

        const flankLift = 0.16 * Math.pow((nx - 0.5) * 2, 2);
        const horizonCurve = clamp(1 - (ny - flankLift) / 0.86, 0, 1);
        staticBandEnergy[idx] = Math.pow(horizonCurve, 1.55) * 0.78;

        const dxBot = (nx - 0.5) * 1.25;
        staticBottomMask[idx] = 1 - 0.92 * Math.exp(-(dxBot * dxBot * 1.6 + dyBotSq));
        cellJitter[idx] = (cellHash(c, r, 31) - 0.5) * 0.045;
      }
    }

    bakeBackdropCanvas();
    bakeGlyphAtlas();
  };

  const recomputeBaseField = (glyphTick: number) => {
    lastGlyphTick = glyphTick;
    const quantizedDrift = glyphTick * GLYPH_STEP_SECONDS * DRIFT_SPEED;
    const horizonShiftX = 0.5 + 0.03 * Math.sin(quantizedDrift * 0.55);
    const noiseShiftX = quantizedDrift * 0.42;
    const noiseShiftY = -quantizedDrift * 0.28;
    const threshold = 0.095;
    const invRange = 255 / (1 - threshold);

    for (let idx = 0; idx < totalCells; idx += 1) {
      const nx = nxArr[idx] ?? 0;
      const ny = nyArr[idx] ?? 0;

      const dxTop = (nx - horizonShiftX) * 1.15;
      const dyTop = (ny + 0.05) * 1.48;
      const topCore = Math.exp(-(dxTop * dxTop * 1.35 + dyTop * dyTop * 1.65));

      const bandEnergy = staticBandEnergy[idx] ?? 0;
      const bottomMask = staticBottomMask[idx] ?? 1;
      const contourNoise =
        (smoothNoise2D(nx * 5.2 + noiseShiftX, ny * 4.4 + noiseShiftY) - 0.5) * 0.24;

      const baseEnergy = clamp(
        (Math.max(topCore, bandEnergy) * 0.88 + topCore * 0.22 + contourNoise) * bottomMask +
          (cellJitter[idx] ?? 0),
        0,
        1,
      );

      cachedBaseEnergy[idx] = baseEnergy;

      if (baseEnergy < threshold) {
        cachedBaseRamp[idx] = 0;
      } else {
        const lutIdx = clamp(Math.round((baseEnergy - threshold) * invRange), 0, 255);
        cachedBaseRamp[idx] = rampLut[lutIdx] ?? 1;
        cachedBaseBucket[idx] = bucketLut[lutIdx] ?? 0;
      }
    }
  };

  const drawFrame = (time: number, dt: number) => {
    if (width <= 0 || height <= 0 || totalCells <= 0) return;

    // 1. Recompute base ASCII field & incrementally diff cached glyph layer (~6.5 Hz)
    const glyphTick = Math.floor(time / GLYPH_STEP_SECONDS);
    if (glyphTick !== lastGlyphTick) {
      recomputeBaseField(glyphTick);
      syncBaseGlyphLayer();
    } else if (glyphLayerDirty) {
      syncBaseGlyphLayer();
    }

    const hasPointer = !isReduced && pointer.active;
    const threshold = 0.095;
    const invRange = 255 / (1 - threshold);

    pointer.speed *= Math.exp(-dt * 7);

    // 2. Incrementally update only cells inside the pointer radius or actively cooling
    if (hasPointer || heatedCount > 0) {
      if (hasPointer) {
        const minCol = clamp(
          Math.floor((pointer.x - SCRAMBLE_RADIUS - offsetX) / cellW),
          0,
          cols - 1,
        );
        const maxCol = clamp(
          Math.ceil((pointer.x + SCRAMBLE_RADIUS - offsetX) / cellW),
          0,
          cols - 1,
        );
        const minRow = clamp(
          Math.floor((pointer.y - SCRAMBLE_RADIUS - offsetY) / cellH),
          0,
          rows - 1,
        );
        const maxRow = clamp(
          Math.ceil((pointer.y + SCRAMBLE_RADIUS - offsetY) / cellH),
          0,
          rows - 1,
        );

        for (let r = minRow; r <= maxRow; r += 1) {
          const rowOffset = r * cols;
          for (let c = minCol; c <= maxCol; c += 1) {
            const idx = rowOffset + c;
            if (inHeatedSet[idx] !== 0) continue;
            const dx = (pxArr[idx] ?? 0) - pointer.x;
            const dy = (pyArr[idx] ?? 0) - pointer.y;
            if (dx * dx + dy * dy < SCRAMBLE_RADIUS_SQ) {
              inHeatedSet[idx] = 1;
              heatedList[heatedCount] = idx;
              heatedCount += 1;
            }
          }
        }
      }

      const decay = Math.exp(-dt * 2.6);
      let nextHeatedCount = 0;
      let anyHeatDelta = false;

      for (let i = 0; i < heatedCount; i += 1) {
        const idx = heatedList[i] ?? 0;
        const prevHeat = scrambleHeat[idx] ?? 0;
        let heat = prevHeat * decay;

        if (hasPointer) {
          const dx = (pxArr[idx] ?? 0) - pointer.x;
          const dy = (pyArr[idx] ?? 0) - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < SCRAMBLE_RADIUS_SQ) {
            const falloff = 1 - Math.sqrt(distSq) / SCRAMBLE_RADIUS;
            const boost = falloff * falloff * (0.62 + Math.min(pointer.speed * 0.015, 0.45));
            if (boost > heat) {
              heat = Math.min(1.05, boost);
            }
          }
        }

        if (heat < 0.015) {
          scrambleHeat[idx] = 0;
          inHeatedSet[idx] = 0;
          paintCell(idx, baseCodeAt(idx));
          if (prevHeat >= 0.015) {
            anyHeatDelta = true;
          }
          continue;
        }

        if (Math.abs(heat - prevHeat) > 0.004) {
          anyHeatDelta = true;
        }

        scrambleHeat[idx] = heat;
        heatedList[nextHeatedCount] = idx;
        nextHeatedCount += 1;

        const baseEnergy = cachedBaseEnergy[idx] ?? 0;
        const energy = Math.min(1, baseEnergy + heat * 0.24);
        if (energy < threshold) {
          paintCell(idx, 0);
          continue;
        }

        const lutIdx = clamp(Math.round((energy - threshold) * invRange), 0, 255);

        if (heat > 0.18) {
          const r = (idx / cols) | 0;
          const c = idx - r * cols;
          const glyphIdx = Math.floor(cellHash(c, r, glyphTick) * scrambleLen);
          const atlasRow = heat > 0.34 ? ALPHA_BUCKETS : (bucketLut[lutIdx] ?? 0);
          paintCell(idx, ((atlasRow + 1) << 8) | glyphIdx);
        } else {
          const rampIdx = rampLut[lutIdx] ?? 1;
          const bucketIdx = bucketLut[lutIdx] ?? 0;
          paintCell(idx, ((bucketIdx + 1) << 8) | (rampIdx - 1));
        }
      }

      heatedCount = nextHeatedCount;
      heatAnimating = anyHeatDelta;
    } else {
      heatAnimating = false;
    }

    // 3. Composite visible canvas in 2 GPU blits: drifting dome backdrop + cached ASCII layer
    const driftT = time * DRIFT_SPEED;
    const shiftPx = width * BG_DRIFT_RATIO * Math.sin(driftT * 0.55);
    const srcX = Math.max(
      0,
      Math.min(bgCanvas.width - width * BG_SCALE, (bgMarginPx - shiftPx) * BG_SCALE),
    );
    const srcW = Math.min(bgCanvas.width - srcX, width * BG_SCALE);
    ctx.drawImage(bgCanvas, srcX, 0, srcW, bgCanvas.height, 0, 0, canvas.width, canvas.height);
    ctx.drawImage(glyphCanvas, 0, 0);

    if (!hasPaintedFirstFrame) {
      hasPaintedFirstFrame = true;
      canvas.classList.remove('opacity-0');
      canvas.classList.add('opacity-100');
    }
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tick = (now: number) => {
    if (isReduced || document.hidden || !canvas.isConnected) {
      rafId = 0;
      return;
    }

    const pointerRecent = pointer.active && now - pointer.lastMoveTime < POINTER_ACTIVE_WINDOW_MS;
    const minInterval =
      pointerRecent || heatAnimating ? INTERACTIVE_FRAME_INTERVAL_MS : IDLE_FRAME_INTERVAL_MS;

    if (lastDrawNow > 0 && now - lastDrawNow < minInterval) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    const dt = lastTimestamp ? Math.min(Math.max(0, (now - lastTimestamp) / 1000), 0.12) : 0.016;
    lastTimestamp = now;
    lastDrawNow = now;
    elapsed += dt;

    drawFrame(elapsed, dt);
    rafId = requestAnimationFrame(tick);
  };

  const startOrRenderStatic = () => {
    stopLoop();
    if (isReduced) {
      pointer.active = false;
      for (let i = 0; i < heatedCount; i += 1) {
        const idx = heatedList[i] ?? 0;
        scrambleHeat[idx] = 0;
        inHeatedSet[idx] = 0;
      }
      heatedCount = 0;
      heatAnimating = false;
      clearGlyphLayer();
      lastGlyphTick = -1;
      drawFrame(STATIC_SNAPSHOT_TIME, 0);
      return;
    }
    if (document.hidden) return;
    lastTimestamp = 0;
    lastDrawNow = 0;
    drawFrame(elapsed, 0);
    rafId = requestAnimationFrame(tick);
  };

  const ensureRunning = () => {
    if (!canvas.isConnected || isReduced || document.hidden) return;
    if (!rafId) {
      startOrRenderStatic();
    }
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (isReduced || event.pointerType === 'touch') return;
    const dx = pointer.active ? event.clientX - pointer.prevX : 0;
    const dy = pointer.active ? event.clientY - pointer.prevY : 0;
    pointer.prevX = event.clientX;
    pointer.prevY = event.clientY;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.speed = Math.min(80, Math.hypot(dx, dy));
    pointer.active = true;
    pointer.lastMoveTime = performance.now();
    heatAnimating = true;
  };

  const handlePointerLeave = () => {
    pointer.active = false;
    if (heatedCount > 0) {
      heatAnimating = true;
    }
  };

  const handleResize = () => {
    if (resizeRafId) return;
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = 0;
      if (!canvas.isConnected) return;
      rebuildGrid();
      drawFrame(isReduced ? STATIC_SNAPSHOT_TIME : elapsed, 0);
    });
  };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
    } else {
      startOrRenderStatic();
    }
  };

  const refreshThemeAndMotion = () => {
    const nextTheme = resolveCurrentTheme();
    const themeChanged =
      nextTheme.isDark !== theme.isDark || nextTheme.paletteId !== theme.paletteId;
    theme = nextTheme;

    if (themeChanged) {
      bakeBackdropCanvas();
      bakeGlyphAtlas();
    }

    const nextReduced = checkReducedMotion();
    if (nextReduced !== isReduced) {
      isReduced = nextReduced;
      startOrRenderStatic();
    } else if (themeChanged) {
      drawFrame(isReduced ? STATIC_SNAPSHOT_TIME : elapsed, 0);
    }
  };

  const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new MutationObserver(refreshThemeAndMotion);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-palette', 'data-motion'],
  });

  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('pointerleave', handlePointerLeave, { passive: true });
  window.addEventListener('resize', handleResize, { passive: true });
  document.addEventListener('visibilitychange', handleVisibilityChange);
  document.addEventListener('astro:page-load', ensureRunning);
  motionMedia.addEventListener('change', refreshThemeAndMotion);

  rebuildGrid();
  startOrRenderStatic();
}
