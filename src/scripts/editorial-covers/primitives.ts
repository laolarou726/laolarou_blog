import type { NonEmptyArray, Rgb } from './types';

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

export function scaleRgb(c: Rgb, factor: number, warmShift = 0): Rgb {
  return [
    clampByte(c[0] * factor + warmShift),
    clampByte(c[1] * factor + warmShift * 0.4),
    clampByte(c[2] * factor - warmShift * 0.5),
  ];
}

export function rgbCss(c: Rgb): string {
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export function rgbaCss(c: Rgb, alpha: number): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function pick<T>(items: NonEmptyArray<T>, index: number): T {
  const len = items.length;
  const safeIndex = ((index % len) + len) % len;
  return items[safeIndex] ?? items[0];
}

/** FNV-1a 32-bit hash with Murmur3 avalanche finalizer */
export function hashString(input: string): number {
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
export function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2D(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 2D value noise in [0, 1] */
export function smoothNoise2D(x: number, y: number, seed: number): number {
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
export function fbm2D(x: number, y: number, seed: number): number {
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

/** 3-octave ridged multifractal noise in [0, 1] */
export function fbmRidged2D(x: number, y: number, seed: number): number {
  let value = 0;
  let amp = 0.56;
  let freq = 1;
  let totalAmp = 0;
  for (let i = 0; i < 3; i += 1) {
    const n = smoothNoise2D(x * freq, y * freq, seed + i * 197);
    const ridge = 1 - Math.abs(n * 2 - 1);
    value += amp * ridge * ridge;
    totalAmp += amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return value / totalAmp;
}

/** Divergence-free 2D curl noise vector derived from finite differences of fbm2D */
export function curlNoise2D(
  x: number,
  y: number,
  seed: number,
  eps = 0.012,
): readonly [number, number] {
  const nTop = fbm2D(x, y + eps, seed);
  const nBot = fbm2D(x, y - eps, seed);
  const nRight = fbm2D(x + eps, y, seed);
  const nLeft = fbm2D(x - eps, y, seed);
  const inv = 1 / (2 * eps);
  const dx = (nRight - nLeft) * inv;
  const dy = (nTop - nBot) * inv;
  return [dy, -dx];
}

export function createWorkCanvas(
  w: number,
  h: number,
  alpha = false,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d', { alpha });
  if (!ctx) {
    canvas.width = 0;
    canvas.height = 0;
    return null;
  }
  return { canvas, ctx };
}

export function disposeCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

export function sampleBilinearRgb(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  sx: number,
  sy: number,
): readonly [number, number, number] {
  const cx = clamp(sx, 0, w - 1);
  const cy = clamp(sy, 0, h - 1);
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const x1 = x0 + 1 < w ? x0 + 1 : w - 1;
  const y1 = y0 + 1 < h ? y0 + 1 : h - 1;
  const fx = cx - x0;
  const fy = cy - y0;

  const i00 = (y0 * w + x0) * 4;
  const i10 = (y0 * w + x1) * 4;
  const i01 = (y1 * w + x0) * 4;
  const i11 = (y1 * w + x1) * 4;

  const r = lerp(
    lerp(data[i00] ?? 0, data[i10] ?? 0, fx),
    lerp(data[i01] ?? 0, data[i11] ?? 0, fx),
    fy,
  );
  const g = lerp(
    lerp(data[i00 + 1] ?? 0, data[i10 + 1] ?? 0, fx),
    lerp(data[i01 + 1] ?? 0, data[i11 + 1] ?? 0, fx),
    fy,
  );
  const b = lerp(
    lerp(data[i00 + 2] ?? 0, data[i10 + 2] ?? 0, fx),
    lerp(data[i01 + 2] ?? 0, data[i11 + 2] ?? 0, fx),
    fy,
  );

  return [r, g, b];
}

export function boxBlurHorizontal(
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

export function boxBlurVertical(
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

export function applyAnisotropicBlur(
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
export function blurAlphaBuffer(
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

export function applyPaperTexture(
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

export function applyFilmGrain35mm(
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

export function applyRisographInkTooth(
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

export function applyCanvasWeave(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  strength: number,
): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const rand = createPrng(seed ^ 0x4c17a823);

  const warpJitter = new Float32Array(w);
  const weftJitter = new Float32Array(h);
  for (let x = 0; x < w; x += 1) {
    warpJitter[x] = (rand() - 0.5) * 0.35;
  }
  for (let y = 0; y < h; y += 1) {
    weftJitter[y] = (rand() - 0.5) * 0.35;
  }

  for (let y = 0; y < h; y += 1) {
    const weftWave = Math.sin(y * 1.45) + (weftJitter[y] ?? 0);
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x += 1) {
      const warpWave = Math.sin(x * 1.45) + (warpJitter[x] ?? 0);
      const checker = ((x + y) & 1) === 0 ? 0.14 : -0.14;
      const slub = (rand() - 0.5) * 0.45;
      const delta = (warpWave * 0.45 + weftWave * 0.45 + checker + slub) * strength;

      const idx = rowOff + x * 4;
      data[idx] = clampByte((data[idx] ?? 0) + delta * 1.02);
      data[idx + 1] = clampByte((data[idx + 1] ?? 0) + delta);
      data[idx + 2] = clampByte((data[idx + 2] ?? 0) + delta * 0.96);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

export function applyVignette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: Rgb,
  strength: number,
  innerRatio = 0.28,
): void {
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * innerRatio,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78,
  );
  vig.addColorStop(0, rgbaCss(color, 0));
  vig.addColorStop(1, rgbaCss(color, strength));
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

export function drawRoundedRectPath(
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
