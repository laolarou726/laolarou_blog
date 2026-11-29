import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, Search, X } from 'lucide-react';
import { ThemeControls } from '@/components/theme/ThemeControls';
import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';
import { siteConfig } from '@/theme/theme.config';

export interface SiteHeaderProps {
  currentPath: string;
}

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

export function SiteHeader({ currentPath }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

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

  const handleOpenSearch = () => {
    setMobileOpen(false);
    window.dispatchEvent(new CustomEvent('open-search-modal'));
  };

  return (
    <header className="sticky top-3 z-40 mx-auto w-full max-w-6xl px-4 sm:px-6">
      <div className="relative">
        {/* Floating Material 3 Expressive Pill Navigation Bar */}
        <div
          className={cn(
            'flex h-15 items-center justify-between gap-2 rounded-full',
            'border border-outline-variant/65 bg-surface-container-low/88 px-2.5 shadow-m3-2 backdrop-blur-xl sm:px-3.5',
          )}
        >
          {/* Brand Monogram + Title */}
          <a
            href="/"
            className="group inline-flex items-center gap-2.5 rounded-full py-1 pr-2.5 pl-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span
              className={cn(
                'relative inline-flex size-9 items-center justify-center rounded-m3-md bg-primary font-display text-base font-extrabold text-on-primary shadow-m3-1',
                'transition-[border-radius,transform] duration-200 ease-out group-hover:scale-105 group-hover:rounded-full',
              )}
              aria-hidden="true"
            >
              L
              <span className="absolute right-1.5 bottom-1.5 size-1.5 rounded-full bg-tertiary-container" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-on-surface">
              Laolarou
            </span>
          </a>

          {/* Desktop Navigation Pills */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {siteConfig.nav.map((item) => {
              const active = isNavItemActive(currentPath, item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    active
                      ? 'bg-secondary-container text-on-secondary-container font-semibold shadow-m3-1'
                      : 'text-on-surface-variant hover:bg-surface-container-high/85 hover:text-on-surface',
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right Action Cluster: Search + Theme Controls + Mobile Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleOpenSearch}
              aria-label="Open search modal"
              className={cn(
                'inline-flex h-10 items-center gap-2 rounded-full border border-outline-variant/65 bg-surface-container px-3 text-xs font-medium text-on-surface-variant cursor-pointer',
                'transition-colors duration-150 hover:bg-surface-container-high hover:text-on-surface',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              )}
            >
              <Search className="size-4 shrink-0" />
              <span className="hidden lg:inline">Search</span>
              <kbd className="hidden rounded-full border border-outline-variant/75 bg-surface-container-lowest px-1.5 py-0.5 font-mono text-[10px] font-semibold text-on-surface-variant sm:inline-block">
                ⌘K
              </kbd>
            </button>

            <ThemeControls />

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className={cn(
                'inline-flex size-10 items-center justify-center rounded-full border border-outline-variant/65 bg-surface-container text-on-surface-variant cursor-pointer md:hidden',
                'transition-colors duration-150 hover:bg-surface-container-high hover:text-on-surface',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                mobileOpen && 'bg-secondary-container text-on-secondary-container',
              )}
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              id="mobile-navigation-drawer"
              aria-label="Mobile navigation"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
              transition={getM3Spring('fastSpatial')}
              className={cn(
                'mt-2.5 overflow-hidden rounded-m3-xl border border-outline-variant/70 bg-surface-container-high/96 p-3 shadow-m3-3 backdrop-blur-xl md:hidden',
              )}
            >
              <div className="flex flex-col gap-1">
                {siteConfig.nav.map((item) => {
                  const active = isNavItemActive(currentPath, item.href);
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center justify-between rounded-m3-lg px-4 py-2.5 text-sm font-medium transition-colors',
                        active
                          ? 'bg-secondary-container text-on-secondary-container font-semibold'
                          : 'text-on-surface hover:bg-surface-container-highest/80',
                      )}
                    >
                      <span>{item.label}</span>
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

              <div className="mt-2.5 border-t border-outline-variant/60 pt-2.5">
                <button
                  type="button"
                  onClick={handleOpenSearch}
                  className="flex w-full items-center justify-between rounded-m3-lg bg-surface-container px-4 py-2.5 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="size-4" />
                    Search posts & tags
                  </span>
                  <kbd className="rounded-full border border-outline-variant bg-surface px-2 py-0.5 font-mono text-[11px]">
                    ⌘K
                  </kbd>
                </button>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
