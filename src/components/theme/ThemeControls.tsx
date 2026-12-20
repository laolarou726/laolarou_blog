import { useEffect, useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DEFAULT_LOCALE, getLocaleFromPath, getMessages, type Locale, type Messages } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  FLUENT_PALETTES,
  getPaletteById,
  isValidPaletteId,
  type ColorMode,
  type FluentPaletteId,
} from '@/theme/theme.config';
import { isValidColorMode, useFluentTheme } from './theme-state';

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
  const {
    mode,
    isDark,
    palette,
    motionPaused,
    mounted,
    setColorMode,
    cycleColorMode,
    setPalette,
    toggleMotionPaused,
  } = useFluentTheme();
  const [detectedLocale, setDetectedLocale] = useState<Locale>(
    () =>
      locale ??
      (typeof window !== 'undefined'
        ? getLocaleFromPath(window.location.pathname)
        : DEFAULT_LOCALE),
  );
  const [menuOpen, setMenuOpen] = useState(false);

  const resolvedLocale = locale ?? detectedLocale;
  const isZh = resolvedLocale === 'zh';
  const t = getMessages(resolvedLocale);
  const activePalette = getPaletteById(palette);
  const activePaletteLabel = isZh ? activePalette.labelZh : activePalette.name;
  const modeStatusLabel = mounted ? formatLocalizedMode(mode, isDark, t) : t.controls.system;
  const modeSummaryLabel = `${t.controls.colorMode}: ${modeStatusLabel}`;
  const reducedMotionLabel = isZh ? '减弱动效' : 'Reduced motion';
  const reducedMotionHint = isZh ? '停用过渡与微动效' : 'Calm, minimal transitions';
  const reducedMotionState = motionPaused ? (isZh ? '开' : 'On') : isZh ? '关' : 'Off';

  useEffect(() => {
    const closeAndSync = () => {
      setDetectedLocale(getLocaleFromPath(window.location.pathname));
      setMenuOpen(false);
    };
    const closeOnly = () => {
      setMenuOpen(false);
    };
    document.addEventListener('astro:before-preparation', closeOnly);
    document.addEventListener('astro:after-swap', closeAndSync);
    document.addEventListener('astro:page-load', closeAndSync);
    return () => {
      document.removeEventListener('astro:before-preparation', closeOnly);
      document.removeEventListener('astro:after-swap', closeAndSync);
      document.removeEventListener('astro:page-load', closeAndSync);
    };
  }, []);

  const handleSelectPalette = (id: FluentPaletteId) => {
    setPalette(id);
  };

  const getModeOptionLabel = (value: ColorMode): string => {
    if (value === 'light') return t.controls.light;
    if (value === 'dark') return t.controls.dark;
    return t.controls.system;
  };

  return (
    <TooltipProvider>
      <div className={cn('relative inline-flex items-center gap-1', className)}>
        {/* Floating MAI-Styled Appearance & Palette Popover */}
        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${t.controls.appearance}: ${activePaletteLabel}, ${modeStatusLabel}`}
                  className={cn(
                    'size-8 rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)]/70 p-0 text-[var(--lab-ink-secondary)] hover:border-[var(--lab-pill-border)] hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)] active:bg-[var(--lab-sand)]',
                    menuOpen &&
                      'border-[var(--lab-pill-border)] bg-[var(--lab-sand)] text-[var(--lab-ink)]',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="preserve-swatch-color inline-flex size-4 overflow-hidden rounded-full border border-[var(--lab-rule-strong)]"
                  >
                    <span
                      className="block h-full w-1/2"
                      style={{ backgroundColor: activePalette.seedHex }}
                    />
                    <span
                      className="block h-full w-1/2"
                      style={{ backgroundColor: activePalette.darkAccentHex }}
                    />
                  </span>
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent>{`${t.controls.accentPalette}: ${activePaletteLabel}`}</TooltipContent>
          </Tooltip>

          <PopoverContent
            align="end"
            sideOffset={10}
            aria-label={`${t.controls.appearance} · ${t.controls.accentPalette}`}
            className="w-80 rounded-[12px] border border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] p-4 text-[var(--lab-ink)] shadow-fluent-16"
          >
            {/* Color Mode Segmented Pill */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="font-sans text-[13px] font-medium text-[var(--lab-ink-muted)]">
                  {t.controls.appearance}
                </span>
                <span className="inline-flex items-center rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-2.5 py-0.5 font-sans text-xs text-[var(--lab-ink-secondary)]">
                  {modeStatusLabel}
                </span>
              </div>

              <ToggleGroup
                type="single"
                variant="segmented"
                size="sm"
                value={mounted ? mode : 'system'}
                aria-label={t.controls.colorMode}
                onValueChange={(value) => {
                  if (isValidColorMode(value)) {
                    setColorMode(value);
                  }
                }}
                className="grid w-full grid-cols-3 rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] p-1"
              >
                {COLOR_MODE_ICONS.map(({ value, Icon }) => (
                  <ToggleGroupItem
                    key={value}
                    value={value}
                    className="w-full rounded-full font-sans text-xs font-normal text-[var(--lab-ink-muted)] transition-colors duration-200 hover:text-[var(--lab-ink)] data-[state=on]:bg-[var(--lab-pill-bg)] data-[state=on]:text-[var(--lab-pill-fg)]"
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{getModeOptionLabel(value)}</span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            <Separator className="my-3.5 bg-[var(--lab-rule)]" />

            {/* Curated MAI Atmospheric Palettes */}
            <div className="px-0.5 pb-1">
              <span className="font-sans text-[13px] font-medium text-[var(--lab-ink-muted)]">
                {t.controls.accentPalette}
              </span>
            </div>

            <ToggleGroup
              type="single"
              orientation="vertical"
              value={palette}
              aria-label={t.controls.accentPalette}
              onValueChange={(value) => {
                if (isValidPaletteId(value)) {
                  handleSelectPalette(value);
                }
              }}
              className="mt-1 flex w-full flex-col items-stretch gap-1"
            >
              {FLUENT_PALETTES.map((item) => {
                const isActive = item.id === palette;
                const primaryName = isZh ? item.labelZh : item.name;
                const activeHex = isDark ? item.darkAccentHex : item.seedHex;
                const secondaryMeta = isZh ? item.name : activeHex;
                const stops = item.heroStops?.[isDark ? 'dark' : 'light'] ?? [
                  item.seedHex,
                  item.darkAccentHex,
                  item.seedHex,
                  item.darkAccentHex,
                ];

                return (
                  <ToggleGroupItem
                    key={item.id}
                    value={item.id}
                    className={cn(
                      'flex h-auto w-full items-center justify-between gap-3 rounded-[10px] border px-2.5 py-2 text-left transition-colors duration-200',
                      isActive
                        ? 'border-[var(--lab-rule-strong)] bg-[var(--lab-surface-alt)] text-[var(--lab-ink)] data-[state=on]:bg-[var(--lab-surface-alt)] data-[state=on]:text-[var(--lab-ink)]'
                        : 'border-transparent text-[var(--lab-ink-secondary)] hover:bg-[var(--lab-surface-alt)] hover:text-[var(--lab-ink)]',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="preserve-swatch-color block h-5 w-9 shrink-0 rounded-full ring-1 ring-inset ring-black/15 dark:ring-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${stops[3]} 0%, ${stops[0]} 52%, ${stops[1]} 100%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="truncate font-sans text-sm leading-tight font-medium text-[var(--lab-ink)]">
                          {primaryName}
                        </div>
                        <div className="mt-0.5 truncate font-sans text-xs text-[var(--lab-ink-muted)]">
                          {secondaryMeta}
                        </div>
                      </div>
                    </div>
                    {isActive && (
                      <Check
                        className="size-4 shrink-0 text-[var(--lab-accent)]"
                        aria-hidden="true"
                      />
                    )}
                  </ToggleGroupItem>
                );
              })}
            </ToggleGroup>

            <Separator className="my-3.5 bg-[var(--lab-rule)]" />

            {/* Calm Reduced Motion Toggle (echoes MAI Accessibility Mode pill) */}
            <button
              type="button"
              role="switch"
              aria-label={reducedMotionLabel}
              aria-checked={mounted ? motionPaused : false}
              onClick={toggleMotionPaused}
              className="lab-focus-ring flex w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors duration-200 hover:bg-[var(--lab-surface-alt)]"
            >
              <div className="min-w-0">
                <div className="font-sans text-sm leading-tight font-medium text-[var(--lab-ink)]">
                  {reducedMotionLabel}
                </div>
                <div className="mt-0.5 font-sans text-xs text-[var(--lab-ink-muted)]">
                  {reducedMotionHint}
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2">
                <span className="font-sans text-xs text-[var(--lab-ink-muted)]">
                  {mounted ? reducedMotionState : isZh ? '关' : 'Off'}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative inline-flex h-5 w-9 items-center rounded-full border p-0.5 transition-colors duration-200',
                    mounted && motionPaused
                      ? 'border-transparent bg-[var(--lab-pill-bg)]'
                      : 'border-[var(--lab-rule-strong)] bg-[var(--lab-surface-alt)]',
                  )}
                >
                  <span
                    className={cn(
                      'block size-3.5 rounded-full transition-transform duration-200',
                      mounted && motionPaused
                        ? 'translate-x-4 bg-[var(--lab-pill-fg)]'
                        : 'translate-x-0 bg-[var(--lab-ink-muted)]',
                    )}
                  />
                </span>
              </span>
            </button>
          </PopoverContent>
        </Popover>

        {/* Quick Color Mode Cycle Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={cycleColorMode}
              aria-label={modeSummaryLabel}
              className="size-8 rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)]/70 p-0 text-[var(--lab-ink-secondary)] hover:border-[var(--lab-pill-border)] hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)] active:bg-[var(--lab-sand)]"
            >
              {!mounted || mode === 'system' ? (
                <Monitor className="size-4" aria-hidden="true" />
              ) : mode === 'dark' ? (
                <Moon className="size-4" aria-hidden="true" />
              ) : (
                <Sun className="size-4" aria-hidden="true" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{modeSummaryLabel}</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
