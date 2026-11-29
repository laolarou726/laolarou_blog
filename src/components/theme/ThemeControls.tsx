import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';
import { getPaletteById, M3_PALETTES, type M3PaletteId } from '@/theme/theme.config';
import { useM3Theme } from './theme-state';

export interface ThemeControlsProps {
  className?: string;
}

export function ThemeControls({ className }: ThemeControlsProps) {
  const { isDark, palette, mounted, toggleDarkMode, setPalette } = useM3Theme();
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const activePalette = getPaletteById(palette);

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
      {/* Palette Switcher Trigger */}
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={`Switch theme palette (current: ${activePalette.name})`}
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

      {/* Light / Dark Mode Toggle */}
      <button
        type="button"
        onClick={toggleDarkMode}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-pressed={mounted ? isDark : undefined}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className={cn(
          'relative inline-flex size-8 items-center justify-center overflow-hidden rounded-full cursor-pointer',
          'text-on-surface-variant transition-colors duration-150',
          'hover:bg-surface-container-highest hover:text-on-surface',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {mounted && isDark ? (
            <motion.span
              key="moon"
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: -70, scale: 0.55 }
              }
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 70, scale: 0.55 }}
              transition={getM3Spring('fastSpatial')}
              className="inline-flex items-center justify-center text-primary"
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
              transition={getM3Spring('fastSpatial')}
              className="inline-flex items-center justify-center text-primary"
            >
              <Sun className="size-4" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Palette Popover */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="menu"
            aria-label="Material 3 Expressive color palettes"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
            transition={getM3Spring('fastSpatial')}
            className={cn(
              'absolute top-[calc(100%+0.625rem)] right-0 z-50 w-72 origin-top-right',
              'rounded-m3-xl border border-outline-variant/75 bg-surface-container-high/95 p-2 text-on-surface shadow-m3-3 backdrop-blur-xl',
            )}
          >
            <div className="flex items-center justify-between px-3 py-1.5">
              <span className="font-display text-xs font-semibold tracking-wider text-on-surface-variant uppercase">
                M3 Expressive Palettes
              </span>
              <a
                href="/theme"
                onClick={() => setMenuOpen(false)}
                className="text-xs font-medium text-primary hover:underline"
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
                      'flex w-full items-center justify-between gap-3 rounded-m3-lg px-3 py-2.5 text-left transition-colors duration-150 cursor-pointer',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      isActive
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'text-on-surface hover:bg-surface-container-highest/80',
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex shrink-0 items-center -space-x-1 rounded-full bg-surface-container-lowest/80 p-1 shadow-m3-1"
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
                            'truncate text-xs mt-0.5',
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
