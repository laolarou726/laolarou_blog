import { ChevronDown, ListTree, PanelRightClose, PanelRightOpen } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent as ReactMouseEvent,
} from 'react';

import { useFluentReducedMotion } from '@/components/theme/theme-state';
import { DEFAULT_LOCALE, getDocumentLocale, getMessages, type Locale } from '@/i18n';
import { cn } from '@/lib/utils';

import type { TocHeading } from './types';

export interface TableOfContentsProps {
  headings: TocHeading[];
  variant?: 'sidebar' | 'mobile';
  title?: string;
  locale?: Locale;
  className?: string;
}

function subscribeDocumentLocale(onStoreChange: () => void) {
  if (typeof document === 'undefined') return () => {};
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-locale'],
  });
  document.addEventListener('astro:page-load', onStoreChange);
  return () => {
    observer.disconnect();
    document.removeEventListener('astro:page-load', onStoreChange);
  };
}

const HEADING_TOP_OFFSET_PX = 120;

export function TableOfContents({
  headings,
  variant = 'sidebar',
  title,
  locale,
  className,
}: TableOfContentsProps) {
  const reduced = useFluentReducedMotion();
  const docLocale = useSyncExternalStore(
    subscribeDocumentLocale,
    getDocumentLocale,
    () => locale ?? DEFAULT_LOCALE,
  );
  const activeLocale = locale ?? docLocale;
  const messages = getMessages(activeLocale);
  const resolvedTitle = title ?? messages.toc.title;
  const tocHeadings = useMemo(
    () => headings.filter((heading) => heading.depth === 2 || heading.depth === 3),
    [headings],
  );

  const [activeSlug, setActiveSlug] = useState<string>(() => tocHeadings[0]?.slug ?? '');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  const visibleSlugsRef = useRef<Set<string>>(new Set());
  const navRef = useRef<HTMLElement | null>(null);
  const mobilePanelId = useId();
  const sidebarPanelId = useId();

  // Sync horizontal collapse state onto PostLayout's grid container so the reading area widens cleanly
  useEffect(() => {
    if (variant !== 'sidebar') return;
    const grid = navRef.current?.closest('[data-post-layout-grid]');
    if (grid instanceof HTMLElement) {
      grid.dataset.tocCollapsed = desktopCollapsed ? 'true' : 'false';
    }
  }, [desktopCollapsed, variant]);

  // Derive valid active slug during render when headings prop changes
  const resolvedActiveSlug = tocHeadings.some((h) => h.slug === activeSlug)
    ? activeSlug
    : (tocHeadings[0]?.slug ?? '');

  // IntersectionObserver + scroll-position tracking (ClientRouter-safe across post navigations)
  useEffect(() => {
    if (tocHeadings.length === 0) return undefined;

    const visibleSlugs = visibleSlugsRef.current;
    let observer: IntersectionObserver | null = null;
    let rafId = 0;

    const getHeadingElements = () =>
      tocHeadings
        .map((heading) => ({
          slug: heading.slug,
          element: document.getElementById(heading.slug),
        }))
        .filter((entry): entry is { slug: string; element: HTMLElement } => entry.element !== null);

    let headingElements = getHeadingElements();

    const computeActiveHeading = () => {
      if (headingElements.length === 0) return;

      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight > window.innerHeight && scrollBottom >= docHeight - 24) {
        const lastHeading = headingElements.at(-1);
        if (lastHeading) {
          setActiveSlug(lastHeading.slug);
          return;
        }
      }

      // First prefer the topmost heading currently within the IntersectionObserver band
      for (const { slug } of headingElements) {
        if (visibleSlugs.has(slug)) {
          setActiveSlug(slug);
          return;
        }
      }

      // Fallback to the last heading scrolled past the sticky top threshold
      let current = headingElements[0]?.slug ?? '';
      for (const { slug, element } of headingElements) {
        if (element.getBoundingClientRect().top <= HEADING_TOP_OFFSET_PX) {
          current = slug;
        } else {
          break;
        }
      }
      if (current) {
        setActiveSlug(current);
      }
    };

    const bindObserver = () => {
      observer?.disconnect();
      visibleSlugs.clear();
      headingElements = getHeadingElements();
      if (headingElements.length === 0) return;

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const id = entry.target.id;
            if (!id) continue;
            if (entry.isIntersecting) {
              visibleSlugs.add(id);
            } else {
              visibleSlugs.delete(id);
            }
          }
          computeActiveHeading();
        },
        {
          rootMargin: '-96px 0px -65% 0px',
          threshold: [0, 1],
        },
      );

      for (const { element } of headingElements) {
        observer.observe(element);
      }

      computeActiveHeading();
    };

    const handleScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        computeActiveHeading();
      });
    };

    const handlePageLoad = () => {
      bindObserver();
    };

    bindObserver();
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('astro:page-load', handlePageLoad);

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('astro:page-load', handlePageLoad);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [tocHeadings]);

  const handleHeadingClick = useCallback(
    (event: ReactMouseEvent<HTMLAnchorElement>, slug: string, closeMobile = false) => {
      const target = document.getElementById(slug);
      if (!target) return;

      event.preventDefault();
      setActiveSlug(slug);

      target.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      });
      window.history.replaceState(window.history.state, '', `#${slug}`);

      if (closeMobile) {
        setMobileOpen(false);
      }
    },
    [reduced],
  );

  if (tocHeadings.length === 0) {
    return null;
  }

  const activeHeading = tocHeadings.find((h) => h.slug === resolvedActiveSlug) ?? tocHeadings[0];

  if (variant === 'mobile') {
    return (
      <nav
        aria-label={messages.toc.ariaLabel}
        className={cn('fluent-acrylic overflow-hidden rounded-fluent-2xl', className)}
      >
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls={mobilePanelId}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="fluent-focus-ring flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-fluent-fg-1/[0.04] dark:hover:bg-white/[0.05]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ListTree className="h-4 w-4 shrink-0 text-fluent-brand-fg-1" aria-hidden="true" />
            <div className="min-w-0">
              <span className="block font-display text-[11px] font-semibold tracking-wider text-fluent-fg-3 uppercase">
                {resolvedTitle}
              </span>
              {activeHeading ? (
                <span className="block truncate text-sm font-medium text-fluent-fg-1">
                  {activeHeading.text}
                </span>
              ) : null}
            </div>
          </div>

          <span
            aria-hidden="true"
            className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-fluent-lg text-fluent-fg-3 transition-transform duration-150 ease-fluent-easy-ease',
              mobileOpen && 'rotate-180',
            )}
          >
            <ChevronDown className="h-4 w-4" />
          </span>
        </button>

        {mobileOpen ? (
          <div id={mobilePanelId} className="overflow-hidden border-t border-fluent-glass-border">
            <ul className="space-y-0.5 p-2.5">
              {tocHeadings.map((heading) => {
                const isActive = heading.slug === resolvedActiveSlug;
                return (
                  <li key={heading.slug} className="relative">
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-1/2 left-0.5 h-4 w-[3px] -translate-y-1/2 rounded-fluent-circular bg-fluent-compound-brand"
                      />
                    ) : null}
                    <a
                      href={`#${heading.slug}`}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={(event) => handleHeadingClick(event, heading.slug, true)}
                      className={cn(
                        'fluent-focus-ring block rounded-fluent-lg py-2 pr-3 transition-colors duration-150',
                        heading.depth === 3 ? 'pl-6 text-[13px]' : 'pl-3.5 text-sm',
                        isActive
                          ? 'bg-fluent-fg-1/[0.07] font-semibold text-fluent-fg-1 dark:bg-white/[0.085]'
                          : 'text-fluent-fg-2 hover:bg-fluent-fg-1/[0.045] hover:text-fluent-fg-1 dark:hover:bg-white/[0.055]',
                      )}
                    >
                      {heading.text}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </nav>
    );
  }

  // Sidebar variant (default): smoothly animated horizontally-collapsible frosted Acrylic glass rail
  return (
    <nav ref={navRef} aria-label={messages.toc.ariaLabel} className={cn('sticky top-6', className)}>
      <div className="relative min-h-11">
        {/* Compact sticky restore button — cross-fades & scales in at top-right when collapsed */}
        <button
          type="button"
          data-fluent-reveal
          aria-expanded={!desktopCollapsed}
          aria-controls={sidebarPanelId}
          aria-label={messages.toc.expandAria}
          title={messages.toc.expand}
          tabIndex={desktopCollapsed ? 0 : -1}
          aria-hidden={!desktopCollapsed}
          onClick={() => setDesktopCollapsed(false)}
          className={cn(
            'fluent-acrylic fluent-reveal fluent-focus-ring absolute top-0 right-0 z-10 flex h-11 w-11 cursor-pointer items-center justify-center overflow-hidden rounded-fluent-xl text-fluent-fg-2 transition-[opacity,transform,color] duration-200 ease-fluent-decelerate-max hover:text-fluent-fg-1 motion-reduce:transition-none motion-reduce:delay-0',
            desktopCollapsed
              ? 'pointer-events-auto scale-100 opacity-100 delay-100'
              : 'pointer-events-none scale-90 opacity-0 delay-0',
          )}
        >
          <PanelRightOpen className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>

        {/* Right-anchored fixed-width TOC card — glides & fades cleanly without text squish or shadow clipping */}
        <div className="flex justify-end">
          <div
            id={sidebarPanelId}
            aria-hidden={desktopCollapsed}
            className={cn(
              'fluent-acrylic w-[16.5rem] shrink-0 origin-top-right overflow-hidden rounded-fluent-2xl p-4 sm:p-5 xl:w-[17.5rem] motion-reduce:transition-none motion-reduce:delay-0',
              desktopCollapsed
                ? 'pointer-events-none invisible translate-x-3 scale-[0.97] opacity-0 transition-[opacity,transform,visibility] duration-150 ease-fluent-accelerate-min'
                : 'pointer-events-auto visible translate-x-0 scale-100 opacity-100 transition-[opacity,transform,visibility] delay-75 duration-250 ease-fluent-decelerate-max',
            )}
          >
            <div className="flex items-center justify-between gap-2 border-b border-fluent-glass-border pb-3">
              <div className="flex min-w-0 items-center gap-2">
                <ListTree
                  className="h-3.5 w-3.5 shrink-0 text-fluent-brand-fg-1"
                  aria-hidden="true"
                />
                <span className="truncate font-display text-[11px] font-semibold tracking-wider text-fluent-fg-3 uppercase">
                  {resolvedTitle}
                </span>
              </div>

              <button
                type="button"
                aria-expanded={!desktopCollapsed}
                aria-controls={sidebarPanelId}
                aria-label={messages.toc.collapseAria}
                title={messages.toc.collapse}
                tabIndex={desktopCollapsed ? -1 : 0}
                onClick={() => setDesktopCollapsed(true)}
                className="fluent-focus-ring flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-fluent-lg text-fluent-fg-3 transition-colors duration-150 hover:bg-fluent-fg-1/[0.06] hover:text-fluent-fg-1 dark:hover:bg-white/[0.08]"
              >
                <PanelRightClose className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ul className="relative mt-3 max-h-[calc(100vh-11rem)] space-y-0.5 overflow-y-auto pr-1">
              {tocHeadings.map((heading) => {
                const isActive = heading.slug === resolvedActiveSlug;
                return (
                  <li key={heading.slug} className="relative">
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-1/2 left-0.5 h-4 w-[3px] -translate-y-1/2 rounded-fluent-circular bg-fluent-compound-brand"
                      />
                    ) : null}
                    <a
                      href={`#${heading.slug}`}
                      aria-current={isActive ? 'location' : undefined}
                      tabIndex={desktopCollapsed ? -1 : undefined}
                      onClick={(event) => handleHeadingClick(event, heading.slug, false)}
                      className={cn(
                        'fluent-focus-ring block rounded-fluent-lg py-1.5 pr-2.5 leading-snug transition-colors duration-150',
                        heading.depth === 3 ? 'pl-6 text-[13px]' : 'pl-3.5 text-[13.5px]',
                        isActive
                          ? 'bg-fluent-fg-1/[0.07] font-semibold text-fluent-fg-1 dark:bg-white/[0.085]'
                          : 'text-fluent-fg-2 hover:bg-fluent-fg-1/[0.045] hover:text-fluent-fg-1 dark:hover:bg-white/[0.055]',
                      )}
                    >
                      {heading.text}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </nav>
  );
}
