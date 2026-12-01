import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { DEFAULT_LOCALE, getLocaleFromPath, getMessages, type Locale, type Messages } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  FLUENT_PALETTES,
  getPaletteById,
  type ColorMode,
  type FluentPaletteId,
} from '@/theme/theme.config';
import { useFluentReducedMotion, useFluentTheme } from './theme-state';

export interface ThemeControlsProps {
  className?: string;
  locale?: Locale;
}

const COLOR_MODE_ICONS: readonly {
  value: ColorMode;
  Icon: typeof Monitor;
}[] = [
  { value: 'system', Icon: Monitor },
  { value: 'light', Icon: Sun },
  { value: 'dark', Icon: Moon },
];

function formatLocalizedMode(mode: ColorMode, isDark: boolean, t: Messages): string {
  if (mode === 'system') {
    return `${t.controls.system} (${isDark ? t.controls.dark : t.controls.light})`;
  }
  return mode === 'dark' ? t.controls.dark : t.controls.light;
}

export function ThemeControls({ className, locale }: ThemeControlsProps) {
  const { mode, isDark, palette, mounted, setColorMode, cycleColorMode, setPalette } =
    useFluentTheme();
  const [detectedLocale, setDetectedLocale] = useState<Locale>(
    () =>
      locale ??
      (typeof window !== 'undefined'
        ? getLocaleFromPath(window.location.pathname)
        : DEFAULT_LOCALE),
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ top: number; right: number }>({
    top: 68,
    right: 16,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useFluentReducedMotion();

  const resolvedLocale = locale ?? detectedLocale;
  const t = getMessages(resolvedLocale);
  const activePalette = getPaletteById(palette);
  const activePaletteLabel = resolvedLocale === 'zh' ? activePalette.labelZh : activePalette.name;
  const modeStatusLabel = mounted ? formatLocalizedMode(mode, isDark, t) : t.controls.system;
  const modeSummaryLabel = `${t.controls.colorMode}: ${modeStatusLabel}`;
  const portalTarget =
    portalContainer ?? (mounted && typeof document !== 'undefined' ? document.body : null);

  useEffect(() => {
    const syncBody = () => {
      setPortalContainer(document.body);
      setDetectedLocale(getLocaleFromPath(window.location.pathname));
      setMenuOpen(false);
    };
    document.addEventListener('astro:after-swap', syncBody);
    document.addEventListener('astro:page-load', syncBody);
    return () => {
      document.removeEventListener('astro:after-swap', syncBody);
      document.removeEventListener('astro:page-load', syncBody);
    };
  }, []);

  const updatePopoverPos = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nextTop = Math.round(rect.bottom + 8);
    const nextRight = Math.max(12, Math.round(window.innerWidth - rect.right));
    setPopoverPos((prev) =>
      prev.top === nextTop && prev.right === nextRight ? prev : { top: nextTop, right: nextRight },
    );
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    updatePopoverPos();
    let resizeRaf = 0;

    const handleResize = () => {
      if (resizeRaf !== 0) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        updatePopoverPos();
      });
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      const insideTrigger = containerRef.current?.contains(target) ?? false;
      const insidePopover = popoverRef.current?.contains(target) ?? false;
      if (!insideTrigger && !insidePopover) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        triggerButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      if (resizeRaf !== 0) {
        window.cancelAnimationFrame(resizeRaf);
      }
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [menuOpen, updatePopoverPos]);

  const handleToggleMenu = () => {
    if (!menuOpen) {
      updatePopoverPos();
    }
    setMenuOpen((prev) => !prev);
  };

  const handleSelectPalette = (id: FluentPaletteId) => {
    setPalette(id);
    setMenuOpen(false);
  };

  const getModeOptionLabel = (value: ColorMode): string => {
    if (value === 'light') return t.controls.light;
    if (value === 'dark') return t.controls.dark;
    return t.controls.system;
  };

  return (
    <div ref={containerRef} className={cn('relative inline-flex items-center gap-0.5', className)}>
      {/* Earth-Tone Palette Popover Trigger */}
      <button
        ref={triggerButtonRef}
        type="button"
        onClick={handleToggleMenu}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={`${t.controls.appearance}: ${activePaletteLabel}, ${modeStatusLabel}`}
        title={`${t.controls.accentPalette}: ${activePaletteLabel}`}
        className={cn(
          'lab-focus-ring inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg px-2',
          'transition-colors duration-150 hover:bg-lab-surface',
          menuOpen && 'bg-lab-surface',
        )}
      >
        <span
          aria-hidden="true"
          className="preserve-swatch-color size-3.5 rounded-full border border-lab-ink/20 bg-lab-accent"
        />
      </button>

      {/* Color Mode Cycle Button */}
      <button
        type="button"
        onClick={cycleColorMode}
        aria-label={modeSummaryLabel}
        title={modeSummaryLabel}
        className="lab-focus-ring inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg text-lab-ink-2 transition-colors duration-150 hover:bg-lab-surface hover:text-lab-ink"
      >
        {!mounted || mode === 'system' ? (
          <Monitor className="size-4" aria-hidden="true" />
        ) : mode === 'dark' ? (
          <Moon className="size-4" aria-hidden="true" />
        ) : (
          <Sun className="size-4" aria-hidden="true" />
        )}
      </button>

      {/* Editorial Appearance & Earth-Tone Popover */}
      {portalTarget
        ? createPortal(
            menuOpen ? (
              <div
                ref={popoverRef}
                role="menu"
                aria-label={`${t.controls.appearance} · ${t.controls.accentPalette}`}
                style={{ top: popoverPos.top, right: popoverPos.right }}
                className={cn(
                  'fixed z-50 w-76 max-w-[calc(100vw-1.5rem)] origin-top-right rounded-2xl border border-lab-rule-control bg-lab-canvas p-3.5 text-lab-ink shadow-fluent-16 [contain:layout_style_paint]',
                  !prefersReducedMotion && 'fluent-animate-popover',
                )}
              >
                <div className="mb-3 space-y-2 border-b border-lab-rule pb-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="font-mono text-[11px] font-medium tracking-wider text-lab-ink-3 uppercase">
                      {t.controls.appearance}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-lab-accent-ink">
                      {modeStatusLabel}
                    </span>
                  </div>

                  <fieldset className="m-0 border-0 p-0">
                    <legend className="sr-only">{t.controls.colorMode}</legend>
                    <div className="grid grid-cols-3 gap-0.5 rounded-lg border border-lab-rule bg-lab-surface p-1">
                      {COLOR_MODE_ICONS.map(({ value, Icon }) => {
                        const selected = mounted ? mode === value : value === 'system';
                        const label = getModeOptionLabel(value);
                        return (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setColorMode(value)}
                            aria-pressed={selected}
                            className={cn(
                              'lab-focus-ring inline-flex min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors duration-150',
                              selected
                                ? 'bg-lab-ink text-lab-canvas'
                                : 'text-lab-ink-3 hover:text-lab-ink',
                            )}
                          >
                            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>

                <div className="px-1 py-1">
                  <span className="font-mono text-[11px] font-medium tracking-wider text-lab-ink-3 uppercase">
                    {t.controls.accentPalette}
                  </span>
                </div>

                <div className="mt-1 flex flex-col gap-0.5">
                  {FLUENT_PALETTES.map((item) => {
                    const isActive = item.id === palette;
                    const primaryName = resolvedLocale === 'zh' ? item.labelZh : item.name;
                    const activeHex = isDark ? item.darkAccentHex : item.seedHex;
                    const softPreviewHex = item.preview[2];
                    const secondaryMeta =
                      resolvedLocale === 'zh' ? `${item.name} · ${activeHex}` : activeHex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        onClick={() => handleSelectPalette(item.id)}
                        className={cn(
                          'lab-focus-ring flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors duration-150',
                          isActive
                            ? 'bg-lab-surface text-lab-ink'
                            : 'text-lab-ink-2 hover:bg-lab-surface hover:text-lab-ink',
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="preserve-swatch-color inline-flex shrink-0 overflow-hidden rounded-full border border-lab-ink/15"
                          >
                            <span
                              className="block h-4 w-2.5"
                              style={{ backgroundColor: activeHex }}
                            />
                            <span
                              className="block h-4 w-1.5"
                              style={{ backgroundColor: softPreviewHex }}
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-sans text-sm leading-tight font-medium text-lab-ink">
                              {primaryName}
                            </div>
                            <div className="mt-0.5 truncate font-mono text-[11px] text-lab-ink-3">
                              {secondaryMeta}
                            </div>
                          </div>
                        </div>
                        {isActive && (
                          <Check className="size-4 shrink-0 text-lab-accent" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null,
            portalTarget,
          )
        : null}
    </div>
  );
}
