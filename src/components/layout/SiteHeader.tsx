import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Menu, Search, X } from 'lucide-react';
import { ThemeControls } from '@/components/theme/ThemeControls';
import { useFluentTheme } from '@/components/theme/theme-state';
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
import { siteConfig, type NavItem } from '@/theme/theme.config';

export interface SiteHeaderProps {
  currentPath: string;
  locale?: Locale;
}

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

export function SiteHeader({ currentPath, locale }: SiteHeaderProps) {
  const [activeLocale, setActiveLocale] = useState<Locale>(
    () => locale ?? getLocaleFromPath(currentPath),
  );
  const [activePath, setActivePath] = useState(() => normalizePath(stripLocalePrefix(currentPath)));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const [mobileDrawerTop, setMobileDrawerTop] = useState(65);

  const headerRef = useRef<HTMLElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerRef = useRef<HTMLElement>(null);

  const { mounted } = useFluentTheme();

  const t = getMessages(activeLocale);
  const activeNavIndex = siteConfig.nav.findIndex((item) => isNavItemActive(activePath, item.href));
  const homeHref = localizePath('/', activeLocale);
  const portalTarget =
    portalContainer ?? (mounted && typeof document !== 'undefined' ? document.body : null);

  const updateMobileDrawerPos = useCallback(() => {
    const el = headerRef.current;
    if (!el) return;
    const nextTop = Math.round(el.getBoundingClientRect().bottom);
    setMobileDrawerTop((prev) => (prev === nextTop ? prev : nextTop));
  }, []);

  useEffect(() => {
    const handleBeforePreparation = (event: Event) => {
      const targetUrl = (event as Event & { to?: URL }).to;
      if (targetUrl?.pathname) {
        setActivePath(normalizePath(stripLocalePrefix(targetUrl.pathname)));
        setActiveLocale(getLocaleFromPath(targetUrl.pathname));
      }
      setMobileOpen(false);
    };

    const syncLocation = () => {
      const { pathname } = window.location;
      setActivePath(normalizePath(stripLocalePrefix(pathname)));
      setActiveLocale(getLocaleFromPath(pathname));
      setPortalContainer(document.body);
      setMobileOpen(false);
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

  useEffect(() => {
    if (!mobileOpen) return undefined;

    updateMobileDrawerPos();
    let resizeRaf = 0;

    const handleResize = () => {
      if (resizeRaf !== 0) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        updateMobileDrawerPos();
      });
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      const insideHeader = headerRef.current?.contains(target) ?? false;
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
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      if (resizeRaf !== 0) {
        window.cancelAnimationFrame(resizeRaf);
      }
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileOpen, updateMobileDrawerPos]);

  const handleOpenSearch = () => {
    setMobileOpen(false);
    window.dispatchEvent(new CustomEvent('open-search-modal'));
  };

  const handleToggleMobile = () => {
    if (!mobileOpen) {
      updateMobileDrawerPos();
    }
    setMobileOpen((prev) => !prev);
  };

  const handleSwitchLocale = () => {
    const nextLocale: Locale = activeLocale === 'en' ? 'zh' : 'en';
    setMobileOpen(false);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
    } catch {
      // Ignore storage errors in restricted environments
    }
    const targetPath = switchLocalePath(window.location.pathname, nextLocale);
    const targetUrl = `${targetPath}${window.location.search}${window.location.hash}`;
    setActiveLocale(nextLocale);
    void import('astro:transitions/client')
      .then(({ navigate }) => navigate(targetUrl))
      .catch(() => {
        window.location.assign(targetUrl);
      });
  };

  return (
    <>
      <header
        ref={headerRef}
        style={{ viewTransitionName: 'lab-header' }}
        className="sticky top-0 z-40 w-full border-b border-lab-rule bg-lab-canvas"
      >
        <div className="mx-auto flex min-h-16 max-w-[1160px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          {/* Left: Press Editorial Masthead Wordmark + Nav */}
          <div className="flex min-w-0 items-center gap-6 lg:gap-8">
            <a
              href={homeHref}
              onClick={() => setActivePath('/')}
              className="lab-focus-ring inline-flex shrink-0 items-center py-1 transition-opacity duration-150 hover:opacity-80"
            >
              <span
                className={cn(
                  'font-serif text-[1.0625rem] font-medium text-lab-ink',
                  activeLocale === 'zh' ? 'tracking-[0.02em]' : 'tracking-[0.12em]',
                )}
              >
                {activeLocale === 'zh' ? t.site.title : 'LAOLAROU'}
              </span>
            </a>

            <span aria-hidden="true" className="hidden h-4 w-px shrink-0 bg-lab-rule md:block" />

            <nav aria-label={t.nav.mainNavigation} className="hidden items-center gap-7 md:flex">
              {siteConfig.nav.map((item, index) => {
                const active = index === activeNavIndex;
                const label = getLocalizedNavLabel(item, activeLocale, t);
                const localizedHref = localizePath(item.href, activeLocale);

                return (
                  <a
                    key={item.href}
                    href={localizedHref}
                    onClick={() => setActivePath(normalizePath(item.href))}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'lab-focus-ring relative inline-flex min-h-16 items-center text-[0.875rem] transition-colors duration-150',
                      active
                        ? 'font-medium text-lab-ink after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-lab-accent'
                        : 'font-normal text-lab-ink-3 hover:text-lab-ink',
                    )}
                  >
                    {label}
                  </a>
                );
              })}
            </nav>
          </div>

          {/* Right: Quiet Utilities */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleOpenSearch}
              title={t.nav.searchShortcut}
              aria-label={t.nav.searchShortcut}
              className="lab-focus-ring inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-transparent px-2.5 text-xs font-medium text-lab-ink-2 transition-colors duration-150 hover:border-lab-rule hover:bg-lab-surface hover:text-lab-ink sm:border-lab-rule sm:bg-lab-surface/65 sm:px-3 sm:hover:border-lab-rule-control sm:hover:bg-lab-surface"
            >
              <Search
                className="size-3.5 shrink-0 text-lab-ink-3"
                strokeWidth={1.85}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{t.nav.search}</span>
              <kbd className="hidden rounded border border-lab-rule bg-lab-canvas px-1.5 py-0.5 font-mono text-[10px] leading-none text-lab-ink-3 sm:inline-block">
                ⌘K
              </kbd>
            </button>

            <span aria-hidden="true" className="hidden h-4 w-px bg-lab-rule sm:block" />

            <button
              type="button"
              onClick={handleSwitchLocale}
              data-locale-switcher="desktop"
              aria-label={t.controls.languageSwitchAria}
              title={t.controls.languageSwitchTitle}
              className="lab-focus-ring inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg px-2 font-mono text-xs font-medium text-lab-ink-2 transition-colors duration-150 hover:bg-lab-surface hover:text-lab-ink"
            >
              {t.controls.languageSwitchBadge}
            </button>

            <ThemeControls locale={activeLocale} />

            <button
              ref={mobileMenuButtonRef}
              type="button"
              onClick={handleToggleMobile}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="lab-focus-ring inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg text-lab-ink transition-colors duration-150 hover:bg-lab-surface md:hidden"
            >
              {mobileOpen ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Menu className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Warm Ivory Slide-Down Drawer */}
      {portalTarget
        ? createPortal(
            mobileOpen ? (
              <>
                <div
                  aria-hidden="true"
                  style={{ top: mobileDrawerTop }}
                  onClick={() => setMobileOpen(false)}
                  className="fluent-animate-fade fixed inset-x-0 bottom-0 z-30 bg-black/25 md:hidden"
                />
                <nav
                  ref={mobileDrawerRef}
                  id="mobile-navigation-drawer"
                  aria-label={t.nav.mainNavigation}
                  style={{ top: mobileDrawerTop }}
                  className="fluent-animate-panel fixed inset-x-0 z-40 border-b border-lab-rule bg-lab-canvas shadow-fluent-16 [contain:layout_style_paint] md:hidden"
                >
                  <div className="divide-y divide-lab-rule px-5 py-1">
                    {siteConfig.nav.map((item) => {
                      const active = isNavItemActive(activePath, item.href);
                      const label = getLocalizedNavLabel(item, activeLocale, t);
                      const localizedHref = localizePath(item.href, activeLocale);

                      return (
                        <a
                          key={item.href}
                          href={localizedHref}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => {
                            setActivePath(normalizePath(item.href));
                            setMobileOpen(false);
                          }}
                          className={cn(
                            'lab-focus-ring relative flex min-h-12 items-center justify-between py-3 text-[0.9375rem] transition-colors duration-150',
                            active
                              ? 'pl-3 font-medium text-lab-ink before:absolute before:top-3 before:bottom-3 before:left-0 before:w-[2px] before:bg-lab-accent'
                              : 'font-normal text-lab-ink-2 hover:text-lab-ink',
                          )}
                        >
                          <span className={active ? 'font-serif' : undefined}>{label}</span>
                          {active ? (
                            <span
                              aria-hidden="true"
                              className="font-mono text-[10px] tracking-wider text-lab-accent-ink uppercase"
                            >
                              ●
                            </span>
                          ) : null}
                        </a>
                      );
                    })}
                  </div>
                </nav>
              </>
            ) : null,
            portalTarget,
          )
        : null}
    </>
  );
}
