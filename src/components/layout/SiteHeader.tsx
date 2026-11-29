import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  BookOpen,
  Check,
  Home,
  Menu,
  Monitor,
  Moon,
  Palette,
  Search,
  Sparkles,
  Sun,
  Tags,
  User,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ThemeControls } from '@/components/theme/ThemeControls';
import { useFluentReducedMotion, useFluentTheme } from '@/components/theme/theme-state';
import {
  LOCALE_STORAGE_KEY,
  getLocaleFromPath,
  getMessages,
  localizePath,
  stripLocalePrefix,
  switchLocalePath,
  type Locale,
  type Messages,
} from '@/i18n';
import { cn } from '@/lib/utils';
import {
  FLUENT_PALETTES,
  getPaletteById,
  siteConfig,
  type ColorMode,
  type FluentPaletteId,
  type NavItem,
} from '@/theme/theme.config';

export interface SiteHeaderProps {
  currentPath: string;
  locale?: Locale;
}

const NAV_ICON_MAP: Record<string, LucideIcon> = {
  '/': Home,
  '/posts': BookOpen,
  '/archive': Archive,
  '/tags': Tags,
  '/about': User,
};

const COLOR_MODE_ICONS: readonly {
  value: ColorMode;
  Icon: LucideIcon;
}[] = [
  { value: 'system', Icon: Monitor },
  { value: 'light', Icon: Sun },
  { value: 'dark', Icon: Moon },
];

function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  return path.endsWith('/') ? path.slice(0, -1) : path;
}

function isNavItemActive(currentBasePath: string, href: string): boolean {
  const current = normalizePath(stripLocalePrefix(currentBasePath));
  const target = normalizePath(stripLocalePrefix(href));
  if (target === '/') {
    return current === '/';
  }
  return current === target || current.startsWith(`${target}/`);
}

function getLocalizedNavLabel(item: NavItem, locale: Locale, t: Messages): string {
  switch (item.href) {
    case '/':
      return t.nav.home;
    case '/posts':
      return t.nav.posts;
    case '/archive':
      return t.nav.archive;
    case '/tags':
      return t.nav.tags;
    case '/about':
      return t.nav.about;
    default:
      return locale === 'zh' ? item.labelZh : item.label;
  }
}

function formatLocalizedMode(mode: ColorMode, isDark: boolean, t: Messages): string {
  if (mode === 'system') {
    return `${t.controls.system} (${isDark ? t.controls.dark : t.controls.light})`;
  }
  return mode === 'dark' ? t.controls.dark : t.controls.light;
}

function navigateWithViewTransitions(url: string): void {
  void import('astro:transitions/client')
    .then(({ navigate }) => navigate(url))
    .catch(() => {
      window.location.assign(url);
    });
}

const NAV_ITEM_HEIGHT = 50;
const NAV_ITEM_GAP = 4;
const NAV_ITEM_STRIDE = NAV_ITEM_HEIGHT + NAV_ITEM_GAP;

export function SiteHeader({ currentPath, locale }: SiteHeaderProps) {
  const [activeLocale, setActiveLocale] = useState<Locale>(
    () => locale ?? getLocaleFromPath(currentPath),
  );
  const [activePath, setActivePath] = useState(() => normalizePath(stripLocalePrefix(currentPath)));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const [palettePos, setPalettePos] = useState<{ left: number; bottom: number }>({
    left: 90,
    bottom: 12,
  });
  const [mobileDrawerTop, setMobileDrawerTop] = useState(64);

  const desktopRailRef = useRef<HTMLElement>(null);
  const paletteMenuRef = useRef<HTMLDivElement>(null);
  const paletteTriggerRef = useRef<HTMLButtonElement>(null);
  const palettePopoverRef = useRef<HTMLDivElement>(null);
  const mobileHeaderRef = useRef<HTMLElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerRef = useRef<HTMLElement>(null);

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
  const reduced = useFluentReducedMotion();

  const t = getMessages(activeLocale);
  const activePalette = getPaletteById(palette);
  const activePaletteLabel = activeLocale === 'zh' ? activePalette.labelZh : activePalette.name;
  const modeStatusLabel = mounted ? formatLocalizedMode(mode, isDark, t) : t.controls.system;
  const modeSummaryLabel = `${t.controls.colorMode}: ${modeStatusLabel}`;
  const activeNavIndex = siteConfig.nav.findIndex((item) => isNavItemActive(activePath, item.href));
  const homeHref = localizePath('/', activeLocale);
  const portalTarget =
    portalContainer ?? (mounted && typeof document !== 'undefined' ? document.body : null);

  const updatePalettePos = useCallback(() => {
    const el = paletteMenuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const railRect = desktopRailRef.current?.getBoundingClientRect();
    setPalettePos({
      left: railRect ? Math.round(railRect.right + 12) : Math.max(90, Math.round(rect.right + 22)),
      bottom: Math.max(12, Math.round(window.innerHeight - rect.bottom - 8)),
    });
  }, []);

  const updateMobileDrawerPos = useCallback(() => {
    const el = mobileHeaderRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setMobileDrawerTop(Math.round(rect.bottom + 8));
  }, []);

  // Sync active route & locale immediately on astro:before-preparation so the vertical brand
  // indicator and localized labels update smoothly across Astro View Transitions.
  useEffect(() => {
    const handleBeforePreparation = (event: Event) => {
      const targetUrl = (event as Event & { to?: URL }).to;
      if (targetUrl?.pathname) {
        setActivePath(normalizePath(stripLocalePrefix(targetUrl.pathname)));
        setActiveLocale(getLocaleFromPath(targetUrl.pathname));
      }
      setMobileOpen(false);
      setPaletteOpen(false);
    };

    const syncLocation = () => {
      const { pathname } = window.location;
      setActivePath(normalizePath(stripLocalePrefix(pathname)));
      setActiveLocale(getLocaleFromPath(pathname));
      setPortalContainer(document.body);
      setMobileOpen(false);
      setPaletteOpen(false);
    };

    document.addEventListener('astro:before-preparation', handleBeforePreparation);
    document.addEventListener('astro:after-swap', syncLocation);
    document.addEventListener('astro:page-load', syncLocation);
    window.addEventListener('popstate', syncLocation);
    return () => {
      document.removeEventListener('astro:before-preparation', handleBeforePreparation);
      document.removeEventListener('astro:after-swap', syncLocation);
      document.removeEventListener('astro:page-load', syncLocation);
      window.removeEventListener('popstate', syncLocation);
    };
  }, []);

  // Close mobile drawer on outside click or Escape, and track sticky header position
  useEffect(() => {
    if (!mobileOpen) return undefined;

    updateMobileDrawerPos();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      const insideHeader = mobileHeaderRef.current?.contains(target) ?? false;
      const insideDrawer = mobileDrawerRef.current?.contains(target) ?? false;
      if (!insideHeader && !insideDrawer) {
        setMobileOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updateMobileDrawerPos);
    window.addEventListener('scroll', updateMobileDrawerPos, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updateMobileDrawerPos);
      window.removeEventListener('scroll', updateMobileDrawerPos);
    };
  }, [mobileOpen, updateMobileDrawerPos]);

  // Close desktop rail palette popover on outside click or Escape, and track position
  useEffect(() => {
    if (!paletteOpen) return undefined;

    updatePalettePos();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      const insideTrigger = paletteMenuRef.current?.contains(target) ?? false;
      const insidePopover = palettePopoverRef.current?.contains(target) ?? false;
      if (!insideTrigger && !insidePopover) {
        setPaletteOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPaletteOpen(false);
        paletteTriggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePalettePos);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePalettePos);
    };
  }, [paletteOpen, updatePalettePos]);

  const handleOpenSearch = () => {
    setMobileOpen(false);
    setPaletteOpen(false);
    window.dispatchEvent(new CustomEvent('open-search-modal'));
  };

  const handleTogglePalette = () => {
    if (!paletteOpen) {
      updatePalettePos();
    }
    setPaletteOpen((prev) => !prev);
  };

  const handleToggleMobile = () => {
    if (!mobileOpen) {
      updateMobileDrawerPos();
    }
    setMobileOpen((prev) => !prev);
  };

  const handleSelectPalette = (id: FluentPaletteId) => {
    setPalette(id);
    setPaletteOpen(false);
  };

  const handleSwitchLocale = () => {
    const nextLocale: Locale = activeLocale === 'en' ? 'zh' : 'en';
    setMobileOpen(false);
    setPaletteOpen(false);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
    } catch {
      // Ignore storage errors in restricted environments
    }
    const targetPath = switchLocalePath(window.location.pathname, nextLocale);
    const targetUrl = `${targetPath}${window.location.search}${window.location.hash}`;
    setActiveLocale(nextLocale);
    navigateWithViewTransitions(targetUrl);
  };

  const getModeOptionLabel = (value: ColorMode): string => {
    if (value === 'light') return t.controls.light;
    if (value === 'dark') return t.controls.dark;
    return t.controls.system;
  };

  return (
    <>
      {/* ── Desktop (lg+): Floating Fluent 2 Frosted Glass Navigation Dock ──── */}
      <aside
        ref={desktopRailRef}
        aria-label={t.nav.mainNavigation}
        style={{ viewTransitionName: 'fluent-nav-rail' }}
        className="fluent-acrylic-thick fixed top-3 bottom-3 left-2.5 z-40 hidden w-[68px] flex-col items-center justify-between rounded-2xl px-1.5 py-3 shadow-fluent-16 lg:flex"
      >
        {/* Top Cluster: Clean Brand Glass Emblem + Borderless Search Trigger */}
        <div className="flex flex-col items-center gap-2">
          <a
            href={homeHref}
            onClick={(event) => {
              setActivePath('/');
              if (event.detail > 0) {
                event.currentTarget.blur();
              }
            }}
            aria-label={`${t.site.title} — ${t.nav.home}`}
            title={t.site.title}
            className="fluent-focus-ring inline-flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-fluent-brand-bg to-fluent-brand-bg-hover font-display text-[17px] font-bold tracking-tight text-fluent-fg-on-brand ring-1 ring-inset ring-white/20 shadow-fluent-4 transition-[filter,transform,box-shadow] duration-150 ease-fluent-easy-ease hover:brightness-110 hover:shadow-fluent-8 active:scale-[0.97]"
          >
            L
          </a>

          <button
            type="button"
            onClick={handleOpenSearch}
            title={t.nav.searchShortcut}
            aria-label={t.nav.searchShortcut}
            className="fluent-focus-ring inline-flex size-10 cursor-pointer items-center justify-center rounded-xl bg-transparent text-fluent-fg-2 transition-colors duration-150 ease-fluent-easy-ease hover:bg-fluent-fg-1/[0.07] hover:text-fluent-fg-1 active:bg-fluent-fg-1/[0.11] dark:hover:bg-white/[0.08] dark:active:bg-white/[0.12]"
          >
            <Search className="size-[18px]" strokeWidth={1.85} />
          </button>

          <span
            aria-hidden="true"
            className="mt-0.5 h-px w-6 rounded-full bg-fluent-fg-1/[0.08] dark:bg-white/[0.09]"
          />
        </div>

        {/* Middle Cluster: Borderless Quiet Ghost Nav Destinations */}
        <nav
          aria-label={t.nav.mainNavigation}
          className="relative my-2 flex w-full flex-col items-center gap-[4px]"
        >
          {/* Clean, Slim 3px x 16px Fluent Vertical Brand Accent Pill */}
          <span
            aria-hidden="true"
            style={{
              transform: `translate3d(0, ${Math.max(activeNavIndex, 0) * NAV_ITEM_STRIDE}px, 0)`,
              opacity: activeNavIndex >= 0 ? 1 : 0,
            }}
            className={cn(
              'pointer-events-none absolute top-[17px] left-[2px] z-20 h-4 w-[3px] rounded-full bg-fluent-compound-brand will-change-transform',
              !reduced && 'transition-[transform,opacity] duration-200 ease-fluent-easy-ease-max',
            )}
          />

          {siteConfig.nav.map((item, index) => {
            const active = index === activeNavIndex;
            const Icon = NAV_ICON_MAP[item.href] ?? Home;
            const label = getLocalizedNavLabel(item, activeLocale, t);
            const localizedHref = localizePath(item.href, activeLocale);

            return (
              <a
                key={item.href}
                href={localizedHref}
                onClick={(event) => {
                  setActivePath(normalizePath(item.href));
                  if (event.detail > 0) {
                    event.currentTarget.blur();
                  }
                }}
                aria-current={active ? 'page' : undefined}
                title={label}
                className={cn(
                  'fluent-focus-ring group relative z-10 flex h-[50px] w-full flex-col items-center justify-center gap-1 rounded-xl text-center transition-colors duration-150 ease-fluent-easy-ease',
                  active
                    ? 'bg-fluent-fg-1/[0.07] text-fluent-fg-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.22)] dark:bg-white/[0.085] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]'
                    : 'bg-transparent text-fluent-fg-3 hover:bg-fluent-fg-1/[0.055] hover:text-fluent-fg-1 active:bg-fluent-fg-1/[0.1] dark:hover:bg-white/[0.06] dark:active:bg-white/[0.1]',
                )}
              >
                <Icon
                  className={cn(
                    'size-[18px] transition-colors duration-150 ease-fluent-easy-ease',
                    active
                      ? 'text-fluent-brand-fg-1'
                      : 'text-fluent-fg-3 group-hover:text-fluent-fg-1',
                  )}
                  strokeWidth={active ? 2.1 : 1.7}
                />
                <span
                  className={cn(
                    'font-display text-[10.5px] leading-none tracking-[0.01em] transition-colors duration-150 ease-fluent-easy-ease',
                    active
                      ? 'font-semibold text-fluent-fg-1'
                      : 'font-medium text-fluent-fg-3 group-hover:text-fluent-fg-1',
                  )}
                >
                  {label}
                </span>
              </a>
            );
          })}
        </nav>

        {/* Bottom Cohesive Utility Capsule: Language, Palette, Effects/Blur, Color Mode */}
        <div className="flex flex-col items-center gap-1 rounded-2xl bg-fluent-fg-1/[0.045] p-1 ring-1 ring-inset ring-fluent-fg-1/[0.06] dark:bg-white/[0.04] dark:ring-white/[0.07]">
          {/* 1. Language Switcher (EN <-> 中文) */}
          <button
            type="button"
            onClick={handleSwitchLocale}
            data-locale-switcher="desktop"
            aria-label={t.controls.languageSwitchAria}
            title={t.controls.languageSwitchTitle}
            className="fluent-focus-ring relative inline-flex size-9 cursor-pointer items-center justify-center rounded-xl bg-transparent font-display text-xs font-semibold tracking-tight text-fluent-fg-2 transition-colors duration-150 ease-fluent-easy-ease hover:bg-fluent-fg-1/[0.07] hover:text-fluent-fg-1 active:bg-fluent-fg-1/[0.11] dark:hover:bg-white/[0.08] dark:active:bg-white/[0.12]"
          >
            <span className="leading-none">{t.controls.languageSwitchBadge}</span>
          </button>

          {/* 2. Palette & Appearance Switcher (Popover portaled to document.body) */}
          <div ref={paletteMenuRef} className="relative">
            <button
              ref={paletteTriggerRef}
              type="button"
              onClick={handleTogglePalette}
              aria-haspopup="menu"
              aria-expanded={paletteOpen}
              aria-label={`${t.controls.appearance}: ${activePaletteLabel}, ${modeStatusLabel}`}
              title={`${t.controls.accentPalette}: ${activePaletteLabel}`}
              className={cn(
                'fluent-focus-ring relative inline-flex size-9 cursor-pointer items-center justify-center rounded-xl',
                'transition-colors duration-150 ease-fluent-easy-ease',
                paletteOpen
                  ? 'bg-fluent-brand-bg-2/75 text-fluent-brand-fg-2'
                  : 'bg-transparent text-fluent-fg-2 hover:bg-fluent-fg-1/[0.07] hover:text-fluent-fg-1 active:bg-fluent-fg-1/[0.11] dark:hover:bg-white/[0.08] dark:active:bg-white/[0.12]',
              )}
            >
              <Palette className="size-[17px]" strokeWidth={1.8} />
              <span
                aria-hidden="true"
                className="absolute right-1.5 bottom-1.5 size-[7px] rounded-full ring-1 ring-black/15 dark:ring-white/25"
                style={{ backgroundColor: activePalette.seedHex }}
              />
            </button>
          </div>

          {/* 3. Visual Effects, Motion & Blur Toggle */}
          <button
            type="button"
            onClick={toggleMotionPaused}
            aria-pressed={mounted ? motionPaused : undefined}
            aria-label={motionPaused ? t.controls.effectsOffTitle : t.controls.effectsOnTitle}
            title={motionPaused ? t.controls.effectsOffTitle : t.controls.effectsOnTitle}
            className={cn(
              'fluent-focus-ring relative inline-flex size-9 cursor-pointer items-center justify-center overflow-hidden rounded-xl',
              'transition-colors duration-150 ease-fluent-easy-ease',
              mounted && motionPaused
                ? 'bg-fluent-important-bg/65 text-fluent-important-fg hover:bg-fluent-important-bg/85'
                : 'bg-transparent text-fluent-fg-2 hover:bg-fluent-fg-1/[0.07] hover:text-fluent-fg-1 active:bg-fluent-fg-1/[0.11] dark:hover:bg-white/[0.08] dark:active:bg-white/[0.12]',
            )}
          >
            {mounted && motionPaused ? (
              <span className="relative inline-flex items-center justify-center">
                <Sparkles className="size-[16px] opacity-65" strokeWidth={1.8} />
                <span
                  aria-hidden="true"
                  className="absolute h-[1.5px] w-4 -rotate-45 rounded-full bg-current"
                />
              </span>
            ) : (
              <span className="inline-flex items-center justify-center">
                <Sparkles className="size-[16px]" strokeWidth={1.8} />
              </span>
            )}
          </button>

          {/* 4. Color Mode Cycle Toggle: System (Monitor) -> Light (Sun) -> Dark (Moon) */}
          <button
            type="button"
            onClick={cycleColorMode}
            aria-label={modeSummaryLabel}
            title={modeSummaryLabel}
            className="fluent-focus-ring relative inline-flex size-9 cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-transparent text-fluent-brand-fg-1 transition-colors duration-150 ease-fluent-easy-ease hover:bg-fluent-fg-1/[0.07] active:bg-fluent-fg-1/[0.11] dark:hover:bg-white/[0.08] dark:active:bg-white/[0.12]"
          >
            {!mounted || mode === 'system' ? (
              <span className="inline-flex items-center justify-center">
                <Monitor className="size-[17px]" />
              </span>
            ) : mode === 'dark' ? (
              <span className="inline-flex items-center justify-center">
                <Moon className="size-[17px]" />
              </span>
            ) : (
              <span className="inline-flex items-center justify-center">
                <Sun className="size-[17px]" />
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* ── Desktop Rail Acrylic Palette Popover (Portaled outside Backdrop Root) ── */}
      {portalTarget
        ? createPortal(
            paletteOpen ? (
              <div
                ref={palettePopoverRef}
                role="menu"
                aria-label={`${t.controls.appearance} · ${t.controls.accentPalette}`}
                style={{ left: palettePos.left, bottom: palettePos.bottom }}
                className={cn(
                  'fluent-acrylic-thick fixed z-50 hidden w-80 origin-bottom-left overflow-hidden rounded-2xl p-3 text-fluent-fg-1 shadow-fluent-16 lg:block',
                  !reduced &&
                    'fluent-animate-popover animate-[fluent-popover-in_150ms_var(--fluent-curve-decelerate-max)_both]',
                )}
              >
                {/* 3-Way Color Mode Segmented Control */}
                <div className="mb-3 space-y-2 border-b border-fluent-stroke-2/60 pb-3">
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
                              'fluent-focus-ring inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors duration-150 ease-fluent-easy-ease',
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
                    const primaryName = activeLocale === 'zh' ? item.labelZh : item.name;
                    const secondaryMeta =
                      activeLocale === 'zh' ? `${item.name} · ${item.seedHex}` : item.seedHex;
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
                                key={`${item.id}-rail-dot-${idx}`}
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

      {/* ── Mobile (< lg): Fluent 2 Acrylic Sticky Top Bar ─────────────────── */}
      <header
        ref={mobileHeaderRef}
        style={{ viewTransitionName: 'fluent-mobile-bar' }}
        className="fluent-acrylic sticky top-0 z-40 flex h-14 w-full items-center justify-between gap-2 border-x-0 border-t-0 px-3 shadow-fluent-4 sm:px-4 lg:hidden"
      >
        <a
          href={homeHref}
          onClick={() => setActivePath('/')}
          className="fluent-focus-ring group inline-flex min-w-0 items-center gap-2.5 rounded-fluent-md py-1 pr-2 pl-0.5"
        >
          <span
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-fluent-brand-bg to-fluent-brand-bg-hover font-display text-sm font-bold text-fluent-fg-on-brand ring-1 ring-inset ring-white/20 shadow-fluent-2 transition-[filter] duration-150 ease-fluent-easy-ease group-hover:brightness-110"
            aria-hidden="true"
          >
            L
          </span>
          <span className="truncate font-display text-base font-semibold tracking-tight text-fluent-fg-1">
            {activeLocale === 'zh' ? t.site.title : 'Laolarou'}
          </span>
        </a>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleSwitchLocale}
            data-locale-switcher="mobile"
            aria-label={t.controls.languageSwitchAria}
            title={t.controls.languageSwitchTitle}
            className="fluent-focus-ring inline-flex size-9 cursor-pointer items-center justify-center rounded-lg bg-fluent-fg-1/[0.05] font-display text-xs font-semibold text-fluent-fg-2 transition-colors duration-150 ease-fluent-easy-ease hover:bg-fluent-fg-1/[0.09] hover:text-fluent-fg-1 active:bg-fluent-fg-1/[0.13] dark:bg-white/[0.06] dark:hover:bg-white/[0.11]"
          >
            {t.controls.languageSwitchBadge}
          </button>

          <button
            type="button"
            onClick={handleOpenSearch}
            aria-label={t.nav.searchShortcut}
            className="fluent-focus-ring inline-flex size-9 cursor-pointer items-center justify-center rounded-lg bg-fluent-fg-1/[0.05] text-fluent-brand-fg-1 transition-colors duration-150 ease-fluent-easy-ease hover:bg-fluent-fg-1/[0.09] active:bg-fluent-fg-1/[0.13] dark:bg-white/[0.06] dark:hover:bg-white/[0.11]"
          >
            <Search className="size-4" />
          </button>

          <ThemeControls locale={activeLocale} />

          <button
            ref={mobileMenuButtonRef}
            type="button"
            onClick={handleToggleMobile}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            className={cn(
              'fluent-focus-ring inline-flex size-9 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 ease-fluent-easy-ease',
              mobileOpen
                ? 'bg-fluent-brand-bg-2/80 text-fluent-brand-fg-2'
                : 'bg-fluent-fg-1/[0.05] text-fluent-fg-2 hover:bg-fluent-fg-1/[0.09] hover:text-fluent-fg-1 dark:bg-white/[0.06] dark:hover:bg-white/[0.11]',
            )}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </header>

      {/* ── Mobile Acrylic Slide-Down Drawer (Portaled outside Backdrop Root) ── */}
      {portalTarget
        ? createPortal(
            mobileOpen ? (
              <nav
                ref={mobileDrawerRef}
                id="mobile-navigation-drawer"
                aria-label={t.nav.mainNavigation}
                style={{ top: mobileDrawerTop }}
                className={cn(
                  'fluent-acrylic-thick fixed inset-x-3 z-50 overflow-hidden rounded-fluent-xl p-2.5 text-fluent-fg-1 shadow-fluent-16 lg:hidden',
                  !reduced &&
                    'fluent-animate-popover animate-[fluent-popover-in_150ms_var(--fluent-curve-decelerate-max)_both]',
                )}
              >
                <div className="flex flex-col gap-0.5">
                  {siteConfig.nav.map((item) => {
                    const active = isNavItemActive(activePath, item.href);
                    const Icon = NAV_ICON_MAP[item.href] ?? Home;
                    const label = getLocalizedNavLabel(item, activeLocale, t);
                    const localizedHref = localizePath(item.href, activeLocale);

                    return (
                      <a
                        key={item.href}
                        href={localizedHref}
                        data-fluent-reveal=""
                        aria-current={active ? 'page' : undefined}
                        onClick={() => {
                          setActivePath(normalizePath(item.href));
                          setMobileOpen(false);
                        }}
                        className={cn(
                          'fluent-focus-ring fluent-reveal relative flex items-center justify-between rounded-fluent-md border px-3.5 py-2.5 text-sm transition-colors duration-150 ease-fluent-easy-ease',
                          active
                            ? 'border-fluent-brand-stroke-2/60 bg-fluent-brand-bg-2/55 font-semibold text-fluent-fg-1 shadow-fluent-2'
                            : 'border-transparent font-medium text-fluent-fg-2 hover:bg-fluent-subtle-hover/65 hover:text-fluent-fg-1 active:bg-fluent-subtle-pressed/75',
                        )}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-fluent-compound-brand"
                          />
                        )}
                        <span className="inline-flex items-center gap-3">
                          <Icon
                            className={cn(
                              'size-4 shrink-0',
                              active ? 'text-fluent-brand-fg-1' : 'text-fluent-fg-3',
                            )}
                          />
                          <span>{label}</span>
                        </span>
                      </a>
                    );
                  })}
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-fluent-stroke-2/80 pt-2.5">
                  <button
                    type="button"
                    onClick={handleOpenSearch}
                    data-fluent-reveal=""
                    className="fluent-focus-ring fluent-acrylic-accent fluent-reveal flex cursor-pointer items-center justify-center gap-2 rounded-fluent-md px-3 py-2 text-xs font-semibold text-fluent-brand-fg-2 transition-colors duration-150 ease-fluent-easy-ease hover:border-fluent-brand-stroke-1"
                  >
                    <Search className="size-3.5" />
                    {t.nav.search} ⌘K
                  </button>

                  <button
                    type="button"
                    onClick={toggleMotionPaused}
                    aria-pressed={mounted ? motionPaused : undefined}
                    aria-label={
                      motionPaused ? t.controls.effectsOffTitle : t.controls.effectsOnTitle
                    }
                    className={cn(
                      'fluent-focus-ring flex cursor-pointer items-center justify-center gap-2 rounded-fluent-md px-3 py-2 text-xs font-semibold transition-colors duration-150 ease-fluent-easy-ease',
                      mounted && motionPaused
                        ? 'bg-fluent-important-bg/80 text-fluent-important-fg'
                        : 'bg-fluent-fg-1/[0.06] text-fluent-fg-2 hover:bg-fluent-fg-1/[0.1] hover:text-fluent-fg-1 dark:bg-white/[0.07] dark:hover:bg-white/[0.12]',
                    )}
                  >
                    {mounted && motionPaused ? (
                      <>
                        <Sparkles className="size-3.5 opacity-70" />
                        {t.controls.effectsOff}
                      </>
                    ) : (
                      <>
                        <Sparkles className="size-3.5" />
                        {t.controls.effectsOn}
                      </>
                    )}
                  </button>
                </div>
              </nav>
            ) : null,
            portalTarget,
          )
        : null}
    </>
  );
}
