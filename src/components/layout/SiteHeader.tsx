import { useEffect, useState } from 'react';
import { Globe, Menu, Search } from 'lucide-react';
import { BrandMark } from '@/components/layout/BrandMark';
import { ThemeControls } from '@/components/theme/ThemeControls';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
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
  const [isScrolled, setIsScrolled] = useState(false);

  const t = getMessages(activeLocale);
  const activeNavIndex = siteConfig.nav.findIndex((item) => isNavItemActive(activePath, item.href));
  const homeHref = localizePath('/', activeLocale);

  useEffect(() => {
    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      const next = window.scrollY > 24;
      setIsScrolled((prev) => (prev === next ? prev : next));
    };

    const handleScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(syncScroll);
    };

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
      setMobileOpen(false);
      syncScroll();
    };

    syncScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('astro:before-preparation', handleBeforePreparation);
    document.addEventListener('astro:after-swap', syncLocation);
    document.addEventListener('astro:page-load', syncLocation);
    window.addEventListener('popstate', syncLocation);
    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('astro:before-preparation', handleBeforePreparation);
      document.removeEventListener('astro:after-swap', syncLocation);
      document.removeEventListener('astro:page-load', syncLocation);
      window.removeEventListener('popstate', syncLocation);
    };
  }, []);

  const handleOpenSearch = () => {
    setMobileOpen(false);
    window.dispatchEvent(new CustomEvent('open-search-modal'));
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
    <header className="pointer-events-none fixed inset-x-0 top-3.5 z-40 pt-[env(safe-area-inset-top)] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] sm:top-4 sm:pr-[max(1.5rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))]">
      <div
        style={{
          viewTransitionName: 'lab-header',
          backdropFilter: 'blur(24px) saturate(165%)',
          WebkitBackdropFilter: 'blur(24px) saturate(165%)',
          boxShadow: isScrolled
            ? 'inset 0 1px 0 var(--lab-glass-specular), var(--lab-shadow-header-scrolled)'
            : 'inset 0 1px 0 var(--lab-glass-specular), var(--lab-shadow-header)',
        }}
        className={cn(
          'pointer-events-auto mx-auto flex h-[56px] max-w-[1178px] items-center justify-between gap-2 rounded-2xl border bg-[var(--lab-nav-bg)] px-3 backdrop-blur-xl backdrop-saturate-150 transition-[border-color,box-shadow,background-color] duration-200 sm:gap-3 sm:px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]',
          isScrolled ? 'border-[var(--lab-rule-strong)]' : 'border-[var(--lab-rule)]',
        )}
      >
        {/* Left: Brand Monogram & Clean Minimal Wordmark */}
        <div className="flex h-full min-w-0 items-center lg:justify-self-start">
          <a
            href={homeHref}
            onClick={() => setActivePath('/')}
            className="lab-focus-ring -ml-1.5 inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-2 transition-opacity duration-200 hover:opacity-78 sm:gap-2.5"
          >
            <BrandMark className="size-[19px] shrink-0 sm:size-[21px]" />
            <span
              style={
                activeLocale === 'zh'
                  ? { fontFamily: "'Noto Serif SC', 'Newsreader', Georgia, serif" }
                  : undefined
              }
              className={cn(
                'inline-block font-serif leading-none font-normal text-[var(--lab-ink)]',
                activeLocale === 'zh'
                  ? 'text-[0.975rem] tracking-[0.01em] [text-box-edge:text] [text-box-trim:trim-both] sm:text-[1.0625rem]'
                  : 'text-box-trim text-[0.925rem] tracking-[0.04em] sm:text-[1.0625rem] sm:tracking-[0.08em]',
              )}
            >
              {activeLocale === 'zh' ? t.site.title : 'LAOLAROU'}
            </span>
          </a>
        </div>

        {/* Center: Sentence-Case Navigation */}
        <nav
          aria-label={t.nav.mainNavigation}
          className="hidden h-full items-center gap-1 md:flex lg:justify-self-center"
        >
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
                style={
                  activeLocale === 'zh'
                    ? { fontFamily: "'Noto Sans SC', 'Inter', system-ui, sans-serif" }
                    : undefined
                }
                className={cn(
                  'lab-focus-ring inline-flex h-8 items-center justify-center rounded-full px-3.5 font-sans text-[14px] leading-none transition-colors duration-200',
                  active
                    ? 'bg-[var(--lab-sand)]/90 font-medium text-[var(--lab-ink)] ring-1 ring-inset ring-[var(--lab-rule-strong)]/60'
                    : 'font-normal text-[var(--lab-ink-muted)] hover:bg-[var(--lab-surface-alt)] hover:text-[var(--lab-ink)]',
                )}
              >
                <span
                  className={cn(
                    'leading-none',
                    activeLocale === 'zh' && '[text-box-edge:text] [text-box-trim:trim-both]',
                  )}
                >
                  {label}
                </span>
              </a>
            );
          })}
        </nav>

        {/* Right: Pill Utilities & Mobile Drawer */}
        <TooltipProvider>
          <div className="flex h-full shrink-0 items-center gap-1 sm:gap-2 lg:justify-self-end">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleOpenSearch}
                  aria-label={t.nav.searchShortcut}
                  className="lab-focus-ring inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--lab-rule-strong)] bg-[var(--lab-surface)]/80 px-2.5 text-[13px] leading-none font-normal text-[var(--lab-ink-muted)] transition-colors duration-200 hover:border-[var(--lab-pill-border)] hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)] sm:px-3"
                >
                  <Search className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span
                    style={
                      activeLocale === 'zh'
                        ? { fontFamily: "'Noto Sans SC', 'Inter', system-ui, sans-serif" }
                        : undefined
                    }
                    className={cn(
                      'hidden font-sans leading-none sm:inline',
                      activeLocale === 'zh' && '[text-box-edge:text] [text-box-trim:trim-both]',
                    )}
                  >
                    {t.nav.search}
                  </span>
                  <kbd className="text-box-trim hidden items-center rounded-full bg-[var(--lab-surface-alt)] px-1.5 py-0.5 font-mono text-[10px] leading-none text-[var(--lab-ink-muted)] sm:inline-flex">
                    ⌘K
                  </kbd>
                </button>
              </TooltipTrigger>
              <TooltipContent className="rounded-full border-[var(--lab-rule)] bg-[var(--lab-pill-bg)] px-3 py-1 text-[12px] font-normal text-[var(--lab-pill-fg)]">
                {t.nav.searchShortcut}
              </TooltipContent>
            </Tooltip>

            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-[var(--lab-rule-strong)]/70 sm:inline-block"
            />

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleSwitchLocale}
                  data-locale-switcher="desktop"
                  aria-label={t.controls.languageSwitchAria}
                  className="lab-focus-ring inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--lab-rule-strong)] bg-[var(--lab-surface)]/70 px-2.5 font-sans text-[12px] leading-none font-medium text-[var(--lab-ink-secondary)] transition-colors duration-200 hover:border-[var(--lab-pill-border)] hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)]"
                >
                  <span
                    style={
                      activeLocale === 'en'
                        ? { fontFamily: "'Noto Sans SC', 'Inter', system-ui, sans-serif" }
                        : undefined
                    }
                    className={cn(
                      'leading-none',
                      activeLocale === 'en'
                        ? '[text-box-edge:text] [text-box-trim:trim-both]'
                        : 'text-box-trim',
                    )}
                  >
                    {t.controls.languageSwitchBadge}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent className="rounded-full border-[var(--lab-rule)] bg-[var(--lab-pill-bg)] px-3 py-1 text-[12px] font-normal text-[var(--lab-pill-fg)]">
                {t.controls.languageSwitchTitle}
              </TooltipContent>
            </Tooltip>

            <ThemeControls locale={activeLocale} />

            {/* Mobile Floating Rounded-12px Drawer */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
                  className="lab-focus-ring inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[var(--lab-rule-strong)] bg-transparent text-[var(--lab-ink)] transition-colors duration-200 hover:border-[var(--lab-pill-border)] hover:bg-[var(--lab-sand)] md:hidden"
                >
                  <Menu className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </SheetTrigger>

              <SheetContent
                side="right"
                closeLabel={t.nav.closeMenu}
                style={{
                  backdropFilter: 'blur(20px) saturate(150%)',
                  WebkitBackdropFilter: 'blur(20px) saturate(150%)',
                }}
                className="inset-y-3.5 right-3.5 left-auto h-auto w-[min(20rem,calc(100vw-1.75rem))] max-w-none rounded-[12px] border border-[var(--lab-rule-strong)] bg-[var(--lab-nav-bg)] p-0 text-[var(--lab-ink)] shadow-fluent-28 backdrop-blur-xl backdrop-saturate-150"
              >
                <SheetHeader className="border-b border-[var(--lab-rule)] px-5 py-4 pr-12">
                  <SheetTitle
                    className={cn(
                      'inline-flex items-center gap-2.5 font-serif text-[1.0625rem] font-normal text-[var(--lab-ink)]',
                      activeLocale === 'zh' ? 'tracking-[0.01em]' : 'tracking-[0.08em]',
                    )}
                  >
                    <BrandMark className="size-[19px] shrink-0 sm:size-[21px]" />
                    <span>{activeLocale === 'zh' ? t.site.title : 'LAOLAROU'}</span>
                  </SheetTitle>
                  <SheetDescription className="sr-only">
                    {t.nav.mobileMenuDescription}
                  </SheetDescription>
                </SheetHeader>

                <nav aria-label={t.nav.mainNavigation} className="flex-1 overflow-y-auto px-3 py-3">
                  <ul className="space-y-1">
                    {siteConfig.nav.map((item) => {
                      const active = isNavItemActive(activePath, item.href);
                      const label = getLocalizedNavLabel(item, activeLocale, t);
                      const localizedHref = localizePath(item.href, activeLocale);

                      return (
                        <li key={item.href}>
                          <a
                            href={localizedHref}
                            aria-current={active ? 'page' : undefined}
                            onClick={() => {
                              setActivePath(normalizePath(item.href));
                              setMobileOpen(false);
                            }}
                            className={cn(
                              'lab-focus-ring flex min-h-11 items-center justify-between rounded-[10px] px-3.5 py-2.5 font-sans text-[15px] transition-colors duration-200',
                              active
                                ? 'bg-[var(--lab-sand)] font-medium text-[var(--lab-ink)]'
                                : 'font-normal text-[var(--lab-ink-secondary)] hover:bg-[var(--lab-surface-alt)] hover:text-[var(--lab-ink)]',
                            )}
                          >
                            <span>{label}</span>
                            {active ? (
                              <span
                                aria-hidden="true"
                                className="size-1.5 rounded-full bg-[var(--lab-ink)]"
                              />
                            ) : null}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <SheetFooter className="gap-2 border-t border-[var(--lab-rule)] px-4 py-4">
                  <button
                    type="button"
                    onClick={handleOpenSearch}
                    className="mai-pill-outline lab-focus-ring w-full cursor-pointer justify-between bg-[var(--lab-surface)]/80 px-4 py-2.5 font-sans text-[14px]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Search
                        className="size-4 text-[var(--lab-ink-muted)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{t.nav.search}</span>
                    </span>
                    <kbd className="rounded-full bg-[var(--lab-surface-alt)] px-2 py-0.5 font-mono text-[11px] text-[var(--lab-ink-muted)]">
                      ⌘K
                    </kbd>
                  </button>

                  <button
                    type="button"
                    onClick={handleSwitchLocale}
                    className="mai-pill-outline lab-focus-ring w-full cursor-pointer justify-between bg-transparent px-4 py-2.5 font-sans text-[14px]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Globe
                        className="size-4 text-[var(--lab-ink-muted)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{t.controls.languageLabel}</span>
                    </span>
                    <span className="font-sans text-[13px] font-medium text-[var(--lab-ink-muted)]">
                      {t.controls.languageSwitchText}
                    </span>
                  </button>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>
        </TooltipProvider>
      </div>
    </header>
  );
}
