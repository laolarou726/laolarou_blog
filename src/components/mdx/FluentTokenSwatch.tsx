import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Moon, Palette, Sun } from 'lucide-react';

import { FLUENT_THEME_CHANGE_EVENT } from '@/components/theme/theme-state';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
  getPaletteById,
  resolvePaletteId,
  themeConfig,
  type FluentPaletteId,
} from '@/theme/theme.config';

export interface FluentTokenSwatchProps {
  title?: string;
  compact?: boolean;
  className?: string;
}

interface SwatchSpec {
  id: string;
  label: string;
  role: string;
  cssVar: string;
  fallbackVar?: string;
}

const SWATCH_SPECS: readonly SwatchSpec[] = [
  {
    id: 'paper',
    label: 'Warm Ivory Paper',
    role: 'Canvas',
    cssVar: '--lab-paper',
    fallbackVar: '--lab-canvas',
  },
  {
    id: 'surface',
    label: 'Elevated Card',
    role: 'Surface',
    cssVar: '--lab-surface',
  },
  {
    id: 'surface-alt',
    label: 'Warm Stone Well',
    role: 'Well',
    cssVar: '--lab-surface-alt',
  },
  {
    id: 'sand',
    label: 'Warm Sand Hover',
    role: 'Tint',
    cssVar: '--lab-sand',
    fallbackVar: '--lab-surface-alt',
  },
  {
    id: 'ink',
    label: 'Primary Charcoal',
    role: 'Ink',
    cssVar: '--lab-ink',
  },
  {
    id: 'accent',
    label: 'Editorial Accent',
    role: 'Accent',
    cssVar: '--lab-accent',
  },
  {
    id: 'accent-soft',
    label: 'Soft Accent Wash',
    role: 'Wash',
    cssVar: '--lab-accent-soft',
  },
  {
    id: 'hero-base',
    label: 'Hero Atmosphere',
    role: 'Hero',
    cssVar: '--lab-hero-base',
    fallbackVar: '--lab-accent',
  },
] as const;

interface LiveThemeState {
  paletteId: FluentPaletteId;
  isDark: boolean;
  values: Record<string, string>;
}

function toHexByte(value: number): string {
  const clamped = Math.min(255, Math.max(0, Math.round(value)));
  return clamped.toString(16).padStart(2, '0');
}

function parseComputedColorToHex(computedColor: string): string | null {
  const rgbMatch = computedColor.match(
    /^rgba?\(\s*(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)/i,
  );
  if (rgbMatch) {
    return `#${toHexByte(Number(rgbMatch[1]))}${toHexByte(Number(rgbMatch[2]))}${toHexByte(Number(rgbMatch[3]))}`.toUpperCase();
  }

  const srgbMatch = computedColor.match(/^color\(srgb\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)/i);
  if (srgbMatch) {
    return `#${toHexByte(Number(srgbMatch[1]) * 255)}${toHexByte(Number(srgbMatch[2]) * 255)}${toHexByte(Number(srgbMatch[3]) * 255)}`.toUpperCase();
  }

  return null;
}

function readLiveThemeState(): LiveThemeState {
  const root = document.documentElement;
  const paletteId = resolvePaletteId(root.getAttribute('data-palette'));
  const isDark = root.classList.contains('dark');
  const styles = window.getComputedStyle(root);

  const values: Record<string, string> = {};
  let probe: HTMLSpanElement | null = null;

  try {
    for (const spec of SWATCH_SPECS) {
      const rawPrimary = styles.getPropertyValue(spec.cssVar).trim();
      const raw =
        rawPrimary || (spec.fallbackVar ? styles.getPropertyValue(spec.fallbackVar).trim() : '');

      if (raw.startsWith('#')) {
        values[spec.id] = raw.toUpperCase();
        continue;
      }

      if (!probe && document.body) {
        probe = document.createElement('span');
        probe.style.position = 'fixed';
        probe.style.visibility = 'hidden';
        probe.style.pointerEvents = 'none';
        document.body.append(probe);
      }

      if (probe) {
        probe.style.color = spec.fallbackVar
          ? `var(${spec.cssVar}, var(${spec.fallbackVar}))`
          : `var(${spec.cssVar})`;
        const resolved = window.getComputedStyle(probe).color;
        values[spec.id] = parseComputedColorToHex(resolved) ?? raw;
      } else {
        values[spec.id] = raw;
      }
    }
  } finally {
    probe?.remove();
  }

  return { paletteId, isDark, values };
}

export function FluentTokenSwatch({
  title = 'Live Editorial Design Tokens',
  compact = false,
  className,
}: FluentTokenSwatchProps) {
  const [themeState, setThemeState] = useState<LiveThemeState>({
    paletteId: themeConfig.defaultPalette,
    isDark: false,
    values: {},
  });
  const [copyFeedback, setCopyFeedback] = useState<{
    id: string;
    status: 'copied' | 'failed';
  } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const copyTimerRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef('');

  useEffect(() => {
    function syncTheme() {
      setThemeState(readLiveThemeState());
    }

    syncTheme();

    const observer = new MutationObserver(() => {
      syncTheme();
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-palette'],
    });

    window.addEventListener(FLUENT_THEME_CHANGE_EVENT, syncTheme);

    return () => {
      observer.disconnect();
      window.removeEventListener(FLUENT_THEME_CHANGE_EVENT, syncTheme);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const palette = getPaletteById(themeState.paletteId);
  const visibleSwatches = compact ? SWATCH_SPECS.slice(0, 4) : SWATCH_SPECS;

  function scheduleCopyStatus(id: string, status: 'copied' | 'failed', messageText: string) {
    setCopyFeedback({ id, status });
    let nextAnnouncement = messageText;
    if (nextAnnouncement === lastAnnouncementRef.current) {
      nextAnnouncement += '\u00A0';
    }
    lastAnnouncementRef.current = nextAnnouncement;
    setAnnouncement(nextAnnouncement);

    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyFeedback(null);
      setAnnouncement('');
    }, 1600);
  }

  async function handleCopyToken(spec: SwatchSpec) {
    const hex = themeState.values[spec.id];
    const textToCopy = hex ? `${spec.cssVar}: ${hex};` : `var(${spec.cssVar})`;

    try {
      await navigator.clipboard.writeText(textToCopy);
      scheduleCopyStatus(spec.id, 'copied', `Copied ${spec.cssVar}`);
    } catch {
      scheduleCopyStatus(spec.id, 'failed', 'Copy failed');
    }
  }

  return (
    <TooltipProvider>
      <section
        aria-label={title}
        className={cn('mai-card not-prose my-7 overflow-hidden', className)}
      >
        {/* Reactive Theme Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-8 items-center justify-center rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)] text-[var(--lab-ink-secondary)]">
              <Palette className="size-4" aria-hidden={true} />
            </span>
            <div>
              <p className="font-serif text-[1.125rem] leading-tight font-normal tracking-[-0.02em] text-[var(--lab-ink)]">
                {title}
              </p>
              <p className="mt-0.5 font-sans text-[12.5px] text-[var(--lab-ink-muted)]">
                Live computed tokens across light, dark, and all 5 atmospheric palettes
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)] px-3 py-1 font-sans text-[12.5px] text-[var(--lab-ink)]">
              <span
                aria-hidden={true}
                className="preserve-swatch-color size-2.5 rounded-full"
                style={{
                  backgroundColor: themeState.isDark ? palette.darkAccentHex : palette.seedHex,
                }}
              />
              <span>
                {palette.name} · {palette.labelZh}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)] px-3 py-1 font-sans text-[12.5px] text-[var(--lab-ink-muted)]">
              {themeState.isDark ? (
                <>
                  <Moon className="size-3 text-[var(--lab-ink-secondary)]" aria-hidden={true} />
                  <span>Dark</span>
                </>
              ) : (
                <>
                  <Sun className="size-3 text-[var(--lab-ink-secondary)]" aria-hidden={true} />
                  <span>Light</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Token Swatch Grid */}
        <div className="p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {visibleSwatches.map((spec) => {
              const hex = themeState.values[spec.id];
              const isCopied = copyFeedback?.id === spec.id && copyFeedback.status === 'copied';
              const isFailed = copyFeedback?.id === spec.id && copyFeedback.status === 'failed';
              const swatchBg = spec.fallbackVar
                ? `var(${spec.cssVar}, var(${spec.fallbackVar}))`
                : `var(${spec.cssVar})`;

              return (
                <Tooltip key={spec.id}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => {
                        void handleCopyToken(spec);
                      }}
                      className="lab-focus-ring group flex h-auto w-full cursor-pointer flex-col items-stretch justify-start rounded-[10px] border border-[var(--lab-rule)] bg-[var(--lab-paper)] p-2.5 text-left transition-colors duration-150 hover:border-[var(--lab-rule-strong)] hover:bg-[var(--lab-surface-alt)]"
                    >
                      <div
                        className="preserve-swatch-color relative mb-2.5 h-11 w-full rounded-[8px] border border-[var(--lab-rule)]"
                        style={{ backgroundColor: swatchBg }}
                      >
                        {isCopied && (
                          <span className="absolute top-1.5 right-1.5 inline-flex size-5 items-center justify-center rounded-full bg-[var(--lab-pill-bg)] text-[var(--lab-pill-fg)]">
                            <Check className="size-3" aria-hidden={true} />
                          </span>
                        )}
                        {isFailed && (
                          <span className="absolute top-1.5 right-1.5 inline-flex size-5 items-center justify-center rounded-full bg-fluent-danger-accent text-white">
                            <AlertCircle className="size-3" aria-hidden={true} />
                          </span>
                        )}
                      </div>

                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="truncate font-sans text-[12.5px] font-medium text-[var(--lab-ink)]">
                          {spec.label}
                        </span>
                        <span className="shrink-0 font-sans text-[11px] text-[var(--lab-ink-muted)]">
                          {spec.role}
                        </span>
                      </div>

                      <div className="mt-1.5 w-full space-y-0.5">
                        <p
                          className={cn(
                            'font-mono text-[11px] font-medium',
                            isFailed ? 'text-fluent-danger-fg' : 'text-[var(--lab-accent-ink)]',
                          )}
                        >
                          {isCopied ? 'Copied' : isFailed ? 'Copy failed' : hex || 'live token'}
                        </p>
                        <p className="truncate font-mono text-[10.5px] text-[var(--lab-ink-muted)]">
                          {spec.cssVar}
                        </p>
                      </div>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Copy {spec.cssVar}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>

          <output className="sr-only">{announcement}</output>

          <p className="mt-4 font-sans text-[12.5px] text-[var(--lab-ink-muted)]">
            Click any swatch to copy its CSS custom property and live computed hex value.
          </p>
        </div>
      </section>
    </TooltipProvider>
  );
}
