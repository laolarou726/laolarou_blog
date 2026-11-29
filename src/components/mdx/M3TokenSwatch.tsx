import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  getPaletteById,
  isValidPaletteId,
  themeConfig,
  type M3PaletteId,
} from '@/theme/theme.config';

export interface M3TokenSwatchProps {
  title?: string;
  compact?: boolean;
  className?: string;
}

interface SwatchSpec {
  id: string;
  label: string;
  cssVar: string;
  surfaceClass: string;
}

const SWATCH_SPECS: readonly SwatchSpec[] = [
  {
    id: 'primary',
    label: 'Primary',
    cssVar: '--md-sys-color-primary',
    surfaceClass: 'bg-primary text-on-primary',
  },
  {
    id: 'primary-container',
    label: 'Primary Container',
    cssVar: '--md-sys-color-primary-container',
    surfaceClass: 'bg-primary-container text-on-primary-container',
  },
  {
    id: 'secondary-container',
    label: 'Secondary Container',
    cssVar: '--md-sys-color-secondary-container',
    surfaceClass: 'bg-secondary-container text-on-secondary-container',
  },
  {
    id: 'tertiary',
    label: 'Tertiary',
    cssVar: '--md-sys-color-tertiary',
    surfaceClass: 'bg-tertiary text-on-tertiary',
  },
  {
    id: 'tertiary-container',
    label: 'Tertiary Container',
    cssVar: '--md-sys-color-tertiary-container',
    surfaceClass: 'bg-tertiary-container text-on-tertiary-container',
  },
  {
    id: 'surface-container',
    label: 'Surface Container',
    cssVar: '--md-sys-color-surface-container',
    surfaceClass: 'bg-surface-container text-on-surface border border-outline-variant',
  },
  {
    id: 'surface-container-high',
    label: 'Surface High',
    cssVar: '--md-sys-color-surface-container-high',
    surfaceClass: 'bg-surface-container-high text-on-surface border border-outline-variant',
  },
  {
    id: 'error-container',
    label: 'Error Container',
    cssVar: '--md-sys-color-error-container',
    surfaceClass: 'bg-error-container text-on-error-container',
  },
] as const;

interface LiveThemeState {
  paletteId: M3PaletteId;
  isDark: boolean;
  values: Record<string, string>;
}

function readLiveThemeState(): LiveThemeState {
  const root = document.documentElement;
  const rawPalette = root.getAttribute('data-palette');
  const paletteId = isValidPaletteId(rawPalette) ? rawPalette : themeConfig.defaultPalette;
  const isDark = root.classList.contains('dark');
  const styles = window.getComputedStyle(root);

  const values: Record<string, string> = {};
  for (const spec of SWATCH_SPECS) {
    const raw = styles.getPropertyValue(spec.cssVar).trim();
    values[spec.id] = raw ? raw.toUpperCase() : '';
  }

  return { paletteId, isDark, values };
}

export function M3TokenSwatch({
  title = 'Live Material 3 Expressive Color Roles',
  compact = false,
  className,
}: M3TokenSwatchProps) {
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

    window.addEventListener('m3-theme-change', syncTheme);

    return () => {
      observer.disconnect();
      window.removeEventListener('m3-theme-change', syncTheme);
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
        'not-prose my-7 overflow-hidden rounded-m3-xl border border-outline-variant bg-surface-container-low shadow-m3-1',
        className,
      )}
    >
      {/* Reactive Theme Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-outline-variant bg-surface-container px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 items-center justify-center rounded-m3-md bg-tertiary-container text-on-tertiary-container">
            <Palette className="size-4" aria-hidden={true} />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-on-surface">{title}</p>
            <p className="text-xs text-on-surface-variant">
              Auto-updates when you switch Light/Dark or Palette
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-m3-full bg-primary-container px-3 py-1 text-xs font-semibold text-on-primary-container">
            <span>{palette.name}</span>
            <span className="opacity-70">· {palette.labelZh}</span>
          </span>

          <span className="inline-flex items-center gap-1 rounded-m3-full border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-xs font-medium text-on-surface">
            {themeState.isDark ? (
              <>
                <Moon className="size-3.5 text-primary" aria-hidden={true} />
                <span>Dark</span>
              </>
            ) : (
              <>
                <Sun className="size-3.5 text-primary" aria-hidden={true} />
                <span>Light</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Color Role Grid */}
      <div className="p-4 sm:p-5">
        <div
          className={cn(
            'grid gap-2.5',
            compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4',
          )}
        >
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
                className={cn(
                  'group flex min-h-22 flex-col justify-between rounded-m3-lg p-3 text-left transition-transform hover:-translate-y-0.5 active:scale-[0.98]',
                  spec.surfaceClass,
                )}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="font-display text-xs font-bold leading-snug">{spec.label}</span>
                  {isCopied && (
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-m3-full bg-surface/25">
                      <Check className="size-3" aria-hidden={true} />
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-0.5">
                  <p className="font-mono text-[11px] font-semibold opacity-95">
                    {isCopied ? 'Copied!' : hex || 'live token'}
                  </p>
                  <p className="truncate font-mono text-[10px] opacity-75">
                    {spec.cssVar.replace('--md-sys-color-', '')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Hint */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
          <span>Click any swatch to copy its CSS custom property & live hex value.</span>
          <a
            href="/theme"
            className="font-display font-semibold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:decoration-primary"
          >
            Explore all 4 palettes in Theme Studio →
          </a>
        </div>
      </div>
    </section>
  );
}
