import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';

import { FLUENT_THEME_CHANGE_EVENT } from '@/components/theme/theme-state';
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
}

const SWATCH_SPECS: readonly SwatchSpec[] = [
  {
    id: 'brand-bg',
    label: 'Brand Fill',
    role: 'Brand',
    cssVar: '--fluent-brand-bg',
  },
  {
    id: 'brand-bg-2',
    label: 'Brand Tint 2',
    role: 'Brand',
    cssVar: '--fluent-brand-bg-2',
  },
  {
    id: 'brand-fg-1',
    label: 'Brand Foreground',
    role: 'Accent',
    cssVar: '--fluent-brand-fg-1',
  },
  {
    id: 'canvas',
    label: 'Mica Canvas',
    role: 'Material',
    cssVar: '--fluent-canvas',
  },
  {
    id: 'bg-1',
    label: 'Neutral Surface 1',
    role: 'Surface',
    cssVar: '--fluent-bg-1',
  },
  {
    id: 'fg-1',
    label: 'Primary Text',
    role: 'Foreground',
    cssVar: '--fluent-fg-1',
  },
  {
    id: 'stroke-2',
    label: 'Hairline Stroke 2',
    role: 'Stroke',
    cssVar: '--fluent-stroke-2',
  },
  {
    id: 'status-success',
    label: 'Success Accent',
    role: 'Status',
    cssVar: '--fluent-status-success-accent',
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
      const raw = styles.getPropertyValue(spec.cssVar).trim();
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
        probe.style.color = `var(${spec.cssVar})`;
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
  title = 'Live Fluent Design 2 Tokens',
  compact = false,
  className,
}: FluentTokenSwatchProps) {
  const [themeState, setThemeState] = useState<LiveThemeState>({
    paletteId: themeConfig.defaultPalette,
    isDark: false,
    values: {},
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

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

  async function handleCopyToken(spec: SwatchSpec) {
    const hex = themeState.values[spec.id];
    const textToCopy = hex ? `${spec.cssVar}: ${hex};` : `var(${spec.cssVar})`;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(spec.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
      }, 1600);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <section
      aria-label={title}
      className={cn(
        'not-prose my-7 overflow-hidden rounded-[2px] border border-lab-rule bg-lab-canvas',
        className,
      )}
    >
      {/* Reactive Theme Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-lab-rule bg-lab-surface px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 items-center justify-center rounded-[2px] border border-lab-accent-border bg-lab-accent-soft text-lab-accent-ink">
            <Palette className="size-4" aria-hidden={true} />
          </span>
          <div>
            <p className="font-display text-sm font-semibold text-lab-ink">{title}</p>
            <p className="text-xs text-lab-ink-3">
              Auto-updates across Light / Dark mode and all 5 Research Lab accents
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-lab-accent-ink">
            <span
              aria-hidden={true}
              className="size-2.5"
              style={{
                backgroundColor: themeState.isDark ? palette.darkAccentHex : palette.seedHex,
              }}
            />
            <span>{palette.name}</span>
            <span className="opacity-75">· {palette.labelZh}</span>
          </span>

          <span className="inline-flex items-center gap-1 text-lab-ink-2">
            {themeState.isDark ? (
              <>
                <Moon className="size-3.5 text-lab-accent" aria-hidden={true} />
                <span>Dark</span>
              </>
            ) : (
              <>
                <Sun className="size-3.5 text-lab-accent" aria-hidden={true} />
                <span>Light</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Token Swatch Grid */}
      <div className="p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {visibleSwatches.map((spec) => {
            const hex = themeState.values[spec.id];
            const isCopied = copiedId === spec.id;

            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => {
                  void handleCopyToken(spec);
                }}
                title={`Copy ${spec.cssVar}`}
                className="lab-focus-ring group flex cursor-pointer flex-col overflow-hidden rounded-[2px] border border-lab-rule bg-lab-canvas p-2.5 text-left transition-colors hover:border-lab-ink hover:bg-lab-surface"
              >
                <div
                  className="relative mb-2.5 h-10 w-full rounded-[2px] border border-lab-rule"
                  style={{ backgroundColor: `var(${spec.cssVar})` }}
                >
                  {isCopied && (
                    <span className="absolute top-1.5 right-1.5 inline-flex size-5 items-center justify-center rounded-[2px] bg-lab-ink text-lab-canvas">
                      <Check className="size-3" aria-hidden={true} />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-xs font-semibold text-lab-ink">
                    {spec.label}
                  </span>
                  <span className="font-mono text-[10px] font-medium text-lab-ink-3">
                    {spec.role}
                  </span>
                </div>

                <div className="mt-1.5 space-y-0.5">
                  <p className="font-mono text-[11px] font-semibold text-lab-accent">
                    {isCopied ? 'Copied!' : hex || 'live token'}
                  </p>
                  <p className="truncate font-mono text-[10px] text-lab-ink-3">{spec.cssVar}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Hint */}
        <div className="mt-3.5 text-xs text-lab-ink-3">
          Click any swatch to copy its CSS custom property &amp; live computed hex value.
        </div>
      </div>
    </section>
  );
}
