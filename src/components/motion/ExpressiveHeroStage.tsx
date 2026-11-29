import { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { useM3ReducedMotion, useM3Theme } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';
import { getPaletteById } from '@/theme/theme.config';
import { ArchShape, Clover4, Cookie4, Cookie7, Scallop12, SoftBurst } from './M3Shapes';

export interface ExpressiveHeroStageProps {
  className?: string;
}

interface StageChoreography {
  label: string;
  arch: { x: number; y: number; rotate: number; scale: number };
  scallop: { x: number; y: number; rotate: number; scale: number };
  clover: { x: number; y: number; rotate: number; scale: number };
  burst: { x: number; y: number; rotate: number; scale: number };
  cookie4: { x: number; y: number; rotate: number; scale: number };
  cookie7: { x: number; y: number; rotate: number; scale: number };
}

const STAGE_PRESETS: readonly StageChoreography[] = [
  {
    label: 'Expressive Harmony',
    arch: { x: 0, y: 8, rotate: -4, scale: 1 },
    scallop: { x: -16, y: -12, rotate: 12, scale: 1 },
    clover: { x: 22, y: -18, rotate: -14, scale: 1.04 },
    burst: { x: -28, y: 24, rotate: 24, scale: 0.96 },
    cookie4: { x: 30, y: 22, rotate: 18, scale: 1 },
    cookie7: { x: 4, y: 0, rotate: -8, scale: 1.02 },
  },
  {
    label: 'Kinetic Bloom',
    arch: { x: 14, y: -6, rotate: 6, scale: 1.05 },
    scallop: { x: 26, y: 18, rotate: 54, scale: 0.92 },
    clover: { x: -24, y: -22, rotate: 32, scale: 1.12 },
    burst: { x: 34, y: -26, rotate: 76, scale: 1.08 },
    cookie4: { x: -26, y: 20, rotate: -34, scale: 1.06 },
    cookie7: { x: -6, y: 6, rotate: 36, scale: 0.96 },
  },
  {
    label: 'Tonal Orbit',
    arch: { x: -16, y: 4, rotate: -10, scale: 0.98 },
    scallop: { x: 18, y: -24, rotate: -40, scale: 1.08 },
    clover: { x: 28, y: 16, rotate: 74, scale: 0.95 },
    burst: { x: -32, y: -16, rotate: -45, scale: 1.12 },
    cookie4: { x: -8, y: 28, rotate: 45, scale: 0.94 },
    cookie7: { x: 10, y: -2, rotate: -52, scale: 1.08 },
  },
  {
    label: 'Sculptural Play',
    arch: { x: 6, y: 12, rotate: 2, scale: 1.02 },
    scallop: { x: -24, y: 12, rotate: 90, scale: 1.06 },
    clover: { x: 10, y: -28, rotate: -45, scale: 1.08 },
    burst: { x: 28, y: 26, rotate: 120, scale: 1 },
    cookie4: { x: -28, y: -22, rotate: 22, scale: 1.1 },
    cookie7: { x: 0, y: 2, rotate: 15, scale: 1.04 },
  },
];

export function ExpressiveHeroStage({ className }: ExpressiveHeroStageProps) {
  const [presetIndex, setPresetIndex] = useState(0);
  const { palette } = useM3Theme();
  const reduced = useM3ReducedMotion();

  const activePalette = getPaletteById(palette);
  const preset = STAGE_PRESETS[presetIndex] ?? STAGE_PRESETS[0];
  const spatialSpring = getM3Spring('defaultSpatial');
  const fastSpring = getM3Spring('fastSpatial');

  const handleMorph = () => {
    setPresetIndex((prev) => (prev + 1) % STAGE_PRESETS.length);
  };

  return (
    <div
      className={cn(
        'relative flex min-h-[290px] w-full flex-col justify-between overflow-hidden rounded-[28px] lg:rounded-[36px]',
        'border border-outline-variant/60 bg-surface-container p-5 shadow-m3-1 sm:min-h-[340px] sm:p-6',
        className,
      )}
    >
      {/* Ambient Tonal Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_24%_22%,color-mix(in_srgb,var(--md-sys-color-primary-container)_75%,transparent),transparent_58%),radial-gradient(circle_at_80%_78%,color-mix(in_srgb,var(--md-sys-color-tertiary-container)_65%,transparent),transparent_55%)]"
      />

      {/* Top Subtle Stage Label */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-outline-variant/60 bg-surface-container-low/85 px-3 py-1 text-[11px] font-semibold tracking-wide text-on-surface-variant backdrop-blur-md">
          <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
          M3 Expressive Stage · {preset.label}
        </span>
        <span className="hidden rounded-full bg-surface-container-low/75 px-2.5 py-1 font-mono text-[11px] text-on-surface-variant backdrop-blur-md sm:inline-flex">
          {presetIndex + 1}/{STAGE_PRESETS.length}
        </span>
      </div>

      {/* Interactive Layered M3 Expressive Shape Composition */}
      <div className="relative z-10 my-2 flex flex-1 items-center justify-center py-4">
        <div className="relative flex size-56 items-center justify-center sm:size-64">
          {/* Backdrop Arch */}
          <motion.button
            type="button"
            onClick={handleMorph}
            aria-label="Morph expressive arch shape"
            initial={reduced ? false : { opacity: 0, scale: 0.85 }}
            animate={
              reduced
                ? { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
                : {
                    opacity: 1,
                    x: preset.arch.x,
                    y: preset.arch.y,
                    rotate: preset.arch.rotate,
                    scale: preset.arch.scale,
                  }
            }
            whileHover={reduced ? undefined : { scale: 1.07, rotate: preset.arch.rotate + 6 }}
            whileTap={reduced ? undefined : { scale: 0.92 }}
            transition={spatialSpring}
            className="absolute inset-0 m-auto size-44 cursor-pointer text-secondary-container/90 drop-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:size-48"
          >
            <ArchShape className="size-full" />
          </motion.button>

          {/* Orbiting Scallop 12 */}
          <motion.button
            type="button"
            onClick={handleMorph}
            aria-label="Morph 12-lobe scallop shape"
            initial={reduced ? false : { opacity: 0, scale: 0.7 }}
            animate={
              reduced
                ? { opacity: 1, x: -58, y: -38, rotate: 0, scale: 1 }
                : {
                    opacity: 1,
                    x: -58 + preset.scallop.x,
                    y: -38 + preset.scallop.y,
                    rotate: preset.scallop.rotate,
                    scale: preset.scallop.scale,
                  }
            }
            whileHover={reduced ? undefined : { scale: 1.15, rotate: preset.scallop.rotate + 24 }}
            whileTap={reduced ? undefined : { scale: 0.88 }}
            transition={fastSpring}
            className="absolute size-24 cursor-pointer text-primary-container drop-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:size-28"
          >
            <Scallop12
              className="size-full"
              style={reduced ? undefined : { animation: 'm3-ambient-spin 34s linear infinite' }}
            />
          </motion.button>

          {/* Playful Clover 4 */}
          <motion.button
            type="button"
            onClick={handleMorph}
            aria-label="Morph clover shape"
            initial={reduced ? false : { opacity: 0, scale: 0.7 }}
            animate={
              reduced
                ? { opacity: 1, x: 56, y: -44, rotate: 0, scale: 1 }
                : {
                    opacity: 1,
                    x: 56 + preset.clover.x,
                    y: -44 + preset.clover.y,
                    rotate: preset.clover.rotate,
                    scale: preset.clover.scale,
                  }
            }
            whileHover={reduced ? undefined : { scale: 1.16, rotate: preset.clover.rotate - 22 }}
            whileTap={reduced ? undefined : { scale: 0.88 }}
            transition={fastSpring}
            className="absolute size-20 cursor-pointer text-tertiary drop-shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:size-24"
          >
            <Clover4
              className="size-full"
              style={
                reduced ? undefined : { animation: 'm3-ambient-float 5.8s ease-in-out infinite' }
              }
            />
          </motion.button>

          {/* Soft Burst Star */}
          <motion.button
            type="button"
            onClick={handleMorph}
            aria-label="Morph soft burst shape"
            initial={reduced ? false : { opacity: 0, scale: 0.7 }}
            animate={
              reduced
                ? { opacity: 1, x: -62, y: 44, rotate: 0, scale: 1 }
                : {
                    opacity: 1,
                    x: -62 + preset.burst.x,
                    y: 44 + preset.burst.y,
                    rotate: preset.burst.rotate,
                    scale: preset.burst.scale,
                  }
            }
            whileHover={reduced ? undefined : { scale: 1.18, rotate: preset.burst.rotate + 30 }}
            whileTap={reduced ? undefined : { scale: 0.88 }}
            transition={fastSpring}
            className="absolute size-20 cursor-pointer text-tertiary-container drop-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:size-22"
          >
            <SoftBurst
              className="size-full"
              style={
                reduced ? undefined : { animation: 'm3-ambient-spin 26s linear infinite reverse' }
              }
            />
          </motion.button>

          {/* Cookie 4 Accent */}
          <motion.button
            type="button"
            onClick={handleMorph}
            aria-label="Morph four-lobe cookie shape"
            initial={reduced ? false : { opacity: 0, scale: 0.7 }}
            animate={
              reduced
                ? { opacity: 1, x: 58, y: 42, rotate: 0, scale: 1 }
                : {
                    opacity: 1,
                    x: 58 + preset.cookie4.x,
                    y: 42 + preset.cookie4.y,
                    rotate: preset.cookie4.rotate,
                    scale: preset.cookie4.scale,
                  }
            }
            whileHover={reduced ? undefined : { scale: 1.15, rotate: preset.cookie4.rotate + 20 }}
            whileTap={reduced ? undefined : { scale: 0.88 }}
            transition={fastSpring}
            className="absolute size-18 cursor-pointer text-primary/80 drop-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:size-20"
          >
            <Cookie4 className="size-full" />
          </motion.button>

          {/* Center Hero Cookie 7 Focal Emblem */}
          <motion.button
            type="button"
            onClick={handleMorph}
            aria-label="Morph focal Material 3 emblem"
            initial={reduced ? false : { opacity: 0, scale: 0.75 }}
            animate={
              reduced
                ? { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
                : {
                    opacity: 1,
                    x: preset.cookie7.x,
                    y: preset.cookie7.y,
                    rotate: preset.cookie7.rotate,
                    scale: preset.cookie7.scale,
                  }
            }
            whileHover={reduced ? undefined : { scale: 1.1, rotate: preset.cookie7.rotate + 16 }}
            whileTap={reduced ? undefined : { scale: 0.9 }}
            transition={fastSpring}
            className="relative z-20 flex size-28 cursor-pointer items-center justify-center text-primary drop-shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:size-32"
          >
            <Cookie7 className="size-full" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute font-display text-2xl font-extrabold tracking-tight text-on-primary sm:text-3xl"
            >
              M3
            </span>
          </motion.button>
        </div>
      </div>

      {/* Bottom Floating Palette Pill + Morph CTA */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-2">
        <a
          href="/theme"
          className="inline-flex items-center gap-2 rounded-full border border-outline-variant/65 bg-surface-container-low/90 px-3.5 py-1.5 text-xs font-medium text-on-surface shadow-m3-1 backdrop-blur-md transition-colors hover:bg-surface-container-high"
        >
          <span className="flex items-center -space-x-1" aria-hidden="true">
            {activePalette.preview.map((hex, index) => (
              <span
                key={`${activePalette.id}-stage-${index}`}
                className="size-2.5 rounded-full ring-1 ring-surface-container-low"
                style={{ backgroundColor: hex }}
              />
            ))}
          </span>
          <span>{activePalette.name}</span>
          <span className="text-on-surface-variant">· {activePalette.labelZh}</span>
        </a>

        <motion.button
          type="button"
          onClick={handleMorph}
          whileHover={reduced ? undefined : { scale: 1.04 }}
          whileTap={reduced ? undefined : { scale: 0.94 }}
          transition={fastSpring}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-on-primary shadow-m3-2 transition-colors hover:brightness-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Sparkles className="size-3.5" />
          Morph Shapes
        </motion.button>
      </div>
    </div>
  );
}
