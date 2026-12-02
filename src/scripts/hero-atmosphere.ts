/**
 * Dynamic, painterly atmospheric hero background engine for Laolarou's Blog.
 *
 * Rendering pipeline:
 *   1. Primary renderer — WebGL2 (with automatic WebGL1 fallback) running a
 *      continuous per-pixel GLSL atmospheric shader at capped DPR (<= 1.5):
 *      - Smooth 2D simplex noise + gentle 2-stage domain-warped FBM drifting
 *        meditatively over time (`uTime * 0.042`).
 *      - Broad, cloud-diffused Gaussian painterly light blooms blending
 *        `--lab-hero-depth`, `--lab-hero-base`, `--lab-hero-beam-1`, and
 *        `--lab-hero-beam-2` with zero sharp edges or repeating stripes.
 *      - Smoothly damped pointer light parallax & subtle diffused atmospheric glow.
 *      - True per-pixel triangular Interleaved Gradient Noise (IGN) photographic
 *        film grain / blue-noise-like dithering to eliminate 8-bit banding and
 *        impart warm fine-art paper texture.
 *   2. Fallback renderer — Ultra-soft Canvas 2D (activated only when WebGL is
 *      unavailable) painting 5 huge overlapping radial gradient clouds with
 *      CSS `blur(48px) scale(1.2)` so hard edges or stripes are impossible.
 *
 * Theme, performance & accessibility:
 *   - Reads live CSS tokens (`--lab-hero-base`, `--lab-hero-beam-1`,
 *     `--lab-hero-beam-2`, `--lab-hero-depth`, `--lab-paper`, `--lab-hero-ink`)
 *     and smoothly lerps colors on `fluent-theme-change` / `<html>` mutations.
 *   - Honors `data-motion="reduced"` and `prefers-reduced-motion: reduce` by
 *     rendering one calm static frame and stopping the RAF loop.
 *   - Auto-pauses RAF via `IntersectionObserver` + `visibilitychange`, handles
 *     `webglcontextlost` gracefully, and releases all GPU/DOM resources on
 *     `astro:before-swap`.
 */

type Rgb = readonly [number, number, number];
type MutableRgb = [number, number, number];

interface AtmospherePalette {
  base: MutableRgb;
  beam1: MutableRgb;
  beam2: MutableRgb;
  depth: MutableRgb;
  paper: MutableRgb;
  ink: MutableRgb;
  /** 0 = light mode, 1 = dark mode (lerped smoothly during theme switches) */
  darkMix: number;
}

interface PointerState {
  targetX: number;
  targetY: number;
  targetPresence: number;
  x: number;
  y: number;
  presence: number;
}

interface WebGlRenderer {
  readonly kind: 'webgl';
  resize: (width: number, height: number, dpr: number) => void;
  render: (time: number, palette: AtmospherePalette, pointer: PointerState) => void;
  isContextLost: () => boolean;
  destroy: () => void;
}

interface Canvas2DFallbackRenderer {
  readonly kind: 'canvas2d';
  resize: (width: number, height: number, dpr: number) => void;
  render: (time: number, palette: AtmospherePalette, pointer: PointerState) => void;
  destroy: () => void;
}

type AtmosphereRenderer = WebGlRenderer | Canvas2DFallbackRenderer;

const FLUENT_THEME_CHANGE_EVENT = 'fluent-theme-change';
const HERO_CANVAS_SELECTOR = 'canvas[data-hero-atmosphere]';

const MAX_DPR = 1.5;
const FALLBACK_MAX_WIDTH = 384;
const FALLBACK_MAX_HEIGHT = 256;
const STATIC_SNAPSHOT_TIME = 18.0;
const COLOR_LERP_RATE = 4.8;
const POINTER_LERP_RATE = 2.4;

const LIGHT_FALLBACKS = {
  base: [115, 139, 156] as Rgb,
  beam1: [223, 181, 132] as Rgb,
  beam2: [201, 157, 122] as Rgb,
  depth: [86, 111, 130] as Rgb,
  paper: [250, 248, 243] as Rgb,
  ink: [250, 248, 243] as Rgb,
} as const;

const DARK_FALLBACKS = {
  base: [27, 39, 50] as Rgb,
  beam1: [184, 138, 90] as Rgb,
  beam2: [143, 107, 78] as Rgb,
  depth: [19, 27, 36] as Rgb,
  paper: [20, 18, 16] as Rgb,
  ink: [250, 248, 243] as Rgb,
} as const;

const VERTEX_SHADER_SOURCE = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SOURCE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform float uPointerPresence;
uniform float uDarkMix;

uniform vec3 uBase;
uniform vec3 uBeam1;
uniform vec3 uBeam2;
uniform vec3 uDepth;
uniform vec3 uInk;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

// Smooth continuous 2D simplex noise (Ashima / Gustavson)
float snoise(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187,
    0.366025403784439,
   -0.577350269189626,
    0.024390243902439
  );
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(
    permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0)
  );
  vec3 m = max(
    0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)),
    0.0
  );
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

// Rotated 2-octave smooth FBM (broad cloud scale, zero axis-aligned artifacts)
float fbm2(vec2 p) {
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  float n = 0.64 * snoise(p);
  p = rot * p * 1.85 + vec2(11.3, 6.7);
  n += 0.36 * snoise(p);
  return n;
}

// Smooth Gaussian elliptical atmospheric plume
float gaussianPlume(vec2 p, vec2 center, vec2 scale, float sigma) {
  vec2 d = (p - center) * scale;
  return exp(-dot(d, d) / (2.0 * sigma * sigma));
}

// Soft optical screen blend with controlled strength
vec3 softScreen(vec3 baseCol, vec3 glowCol, float amount) {
  vec3 screened = 1.0 - (1.0 - baseCol) * (1.0 - glowCol);
  return mix(baseCol, screened, clamp(amount, 0.0, 1.0));
}

// Interleaved Gradient Noise (blue-noise-like spatial spectrum, zero clumping)
float ign(vec2 xy) {
  return fract(52.9829189 * fract(dot(xy, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec2 uv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
  // Flip Y so p.y = 0.0 is top of hero and p.y = 1.0 is bottom
  vec2 p = vec2(uv.x, 1.0 - uv.y);

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float clampedAspect = clamp(aspect, 0.65, 2.2);
  vec2 asp = vec2(clampedAspect * 0.72, 1.0);

  // Meditative glacial atmospheric drift
  float t = uTime * 0.04;
  float slowA = sin(t * 1.15);
  float slowB = cos(t * 0.88 + 0.7);
  float slowC = sin(t * 0.67 + 2.1);

  vec2 ptrOffset = uPointer * uPointerPresence;

  // Low-frequency domain coordinates for silky wet-on-wet watercolor clouds
  vec2 np = (p - 0.5) * vec2(clampedAspect * 0.78, 1.02);

  // Stage 1 domain warp
  vec2 warpQ = vec2(
    fbm2(np * 1.05 + vec2(t * 0.72, -t * 0.45) + ptrOffset * 0.05),
    fbm2(np * 1.05 + vec2(-t * 0.52 + 4.3, t * 0.58 + 1.8) - ptrOffset * 0.04)
  );

  // Stage 2 smooth cloud density & warm-mist veil
  float cloudPrimary = fbm2(np * 1.18 + warpQ * 0.48 + vec2(t * 0.34, t * 0.22));
  float cloudVeil = fbm2(np * 0.82 - warpQ * 0.38 + vec2(-t * 0.26 + 7.9, t * 0.31 + 3.2));

  float mist = smoothstep(-0.78, 0.82, cloudPrimary);
  float veil = smoothstep(-0.82, 0.82, cloudVeil);

  // Gently warp spatial evaluation coordinates through the drifting cloud field
  vec2 wp = p + warpQ * 0.085;

  // 1. Painterly base sky wash (grounded twilight depth blending into atmospheric base)
  vec3 upperSky = mix(uDepth, uBase, mix(0.56, 0.26, uDarkMix));
  vec3 lowerSky = mix(uDepth, uBase, mix(0.36, 0.16, uDarkMix));
  float verticalWash = smoothstep(0.0, 1.0, wp.y * 0.78 + wp.x * 0.22);
  vec3 col = mix(upperSky, uBase, smoothstep(0.08, 0.88, mist * 0.62 + (1.0 - verticalWash) * 0.38));
  col = mix(col, lowerSky, smoothstep(0.42, 1.08, wp.y) * mix(0.34, 0.48, uDarkMix));

  // 2. Grounding atmospheric depth clouds (upper-left & lower-right corners + text cushion)
  float depthUpperLeft = gaussianPlume(
    wp,
    vec2(0.11 + slowC * 0.035 - ptrOffset.x * 0.025, 0.16 + slowA * 0.03 - ptrOffset.y * 0.02),
    asp,
    0.54
  );
  float depthLowerRight = gaussianPlume(
    wp,
    vec2(0.88 + slowB * 0.04 - ptrOffset.x * 0.02, 0.84 + slowC * 0.035 - ptrOffset.y * 0.02),
    asp,
    0.58
  );
  // Subtle painterly depth pocket behind left-center hero typography for effortless legibility
  float textCushion = gaussianPlume(
    wp,
    vec2(0.28 - ptrOffset.x * 0.018, 0.48 - ptrOffset.y * 0.015),
    vec2(clampedAspect * 0.56, 1.05),
    0.46
  );

  col = mix(col, uDepth, depthUpperLeft * mix(0.42, 0.58, uDarkMix));
  col = mix(col, uDepth, depthLowerRight * mix(0.56, 0.72, uDarkMix));
  col = mix(col, uDepth, textCushion * mix(0.32, 0.28, uDarkMix));

  // 3. Broad golden-hour sun-canopy & cloud-diffused atmospheric light
  vec2 sunCenter = vec2(
    0.75 + slowA * 0.05 + ptrOffset.x * 0.045,
    0.18 + slowB * 0.04 + ptrOffset.y * 0.03
  );
  vec2 warmMidCenter = vec2(
    0.56 + slowC * 0.055 + ptrOffset.x * 0.032,
    0.42 + slowA * 0.045 + ptrOffset.y * 0.025
  );
  vec2 leftBounceCenter = vec2(
    0.15 + slowB * 0.045 + ptrOffset.x * 0.022,
    0.66 + slowC * 0.045 + ptrOffset.y * 0.02
  );

  // Wide Gaussian envelopes (sigma 0.42..0.64) guarantee creamy continuous radiance
  float outerWarmWash = gaussianPlume(wp, sunCenter, vec2(clampedAspect * 0.58, 0.96), 0.62);
  float midOchreWash = gaussianPlume(wp, warmMidCenter, vec2(clampedAspect * 0.52, 0.98), 0.52);
  float innerAmberCanopy = gaussianPlume(wp, sunCenter + vec2(0.03, -0.04), vec2(clampedAspect * 0.64, 1.04), 0.42);
  float sunlitCore = gaussianPlume(wp, sunCenter + vec2(0.04, -0.06), vec2(clampedAspect * 0.72, 1.1), 0.30);
  float leftWarmBounce = gaussianPlume(wp, leftBounceCenter, vec2(clampedAspect * 0.64, 1.0), 0.46);

  // Modulate warm light smoothly by the drifting cloud field so sunlight breathes organically
  float cloudWindow = mix(0.68, 1.12, mist * 0.6 + veil * 0.4);
  float warmMask1 = clamp(outerWarmWash * cloudWindow, 0.0, 1.0);
  float warmMask2 = clamp(midOchreWash * mix(0.65, 1.08, veil), 0.0, 1.0);
  float canopyMask = clamp(innerAmberCanopy * mix(0.72, 1.15, mist), 0.0, 1.0);
  float bounceMask = clamp(leftWarmBounce * mix(0.68, 1.1, veil), 0.0, 1.0);

  // Blend pigment-faithful warm washes (rich golden ochre / amber, never chalky white)
  col = mix(col, uBeam2, warmMask1 * mix(0.46, 0.34, uDarkMix));
  col = mix(col, mix(uBeam2, uBeam1, 0.45), warmMask2 * mix(0.32, 0.22, uDarkMix));
  col = mix(col, uBeam1, canopyMask * mix(0.56, 0.38, uDarkMix));
  col = mix(col, mix(uBeam1, uBeam2, 0.55), bounceMask * mix(0.38, 0.24, uDarkMix));

  // Delicate luminous sunlit haze at the upper-right crown (glazes behind frosted glass card)
  vec3 sunlitHighlight = mix(uBeam1, uInk, mix(0.44, 0.24, uDarkMix));
  col = softScreen(col, sunlitHighlight, sunlitCore * mix(0.36, 0.28, uDarkMix) * mix(0.78, 1.12, mist));

  // 4. Gentle pointer-reactive diffused studio glow (ultra-wide sigma, never a hard spotlight)
  if (uPointerPresence > 0.002) {
    vec2 ptrUv = uPointer * 0.5 + 0.5;
    float ptrGlow = gaussianPlume(wp, ptrUv, vec2(clampedAspect * 0.68, 1.0), 0.42);
    vec3 ptrTint = mix(uBeam1, uInk, mix(0.30, 0.16, uDarkMix));
    col = softScreen(col, ptrTint, ptrGlow * uPointerPresence * mix(0.16, 0.14, uDarkMix));
  }

  // 5. Gentle optical vignette & soft highlight roll-off
  vec2 vigCoord = (p - 0.5) * vec2(1.12, 1.0);
  float vig = smoothstep(0.28, 1.18, length(vigCoord));
  col = mix(col, uDepth, vig * mix(0.14, 0.22, uDarkMix));

  // Smooth filmic highlight shoulder so brightest palettes never clip harshly
  vec3 over = max(col - vec3(0.90), vec3(0.0));
  col = col - over * 0.42;

  // 6. Static per-pixel triangular IGN photographic film grain + anti-banding dithering
  float g1 = ign(gl_FragCoord.xy);
  float g2 = ign(gl_FragCoord.xy + vec2(37.0, 17.0));
  float tpdfGrain = g1 - g2; // triangular distribution in [-1, 1], zero mean
  float grainStrength = mix(0.028, 0.023, uDarkMix);
  col += tpdfGrain * grainStrength * vec3(1.03, 1.0, 0.96);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const activeInstances = new Map<HTMLCanvasElement, () => void>();
let colorParserCtx: CanvasRenderingContext2D | null = null;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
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
  const a = clamp(alpha, 0, 1);
  return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a.toFixed(3)})`;
}

function rgbCss(c: Rgb): string {
  return `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`;
}

function getColorParserContext(): CanvasRenderingContext2D | null {
  if (colorParserCtx) return colorParserCtx;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 1;
  colorParserCtx = c.getContext('2d', { willReadFrequently: true });
  return colorParserCtx;
}

/** Parses hex, rgb/rgba, or any browser-supported CSS color string into [r, g, b] */
function parseCssColor(raw: string, fallback: Rgb): MutableRgb {
  const value = raw.trim();
  if (!value) return [fallback[0], fallback[1], fallback[2]];

  if (value.startsWith('#')) {
    const hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = Number.parseInt(hex.charAt(0) + hex.charAt(0), 16);
      const g = Number.parseInt(hex.charAt(1) + hex.charAt(1), 16);
      const b = Number.parseInt(hex.charAt(2) + hex.charAt(2), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return [r, g, b];
      }
    } else if (hex.length === 6 || hex.length === 8) {
      const r = Number.parseInt(hex.slice(0, 2), 16);
      const g = Number.parseInt(hex.slice(2, 4), 16);
      const b = Number.parseInt(hex.slice(4, 6), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return [r, g, b];
      }
    }
  }

  const rgbMatch = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(value);
  if (rgbMatch) {
    const r = Number.parseFloat(rgbMatch[1] ?? '');
    const g = Number.parseFloat(rgbMatch[2] ?? '');
    const b = Number.parseFloat(rgbMatch[3] ?? '');
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)];
    }
  }

  // Fallback for oklch(), hsl(), color-mix(), etc.
  const parser = getColorParserContext();
  if (parser) {
    parser.clearRect(0, 0, 1, 1);
    parser.fillStyle = `rgb(${fallback[0]}, ${fallback[1]}, ${fallback[2]})`;
    parser.fillStyle = value;
    parser.fillRect(0, 0, 1, 1);
    const data = parser.getImageData(0, 0, 1, 1).data;
    return [data[0] ?? fallback[0], data[1] ?? fallback[1], data[2] ?? fallback[2]];
  }

  return [fallback[0], fallback[1], fallback[2]];
}

function readLivePalette(): AtmospherePalette {
  const root = document.documentElement;
  const isDark = root.classList.contains('dark');
  const styles = getComputedStyle(root);
  const fb = isDark ? DARK_FALLBACKS : LIGHT_FALLBACKS;

  return {
    base: parseCssColor(styles.getPropertyValue('--lab-hero-base'), fb.base),
    beam1: parseCssColor(styles.getPropertyValue('--lab-hero-beam-1'), fb.beam1),
    beam2: parseCssColor(styles.getPropertyValue('--lab-hero-beam-2'), fb.beam2),
    depth: parseCssColor(styles.getPropertyValue('--lab-hero-depth'), fb.depth),
    paper: parseCssColor(styles.getPropertyValue('--lab-paper'), fb.paper),
    ink: parseCssColor(styles.getPropertyValue('--lab-hero-ink'), fb.ink),
    darkMix: isDark ? 1 : 0,
  };
}

function clonePalette(src: AtmospherePalette): AtmospherePalette {
  return {
    base: [src.base[0], src.base[1], src.base[2]],
    beam1: [src.beam1[0], src.beam1[1], src.beam1[2]],
    beam2: [src.beam2[0], src.beam2[1], src.beam2[2]],
    depth: [src.depth[0], src.depth[1], src.depth[2]],
    paper: [src.paper[0], src.paper[1], src.paper[2]],
    ink: [src.ink[0], src.ink[1], src.ink[2]],
    darkMix: src.darkMix,
  };
}

function copyPaletteInto(target: AtmospherePalette, src: AtmospherePalette): void {
  target.base[0] = src.base[0];
  target.base[1] = src.base[1];
  target.base[2] = src.base[2];
  target.beam1[0] = src.beam1[0];
  target.beam1[1] = src.beam1[1];
  target.beam1[2] = src.beam1[2];
  target.beam2[0] = src.beam2[0];
  target.beam2[1] = src.beam2[1];
  target.beam2[2] = src.beam2[2];
  target.depth[0] = src.depth[0];
  target.depth[1] = src.depth[1];
  target.depth[2] = src.depth[2];
  target.paper[0] = src.paper[0];
  target.paper[1] = src.paper[1];
  target.paper[2] = src.paper[2];
  target.ink[0] = src.ink[0];
  target.ink[1] = src.ink[1];
  target.ink[2] = src.ink[2];
  target.darkMix = src.darkMix;
}

function rgbDiff(a: Rgb, b: Rgb): number {
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
}

function paletteDiff(a: AtmospherePalette, b: AtmospherePalette): number {
  return Math.max(
    rgbDiff(a.base, b.base),
    rgbDiff(a.beam1, b.beam1),
    rgbDiff(a.beam2, b.beam2),
    rgbDiff(a.depth, b.depth),
    rgbDiff(a.paper, b.paper),
    rgbDiff(a.ink, b.ink),
    Math.abs(a.darkMix - b.darkMix) * 255,
  );
}

function lerpRgbInPlace(current: MutableRgb, target: Rgb, k: number): void {
  current[0] += (target[0] - current[0]) * k;
  current[1] += (target[1] - current[1]) * k;
  current[2] += (target[2] - current[2]) * k;
}

function lerpPaletteInPlace(
  current: AtmospherePalette,
  target: AtmospherePalette,
  k: number,
): boolean {
  lerpRgbInPlace(current.base, target.base, k);
  lerpRgbInPlace(current.beam1, target.beam1, k);
  lerpRgbInPlace(current.beam2, target.beam2, k);
  lerpRgbInPlace(current.depth, target.depth, k);
  lerpRgbInPlace(current.paper, target.paper, k);
  lerpRgbInPlace(current.ink, target.ink, k);
  current.darkMix += (target.darkMix - current.darkMix) * k;

  if (paletteDiff(current, target) < 0.45) {
    copyPaletteInto(current, target);
    return false;
  }
  return true;
}

function checkReducedMotion(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return true;
  if (document.documentElement.dataset.motion === 'reduced') return true;
  if (typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function compileShader(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/** Creates the primary WebGL2 / WebGL1 smooth domain-warped shader renderer */
function createWebGlRenderer(
  canvas: HTMLCanvasElement,
  onContextRestored: () => void,
  onContextLost: () => void,
): WebGlRenderer | null {
  const attrs: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'default',
  };

  let gl: WebGL2RenderingContext | WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', attrs) ?? canvas.getContext('webgl', attrs);
  } catch {
    return null;
  }
  if (!gl) return null;

  let program: WebGLProgram | null = null;
  let vertexShader: WebGLShader | null = null;
  let fragmentShader: WebGLShader | null = null;
  let buffer: WebGLBuffer | null = null;
  let contextLost = false;

  let uResolutionLoc: WebGLUniformLocation | null = null;
  let uTimeLoc: WebGLUniformLocation | null = null;
  let uPointerLoc: WebGLUniformLocation | null = null;
  let uPointerPresenceLoc: WebGLUniformLocation | null = null;
  let uDarkMixLoc: WebGLUniformLocation | null = null;
  let uBaseLoc: WebGLUniformLocation | null = null;
  let uBeam1Loc: WebGLUniformLocation | null = null;
  let uBeam2Loc: WebGLUniformLocation | null = null;
  let uDepthLoc: WebGLUniformLocation | null = null;
  let uInkLoc: WebGLUniformLocation | null = null;

  const initPipeline = (): boolean => {
    vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
    if (!vertexShader || !fragmentShader) {
      if (vertexShader) gl.deleteShader(vertexShader);
      if (fragmentShader) gl.deleteShader(fragmentShader);
      vertexShader = null;
      fragmentShader = null;
      return false;
    }

    const nextProgram = gl.createProgram();
    if (!nextProgram) {
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      vertexShader = null;
      fragmentShader = null;
      return false;
    }

    gl.attachShader(nextProgram, vertexShader);
    gl.attachShader(nextProgram, fragmentShader);
    gl.linkProgram(nextProgram);

    if (!gl.getProgramParameter(nextProgram, gl.LINK_STATUS)) {
      gl.deleteProgram(nextProgram);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      vertexShader = null;
      fragmentShader = null;
      return false;
    }

    program = nextProgram;

    // Single fullscreen triangle covering clip space [-1, 3] x [-1, 3]
    const nextBuffer = gl.createBuffer();
    if (!nextBuffer) {
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      program = null;
      vertexShader = null;
      fragmentShader = null;
      return false;
    }

    buffer = nextBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const aPositionLoc = gl.getAttribLocation(program, 'aPosition');
    if (aPositionLoc < 0) {
      return false;
    }

    gl.useProgram(program);
    gl.enableVertexAttribArray(aPositionLoc);
    gl.vertexAttribPointer(aPositionLoc, 2, gl.FLOAT, false, 0, 0);

    uResolutionLoc = gl.getUniformLocation(program, 'uResolution');
    uTimeLoc = gl.getUniformLocation(program, 'uTime');
    uPointerLoc = gl.getUniformLocation(program, 'uPointer');
    uPointerPresenceLoc = gl.getUniformLocation(program, 'uPointerPresence');
    uDarkMixLoc = gl.getUniformLocation(program, 'uDarkMix');
    uBaseLoc = gl.getUniformLocation(program, 'uBase');
    uBeam1Loc = gl.getUniformLocation(program, 'uBeam1');
    uBeam2Loc = gl.getUniformLocation(program, 'uBeam2');
    uDepthLoc = gl.getUniformLocation(program, 'uDepth');
    uInkLoc = gl.getUniformLocation(program, 'uInk');

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    return true;
  };

  if (!initPipeline()) {
    return null;
  }

  // Ensure crisp unblurred pixel output for shader's built-in film grain
  canvas.style.filter = '';
  canvas.style.transform = '';

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    onContextLost();
  };

  const handleContextRestored = () => {
    contextLost = false;
    if (initPipeline()) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      onContextRestored();
    }
  };

  canvas.addEventListener('webglcontextlost', handleContextLost);
  canvas.addEventListener('webglcontextrestored', handleContextRestored);

  return {
    kind: 'webgl',

    resize(width: number, height: number, dpr: number) {
      const pixelW = Math.max(1, Math.round(width * dpr));
      const pixelH = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      if (!contextLost && !gl.isContextLost()) {
        gl.viewport(0, 0, pixelW, pixelH);
      }
    },

    render(time: number, palette: AtmospherePalette, pointer: PointerState) {
      if (contextLost || !program || gl.isContextLost()) return;

      gl.useProgram(program);
      gl.uniform2f(uResolutionLoc, canvas.width, canvas.height);
      gl.uniform1f(uTimeLoc, time);
      gl.uniform2f(uPointerLoc, pointer.x, pointer.y);
      gl.uniform1f(uPointerPresenceLoc, pointer.presence);
      gl.uniform1f(uDarkMixLoc, palette.darkMix);

      gl.uniform3f(uBaseLoc, palette.base[0] / 255, palette.base[1] / 255, palette.base[2] / 255);
      gl.uniform3f(
        uBeam1Loc,
        palette.beam1[0] / 255,
        palette.beam1[1] / 255,
        palette.beam1[2] / 255,
      );
      gl.uniform3f(
        uBeam2Loc,
        palette.beam2[0] / 255,
        palette.beam2[1] / 255,
        palette.beam2[2] / 255,
      );
      gl.uniform3f(
        uDepthLoc,
        palette.depth[0] / 255,
        palette.depth[1] / 255,
        palette.depth[2] / 255,
      );
      gl.uniform3f(uInkLoc, palette.ink[0] / 255, palette.ink[1] / 255, palette.ink[2] / 255);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },

    isContextLost() {
      return contextLost || gl.isContextLost();
    },

    destroy() {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      if (!gl.isContextLost()) {
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
        if (vertexShader) gl.deleteShader(vertexShader);
        if (fragmentShader) gl.deleteShader(fragmentShader);
        try {
          const loseExt = gl.getExtension('WEBGL_lose_context');
          loseExt?.loseContext();
        } catch {
          // Ignore extension errors during teardown
        }
      }

      buffer = null;
      program = null;
      vertexShader = null;
      fragmentShader = null;
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}

function drawSoftCloud2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: Rgb,
  peakAlpha: number,
): void {
  if (radius <= 0 || peakAlpha <= 0.002) return;
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, rgba(color, peakAlpha));
  grad.addColorStop(0.38, rgba(color, peakAlpha * 0.62));
  grad.addColorStop(0.72, rgba(color, peakAlpha * 0.18));
  grad.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Ultra-soft Canvas 2D fallback used only when WebGL is unavailable.
 * Paints 5 large overlapping radial clouds with heavy CSS blur + overscan
 * so sharp edges or stripes can never appear.
 */
function createCanvas2DFallbackRenderer(
  canvas: HTMLCanvasElement,
): Canvas2DFallbackRenderer | null {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;

  canvas.style.filter = 'blur(48px)';
  canvas.style.transform = 'scale(1.2)';

  let bufW = 1;
  let bufH = 1;

  return {
    kind: 'canvas2d',

    resize(width: number, height: number) {
      const aspect = width / Math.max(1, height);
      let nextW = Math.min(FALLBACK_MAX_WIDTH, Math.max(64, Math.round(width * 0.3)));
      let nextH = Math.max(48, Math.round(nextW / Math.max(0.2, aspect)));
      if (nextH > FALLBACK_MAX_HEIGHT) {
        nextH = FALLBACK_MAX_HEIGHT;
        nextW = Math.max(64, Math.round(nextH * aspect));
      }
      bufW = nextW;
      bufH = nextH;
      if (canvas.width !== bufW || canvas.height !== bufH) {
        canvas.width = bufW;
        canvas.height = bufH;
      }
    },

    render(time: number, palette: AtmospherePalette, pointer: PointerState) {
      if (bufW <= 0 || bufH <= 0) return;

      const w = bufW;
      const h = bufH;
      const maxDim = Math.max(w, h);
      const { base, beam1, beam2, depth, ink, darkMix } = palette;

      const t = time * 0.04;
      const slowA = Math.sin(t * 1.15);
      const slowB = Math.cos(t * 0.88 + 0.7);
      const slowC = Math.sin(t * 0.67 + 2.1);
      const px = pointer.x * pointer.presence;
      const py = pointer.y * pointer.presence;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = rgbCss(mixRgb(depth, base, lerp(0.62, 0.45, darkMix)));
      ctx.fillRect(0, 0, w, h);

      // 1. Upper-left & lower-right atmospheric depth clouds
      drawSoftCloud2D(
        ctx,
        w * (0.14 + slowC * 0.04 - px * 0.03),
        h * (0.2 + slowA * 0.04 - py * 0.025),
        maxDim * 0.64,
        depth,
        lerp(0.62, 0.76, darkMix),
      );
      drawSoftCloud2D(
        ctx,
        w * (0.86 + slowB * 0.04 - px * 0.025),
        h * (0.82 + slowC * 0.04 - py * 0.02),
        maxDim * 0.68,
        depth,
        lerp(0.72, 0.84, darkMix),
      );

      // 2. Broad warm amber & ochre canopy clouds (upper-right & mid-field)
      drawSoftCloud2D(
        ctx,
        w * (0.74 + slowA * 0.05 + px * 0.05),
        h * (0.18 + slowB * 0.04 + py * 0.03),
        maxDim * 0.66,
        beam1,
        lerp(0.76, 0.52, darkMix),
      );
      drawSoftCloud2D(
        ctx,
        w * (0.54 + slowC * 0.05 + px * 0.03),
        h * (0.44 + slowA * 0.04 + py * 0.025),
        maxDim * 0.58,
        beam2,
        lerp(0.52, 0.34, darkMix),
      );

      // 3. Soft warm reflection cloud toward lower-left
      drawSoftCloud2D(
        ctx,
        w * (0.16 + slowB * 0.045 + px * 0.025),
        h * (0.66 + slowC * 0.045 + py * 0.02),
        maxDim * 0.54,
        mixRgb(beam1, beam2, 0.5),
        lerp(0.46, 0.3, darkMix),
      );

      // 4. Subtle interactive warm pointer bloom
      if (pointer.presence > 0.01) {
        drawSoftCloud2D(
          ctx,
          w * (0.5 + pointer.x * 0.5),
          h * (0.5 + pointer.y * 0.5),
          maxDim * 0.48,
          mixRgb(beam1, ink, 0.28),
          lerp(0.24, 0.18, darkMix) * pointer.presence,
        );
      }
    },

    destroy() {
      canvas.style.filter = '';
      canvas.style.transform = '';
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}

/**
 * Mounts an animated, interactive painterly hero atmosphere controller onto a
 * `<canvas data-hero-atmosphere>` element and returns an idempotent teardown callback.
 */
export function mountHeroAtmosphere(canvas: HTMLCanvasElement): () => void {
  const existingDestroy = activeInstances.get(canvas);
  if (existingDestroy) return existingDestroy;

  const targetPalette = readLivePalette();
  const currentPalette = clonePalette(targetPalette);

  let colorTransitionActive = false;
  let isReduced = checkReducedMotion();
  let isInViewport = true;
  let isDestroyed = false;
  let hasPaintedFirstFrame = false;

  let width = 0;
  let height = 0;
  let dpr = 1;

  const pointer: PointerState = {
    targetX: 0,
    targetY: 0,
    targetPresence: 0,
    x: 0,
    y: 0,
    presence: 0,
  };

  let rafId = 0;
  let resizeRafId = 0;
  let revealRafId = 0;
  let elapsed = STATIC_SNAPSHOT_TIME;
  let lastTimestamp = 0;

  let renderer: AtmosphereRenderer | null = null;

  const stopLoop = () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTimestamp = 0;
  };

  const revealCanvas = () => {
    if (hasPaintedFirstFrame) return;
    hasPaintedFirstFrame = true;
    revealRafId = requestAnimationFrame(() => {
      revealRafId = 0;
      if (isDestroyed || !canvas.isConnected) return;
      canvas.classList.remove('opacity-0');
      canvas.classList.add('opacity-100');
    });
  };

  const drawFrame = (t: number, dt: number) => {
    if (isDestroyed || !renderer || width <= 0 || height <= 0) return;
    if (renderer.kind === 'webgl' && renderer.isContextLost()) return;

    if (colorTransitionActive && dt > 0) {
      const colorStep = 1 - Math.exp(-dt * COLOR_LERP_RATE);
      colorTransitionActive = lerpPaletteInPlace(currentPalette, targetPalette, colorStep);
    }

    if (!isReduced && dt > 0) {
      const ptrStep = 1 - Math.exp(-dt * POINTER_LERP_RATE);
      pointer.x += (pointer.targetX - pointer.x) * ptrStep;
      pointer.y += (pointer.targetY - pointer.y) * ptrStep;
      pointer.presence += (pointer.targetPresence - pointer.presence) * ptrStep;
    }

    renderer.render(t, currentPalette, pointer);
    revealCanvas();
  };

  const tick = (now: number) => {
    if (isDestroyed || !canvas.isConnected) {
      destroy();
      return;
    }
    if (
      isReduced ||
      !isInViewport ||
      document.hidden ||
      (renderer?.kind === 'webgl' && renderer.isContextLost())
    ) {
      rafId = 0;
      lastTimestamp = 0;
      return;
    }

    const dt =
      lastTimestamp > 0 ? Math.min(Math.max(0, (now - lastTimestamp) / 1000), 0.05) : 0.016;
    lastTimestamp = now;
    elapsed += dt;

    drawFrame(elapsed, dt);
    rafId = requestAnimationFrame(tick);
  };

  const syncRunState = () => {
    if (isDestroyed || !canvas.isConnected || !renderer) return;
    if (renderer.kind === 'webgl' && renderer.isContextLost()) {
      stopLoop();
      return;
    }

    if (isReduced) {
      stopLoop();
      pointer.targetX = 0;
      pointer.targetY = 0;
      pointer.targetPresence = 0;
      pointer.x = 0;
      pointer.y = 0;
      pointer.presence = 0;
      copyPaletteInto(currentPalette, targetPalette);
      colorTransitionActive = false;
      drawFrame(STATIC_SNAPSHOT_TIME, 0);
      return;
    }

    if (!isInViewport || document.hidden) {
      stopLoop();
      return;
    }

    if (rafId === 0) {
      lastTimestamp = 0;
      if (!hasPaintedFirstFrame) {
        drawFrame(elapsed, 0);
      }
      rafId = requestAnimationFrame(tick);
    }
  };

  const resizeCanvas = () => {
    if (!renderer) return;
    const host = canvas.parentElement ?? canvas;
    const rect = host.getBoundingClientRect();
    const nextWidth = Math.max(0, Math.round(rect.width));
    const nextHeight = Math.max(0, Math.round(rect.height));
    if (nextWidth <= 0 || nextHeight <= 0) return;

    const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;

    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    renderer.resize(width, height, dpr);
  };

  renderer =
    createWebGlRenderer(
      canvas,
      () => {
        if (isDestroyed) return;
        if (width > 0 && height > 0) {
          renderer?.resize(width, height, dpr);
        }
        hasPaintedFirstFrame = false;
        drawFrame(isReduced ? STATIC_SNAPSHOT_TIME : elapsed, 0);
        syncRunState();
      },
      () => {
        stopLoop();
        hasPaintedFirstFrame = false;
        canvas.classList.remove('opacity-100');
        canvas.classList.add('opacity-0');
      },
    ) ?? createCanvas2DFallbackRenderer(canvas);

  if (!renderer) {
    return () => {};
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (isDestroyed || isReduced || !isInViewport || document.hidden) return;
    if (event.pointerType === 'touch') return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const pad = 80;
    const inside =
      event.clientX >= rect.left - pad &&
      event.clientX <= rect.right + pad &&
      event.clientY >= rect.top - pad &&
      event.clientY <= rect.bottom + pad;

    if (!inside) {
      pointer.targetX = 0;
      pointer.targetY = 0;
      pointer.targetPresence = 0;
      return;
    }

    const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointer.targetX = clamp(normX, -1, 1);
    pointer.targetY = clamp(normY, -1, 1);
    pointer.targetPresence = 1;
  };

  const handlePointerLeave = () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
    pointer.targetPresence = 0;
  };

  const handleVisibilityChange = () => {
    syncRunState();
  };

  const handleThemeOrMotionChange = () => {
    if (isDestroyed) return;
    const nextPalette = readLivePalette();
    const paletteChanged = paletteDiff(targetPalette, nextPalette) >= 0.45;
    if (paletteChanged) {
      copyPaletteInto(targetPalette, nextPalette);
      colorTransitionActive = true;
    }

    const nextReduced = checkReducedMotion();
    const reducedChanged = nextReduced !== isReduced;
    isReduced = nextReduced;

    if (isReduced || !isInViewport || document.hidden) {
      copyPaletteInto(currentPalette, targetPalette);
      colorTransitionActive = false;
      if (isReduced) {
        stopLoop();
      }
      if (paletteChanged || reducedChanged) {
        drawFrame(isReduced ? STATIC_SNAPSHOT_TIME : elapsed, 0);
      }
      return;
    }

    if (reducedChanged || paletteChanged) {
      syncRunState();
    }
  };

  const scheduleResize = () => {
    if (isDestroyed || resizeRafId !== 0) return;
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = 0;
      if (isDestroyed || !canvas.isConnected) return;
      resizeCanvas();
      drawFrame(isReduced ? STATIC_SNAPSHOT_TIME : elapsed, 0);
    });
  };

  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleResize) : null;
  resizeObserver?.observe(canvas.parentElement ?? canvas);

  const intersectionObserver =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            isInViewport = entry.isIntersecting;
            syncRunState();
          },
          { rootMargin: '48px 0px', threshold: 0.01 },
        )
      : null;
  intersectionObserver?.observe(canvas.parentElement ?? canvas);

  const mutationObserver = new MutationObserver(handleThemeOrMotionChange);
  mutationObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-palette', 'data-color-mode', 'data-motion'],
  });

  const motionMedia =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  const darkMedia =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('pointerleave', handlePointerLeave, { passive: true });
  window.addEventListener('blur', handlePointerLeave);
  window.addEventListener('resize', scheduleResize, { passive: true });
  window.addEventListener(FLUENT_THEME_CHANGE_EVENT, handleThemeOrMotionChange);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  motionMedia?.addEventListener('change', handleThemeOrMotionChange);
  darkMedia?.addEventListener('change', handleThemeOrMotionChange);

  const destroy = () => {
    if (isDestroyed) return;
    isDestroyed = true;

    stopLoop();
    if (resizeRafId !== 0) {
      cancelAnimationFrame(resizeRafId);
      resizeRafId = 0;
    }
    if (revealRafId !== 0) {
      cancelAnimationFrame(revealRafId);
      revealRafId = 0;
    }

    resizeObserver?.disconnect();
    intersectionObserver?.disconnect();
    mutationObserver.disconnect();

    window.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('pointerleave', handlePointerLeave);
    window.removeEventListener('blur', handlePointerLeave);
    window.removeEventListener('resize', scheduleResize);
    window.removeEventListener(FLUENT_THEME_CHANGE_EVENT, handleThemeOrMotionChange);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    motionMedia?.removeEventListener('change', handleThemeOrMotionChange);
    darkMedia?.removeEventListener('change', handleThemeOrMotionChange);

    renderer?.destroy();
    renderer = null;
    activeInstances.delete(canvas);
  };

  activeInstances.set(canvas, destroy);

  resizeCanvas();
  syncRunState();

  return destroy;
}

/**
 * Mounts all `<canvas data-hero-atmosphere>` instances currently in the DOM,
 * cleaning up any previously mounted canvases that were detached.
 */
export function initHeroAtmospheres(): void {
  for (const [canvas, destroy] of activeInstances) {
    if (!canvas.isConnected) {
      destroy();
    }
  }

  document.querySelectorAll<HTMLCanvasElement>(HERO_CANVAS_SELECTOR).forEach((canvas) => {
    if (!activeInstances.has(canvas)) {
      mountHeroAtmosphere(canvas);
    }
  });
}

/**
 * Cancels all active animation loops and cleans up GPU/DOM listeners & observers.
 * Designed for `astro:before-swap` teardown during Astro View Transitions.
 */
export function destroyHeroAtmospheres(): void {
  const destructors = Array.from(activeInstances.values());
  for (const destroy of destructors) {
    destroy();
  }
  activeInstances.clear();
}
