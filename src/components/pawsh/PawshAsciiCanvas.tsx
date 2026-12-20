import { useEffect, useRef } from 'react';
import { getPawshTheme } from '@/data/pawsh';
import { usePawshThemeState } from './pawsh-theme-store';

const GLYPHS = '·:+=>_^/\\';
const FRAME_INTERVAL_MS = 110;

function cellHash(col: number, row: number, seed: number): number {
  let h = (col * 374761393 + row * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Ambient low-opacity ASCII terminal field drifting behind Pawsh's translucent layers.
 * Automatically renders a single calm static frame when reduced-motion is preferred,
 * when the tab is hidden, or when paused via the navbar control (WCAG 2.2.2).
 */
export function PawshAsciiCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { themeId, asciiPaused } = usePawshThemeState();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const theme = getPawshTheme(themeId);
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    let rafId = 0;
    let lastTick = 0;
    let phase = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const draw = (timeStep: number) => {
      if (width <= 0 || height <= 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cellW = width < 640 ? 28 : 26;
      const cellH = width < 640 ? 30 : 28;
      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);

      ctx.font = '500 12px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let r = 0; r < rows; r += 1) {
        const ny = r / Math.max(1, rows);
        const y = r * cellH + cellH * 0.5;
        for (let c = 0; c < cols; c += 1) {
          const nx = c / Math.max(1, cols);
          const wave = Math.sin(nx * 5.4 + timeStep * 0.16) * Math.cos(ny * 4.2 - timeStep * 0.11);
          const noise = cellHash(c, r, 7);
          const energy = (wave * 0.5 + 0.5) * 0.72 + noise * 0.28;

          if (energy < 0.56) continue;

          const x = c * cellW + cellW * 0.5;
          const distFromTopRight = Math.hypot(nx - 0.78, ny - 0.2);
          const isAccentCluster = distFromTopRight < 0.34;
          const isPawSpark = noise > 0.985;

          if (isPawSpark) {
            ctx.fillStyle = theme.colors.success;
            ctx.globalAlpha = theme.isLight ? 0.22 : 0.26;
            ctx.fillText('^^', x, y);
            continue;
          }

          const tickShift = Math.floor(timeStep + noise * 12);
          const glyphIndex = Math.floor(cellHash(c, r, tickShift) * GLYPHS.length);
          const ch = GLYPHS.charAt(glyphIndex);
          const alphaBase = theme.isLight ? 0.08 : 0.11;
          const alphaBoost = (energy - 0.56) * (theme.isLight ? 0.26 : 0.34);

          ctx.fillStyle = isAccentCluster ? theme.colors.accent : theme.colors.textMuted;
          ctx.globalAlpha = Math.min(0.32, alphaBase + alphaBoost);
          ctx.fillText(ch, x, y);
        }
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw(phase);
    };

    const shouldAnimate = () => !asciiPaused && !reducedMotionQuery.matches && !document.hidden;

    const loop = (now: number) => {
      if (!shouldAnimate()) return;
      if (now - lastTick >= FRAME_INTERVAL_MS) {
        lastTick = now;
        phase += 0.35;
        draw(phase);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const startOrStop = () => {
      window.cancelAnimationFrame(rafId);
      if (shouldAnimate()) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        draw(phase);
      }
    };

    resize();
    startOrStop();

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', startOrStop);
    reducedMotionQuery.addEventListener('change', startOrStop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', startOrStop);
      reducedMotionQuery.removeEventListener('change', startOrStop);
    };
  }, [themeId, asciiPaused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full select-none"
    />
  );
}
