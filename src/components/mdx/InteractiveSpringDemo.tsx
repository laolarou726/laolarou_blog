import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Layers, Play, RotateCcw, Sparkles } from 'lucide-react';

import { cn } from '@/lib/utils';
import { M3_SPRINGS, getM3Spring, type M3MotionScheme, type M3SpringToken } from '@/theme/motion';

export type SpatialSpringToken = Extract<
  M3SpringToken,
  'fastSpatial' | 'defaultSpatial' | 'slowSpatial'
>;

export interface InteractiveSpringDemoProps {
  defaultScheme?: M3MotionScheme;
  defaultToken?: SpatialSpringToken;
  className?: string;
}

interface TokenMeta {
  id: SpatialSpringToken;
  label: string;
  shortLabel: string;
  usage: string;
}

const SPATIAL_TOKENS: readonly TokenMeta[] = [
  {
    id: 'fastSpatial',
    label: 'Fast Spatial',
    shortLabel: 'fastSpatial',
    usage: 'Chips, switches, pill toggles',
  },
  {
    id: 'defaultSpatial',
    label: 'Default Spatial',
    shortLabel: 'defaultSpatial',
    usage: 'Cards, sheets, dialogs',
  },
  {
    id: 'slowSpatial',
    label: 'Slow Spatial',
    shortLabel: 'slowSpatial',
    usage: 'Hero morphs, full-screen layouts',
  },
] as const;

const SCHEME_OPTIONS: readonly { id: M3MotionScheme; label: string; badge: string }[] = [
  { id: 'expressive', label: 'M3 Expressive', badge: 'Lively bounce' },
  { id: 'standard', label: 'M3 Standard', badge: 'Restrained' },
] as const;

export function InteractiveSpringDemo({
  defaultScheme = 'expressive',
  defaultToken = 'fastSpatial',
  className,
}: InteractiveSpringDemoProps) {
  const id = useId();
  const prefersReducedMotion = useReducedMotion();
  const [scheme, setScheme] = useState<M3MotionScheme>(defaultScheme);
  const [token, setToken] = useState<SpatialSpringToken>(defaultToken);
  const [launched, setLaunched] = useState(false);
  const [compareMode, setCompareMode] = useState(true);
  const [runCount, setRunCount] = useState(0);

  const activePhysics = M3_SPRINGS[scheme][token];
  const oppositeScheme: M3MotionScheme = scheme === 'expressive' ? 'standard' : 'expressive';
  const oppositePhysics = M3_SPRINGS[oppositeScheme][token];

  const activeTransition = prefersReducedMotion ? { duration: 0.01 } : getM3Spring(token, scheme);
  const oppositeTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : getM3Spring(token, oppositeScheme);
  const pillTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : getM3Spring('fastSpatial', 'expressive');

  const activeTokenMeta = SPATIAL_TOKENS.find((item) => item.id === token) ?? SPATIAL_TOKENS[0];

  function handleLaunchToggle() {
    setLaunched((prev) => !prev);
    setRunCount((prev) => prev + 1);
  }

  function handleReset() {
    setScheme(defaultScheme);
    setToken(defaultToken);
    setLaunched(false);
    setRunCount(0);
  }

  return (
    <section
      aria-label="Material 3 Expressive Spring Physics Interactive Demo"
      className={cn(
        'not-prose my-7 overflow-hidden rounded-m3-xl border border-outline-variant bg-surface-container-low shadow-m3-1',
        className,
      )}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface-container px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 items-center justify-center rounded-m3-md bg-primary-container text-on-primary-container">
            <Sparkles className="size-4" aria-hidden={true} />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-on-surface">
              M3 Expressive Spring Lab
            </p>
            <p className="text-xs text-on-surface-variant">
              Interactive React Island · Powered by <code className="font-mono">motion/react</code>
            </p>
          </div>
        </div>

        {/* Expressive vs Standard Segmented Pill */}
        <fieldset
          aria-label="Motion scheme selector"
          className="m-0 inline-flex items-center rounded-m3-full border border-outline-variant bg-surface-container-lowest p-1"
        >
          {SCHEME_OPTIONS.map((option) => {
            const isSelected = scheme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setScheme(option.id)}
                className={cn(
                  'relative rounded-m3-full px-3 py-1.5 text-xs font-semibold transition-colors',
                  isSelected ? 'text-on-primary' : 'text-on-surface-variant hover:text-on-surface',
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId={`${id}-scheme-pill`}
                    transition={pillTransition}
                    className="absolute inset-0 rounded-m3-full bg-primary shadow-m3-1"
                  />
                )}
                <span className="relative z-10">{option.label}</span>
              </button>
            );
          })}
        </fieldset>
      </div>

      {/* Body */}
      <div className="space-y-4 p-4 sm:p-5">
        {/* Spatial Token Picker */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <fieldset
            aria-label="Spatial spring token selector"
            className="m-0 flex flex-wrap items-center gap-2 border-0 p-0"
          >
            {SPATIAL_TOKENS.map((item) => {
              const isSelected = token === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setToken(item.id)}
                  className={cn(
                    'relative rounded-m3-full border px-3.5 py-1.5 font-mono text-xs font-medium transition-colors',
                    isSelected
                      ? 'border-transparent text-on-primary-container'
                      : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-outline hover:text-on-surface',
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId={`${id}-token-pill`}
                      transition={pillTransition}
                      className="absolute inset-0 rounded-m3-full bg-primary-container"
                    />
                  )}
                  <span className="relative z-10">{item.shortLabel}</span>
                </button>
              );
            })}
          </fieldset>

          <span className="text-xs text-on-surface-variant">{activeTokenMeta.usage}</span>
        </div>

        {/* Animation Track Stage */}
        <div className="space-y-3 rounded-m3-xl border border-outline-variant bg-surface-container-lowest p-4">
          {/* Primary Active Track */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-on-surface-variant">
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2 rounded-m3-full bg-primary" />
                Active: <strong className="text-on-surface">{scheme}</strong> · {token}
              </span>
              <span className="font-mono">
                ζ = {activePhysics.dampingRatio.toFixed(1)} · k = {activePhysics.stiffness}
              </span>
            </div>

            <div className="relative overflow-hidden rounded-m3-lg border border-outline-variant/70 bg-surface-container-low/70 p-2">
              {/* Subtle Guide Line */}
              <div
                aria-hidden={true}
                className="pointer-events-none absolute inset-x-6 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-outline-variant"
              />

              <div
                className={cn(
                  'relative flex w-full items-center',
                  launched ? 'justify-end' : 'justify-start',
                )}
              >
                <motion.button
                  type="button"
                  layout
                  onClick={handleLaunchToggle}
                  transition={activeTransition}
                  animate={{
                    borderRadius: launched ? '9999px' : '18px',
                    scale: launched ? 1.03 : 1,
                  }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                  aria-label="Toggle spring orb animation"
                  className={cn(
                    'flex h-12 items-center gap-2.5 px-4 font-display text-xs font-bold shadow-m3-2 select-none focus-visible:outline-2',
                    launched ? 'bg-tertiary text-on-tertiary' : 'bg-primary text-on-primary',
                  )}
                >
                  <motion.span
                    animate={{ rotate: launched ? 180 : 0 }}
                    transition={activeTransition}
                    className="inline-flex size-6 items-center justify-center rounded-m3-full bg-surface/20"
                  >
                    <Sparkles className="size-3.5" aria-hidden={true} />
                  </motion.span>
                  <span>{launched ? 'Morphed Pill' : 'Squircle Card'}</span>
                </motion.button>
              </div>
            </div>
          </div>

          {/* Comparison Reference Track */}
          {compareMode && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-on-surface-variant">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block size-2 rounded-m3-full bg-secondary-role" />
                  Reference: <strong className="text-on-surface">{oppositeScheme}</strong> · {token}
                </span>
                <span className="font-mono">
                  ζ = {oppositePhysics.dampingRatio.toFixed(1)} · k = {oppositePhysics.stiffness}
                </span>
              </div>

              <div className="relative overflow-hidden rounded-m3-lg border border-outline-variant/50 bg-surface-container-low/40 p-2">
                <div
                  aria-hidden={true}
                  className="pointer-events-none absolute inset-x-6 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-outline-variant/60"
                />

                <div
                  className={cn(
                    'relative flex w-full items-center',
                    launched ? 'justify-end' : 'justify-start',
                  )}
                >
                  <motion.div
                    layout
                    transition={oppositeTransition}
                    animate={{
                      borderRadius: launched ? '9999px' : '14px',
                    }}
                    className="flex h-9 items-center gap-2 bg-secondary-container px-3.5 font-display text-[11px] font-semibold text-on-secondary-container"
                  >
                    <span>{oppositeScheme === 'standard' ? 'Standard' : 'Expressive'}</span>
                  </motion.div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              onClick={handleLaunchToggle}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
              transition={pillTransition}
              className="inline-flex items-center gap-2 rounded-m3-full bg-primary px-4 py-2 font-display text-xs font-bold text-on-primary shadow-m3-1 transition-colors hover:opacity-95"
            >
              <Play className="size-3.5 fill-current" aria-hidden={true} />
              <span>{launched ? 'Spring Back' : 'Launch & Morph'}</span>
            </motion.button>

            <button
              type="button"
              aria-pressed={compareMode}
              onClick={() => setCompareMode((prev) => !prev)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-m3-full border px-3.5 py-2 text-xs font-semibold transition-colors',
                compareMode
                  ? 'border-primary/40 bg-secondary-container text-on-secondary-container'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-on-surface',
              )}
            >
              <Layers className="size-3.5" aria-hidden={true} />
              <span>Compare {oppositeScheme}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-m3-full border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs font-medium text-on-surface-variant transition-colors hover:border-outline hover:text-on-surface"
            >
              <RotateCcw className="size-3.5" aria-hidden={true} />
              <span>Reset</span>
            </button>
          </div>

          <span className="font-mono text-[11px] text-on-surface-variant">
            {runCount > 0
              ? `${runCount} launch${runCount === 1 ? '' : 'es'}`
              : 'Click to test physics'}
          </span>
        </div>

        {/* Live Physics Parameter Inspector */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-m3-lg border border-outline-variant/80 bg-surface-container px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-on-surface-variant">Stiffness (k)</p>
            <p className="mt-0.5 font-mono text-base font-bold text-on-surface">
              {activePhysics.stiffness}
            </p>
          </div>

          <div className="rounded-m3-lg border border-outline-variant/80 bg-surface-container px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-on-surface-variant">Damping (c = 2ζ√km)</p>
            <p className="mt-0.5 font-mono text-base font-bold text-on-surface">
              {activePhysics.damping}
            </p>
          </div>

          <div className="rounded-m3-lg border border-outline-variant/80 bg-surface-container px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-on-surface-variant">Damping Ratio (ζ)</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-base font-bold text-on-surface">
                {activePhysics.dampingRatio.toFixed(2)}
              </span>
              <span className="rounded-m3-full bg-primary-container px-2 py-0.5 text-[10px] font-semibold text-on-primary-container">
                {activePhysics.dampingRatio <= 0.8 ? 'Bouncy' : 'Crisp'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Config Code Line */}
        <div className="overflow-x-auto rounded-m3-lg border border-outline-variant/70 bg-surface-container-lowest px-3.5 py-2 font-mono text-xs text-on-surface-variant">
          <code className="whitespace-nowrap">
            <span className="text-primary">getM3Spring</span>(
            <span className="text-tertiary">&apos;{token}&apos;</span>,{' '}
            <span className="text-tertiary">&apos;{scheme}&apos;</span>) →{' '}
            {`{ type: 'spring', stiffness: ${activePhysics.stiffness}, damping: ${activePhysics.damping}, mass: ${activePhysics.mass} }`}
          </code>
        </div>
      </div>
    </section>
  );
}
