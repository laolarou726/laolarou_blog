import { ChevronDown, PanelRightClose, PanelRightOpen } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent as ReactMouseEvent,
} from 'react';

import { useFluentReducedMotion } from '@/components/theme/theme-state';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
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

const HEADING_TOP_OFFSET_PX = 128;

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
  const [readProgress, setReadProgress] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    if (variant !== 'sidebar') return;
    const grid = navRef.current?.closest('[data-post-layout-grid]');
    if (grid instanceof HTMLElement) {
      grid.dataset.tocCollapsed = desktopCollapsed ? 'true' : 'false';
    }
  }, [desktopCollapsed, variant]);

  const resolvedActiveSlug = tocHeadings.some((h) => h.slug === activeSlug)
    ? activeSlug
    : (tocHeadings[0]?.slug ?? '');

  useEffect(() => {
    if (tocHeadings.length === 0) return undefined;

    let headingOffsets: Array<{ slug: string; top: number }> = [];
    let maxScrollY = 0;
    let proseEndScrollY = 1;
    let rafId = 0;
    let measureRafId = 0;
    let resizeObserver: ResizeObserver | null = null;

    const measureHeadings = () => {
      measureRafId = 0;
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      maxScrollY = Math.max(0, docHeight - window.innerHeight);

      const proseRoot =
        document.querySelector<HTMLElement>('[data-article-reading-body]') ??
        document.querySelector<HTMLElement>('.prose-fluent');
      if (proseRoot) {
        const proseBottom =
          proseRoot.getBoundingClientRect().top + scrollY + proseRoot.offsetHeight;
        const rawEnd = proseBottom - window.innerHeight * 0.85;
        proseEndScrollY = rawEnd > 80 ? Math.min(maxScrollY, rawEnd) : Math.max(1, maxScrollY);
      } else {
        proseEndScrollY = Math.max(1, maxScrollY);
      }

      const nextOffsets: Array<{ slug: string; top: number }> = [];
      for (const heading of tocHeadings) {
        const element = document.getElementById(heading.slug);
        if (!element) continue;
        nextOffsets.push({
          slug: heading.slug,
          top: element.getBoundingClientRect().top + scrollY,
        });
      }
      headingOffsets = nextOffsets;
      computeActiveHeading();
    };

    const scheduleMeasure = () => {
      if (measureRafId !== 0) return;
      measureRafId = window.requestAnimationFrame(measureHeadings);
    };

    const computeActiveHeading = () => {
      const scrollY = window.scrollY;
      const ratio = maxScrollY <= 0 ? 1 : Math.min(1, Math.max(0, scrollY / proseEndScrollY));
      const pct = Math.round(ratio * 100);
      setReadProgress((prev) => (prev === pct ? prev : pct));

      if (headingOffsets.length === 0) return;

      if (maxScrollY > 0 && scrollY >= maxScrollY - 24) {
        const lastHeading = headingOffsets.at(-1);
        if (lastHeading) {
          setActiveSlug((prev) => (prev === lastHeading.slug ? prev : lastHeading.slug));
          return;
        }
      }

      const threshold = scrollY + HEADING_TOP_OFFSET_PX;
      let current = headingOffsets[0]?.slug ?? '';
      for (const entry of headingOffsets) {
        if (entry.top <= threshold) {
          current = entry.slug;
        } else {
          break;
        }
      }

      if (current) {
        setActiveSlug((prev) => (prev === current ? prev : current));
      }
    };

    const handleScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        computeActiveHeading();
      });
    };

    const bindObservers = () => {
      resizeObserver?.disconnect();
      measureHeadings();

      const proseRoot = document.querySelector('.prose-fluent');
      if (typeof ResizeObserver !== 'undefined' && proseRoot instanceof HTMLElement) {
        resizeObserver = new ResizeObserver(scheduleMeasure);
        resizeObserver.observe(proseRoot);
      }
    };

    bindObservers();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    document.addEventListener('astro:page-load', bindObservers);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', scheduleMeasure);
      document.removeEventListener('astro:page-load', bindObservers);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      if (measureRafId !== 0) {
        window.cancelAnimationFrame(measureRafId);
      }
    };
  }, [tocHeadings]);

  useEffect(() => {
    if (variant !== 'sidebar' || desktopCollapsed) return;
    const activeLink = linkRefs.current[resolvedActiveSlug];
    if (activeLink) {
      activeLink.scrollIntoView({ block: 'nearest' });
    }
  }, [desktopCollapsed, resolvedActiveSlug, variant]);

  const handleHeadingClick = useCallback(
    (event: ReactMouseEvent<HTMLAnchorElement>, slug: string, closeMobile = false) => {
      const target = document.getElementById(slug);
      if (!target) return;

      event.preventDefault();
      setActiveSlug(slug);

      if (!target.hasAttribute('tabindex')) {
        target.tabIndex = -1;
      }

      target.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      });
      target.focus({ preventScroll: true });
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
      <nav ref={navRef} aria-label={messages.toc.ariaLabel} className={className}>
        <div className="mai-card overflow-hidden">
          <Collapsible open={mobileOpen} onOpenChange={setMobileOpen}>
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="lab-focus-ring flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[var(--lab-surface-alt)]/70"
              >
                <div className="min-w-0">
                  <span className="block font-sans text-[12.5px] font-medium text-[var(--lab-ink-muted)]">
                    {resolvedTitle}
                  </span>
                  {activeHeading ? (
                    <span className="mt-0.5 block truncate font-sans text-[14px] font-medium text-[var(--lab-ink)]">
                      {activeHeading.text}
                    </span>
                  ) : null}
                </div>

                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'size-4 shrink-0 text-[var(--lab-ink-muted)] transition-transform duration-200',
                    mobileOpen && 'rotate-180',
                  )}
                />
              </button>
            </CollapsibleTrigger>

            <CollapsibleContent className="border-t border-[var(--lab-rule)] bg-[var(--lab-surface)]">
              <ul className="toc-scrollspy scroll-shadow-y scrollbar-stable max-h-72 space-y-0.5 px-3 py-2.5">
                {tocHeadings.map((heading) => {
                  const isActive = heading.slug === resolvedActiveSlug;
                  return (
                    <li key={heading.slug} className="relative">
                      <a
                        href={`#${heading.slug}`}
                        aria-current={isActive ? 'location' : undefined}
                        data-active={isActive ? 'true' : 'false'}
                        onClick={(event) => handleHeadingClick(event, heading.slug, true)}
                        className={cn(
                          'toc-link lab-focus-ring block rounded-md py-1.5 pr-2 font-sans transition-colors duration-150',
                          heading.depth === 3 ? 'pl-5 text-[13px]' : 'pl-3 text-[13.5px]',
                          isActive
                            ? 'font-medium text-[var(--lab-ink)]'
                            : 'text-[var(--lab-ink-muted)] hover:text-[var(--lab-ink)]',
                        )}
                      >
                        {heading.text}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </nav>
    );
  }

  // Desktop: Frameless Editorial Sticky Rail
  return (
    <TooltipProvider>
      <nav
        ref={navRef}
        aria-label={messages.toc.ariaLabel}
        className={cn('sticky top-24', className)}
      >
        <div className="relative min-h-9">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-expanded={!desktopCollapsed}
                aria-label={messages.toc.expandAria}
                tabIndex={desktopCollapsed ? 0 : -1}
                aria-hidden={!desktopCollapsed}
                onClick={() => setDesktopCollapsed(false)}
                className={cn(
                  'lab-focus-ring absolute top-0 right-0 z-10 inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] text-[var(--lab-ink-muted)] transition-[opacity,transform,color,background-color,border-color] duration-200 hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)] motion-reduce:transition-none',
                  desktopCollapsed
                    ? 'pointer-events-auto scale-100 opacity-100'
                    : 'pointer-events-none scale-95 opacity-0',
                )}
              >
                <PanelRightOpen className="size-4" aria-hidden="true" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="left">{messages.toc.expand}</TooltipContent>
          </Tooltip>

          <div className="flex justify-end">
            <div
              aria-hidden={desktopCollapsed}
              className={cn(
                'w-[15.5rem] shrink-0 transition-[opacity,transform,visibility] duration-200 xl:w-[16.5rem] motion-reduce:transition-none',
                desktopCollapsed
                  ? 'pointer-events-none invisible translate-x-2 opacity-0'
                  : 'pointer-events-auto visible translate-x-0 opacity-100',
              )}
            >
              <div className="pb-3 pl-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-sans text-[13.5px] font-medium text-[var(--lab-ink-muted)]">
                    {resolvedTitle}
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11.5px] text-[var(--lab-ink-muted)] tabular-nums">
                      {readProgress}%
                    </span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-expanded={!desktopCollapsed}
                          aria-label={messages.toc.collapseAria}
                          tabIndex={desktopCollapsed ? -1 : 0}
                          onClick={() => setDesktopCollapsed(true)}
                          className="lab-focus-ring inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-[var(--lab-ink-muted)] transition-colors duration-150 hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)]"
                        >
                          <PanelRightClose className="size-3.5" aria-hidden="true" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="left">{messages.toc.collapse}</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-[var(--lab-rule)]"
                >
                  <div
                    className="h-full origin-left bg-[var(--lab-accent)] transition-[width] duration-150 ease-out"
                    style={{ width: `${readProgress}%` }}
                  />
                </div>
              </div>

              <ul className="toc-scrollspy scroll-shadow-y scrollbar-stable relative max-h-[calc(100vh-12rem)] space-y-0.5 border-l border-[var(--lab-rule)] pr-1">
                {tocHeadings.map((heading) => {
                  const isActive = heading.slug === resolvedActiveSlug;
                  return (
                    <li key={heading.slug} className="relative pl-3">
                      <a
                        ref={(el) => {
                          linkRefs.current[heading.slug] = el;
                        }}
                        href={`#${heading.slug}`}
                        aria-current={isActive ? 'location' : undefined}
                        data-active={isActive ? 'true' : 'false'}
                        tabIndex={desktopCollapsed ? -1 : undefined}
                        onClick={(event) => handleHeadingClick(event, heading.slug, false)}
                        className={cn(
                          'toc-link lab-focus-ring block py-1.5 pr-2.5 pl-3 font-sans leading-snug transition-colors duration-150',
                          heading.depth === 3 ? 'ml-2 text-[12.5px]' : 'text-[13.5px]',
                          isActive
                            ? 'font-medium text-[var(--lab-accent-ink)]'
                            : 'text-[var(--lab-ink-muted)] hover:text-[var(--lab-ink)]',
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
    </TooltipProvider>
  );
}
