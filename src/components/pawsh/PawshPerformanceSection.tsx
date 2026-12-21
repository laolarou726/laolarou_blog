import { ExternalLink } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  PAWSH_BENCHMARKS,
  PAWSH_CLI_COMMANDS,
  PAWSH_CLI_FLAGS,
  PAWSH_CONFIG_PATHS,
  PAWSH_LAYERS,
  PAWSH_PIPELINE_ASCII,
  PAWSH_RELEASE,
  getPawshCopy,
} from '@/data/pawsh';
import type { Locale } from '@/i18n';
import { PAWSH_EASE, PawshSpotlightCard } from './PawshMotion';

export interface PawshPerformanceSectionProps {
  locale: Locale;
}

const FEATURED_BENCHMARK_IDS = new Set([
  'snapshot-clone',
  'idle-blink',
  'contended-snapshot',
  'contended-input',
  'dirty-canvas',
  'pty-flood',
]);

export function PawshPerformanceSection({ locale }: PawshPerformanceSectionProps) {
  const copy = getPawshCopy(locale);
  const isZh = locale === 'zh';
  const reduced = useReducedMotion();

  const benchmarks = PAWSH_BENCHMARKS.filter((b) => FEATURED_BENCHMARK_IDS.has(b.id));

  return (
    <div className="space-y-10">
      {/* Header */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={reduced ? { duration: 0 } : { duration: 0.62, ease: PAWSH_EASE }}
        className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
      >
        <div className="max-w-2xl">
          <p
            className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase"
            style={{ color: 'var(--pw-accent)' }}
          >
            {copy.benchmarksSection.eyebrow}
          </p>
          <h2 className="mt-3 text-[clamp(2rem,4vw,3rem)] leading-[1.08] font-semibold tracking-tight text-[var(--pw-text)]">
            {copy.benchmarksSection.heading}
          </h2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-[var(--pw-muted)]">
            {copy.benchmarksSection.subheading}
          </p>
        </div>

        <a
          href={PAWSH_RELEASE.docs.benchmarks}
          target="_blank"
          rel="noopener noreferrer"
          className="pw-z3 inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-full px-4 text-[13px] font-medium text-[var(--pw-text)] transition-colors hover:border-[var(--pw-accent)]"
        >
          <span>{copy.benchmarksSection.viewReport}</span>
          <ExternalLink className="size-3.5 opacity-75" aria-hidden="true" />
        </a>
      </motion.div>

      {/* 4 Monumental KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {copy.benchmarksSection.kpis.map((kpi, idx) => (
          <PawshSpotlightCard
            key={kpi.label}
            delay={idx * 0.06}
            className="pw-z2 rounded-2xl p-5 sm:p-6"
          >
            <div className="pw-display-gradient font-mono text-[clamp(1.65rem,3vw,2.4rem)] leading-none font-bold tracking-tight tabular-nums">
              {kpi.value}
            </div>
            <p className="mt-2.5 text-[13px] text-[var(--pw-muted)]">{kpi.label}</p>
          </PawshSpotlightCard>
        ))}
      </div>

      {/* Scroll-Animated Benchmark Comparison Bars */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.16 }}
        transition={reduced ? { duration: 0 } : { duration: 0.68, ease: PAWSH_EASE }}
        className="pw-z2 space-y-5 rounded-3xl p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-2">
          {benchmarks.map((item, idx) => (
            <div key={item.id} className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                <span className="font-medium text-[var(--pw-text)]">
                  {isZh ? item.labelZh : item.labelEn}
                </span>
                <span
                  className="font-mono text-[11.5px] font-semibold tabular-nums"
                  style={{ color: 'var(--pw-success)' }}
                >
                  {isZh ? item.improvementZh : item.improvementEn}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 font-mono text-[10.5px] text-[var(--pw-muted)]">
                  <span className="w-12 shrink-0 opacity-70">
                    {copy.benchmarksSection.beforeLabel}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--pw-elevated)]">
                    <motion.div
                      initial={reduced ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { duration: 0.65, delay: 0.05 + idx * 0.04, ease: PAWSH_EASE }
                      }
                      style={{
                        transformOrigin: '0% 50%',
                        backgroundColor:
                          'color-mix(in srgb, var(--pw-danger) 52%, var(--pw-border))',
                      }}
                      className="h-full w-full rounded-full"
                    />
                  </div>
                  <span className="w-28 shrink-0 text-right tabular-nums">{item.before}</span>
                </div>

                <div className="flex items-center gap-2.5 font-mono text-[10.5px] text-[var(--pw-text)]">
                  <span
                    className="w-12 shrink-0 font-medium"
                    style={{ color: 'var(--pw-success)' }}
                  >
                    {copy.benchmarksSection.afterLabel}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--pw-elevated)]">
                    <motion.div
                      initial={reduced ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { duration: 0.85, delay: 0.14 + idx * 0.04, ease: PAWSH_EASE }
                      }
                      style={{
                        width: `${Math.max(4, item.afterRatioPct)}%`,
                        transformOrigin: '0% 50%',
                        background: 'linear-gradient(90deg, var(--pw-accent), var(--pw-success))',
                      }}
                      className="h-full rounded-full"
                    />
                  </div>
                  <span className="w-28 shrink-0 text-right font-semibold tabular-nums">
                    {item.after}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Collapsible Engineering Deep Dive (Under the hood) */}
      <details className="pw-disclosure pw-z2 rounded-2xl">
        <summary className="px-6 py-4 text-[14px] font-medium text-[var(--pw-text)] select-none">
          {copy.benchmarksSection.underHoodToggle}
        </summary>

        <div className="space-y-6 border-t border-[var(--pw-border)] px-6 pt-6 pb-7">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Pipeline ASCII + Proof */}
            <div className="space-y-4 lg:col-span-6">
              <div>
                <h3 className="text-[14.5px] font-semibold text-[var(--pw-text)]">
                  {copy.benchmarksSection.pipelineTitle}
                </h3>
                <pre
                  className="mt-2.5 overflow-x-auto rounded-xl border p-4 font-mono text-[11px] leading-[1.6] whitespace-pre text-[var(--pw-term-fg)]"
                  style={{ backgroundColor: 'var(--pw-term-bg)', borderColor: 'var(--pw-border)' }}
                >
                  {PAWSH_PIPELINE_ASCII}
                </pre>
              </div>

              <div>
                <p className="mb-1.5 text-[12px] text-[var(--pw-muted)]">
                  {copy.benchmarksSection.dagProofLabel}
                </p>
                <pre
                  className="overflow-x-auto rounded-lg border px-3 py-2 font-mono text-[11px]"
                  style={{
                    backgroundColor: 'var(--pw-term-bg)',
                    borderColor: 'var(--pw-border)',
                    color: 'var(--pw-success)',
                  }}
                >
                  <code>cargo tree -p pawsh-app --no-default-features</code>
                </pre>
              </div>
            </div>

            {/* Right: 5-Layer 41-Crate DAG */}
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[14.5px] font-semibold text-[var(--pw-text)]">
                  {copy.benchmarksSection.dagTitle}
                </h3>
                <span className="font-mono text-[10.5px] text-[var(--pw-muted)]">
                  {copy.benchmarksSection.dagSealNote}
                </span>
              </div>
              <ol className="mt-2.5 space-y-2">
                {PAWSH_LAYERS.map((layer) => (
                  <li
                    key={layer.layer}
                    className="rounded-xl border p-3"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--pw-term-bg) 72%, transparent)',
                      borderColor: 'var(--pw-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-[var(--pw-text)]">
                        {isZh ? layer.titleZh : layer.titleEn}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                        style={{ backgroundColor: 'var(--pw-elevated)', color: 'var(--pw-accent)' }}
                      >
                        {layer.layer}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--pw-muted)]">
                      {isZh ? layer.roleZh : layer.roleEn}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* CLI Flags, IPC Commands & Config Locations */}
          <div className="grid grid-cols-1 gap-5 border-t border-[var(--pw-border)] pt-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h3 className="mb-2.5 font-mono text-[11px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                {copy.download.cliHeading}
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {PAWSH_CLI_FLAGS.map((item) => (
                  <div
                    key={item.flag}
                    className="rounded-lg border px-3 py-2"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--pw-term-bg) 72%, transparent)',
                      borderColor: 'var(--pw-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <code
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--pw-accent)' }}
                      >
                        {item.flag}
                      </code>
                      <span className="font-mono text-[9.5px] text-[var(--pw-muted)]">
                        {item.owner}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-[var(--pw-muted)]">
                      {isZh ? item.descZh : item.descEn}
                    </p>
                  </div>
                ))}
              </div>

              <div
                className="mt-3 space-y-1 rounded-xl border p-3 font-mono text-[10.5px]"
                style={{ backgroundColor: 'var(--pw-term-bg)', borderColor: 'var(--pw-border)' }}
              >
                {PAWSH_CLI_COMMANDS.map((cmd) => (
                  <div key={cmd.command} className="overflow-x-auto whitespace-nowrap">
                    <span style={{ color: 'var(--pw-success)' }}>$</span>{' '}
                    <span className="text-[var(--pw-term-fg)]">{cmd.command}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4">
              <h3 className="mb-2.5 font-mono text-[11px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                {copy.download.configHeading}
              </h3>
              <dl className="space-y-2">
                {PAWSH_CONFIG_PATHS.map((cfg) => (
                  <div key={cfg.os}>
                    <dt className="font-mono text-[10.5px] font-semibold text-[var(--pw-text)]">
                      {cfg.os}
                    </dt>
                    <dd
                      className="mt-0.5 overflow-x-auto rounded-md border px-2.5 py-1.5 font-mono text-[10.5px] text-[var(--pw-muted)]"
                      style={{
                        backgroundColor: 'var(--pw-term-bg)',
                        borderColor: 'var(--pw-border)',
                      }}
                    >
                      {cfg.path}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[11.5px] leading-relaxed text-[var(--pw-muted)]">
                {copy.download.configNote}
              </p>
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
