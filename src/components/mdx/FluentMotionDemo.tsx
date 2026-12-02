import { useState } from 'react';
import { Activity, Layers, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';

import { useFluentReducedMotion } from '@/components/theme/theme-state';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  FLUENT_CURVES,
  FLUENT_CURVE_SPECS,
  FLUENT_DURATIONS,
  FLUENT_DURATIONS_MS,
  FLUENT_DURATION_SPECS,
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

function isFeaturedCurve(value: string): value is FeaturedFluentCurve {
  return CURVE_OPTIONS.some((option) => option.id === value);
}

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
      className="h-14 w-20 shrink-0 rounded-[10px] border border-[var(--lab-rule)] bg-[var(--lab-paper)]"
      aria-hidden={true}
    >
      <line
        x1={xStart}
        y1={yStart}
        x2={xEnd}
        y2={yEnd}
        stroke="var(--lab-rule-strong)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <line
        x1={xStart}
        y1={yStart}
        x2={cx1}
        y2={cy1}
        stroke="var(--lab-taupe)"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
      <line
        x1={xEnd}
        y1={yEnd}
        x2={cx2}
        y2={cy2}
        stroke="var(--lab-taupe)"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
      <path
        d={`M ${xStart} ${yStart} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${xEnd} ${yEnd}`}
        fill="none"
        stroke="var(--lab-accent)"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
      <circle cx={cx1} cy={cy1} r="2.5" fill="var(--lab-accent)" />
      <circle cx={cx2} cy={cy2} r="2.5" fill="var(--lab-accent)" />
      <circle cx={xStart} cy={yStart} r="2" fill="var(--lab-ink-muted)" />
      <circle cx={xEnd} cy={yEnd} r="2" fill="var(--lab-ink-muted)" />
    </svg>
  );
}

export function FluentMotionDemo({
  defaultCurve = 'decelerateMax',
  defaultDuration = 'normal',
  className,
}: FluentMotionDemoProps) {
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

  const slideTransform = shifted
    ? 'translate3d(calc(100cqi - 100%), 0, 0)'
    : 'translate3d(0, 0, 0)';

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
      aria-label="Editorial Motion Curves and Durations Interactive Lab"
      className={cn('mai-card not-prose my-7 overflow-hidden', className)}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-8 items-center justify-center rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)] text-[var(--lab-ink-secondary)]">
            <SlidersHorizontal className="size-4" aria-hidden={true} />
          </span>
          <div>
            <p className="font-serif text-[1.125rem] leading-tight font-normal tracking-[-0.02em] text-[var(--lab-ink)]">
              Motion Curves &amp; Durations Lab
            </p>
            <p className="mt-0.5 font-sans text-[12.5px] text-[var(--lab-ink-muted)]">
              Interactive React island · GPU-composited CSS cubic-bezier tokens
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-sans text-[12.5px]">
          {prefersReducedMotion && (
            <span className="rounded-full border border-[var(--fluent-status-warning-border)] bg-[var(--fluent-status-warning-bg)] px-2.5 py-0.5 text-[var(--fluent-status-warning-fg)]">
              Reduced motion active
            </span>
          )}
          <span className="rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)] px-3 py-1 text-[var(--lab-ink)] tabular-nums">
            {FLUENT_DURATIONS_MS[duration]}ms · {activeCurveMeta.role}
          </span>
        </div>
      </div>

      {/* Curve Selector Strip */}
      <div className="border-b border-[var(--lab-rule)] bg-[var(--lab-surface-alt)]/50 px-4 py-2 sm:px-5">
        <Tabs
          value={curve}
          onValueChange={(value) => {
            if (isFeaturedCurve(value)) {
              setCurve(value);
            }
          }}
        >
          <TabsList
            aria-label="Editorial motion curve selector"
            className="items-center gap-1.5 border-b-0 py-0.5"
          >
            {CURVE_OPTIONS.map((option) => (
              <TabsTrigger
                key={option.id}
                value={option.id}
                className="min-h-8 gap-1.5 rounded-full border border-transparent px-3 py-1 font-mono text-[12px] text-[var(--lab-ink-muted)] after:hidden hover:bg-[var(--lab-sand)]/70 hover:text-[var(--lab-ink)] data-[state=active]:border-[var(--lab-rule)] data-[state=active]:bg-[var(--lab-surface)] data-[state=active]:text-[var(--lab-ink)]"
              >
                <span>{option.shortLabel}</span>
                <span className="font-sans text-[11px] opacity-65">{option.role}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Body */}
      <div className="space-y-5 p-4 sm:p-5">
        {/* Duration Picker & Curve Plot */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2.5">
            <p className="font-sans text-[13.5px] text-[var(--lab-ink-secondary)]">
              {activeCurveSpec.usage}
            </p>
            <fieldset
              aria-label="Editorial motion duration selector"
              className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0"
            >
              {DURATION_OPTIONS.map((option) => {
                const isSelected = duration === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setDuration(option.id)}
                    className={cn(
                      'lab-focus-ring h-7 cursor-pointer px-3 font-mono text-[11.5px] tabular-nums',
                      isSelected ? 'mai-pill-primary' : 'mai-pill-outline',
                    )}
                  >
                    {FLUENT_DURATIONS_MS[option.id]}ms
                  </button>
                );
              })}
            </fieldset>
          </div>

          <CurvePlot bezier={FLUENT_CURVES[curve]} />
        </div>

        {/* Preview Track Stage (Isolated Paint & Pure GPU Compositor Transform) */}
        <div className="space-y-3.5 rounded-[12px] border border-[var(--lab-rule)] bg-[var(--lab-paper)] p-4 [contain:layout_style_paint]">
          {/* Active Curve Track */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-[12px] text-[var(--lab-ink-muted)]">
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2 rounded-full bg-[var(--lab-accent)]" />
                Active:{' '}
                <strong className="font-medium text-[var(--lab-ink)]">
                  {activeCurveSpec.label}
                </strong>{' '}
                · {activeDurationSpec.label} ({activeDurationSpec.ms}ms)
              </span>
              <span className="font-mono text-[11px]">{activeCurveSpec.css}</span>
            </div>

            <div className="relative overflow-hidden rounded-[10px] border border-[var(--lab-rule)] bg-[var(--lab-surface)] p-2">
              <div
                aria-hidden={true}
                className="pointer-events-none absolute inset-x-6 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-[var(--lab-rule-strong)]"
              />

              <div
                className="relative flex w-full items-center justify-start"
                style={{ containerType: 'inline-size' }}
              >
                <button
                  type="button"
                  onClick={handlePlayToggle}
                  aria-label={`${activeCurveSpec.label} — toggle motion preview`}
                  style={{
                    transform: slideTransform,
                    transitionProperty: 'transform, background-color',
                    transitionDuration: prefersReducedMotion
                      ? '0ms, 150ms'
                      : `${activeDurationSpec.ms}ms, 150ms`,
                    transitionTimingFunction: `${activeCurveSpec.css}, ease`,
                  }}
                  className="mai-pill-primary lab-focus-ring h-9 cursor-pointer gap-2 px-4 font-sans text-[12.5px] font-medium"
                >
                  <Activity className="size-3.5" aria-hidden={true} />
                  <span>{activeCurveSpec.label}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Linear Comparison Reference Track */}
          {compareLinear && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-[12px] text-[var(--lab-ink-muted)]">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block size-2 rounded-full bg-[var(--lab-taupe)]" />
                  Reference:{' '}
                  <strong className="font-medium text-[var(--lab-ink-secondary)]">
                    Linear
                  </strong> ·{' '}
                  {activeDurationSpec.ms}ms
                </span>
                <span className="font-mono text-[11px]">{FLUENT_CURVE_SPECS.linear.css}</span>
              </div>

              <div className="relative overflow-hidden rounded-[10px] border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)]/70 p-2">
                <div
                  aria-hidden={true}
                  className="pointer-events-none absolute inset-x-6 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-[var(--lab-rule-strong)]"
                />

                <div
                  className="relative flex w-full items-center justify-start"
                  style={{ containerType: 'inline-size' }}
                >
                  <div
                    style={{
                      transform: slideTransform,
                      transitionProperty: 'transform',
                      transitionDuration: prefersReducedMotion
                        ? '0ms'
                        : `${activeDurationSpec.ms}ms`,
                      transitionTimingFunction: FLUENT_CURVE_SPECS.linear.css,
                    }}
                    className="flex h-9 items-center gap-2 rounded-full border border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] px-4 font-sans text-[12px] font-medium text-[var(--lab-ink-secondary)]"
                  >
                    <span>Linear ({activeDurationSpec.ms}ms)</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="mai-pill-primary lab-focus-ring h-9 cursor-pointer gap-2 px-4 font-sans text-[13px] font-normal"
            >
              <Play className="size-3 fill-current" aria-hidden={true} />
              <span>{shifted ? 'Return' : 'Play transition'}</span>
            </button>

            <button
              type="button"
              aria-pressed={compareLinear}
              onClick={() => setCompareLinear((prev) => !prev)}
              className={cn(
                'mai-pill-outline lab-focus-ring h-9 cursor-pointer gap-1.5 px-4 font-sans text-[13px] font-normal',
                compareLinear && 'bg-[var(--lab-sand)]/70',
              )}
            >
              <Layers className="size-3.5" aria-hidden={true} />
              <span>Compare linear</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="mai-pill-outline lab-focus-ring h-9 cursor-pointer gap-1.5 px-4 font-sans text-[13px] font-normal"
            >
              <RotateCcw className="size-3.5" aria-hidden={true} />
              <span>Reset</span>
            </button>
          </div>

          <span className="font-sans text-[12.5px] text-[var(--lab-ink-muted)] tabular-nums">
            {runCount > 0
              ? `${runCount} run${runCount === 1 ? '' : 's'}`
              : 'Click play or the pill to compare'}
          </span>
        </div>

        {/* Live Token Inspector */}
        <div className="grid grid-cols-1 gap-3 border-t border-[var(--lab-rule)] pt-4 sm:grid-cols-3">
          <div className="rounded-[10px] border border-[var(--lab-rule)] bg-[var(--lab-paper)] px-3.5 py-2.5">
            <p className="font-sans text-[11.5px] text-[var(--lab-ink-muted)]">Bezier tuple</p>
            <p className="mt-1 font-mono text-[13px] font-medium text-[var(--lab-ink)]">
              [{FLUENT_CURVES[curve].join(', ')}]
            </p>
          </div>

          <div className="rounded-[10px] border border-[var(--lab-rule)] bg-[var(--lab-paper)] px-3.5 py-2.5">
            <p className="font-sans text-[11.5px] text-[var(--lab-ink-muted)]">Duration token</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-mono text-[13px] font-medium text-[var(--lab-ink)] tabular-nums">
                {activeDurationSpec.ms}ms
              </span>
              <span className="rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--lab-ink-muted)]">
                {duration}
              </span>
            </div>
          </div>

          <div className="rounded-[10px] border border-[var(--lab-rule)] bg-[var(--lab-paper)] px-3.5 py-2.5">
            <p className="font-sans text-[11.5px] text-[var(--lab-ink-muted)]">
              CSS custom properties
            </p>
            <p className="mt-1 truncate font-mono text-[11px] text-[var(--lab-accent-ink)]">
              {activeCurveMeta.cssVar}
            </p>
            <p className="truncate font-mono text-[10.5px] text-[var(--lab-ink-muted)]">
              {activeDurationMeta.cssVar}
            </p>
          </div>
        </div>

        {/* Live Config Code Line */}
        <div className="overflow-x-auto rounded-[10px] border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-3.5 py-2.5 font-mono text-[12px] text-[var(--lab-ink-secondary)]">
          <code className="whitespace-nowrap">
            <span className="font-medium text-[var(--lab-accent-ink)]">getFluentTransition</span>(
            <span className="text-[var(--lab-ink)]">&apos;{duration}&apos;</span>,{' '}
            <span className="text-[var(--lab-ink)]">&apos;{curve}&apos;</span>) →{' '}
            {`{ duration: ${FLUENT_DURATIONS[duration]}, ease: [${FLUENT_CURVES[curve].join(', ')}] }`}
          </code>
        </div>
      </div>
    </section>
  );
}
