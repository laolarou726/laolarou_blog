import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Monitor, Moon, Palette, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';
import {
  getPaletteById,
  M3_PALETTES,
  type ColorMode,
  type M3PaletteId,
} from '@/theme/theme.config';
import { formatColorModeLabel, useM3ReducedMotion, useM3Theme } from './theme-state';

export interface ThemeControlsProps {
  className?: string;
}

const COLOR_MODE_OPTIONS: readonly {
  value: ColorMode;
  label: string;
  Icon: typeof Monitor;
}[] = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

export function ThemeControls({ className }: ThemeControlsProps) {
  const { mode, isDark, palette, mounted, setColorMode, cycleColorMode, setPalette } = useM3Theme();
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useM3ReducedMotion();

  const activePalette = getPaletteById(palette);
  const fastSpring = getM3Spring('fastSpatial');
  const modeLabel = mounted ? formatColorModeLabel(mode, isDark) : 'Theme: Follow System';

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        containerRef.current &&
        target instanceof Node &&
        !containerRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleSelectPalette = (id: M3PaletteId) => {
    setPalette(id);
    setMenuOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative inline-flex items-center gap-1 rounded-full border border-outline-variant/65 bg-surface-container p-1 shadow-m3-1',
        className,
      )}
    >
      {/* Palette & Appearance Popover Trigger */}
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={`Switch theme palette or color mode (current: ${activePalette.name}, ${modeLabel})`}
        title={`Palette: ${activePalette.name} · ${activePalette.labelZh}`}
        className={cn(
          'inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium cursor-pointer',
          'text-on-surface-variant transition-colors duration-150',
          'hover:bg-surface-container-highest hover:text-on-surface',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          menuOpen && 'bg-secondary-container text-on-secondary-container',
        )}
      >
        <Palette className="size-3.5 shrink-0" />
        <span className="flex items-center -space-x-1" aria-hidden="true">
          {activePalette.preview.map((hex, index) => (
            <span
              key={`${activePalette.id}-${index}`}
              className="size-2.5 rounded-full ring-1 ring-surface-container"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
      </button>

      {/* 3-Way Cycle Button: System -> Light -> Dark -> System */}
      <button
        type="button"
        onClick={cycleColorMode}
        aria-label={`${modeLabel} — click to cycle mode`}
        title={`${modeLabel} (click to cycle)`}
        className={cn(
          'relative inline-flex size-8 items-center justify-center overflow-hidden rounded-full cursor-pointer',
          'text-primary transition-colors duration-150',
          'hover:bg-surface-container-highest',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {!mounted || mode === 'system' ? (
            <motion.span
              key="system"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.55 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.55 }}
              transition={prefersReducedMotion ? { duration: 0.1 } : fastSpring}
              className="inline-flex items-center justify-center"
            >
              <Monitor className="size-4" />
            </motion.span>
          ) : mode === 'dark' ? (
            <motion.span
              key="moon"
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: -70, scale: 0.55 }
              }
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 70, scale: 0.55 }}
              transition={prefersReducedMotion ? { duration: 0.1 } : fastSpring}
              className="inline-flex items-center justify-center"
            >
              <Moon className="size-4" />
            </motion.span>
          ) : (
            <motion.span
              key="sun"
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 70, scale: 0.55 }
              }
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: -70, scale: 0.55 }
              }
              transition={prefersReducedMotion ? { duration: 0.1 } : fastSpring}
              className="inline-flex items-center justify-center"
            >
              <Sun className="size-4" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Appearance & Palette Popover */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="menu"
            aria-label="Appearance mode and Material 3 Expressive color palettes"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
            transition={prefersReducedMotion ? { duration: 0.12 } : fastSpring}
            className={cn(
              'absolute top-[calc(100%+0.625rem)] right-0 z-50 w-76 origin-top-right',
              'rounded-[24px] border border-outline-variant/75 bg-surface-container-high/96 p-2.5 text-on-surface shadow-m3-3 backdrop-blur-xl',
            )}
          >
            {/* 3-Way Color Mode Segmented Control */}
            <div className="mb-2.5 space-y-2 border-b border-outline-variant/55 pb-2.5">
              <div className="flex items-center justify-between px-2">
                <span className="font-display text-[11px] font-semibold tracking-wider text-on-surface-variant uppercase">
                  Appearance · 外观
                </span>
                <span className="text-[11px] font-medium text-primary">
                  {mode === 'system'
                    ? `System (${isDark ? 'Dark' : 'Light'})`
                    : mode === 'dark'
                      ? 'Dark'
                      : 'Light'}
                </span>
              </div>

              <fieldset className="m-0 border-0 p-0">
                <legend className="sr-only">Color mode</legend>
                <div className="grid grid-cols-3 gap-1 rounded-full border border-outline-variant/60 bg-surface-container p-1">
                  {COLOR_MODE_OPTIONS.map(({ value, label, Icon }) => {
                    const selected = mounted ? mode === value : value === 'system';
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setColorMode(value)}
                        aria-pressed={selected}
                        className={cn(
                          'inline-flex items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                          selected
                            ? 'bg-secondary-container text-on-secondary-container shadow-m3-1'
                            : 'text-on-surface-variant hover:text-on-surface',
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

            <div className="flex items-center justify-between px-2 py-1">
              <span className="font-display text-[11px] font-semibold tracking-wider text-on-surface-variant uppercase">
                M3 Expressive Palettes
              </span>
              <a
                href="/theme"
                onClick={() => setMenuOpen(false)}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Studio →
              </a>
            </div>
            <div className="mt-1 flex flex-col gap-1">
              {M3_PALETTES.map((item) => {
                const isActive = item.id === palette;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    onClick={() => handleSelectPalette(item.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors duration-150 cursor-pointer',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      isActive
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'text-on-surface hover:bg-surface-container-highest/80',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex shrink-0 items-center -space-x-1 rounded-full bg-surface-container-lowest/85 p-1 shadow-m3-1"
                        aria-hidden="true"
                      >
                        {item.preview.map((hex, idx) => (
                          <span
                            key={`${item.id}-dot-${idx}`}
                            className="size-3.5 rounded-full ring-1 ring-surface-container-lowest"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-semibold leading-tight">
                          {item.name}
                        </div>
                        <div
                          className={cn(
                            'mt-0.5 truncate text-xs',
                            isActive ? 'text-on-secondary-container/80' : 'text-on-surface-variant',
                          )}
                        >
                          {item.labelZh} · {item.seedHex}
                        </div>
                      </div>
                    </div>
                    {isActive && <Check className="size-4 shrink-0 text-primary" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
