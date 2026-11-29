import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Monitor, Moon, Palette, Sun } from 'lucide-react';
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
    top: 64,
    right: 12,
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
    setPopoverPos({
      top: Math.round(rect.bottom + 8),
      right: Math.max(12, Math.round(window.innerWidth - rect.right)),
    });
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    updatePopoverPos();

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
    window.addEventListener('resize', updatePopoverPos);
    window.addEventListener('scroll', updatePopoverPos, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePopoverPos);
      window.removeEventListener('scroll', updatePopoverPos);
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
    <div
      ref={containerRef}
      className={cn(
        'relative inline-flex items-center gap-0.5 rounded-xl bg-fluent-fg-1/[0.05] p-0.5 ring-1 ring-inset ring-fluent-fg-1/[0.07] dark:bg-white/[0.055] dark:ring-white/[0.08]',
        className,
      )}
    >
      {/* Palette & Appearance Popover Trigger */}
      <button
        ref={triggerButtonRef}
        type="button"
        onClick={handleToggleMenu}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={`${t.controls.appearance}: ${activePaletteLabel}, ${modeStatusLabel}`}
        title={`${t.controls.accentPalette}: ${activePaletteLabel}`}
        className={cn(
          'fluent-focus-ring inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-medium',
          'text-fluent-fg-2 transition-colors duration-150 ease-fluent-easy-ease',
          'hover:bg-fluent-fg-1/[0.07] hover:text-fluent-fg-1 active:bg-fluent-fg-1/[0.11] dark:hover:bg-white/[0.08]',
          menuOpen && 'bg-fluent-brand-bg-2/70 text-fluent-fg-1',
        )}
      >
        <Palette className="size-3.5 shrink-0" />
        <span className="flex items-center -space-x-1" aria-hidden="true">
          {activePalette.preview.map((hex, index) => (
            <span
              key={`${activePalette.id}-${index}`}
              className="size-2.5 rounded-full ring-1 ring-black/15 dark:ring-white/20"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
      </button>

      {/* 3-Way Cycle Button: System -> Light -> Dark -> System */}
      <button
        type="button"
        onClick={cycleColorMode}
        aria-label={modeSummaryLabel}
        title={modeSummaryLabel}
        className={cn(
          'fluent-focus-ring relative inline-flex size-8 cursor-pointer items-center justify-center overflow-hidden rounded-lg',
          'text-fluent-brand-fg-1 transition-colors duration-150 ease-fluent-easy-ease',
          'hover:bg-fluent-fg-1/[0.07] active:bg-fluent-fg-1/[0.11] dark:hover:bg-white/[0.08]',
        )}
      >
        {!mounted || mode === 'system' ? (
          <span className="inline-flex items-center justify-center">
            <Monitor className="size-4" />
          </span>
        ) : mode === 'dark' ? (
          <span className="inline-flex items-center justify-center">
            <Moon className="size-4" />
          </span>
        ) : (
          <span className="inline-flex items-center justify-center">
            <Sun className="size-4" />
          </span>
        )}
      </button>

      {/* Fluent Acrylic Appearance & Palette Popover (Portaled outside Backdrop Roots) */}
      {portalTarget
        ? createPortal(
            menuOpen ? (
              <div
                ref={popoverRef}
                role="menu"
                aria-label={`${t.controls.appearance} · ${t.controls.accentPalette}`}
                style={{ top: popoverPos.top, right: popoverPos.right }}
                className={cn(
                  'fluent-acrylic-thick fixed z-50 w-76 max-w-[calc(100vw-1.5rem)] origin-top-right overflow-hidden',
                  'rounded-2xl p-2.5 text-fluent-fg-1 shadow-fluent-16',
                  !prefersReducedMotion &&
                    'fluent-animate-popover animate-[fluent-popover-in_150ms_var(--fluent-curve-decelerate-max)_both]',
                )}
              >
                {/* 3-Way Color Mode Segmented Control */}
                <div className="mb-2.5 space-y-2 border-b border-fluent-stroke-2/60 pb-2.5">
                  <div className="flex items-center justify-between px-1.5">
                    <span className="font-display text-[11px] font-semibold tracking-wider text-fluent-fg-3 uppercase">
                      {t.controls.appearance}
                    </span>
                    <span className="text-[11px] font-semibold text-fluent-brand-fg-1">
                      {modeStatusLabel}
                    </span>
                  </div>

                  <fieldset className="m-0 border-0 p-0">
                    <legend className="sr-only">{t.controls.colorMode}</legend>
                    <div className="grid grid-cols-3 gap-0.5 rounded-xl bg-fluent-fg-1/[0.05] p-0.5 ring-1 ring-inset ring-fluent-fg-1/[0.06] dark:bg-white/[0.045] dark:ring-white/[0.07]">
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
                              'fluent-focus-ring inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors duration-150 ease-fluent-easy-ease',
                              selected
                                ? 'bg-fluent-bg-1/90 text-fluent-fg-1 shadow-fluent-2 dark:bg-white/[0.12]'
                                : 'text-fluent-fg-3 hover:text-fluent-fg-1',
                            )}
                          >
                            <Icon className="size-3.5 shrink-0" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>

                <div className="flex items-center justify-between px-1.5 py-1">
                  <span className="font-display text-[11px] font-semibold tracking-wider text-fluent-fg-3 uppercase">
                    {t.controls.accentPalette}
                  </span>
                </div>

                <div className="mt-1 flex flex-col gap-0.5">
                  {FLUENT_PALETTES.map((item) => {
                    const isActive = item.id === palette;
                    const primaryName = resolvedLocale === 'zh' ? item.labelZh : item.name;
                    const secondaryMeta =
                      resolvedLocale === 'zh' ? `${item.name} · ${item.seedHex}` : item.seedHex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        onClick={() => handleSelectPalette(item.id)}
                        className={cn(
                          'fluent-focus-ring relative flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors duration-150 ease-fluent-easy-ease',
                          isActive
                            ? 'bg-fluent-brand-bg-2/55 text-fluent-fg-1'
                            : 'text-fluent-fg-2 hover:bg-fluent-fg-1/[0.06] hover:text-fluent-fg-1 active:bg-fluent-fg-1/[0.1] dark:hover:bg-white/[0.06]',
                        )}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-fluent-compound-brand"
                          />
                        )}
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex shrink-0 items-center -space-x-1 rounded-fluent-md border border-fluent-stroke-2 bg-fluent-bg-1 p-1 shadow-fluent-2"
                            aria-hidden="true"
                          >
                            {item.preview.map((hex, idx) => (
                              <span
                                key={`${item.id}-dot-${idx}`}
                                className="size-3 rounded-full ring-1 ring-fluent-bg-1"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-display text-sm font-semibold leading-tight text-fluent-fg-1">
                              {primaryName}
                            </div>
                            <div className="mt-0.5 truncate text-xs text-fluent-fg-3">
                              {secondaryMeta}
                            </div>
                          </div>
                        </div>
                        {isActive && <Check className="size-4 shrink-0 text-fluent-brand-fg-1" />}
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
