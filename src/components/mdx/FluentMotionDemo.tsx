import { useId, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, Layers, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';

import { useFluentReducedMotion } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';
import {
  FLUENT_CURVES,
  FLUENT_CURVE_SPECS,
  FLUENT_DURATIONS,
  FLUENT_DURATIONS_MS,
  FLUENT_DURATION_SPECS,
  FLUENT_TRANSITIONS,
  getFluentTransition,
  type FluentCurveToken,
  type FluentDurationToken,
} from '@/theme/motion';

export type FeaturedFluentCurve = Extract<
  FluentCurveToken,
  'decelerateMax' | 'easyEase' | 'easyEaseMax' | 'accelerateMax'
>;

export type FeaturedFluentDuration = Extract<
  FluentDurationToken,
  'ultraFast' | 'faster' | 'fast' | 'normal' | 'gentle' | 'slow'
>;

export interface FluentMotionDemoProps {
  defaultCurve?: FeaturedFluentCurve;
  defaultDuration?: FeaturedFluentDuration;
  className?: string;
}

interface CurveMeta {
  id: FeaturedFluentCurve;
  shortLabel: string;
  cssVar: string;
  role: string;
}

interface DurationMeta {
  id: FeaturedFluentDuration;
  cssVar: string;
}

const CURVE_OPTIONS: readonly CurveMeta[] = [
  {
    id: 'decelerateMax',
    shortLabel: 'decelerateMax',
    cssVar: '--fluent-curve-decelerate-max',
    role: 'Enter',
  },
  {
    id: 'easyEase',
    shortLabel: 'easyEase',
    cssVar: '--fluent-curve-easy-ease',
    role: 'Hover',
  },
  {
    id: 'easyEaseMax',
    shortLabel: 'easyEaseMax',
    cssVar: '--fluent-curve-easy-ease-max',
    role: 'Glide',
  },
  {
    id: 'accelerateMax',
    shortLabel: 'accelerateMax',
    cssVar: '--fluent-curve-accelerate-max',
    role: 'Exit',
  },
] as const;

const DURATION_OPTIONS: readonly DurationMeta[] = [
  { id: 'ultraFast', cssVar: '--fluent-duration-ultra-fast' },
  { id: 'faster', cssVar: '--fluent-duration-faster' },
  { id: 'fast', cssVar: '--fluent-duration-fast' },
  { id: 'normal', cssVar: '--fluent-duration-normal' },
  { id: 'gentle', cssVar: '--fluent-duration-gentle' },
  { id: 'slow', cssVar: '--fluent-duration-slow' },
] as const;

function CurvePlot({ bezier }: { bezier: readonly [number, number, number, number] }) {
  const [x1, y1, x2, y2] = bezier;
  const xStart = 8;
  const yStart = 56;
  const xEnd = 80;
  const yEnd = 8;
  const width = xEnd - xStart;
  const height = yStart - yEnd;

  const cx1 = (xStart + x1 * width).toFixed(1);
  const cy1 = (yStart - y1 * height).toFixed(1);
  const cx2 = (xStart + x2 * width).toFixed(1);
  const cy2 = (yStart - y2 * height).toFixed(1);

  return (
    <svg
      viewBox="0 0 88 64"
      className="h-14 w-20 shrink-0 rounded-fluent-md border border-fluent-stroke-2 bg-fluent-bg-1"
      aria-hidden={true}
    >
      {/* Subtle linear reference diagonal */}
      <line
        x1={xStart}
        y1={yStart}
        x2={xEnd}
        y2={yEnd}
        stroke="var(--fluent-stroke-2)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      {/* Control handles */}
      <line
        x1={xStart}
        y1={yStart}
        x2={cx1}
        y2={cy1}
        stroke="var(--fluent-stroke-1)"
        strokeWidth="1"
      />
      <line x1={xEnd} y1={yEnd} x2={cx2} y2={cy2} stroke="var(--fluent-stroke-1)" strokeWidth="1" />
      {/* Cubic-bezier curve */}
      <path
        d={`M ${xStart} ${yStart} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${xEnd} ${yEnd}`}
        fill="none"
        stroke="var(--fluent-compound-brand)"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
      {/* Control points */}
      <circle cx={cx1} cy={cy1} r="2.5" fill="var(--fluent-compound-brand)" />
      <circle cx={cx2} cy={cy2} r="2.5" fill="var(--fluent-compound-brand)" />
      {/* Endpoints */}
      <circle cx={xStart} cy={yStart} r="2" fill="var(--fluent-fg-3)" />
      <circle cx={xEnd} cy={yEnd} r="2" fill="var(--fluent-fg-3)" />
    </svg>
  );
}

export function FluentMotionDemo({
  defaultCurve = 'decelerateMax',
  defaultDuration = 'normal',
  className,
}: FluentMotionDemoProps) {
  const id = useId();
  const prefersReducedMotion = useFluentReducedMotion();
  const [curve, setCurve] = useState<FeaturedFluentCurve>(defaultCurve);
  const [duration, setDuration] = useState<FeaturedFluentDuration>(defaultDuration);
  const [shifted, setShifted] = useState(false);
  const [compareLinear, setCompareLinear] = useState(true);
  const [runCount, setRunCount] = useState(0);

  const activeCurveSpec = FLUENT_CURVE_SPECS[curve];
  const activeCurveMeta = CURVE_OPTIONS.find((item) => item.id === curve) ?? CURVE_OPTIONS[0];
  const activeDurationSpec = FLUENT_DURATION_SPECS[duration];
  const activeDurationMeta =
    DURATION_OPTIONS.find((item) => item.id === duration) ?? DURATION_OPTIONS[3];

  const activeTransition = prefersReducedMotion
    ? FLUENT_TRANSITIONS.reduced
    : getFluentTransition(duration, curve);
  const linearTransition = prefersReducedMotion
    ? FLUENT_TRANSITIONS.reduced
    : getFluentTransition(duration, 'linear');
  const indicatorTransition = prefersReducedMotion
    ? FLUENT_TRANSITIONS.reduced
    : FLUENT_TRANSITIONS.indicator;

  function handlePlayToggle() {
    setShifted((prev) => !prev);
    setRunCount((prev) => prev + 1);
  }

  function handleReset() {
    setCurve(defaultCurve);
    setDuration(defaultDuration);
    setShifted(false);
    setRunCount(0);
  }

  return (
    <section
      aria-label="Microsoft Fluent Design 2 Motion Curves and Durations Interactive Lab"
      className={cn(
        'not-prose my-7 overflow-hidden rounded-fluent-xl border border-fluent-stroke-2 bg-fluent-bg-1 shadow-fluent-2',
        className,
      )}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fluent-stroke-2 bg-fluent-bg-3 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 items-center justify-center rounded-fluent-md border border-fluent-brand-stroke-2 bg-fluent-brand-bg-2 text-fluent-brand-fg-2">
            <SlidersHorizontal className="size-4" aria-hidden={true} />
          </span>
          <div>
            <p className="font-display text-sm font-semibold text-fluent-fg-1">
              Fluent 2 Motion Curves &amp; Durations Lab
            </p>
            <p className="text-xs text-fluent-fg-3">
              Interactive React Island · Cubic-bezier tokens via{' '}
              <code className="font-mono">motion/react</code>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {prefersReducedMotion && (
            <span className="rounded-fluent-md border border-fluent-warning-border bg-fluent-warning-bg px-2.5 py-1 text-xs font-semibold text-fluent-warning-fg">
              Reduced motion active
            </span>
          )}
          <span className="rounded-fluent-md border border-fluent-brand-stroke-2 bg-fluent-brand-bg-2 px-2.5 py-1 font-mono text-xs font-semibold text-fluent-brand-fg-2">
            {FLUENT_DURATIONS_MS[duration]}ms · {activeCurveMeta.role}
          </span>
        </div>
      </div>

      {/* Curve Pivot Strip */}
      <div className="border-b border-fluent-stroke-2 bg-fluent-bg-2 px-4 sm:px-5">
        <fieldset
          aria-label="Fluent 2 motion curve selector"
          className="m-0 flex flex-wrap items-stretch gap-1 border-0 p-0"
        >
          {CURVE_OPTIONS.map((option) => {
            const isSelected = curve === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setCurve(option.id)}
                className={cn(
                  'fluent-focus-ring relative -mb-px inline-flex cursor-pointer items-center gap-1.5 rounded-t-fluent-md px-3 py-2.5 font-mono text-xs transition-colors',
                  isSelected
                    ? 'font-semibold text-fluent-fg-1'
                    : 'font-medium text-fluent-fg-3 hover:bg-fluent-subtle-hover hover:text-fluent-fg-1',
                )}
              >
                <span className="relative z-10">{option.shortLabel}</span>
                <span
                  className={cn(
                    'relative z-10 rounded-fluent-sm px-1.5 py-0.5 font-sans text-[10px] font-medium',
                    isSelected
                      ? 'bg-fluent-brand-bg-2 text-fluent-brand-fg-2'
                      : 'bg-fluent-bg-3 text-fluent-fg-3',
                  )}
                >
                  {option.role}
                </span>
                {isSelected && (
                  <motion.span
                    layoutId={`${id}-fluent-curve-indicator`}
                    transition={indicatorTransition}
                    className="pointer-events-none absolute inset-x-2 bottom-0 h-[2.5px] rounded-fluent-sm bg-fluent-compound-brand"
                  />
                )}
              </button>
            );
          })}
        </fieldset>
      </div>

      {/* Body */}
      <div className="space-y-4 p-4 sm:p-5">
        {/* Duration Picker & Curve Plot */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-fluent-fg-2">{activeCurveSpec.usage}</p>
            <fieldset
              aria-label="Fluent 2 motion duration selector"
              className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0"
            >
              {DURATION_OPTIONS.map((option) => {
                const isSelected = duration === option.id;
                const ms = FLUENT_DURATIONS_MS[option.id];
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setDuration(option.id)}
                    className={cn(
                      'fluent-focus-ring cursor-pointer rounded-fluent-md border px-2.5 py-1 font-mono text-xs transition-colors',
                      isSelected
                        ? 'border-fluent-brand-stroke-1 bg-fluent-brand-bg-2 font-semibold text-fluent-brand-fg-2'
                        : 'border-fluent-stroke-1 bg-fluent-bg-1 font-medium text-fluent-fg-2 hover:border-fluent-stroke-1-hover hover:bg-fluent-bg-1-hover hover:text-fluent-fg-1',
                    )}
                  >
                    {ms}ms
                  </button>
                );
              })}
            </fieldset>
          </div>

          <CurvePlot bezier={FLUENT_CURVES[curve]} />
        </div>

        {/* Preview Track Stage */}
        <div className="space-y-3 rounded-fluent-lg border border-fluent-stroke-2 bg-fluent-bg-2 p-4">
          {/* Active Fluent Curve Track */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-fluent-fg-3">
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2 rounded-fluent-circular bg-fluent-compound-brand" />
                Active: <strong className="text-fluent-fg-1">{activeCurveSpec.label}</strong> ·{' '}
                {activeDurationSpec.label} ({activeDurationSpec.ms}ms)
              </span>
              <span className="font-mono">{activeCurveSpec.css}</span>
            </div>

            <div className="relative overflow-hidden rounded-fluent-lg border border-fluent-stroke-2 bg-fluent-bg-1 p-2">
              <div
                aria-hidden={true}
                className="pointer-events-none absolute inset-x-6 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-fluent-stroke-2"
              />

              <div
                className={cn(
                  'relative flex w-full items-center',
                  shifted ? 'justify-end' : 'justify-start',
                )}
              >
                <motion.button
                  type="button"
                  layout="position"
                  onClick={handlePlayToggle}
                  transition={{ layout: activeTransition, ...activeTransition }}
                  aria-label={`${activeCurveSpec.label} — toggle Fluent 2 motion preview`}
                  className="fluent-focus-ring flex h-11 cursor-pointer items-center gap-2 rounded-fluent-lg border border-fluent-brand-stroke-1 bg-fluent-brand-bg px-4 font-display text-xs font-semibold text-fluent-fg-on-brand shadow-fluent-4 select-none transition-colors hover:bg-fluent-brand-bg-hover active:bg-fluent-brand-bg-pressed"
                >
                  <Activity className="size-3.5" aria-hidden={true} />
                  <span>{activeCurveSpec.label}</span>
                </motion.button>
              </div>
            </div>
          </div>

          {/* Linear Comparison Reference Track */}
          {compareLinear && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-fluent-fg-3">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block size-2 rounded-fluent-circular bg-fluent-stroke-accessible" />
                  Reference: <strong className="text-fluent-fg-2">Linear</strong> ·{' '}
                  {activeDurationSpec.ms}ms
                </span>
                <span className="font-mono">{FLUENT_CURVE_SPECS.linear.css}</span>
              </div>

              <div className="relative overflow-hidden rounded-fluent-lg border border-fluent-stroke-2 bg-fluent-bg-3/70 p-2">
                <div
                  aria-hidden={true}
                  className="pointer-events-none absolute inset-x-6 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-fluent-stroke-2"
                />

                <div
                  className={cn(
                    'relative flex w-full items-center',
                    shifted ? 'justify-end' : 'justify-start',
                  )}
                >
                  <motion.div
                    layout="position"
                    transition={{ layout: linearTransition, ...linearTransition }}
                    className="flex h-9 items-center gap-2 rounded-fluent-md border border-fluent-stroke-1 bg-fluent-bg-1 px-3.5 font-display text-[11px] font-semibold text-fluent-fg-2 shadow-fluent-2"
                  >
                    <span>Linear ({activeDurationSpec.ms}ms)</span>
                  </motion.div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="fluent-focus-ring inline-flex cursor-pointer items-center gap-2 rounded-fluent-md bg-fluent-brand-bg px-4 py-2 font-display text-xs font-semibold text-fluent-fg-on-brand shadow-fluent-2 transition-colors hover:bg-fluent-brand-bg-hover active:bg-fluent-brand-bg-pressed"
            >
              <Play className="size-3.5 fill-current" aria-hidden={true} />
              <span>{shifted ? 'Return' : 'Play Transition'}</span>
            </button>

            <button
              type="button"
              aria-pressed={compareLinear}
              onClick={() => setCompareLinear((prev) => !prev)}
              className={cn(
                'fluent-focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-fluent-md border px-3 py-2 text-xs font-medium shadow-fluent-2 transition-colors',
                compareLinear
                  ? 'border-fluent-brand-stroke-2 bg-fluent-brand-bg-2 text-fluent-brand-fg-2'
                  : 'border-fluent-stroke-1 bg-fluent-bg-1 text-fluent-fg-2 hover:bg-fluent-bg-1-hover hover:text-fluent-fg-1',
              )}
            >
              <Layers className="size-3.5" aria-hidden={true} />
              <span>Compare linear</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="fluent-focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-fluent-md border border-fluent-stroke-1 bg-fluent-bg-1 px-3 py-2 text-xs font-medium text-fluent-fg-2 shadow-fluent-2 transition-colors hover:border-fluent-stroke-1-hover hover:bg-fluent-bg-1-hover hover:text-fluent-fg-1 active:bg-fluent-bg-1-pressed"
            >
              <RotateCcw className="size-3.5" aria-hidden={true} />
              <span>Reset</span>
            </button>
          </div>

          <span className="font-mono text-[11px] text-fluent-fg-3">
            {runCount > 0
              ? `${runCount} run${runCount === 1 ? '' : 's'}`
              : 'Click Play or the card to test'}
          </span>
        </div>

        {/* Live Token Inspector */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-fluent-lg border border-fluent-stroke-2 bg-fluent-bg-2 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-fluent-fg-3">Bezier Tuple</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-fluent-fg-1">
              [{FLUENT_CURVES[curve].join(', ')}]
            </p>
          </div>

          <div className="rounded-fluent-lg border border-fluent-stroke-2 bg-fluent-bg-2 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-fluent-fg-3">Duration Token</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-sm font-semibold text-fluent-fg-1">
                {activeDurationSpec.ms}ms
              </span>
              <span className="rounded-fluent-sm bg-fluent-brand-bg-2 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fluent-brand-fg-2">
                {duration}
              </span>
            </div>
          </div>

          <div className="rounded-fluent-lg border border-fluent-stroke-2 bg-fluent-bg-2 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-fluent-fg-3">CSS Custom Properties</p>
            <p className="mt-0.5 truncate font-mono text-[11px] font-medium text-fluent-brand-fg-1">
              {activeCurveMeta.cssVar}
            </p>
            <p className="truncate font-mono text-[10px] text-fluent-fg-3">
              {activeDurationMeta.cssVar}
            </p>
          </div>
        </div>

        {/* Live Config Code Line */}
        <div className="overflow-x-auto rounded-fluent-md border border-fluent-stroke-2 bg-fluent-bg-3 px-3.5 py-2 font-mono text-xs text-fluent-fg-2">
          <code className="whitespace-nowrap">
            <span className="font-semibold text-fluent-brand-fg-1">getFluentTransition</span>(
            <span className="text-fluent-important-fg">&apos;{duration}&apos;</span>,{' '}
            <span className="text-fluent-important-fg">&apos;{curve}&apos;</span>) →{' '}
            {`{ duration: ${FLUENT_DURATIONS[duration]}, ease: [${FLUENT_CURVES[curve].join(', ')}] }`}
          </code>
        </div>
      </div>
    </section>
  );
}
