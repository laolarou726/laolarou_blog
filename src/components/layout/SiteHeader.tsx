import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  BookOpen,
  Check,
  Home,
  Menu,
  Monitor,
  Moon,
  Palette,
  Pause,
  Play,
  Search,
  Sun,
  Tags,
  User,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ThemeControls } from '@/components/theme/ThemeControls';
import {
  formatColorModeLabel,
  useM3ReducedMotion,
  useM3Theme,
} from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';
import {
  getPaletteById,
  M3_PALETTES,
  siteConfig,
  type ColorMode,
  type M3PaletteId,
} from '@/theme/theme.config';

export interface SiteHeaderProps {
  currentPath: string;
}

const NAV_ICON_MAP: Record<string, LucideIcon> = {
  '/': Home,
  '/posts': BookOpen,
  '/archive': Archive,
  '/tags': Tags,
  '/theme': Palette,
  '/about': User,
};

const COLOR_MODE_OPTIONS: readonly {
  value: ColorMode;
  label: string;
  Icon: LucideIcon;
}[] = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  return path.endsWith('/') ? path.slice(0, -1) : path;
}

function isNavItemActive(currentPath: string, href: string): boolean {
  const current = normalizePath(currentPath);
  const target = normalizePath(href);
  if (target === '/') {
    return current === '/';
  }
  return current === target || current.startsWith(`${target}/`);
}

const NAV_ITEM_HEIGHT = 56;
const NAV_ITEM_GAP = 6;
const NAV_ITEM_STRIDE = NAV_ITEM_HEIGHT + NAV_ITEM_GAP;

const RAIL_PILL_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

const RAIL_HOVER_SPRING = {
  type: 'spring' as const,
  stiffness: 560,
  damping: 38,
  mass: 0.7,
};

export function SiteHeader({ currentPath }: SiteHeaderProps) {
  const [activePath, setActivePath] = useState(() => normalizePath(currentPath));
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [pressedIndex, setPressedIndex] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteMenuRef = useRef<HTMLDivElement>(null);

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
  } = useM3Theme();
  const reduced = useM3ReducedMotion();
  const activePalette = getPaletteById(palette);
  const fastSpring = getM3Spring('fastSpatial');
  const modeLabel = mounted ? formatColorModeLabel(mode, isDark) : 'Theme: Follow System';
  const activeNavIndex = siteConfig.nav.findIndex((item) => isNavItemActive(activePath, item.href));

  // Sync active route immediately on astro:before-preparation (so in-page links glide the rail
  // pill in lockstep with the page transition!) as well as astro:page-load & popstate.
  useEffect(() => {
    const handleBeforePreparation = (event: Event) => {
      const targetUrl = (event as Event & { to?: URL }).to;
      if (targetUrl?.pathname) {
        setActivePath(normalizePath(targetUrl.pathname));
      }
      setMobileOpen(false);
      setPaletteOpen(false);
      setPressedIndex(null);
    };

    const syncPath = () => {
      setActivePath(normalizePath(window.location.pathname));
      setMobileOpen(false);
      setPaletteOpen(false);
      setPressedIndex(null);
    };

    document.addEventListener('astro:before-preparation', handleBeforePreparation);
    document.addEventListener('astro:page-load', syncPath);
    window.addEventListener('popstate', syncPath);
    return () => {
      document.removeEventListener('astro:before-preparation', handleBeforePreparation);
      document.removeEventListener('astro:page-load', syncPath);
      window.removeEventListener('popstate', syncPath);
    };
  }, []);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileOpen) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  // Close desktop rail palette popover on outside click or Escape
  useEffect(() => {
    if (!paletteOpen) return undefined;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        paletteMenuRef.current &&
        target instanceof Node &&
        !paletteMenuRef.current.contains(target)
      ) {
        setPaletteOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPaletteOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [paletteOpen]);

  const handleOpenSearch = () => {
    setMobileOpen(false);
    setPaletteOpen(false);
    window.dispatchEvent(new CustomEvent('open-search-modal'));
  };

  const handleSelectPalette = (id: M3PaletteId) => {
    setPalette(id);
    setPaletteOpen(false);
  };

  return (
    <>
      {/* ── Desktop (lg+): Fixed 88px Material 3 Expressive Navigation Rail ── */}
      <aside
        aria-label="Primary navigation rail"
        style={{ viewTransitionName: 'm3-nav-rail' }}
        className="fixed inset-y-0 left-0 z-40 hidden w-[88px] flex-col items-center justify-between border-r border-outline-variant/50 bg-surface-container-low/95 py-4 backdrop-blur-xl lg:flex"
      >
        {/* Top Cluster: Brand Monogram + Expressive Search FAB */}
        <div className="flex flex-col items-center gap-3.5">
          <a
            href="/"
            onClick={(event) => {
              setActivePath('/');
              if (event.detail > 0) {
                event.currentTarget.blur();
              }
            }}
            aria-label={`${siteConfig.title} — Home`}
            title={siteConfig.title}
            className="group relative inline-flex size-11 items-center justify-center rounded-2xl bg-primary font-display text-lg font-extrabold text-on-primary shadow-m3-1 transition-[border-radius,transform,box-shadow] duration-200 ease-out hover:scale-105 hover:rounded-full hover:shadow-m3-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-low"
          >
            L
            <span
              aria-hidden="true"
              className="absolute right-1.5 bottom-1.5 size-1.5 rounded-full bg-tertiary-container"
            />
          </a>

          <motion.button
            type="button"
            onClick={handleOpenSearch}
            title="Search (⌘K)"
            aria-label="Search posts and tags (⌘K)"
            whileHover={reduced ? undefined : { scale: 1.06, borderRadius: '20px' }}
            whileTap={reduced ? undefined : { scale: 0.93, borderRadius: '14px' }}
            transition={fastSpring}
            className="flex h-13 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-primary-container text-on-primary-container shadow-m3-1 transition-shadow hover:shadow-m3-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-low"
          >
            <Search className="size-[19px]" />
            <span className="font-mono text-[9px] font-semibold tracking-tight opacity-80">⌘K</span>
          </motion.button>
        </div>

        {/* Middle Cluster: 6 Stacked Icon + Label Destinations with Deterministic GPU Spring Track */}
        <nav
          aria-label="Primary navigation"
          className="relative my-2 flex w-full flex-col items-center gap-[6px]"
        >
          {/* Smooth Magnetic Hover State-Layer Pill (GPU transform only) */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              y:
                hoveredIndex !== null
                  ? hoveredIndex * NAV_ITEM_STRIDE
                  : Math.max(activeNavIndex, 0) * NAV_ITEM_STRIDE,
              opacity: hoveredIndex !== null && hoveredIndex !== activeNavIndex ? 1 : 0,
              scaleX: hoveredIndex !== null && hoveredIndex !== activeNavIndex ? 1 : 0.82,
            }}
            transition={reduced ? { duration: 0 } : RAIL_HOVER_SPRING}
            className="pointer-events-none absolute top-[2px] left-1/2 z-0 -ml-7 h-8 w-14 rounded-full bg-on-surface/[0.08] will-change-transform"
          />

          {/* Deterministic GPU-Accelerated Active M3 Expressive Pill */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              y: Math.max(activeNavIndex, 0) * NAV_ITEM_STRIDE,
              opacity: activeNavIndex >= 0 ? 1 : 0,
              scaleX: pressedIndex !== null && pressedIndex === activeNavIndex ? 1.1 : 1,
              scaleY: pressedIndex !== null && pressedIndex === activeNavIndex ? 0.9 : 1,
            }}
            transition={reduced ? { duration: 0 } : RAIL_PILL_SPRING}
            className="pointer-events-none absolute top-[2px] left-1/2 z-0 -ml-7 h-8 w-14 rounded-full bg-secondary-container shadow-m3-1 will-change-transform"
          />

          {siteConfig.nav.map((item, index) => {
            const active = index === activeNavIndex;
            const hovered = index === hoveredIndex;
            const pressed = index === pressedIndex;
            const Icon = NAV_ICON_MAP[item.href] ?? Home;

            return (
              <a
                key={item.href}
                href={item.href}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => {
                  setHoveredIndex((prev) => (prev === index ? null : prev));
                  setPressedIndex((prev) => (prev === index ? null : prev));
                }}
                onMouseDown={() => setPressedIndex(index)}
                onMouseUp={() => setPressedIndex(null)}
                onClick={(event) => {
                  setActivePath(normalizePath(item.href));
                  setPressedIndex(null);
                  // Prevent mouse click from leaving a sticky browser focus outline on persisted rail
                  if (event.detail > 0) {
                    event.currentTarget.blur();
                  }
                }}
                aria-current={active ? 'page' : undefined}
                title={`${item.label} · ${item.labelZh}`}
                className="group relative z-10 flex h-[56px] w-full flex-col items-center justify-start pt-[2px] text-center outline-none focus:outline-none focus-visible:outline-none"
              >
                <motion.span
                  animate={
                    reduced
                      ? undefined
                      : {
                          scale: pressed ? 0.88 : active ? 1.06 : hovered ? 1.04 : 1,
                          y: active && !pressed ? -0.5 : 0,
                        }
                  }
                  transition={reduced ? { duration: 0 } : RAIL_HOVER_SPRING}
                  className={cn(
                    'flex h-8 w-14 items-center justify-center rounded-full',
                    'group-focus-visible:ring-2 group-focus-visible:ring-primary group-focus-visible:ring-offset-1 group-focus-visible:ring-offset-surface-container-low',
                  )}
                >
                  <Icon
                    className={cn(
                      'size-[19px] transition-colors duration-200',
                      active
                        ? 'text-on-secondary-container'
                        : 'text-on-surface-variant group-hover:text-on-surface',
                    )}
                    strokeWidth={active ? 2.35 : 1.9}
                  />
                </motion.span>
                <span
                  className={cn(
                    'mt-1 font-display text-[11px] leading-tight tracking-wide transition-colors duration-200',
                    active
                      ? 'font-bold text-on-surface'
                      : 'font-medium text-on-surface-variant group-hover:text-on-surface',
                  )}
                >
                  {item.label}
                </span>
              </a>
            );
          })}
        </nav>

        {/* Bottom Utility Stack: Palette & Appearance Popover, Motion Pause/Play, 3-Way Mode Cycle */}
        <div className="flex flex-col items-center gap-2">
          {/* 1. Palette & Appearance Switcher + Right-Anchored Popover */}
          <div ref={paletteMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setPaletteOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={paletteOpen}
              aria-label={`Switch theme palette or color mode (current: ${activePalette.name}, ${modeLabel})`}
              title={`Palette & Mode: ${activePalette.name} · ${activePalette.labelZh}`}
              className={cn(
                'relative inline-flex size-10 items-center justify-center rounded-full border cursor-pointer',
                'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                paletteOpen
                  ? 'border-primary bg-secondary-container text-on-secondary-container shadow-m3-1'
                  : 'border-outline-variant/75 bg-surface-container text-on-surface-variant hover:border-outline hover:bg-surface-container-high hover:text-on-surface',
              )}
            >
              <Palette className="size-[18px]" />
              <span
                aria-hidden="true"
                className="absolute right-1 bottom-1 size-2.5 rounded-full ring-2 ring-surface-container-low"
                style={{ backgroundColor: activePalette.seedHex }}
              />
            </button>

            <AnimatePresence>
              {paletteOpen && (
                <motion.div
                  role="menu"
                  aria-label="Appearance mode and Material 3 Expressive color palettes"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, x: -10, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, x: -8, scale: 0.96 }}
                  transition={reduced ? { duration: 0.12 } : fastSpring}
                  className="absolute bottom-0 left-[calc(100%+2rem)] z-50 w-80 origin-bottom-left rounded-[24px] border border-outline-variant/75 bg-surface-container-high/96 p-3 text-on-surface shadow-m3-4 backdrop-blur-xl"
                >
                  {/* 3-Way Color Mode Segmented Control */}
                  <div className="mb-3 space-y-2 border-b border-outline-variant/55 pb-3">
                    <div className="flex items-center justify-between px-1.5">
                      <span className="font-display text-[11px] font-semibold tracking-wider text-on-surface-variant uppercase">
                        Appearance · 外观模式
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
                                'inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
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

                  <div className="flex items-center justify-between px-1.5 py-1">
                    <span className="font-display text-[11px] font-semibold tracking-wider text-on-surface-variant uppercase">
                      M3 Expressive Palettes
                    </span>
                    <a
                      href="/theme"
                      onClick={() => {
                        setPaletteOpen(false);
                        setActivePath('/theme');
                      }}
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
                              className="flex shrink-0 items-center -space-x-1 rounded-full bg-surface-container-lowest/90 p-1 shadow-m3-1"
                              aria-hidden="true"
                            >
                              {item.preview.map((hex, idx) => (
                                <span
                                  key={`${item.id}-rail-dot-${idx}`}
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
                                  isActive
                                    ? 'text-on-secondary-container/80'
                                    : 'text-on-surface-variant',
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

          {/* 2. Motion Pause / Play Toggle */}
          <button
            type="button"
            onClick={toggleMotionPaused}
            aria-pressed={mounted ? motionPaused : undefined}
            aria-label={motionPaused ? 'Resume animations' : 'Pause animations'}
            title={motionPaused ? 'Resume animations' : 'Pause animations'}
            className={cn(
              'relative inline-flex size-10 items-center justify-center overflow-hidden rounded-full border cursor-pointer',
              'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              mounted && motionPaused
                ? 'border-tertiary/50 bg-tertiary-container text-on-tertiary-container shadow-m3-1'
                : 'border-outline-variant/75 bg-surface-container text-on-surface-variant hover:border-outline hover:bg-surface-container-high hover:text-on-surface',
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              {mounted && motionPaused ? (
                <motion.span
                  key="play"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                  transition={reduced ? { duration: 0.1 } : fastSpring}
                  className="inline-flex items-center justify-center"
                >
                  <Play className="size-[17px]" />
                </motion.span>
              ) : (
                <motion.span
                  key="pause"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                  transition={reduced ? { duration: 0.1 } : fastSpring}
                  className="inline-flex items-center justify-center"
                >
                  <Pause className="size-[17px]" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          {/* 3. Color Mode Cycle Toggle: System (Monitor) -> Light (Sun) -> Dark (Moon) */}
          <button
            type="button"
            onClick={cycleColorMode}
            aria-label={`${modeLabel} — click to cycle mode`}
            title={`${modeLabel} (click to cycle)`}
            className="relative inline-flex size-10 items-center justify-center overflow-hidden rounded-full border border-outline-variant/75 bg-surface-container text-primary transition-colors duration-150 hover:border-outline hover:bg-surface-container-high cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <AnimatePresence mode="wait" initial={false}>
              {!mounted || mode === 'system' ? (
                <motion.span
                  key="rail-system"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.55 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.55 }}
                  transition={reduced ? { duration: 0.1 } : fastSpring}
                  className="inline-flex items-center justify-center"
                >
                  <Monitor className="size-[18px]" />
                </motion.span>
              ) : mode === 'dark' ? (
                <motion.span
                  key="rail-moon"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, rotate: -70, scale: 0.55 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, rotate: 70, scale: 0.55 }}
                  transition={reduced ? { duration: 0.1 } : fastSpring}
                  className="inline-flex items-center justify-center"
                >
                  <Moon className="size-[18px]" />
                </motion.span>
              ) : (
                <motion.span
                  key="rail-sun"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, rotate: 70, scale: 0.55 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, rotate: -70, scale: 0.55 }}
                  transition={reduced ? { duration: 0.1 } : fastSpring}
                  className="inline-flex items-center justify-center"
                >
                  <Sun className="size-[18px]" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </aside>

      {/* ── Mobile (< lg): Sleek Sticky Top Bar + Animated Slide-In Drawer ── */}
      <header
        style={{ viewTransitionName: 'm3-mobile-bar' }}
        className="sticky top-0 z-40 w-full px-3 py-2.5 lg:hidden"
      >
        <div className="relative">
          <div className="flex h-14 items-center justify-between gap-2 rounded-full border border-outline-variant/65 bg-surface-container-low/92 px-2.5 shadow-m3-2 backdrop-blur-xl">
            <a
              href="/"
              onClick={() => setActivePath('/')}
              className="group inline-flex items-center gap-2.5 rounded-full py-1 pr-2.5 pl-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span
                className="relative inline-flex size-9 items-center justify-center rounded-m3-md bg-primary font-display text-base font-extrabold text-on-primary shadow-m3-1 transition-transform group-hover:scale-105"
                aria-hidden="true"
              >
                L
                <span className="absolute right-1.5 bottom-1.5 size-1.5 rounded-full bg-tertiary-container" />
              </span>
              <span className="font-display text-base font-bold tracking-tight text-on-surface">
                Laolarou
              </span>
            </a>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleOpenSearch}
                aria-label="Open search modal"
                className="inline-flex size-10 items-center justify-center rounded-full border border-outline-variant/65 bg-primary-container/85 text-on-primary-container transition-colors hover:bg-primary-container cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Search className="size-4" />
              </button>

              <ThemeControls />

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation-drawer"
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className={cn(
                  'inline-flex size-10 items-center justify-center rounded-full border border-outline-variant/65 bg-surface-container text-on-surface-variant cursor-pointer',
                  'transition-colors duration-150 hover:bg-surface-container-high hover:text-on-surface',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  mobileOpen && 'bg-secondary-container text-on-secondary-container',
                )}
              >
                {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {mobileOpen && (
              <motion.nav
                id="mobile-navigation-drawer"
                aria-label="Mobile navigation"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
                transition={reduced ? { duration: 0.12 } : fastSpring}
                className="mt-2.5 overflow-hidden rounded-[24px] border border-outline-variant/70 bg-surface-container-high/96 p-3 shadow-m3-3 backdrop-blur-xl"
              >
                <div className="flex flex-col gap-1">
                  {siteConfig.nav.map((item) => {
                    const active = isNavItemActive(activePath, item.href);
                    const Icon = NAV_ICON_MAP[item.href] ?? Home;

                    return (
                      <a
                        key={item.href}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => {
                          setActivePath(normalizePath(item.href));
                          setMobileOpen(false);
                        }}
                        className={cn(
                          'flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-medium transition-colors',
                          active
                            ? 'bg-secondary-container font-semibold text-on-secondary-container'
                            : 'text-on-surface hover:bg-surface-container-highest/80',
                        )}
                      >
                        <span className="inline-flex items-center gap-3">
                          <Icon className="size-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        <span
                          className={cn(
                            'text-xs',
                            active ? 'text-on-secondary-container/80' : 'text-on-surface-variant',
                          )}
                        >
                          {item.labelZh}
                        </span>
                      </a>
                    );
                  })}
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-outline-variant/60 pt-2.5">
                  <button
                    type="button"
                    onClick={handleOpenSearch}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-primary-container/80 px-3 py-2.5 text-xs font-semibold text-on-primary-container transition-colors hover:bg-primary-container cursor-pointer"
                  >
                    <Search className="size-3.5" />
                    Search ⌘K
                  </button>

                  <button
                    type="button"
                    onClick={toggleMotionPaused}
                    aria-pressed={mounted ? motionPaused : undefined}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer',
                      mounted && motionPaused
                        ? 'bg-tertiary-container text-on-tertiary-container'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface',
                    )}
                  >
                    {mounted && motionPaused ? (
                      <>
                        <Play className="size-3.5" />
                        Resume Motion
                      </>
                    ) : (
                      <>
                        <Pause className="size-3.5" />
                        Pause Motion
                      </>
                    )}
                  </button>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </div>
      </header>
    </>
  );
}
