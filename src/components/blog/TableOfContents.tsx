import { ChevronDown, PanelRightClose, PanelRightOpen } from 'lucide-react';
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

      for (const { slug } of headingElements) {
        if (visibleSlugs.has(slug)) {
          setActiveSlug(slug);
          return;
        }
      }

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
        className={cn(
          'overflow-hidden rounded-xl border border-lab-rule bg-lab-surface',
          className,
        )}
      >
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls={mobilePanelId}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lab-focus-ring flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-lab-surface-alt"
        >
          <div className="min-w-0">
            <span className="block font-mono text-[11px] font-semibold tracking-wider text-lab-ink-3 uppercase">
              {resolvedTitle}
            </span>
            {activeHeading ? (
              <span className="mt-0.5 block truncate text-sm font-medium text-lab-ink">
                {activeHeading.text}
              </span>
            ) : null}
          </div>

          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0 text-lab-ink-3 transition-transform duration-150',
              mobileOpen && 'rotate-180',
            )}
          />
        </button>

        {mobileOpen ? (
          <div id={mobilePanelId} className="border-t border-lab-rule bg-lab-canvas">
            <ul className="scrollbar-stable max-h-72 space-y-0.5 overflow-y-auto overscroll-contain px-3 py-2.5">
              {tocHeadings.map((heading) => {
                const isActive = heading.slug === resolvedActiveSlug;
                return (
                  <li key={heading.slug} className="relative">
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-full bg-lab-accent forced-colors:bg-[Highlight]"
                      />
                    ) : null}
                    <a
                      href={`#${heading.slug}`}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={(event) => handleHeadingClick(event, heading.slug, true)}
                      className={cn(
                        'lab-focus-ring block py-1.5 pr-2 transition-colors duration-150',
                        heading.depth === 3 ? 'pl-5 text-[13px]' : 'pl-3 text-sm',
                        isActive ? 'font-medium text-lab-ink' : 'text-lab-ink-2 hover:text-lab-ink',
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

  // Desktop: Frameless Editorial Sticky Rail
  return (
    <nav
      ref={navRef}
      aria-label={messages.toc.ariaLabel}
      className={cn('sticky top-20', className)}
    >
      <div className="relative min-h-9">
        <button
          type="button"
          aria-expanded={!desktopCollapsed}
          aria-controls={sidebarPanelId}
          aria-label={messages.toc.expandAria}
          title={messages.toc.expand}
          tabIndex={desktopCollapsed ? 0 : -1}
          aria-hidden={!desktopCollapsed}
          onClick={() => setDesktopCollapsed(false)}
          className={cn(
            'lab-focus-ring absolute top-0 right-0 z-10 flex size-9 cursor-pointer items-center justify-center rounded-lg border border-lab-rule-control bg-lab-canvas text-lab-ink-3 transition-[opacity,color,background-color,border-color] duration-150 hover:border-lab-ink hover:bg-lab-surface hover:text-lab-ink motion-reduce:transition-none',
            desktopCollapsed ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
          )}
        >
          <PanelRightOpen className="size-4" aria-hidden="true" />
        </button>

        <div className="flex justify-end">
          <div
            id={sidebarPanelId}
            aria-hidden={desktopCollapsed}
            className={cn(
              'w-[15.5rem] shrink-0 xl:w-[16.5rem] motion-reduce:transition-none',
              desktopCollapsed
                ? 'pointer-events-none invisible opacity-0 transition-[opacity,visibility] duration-150'
                : 'pointer-events-auto visible opacity-100 transition-[opacity,visibility] duration-200',
            )}
          >
            <div className="flex items-center justify-between gap-2 pb-3 pl-4">
              <span className="truncate font-mono text-[11px] font-medium tracking-[0.09em] text-lab-ink-3 uppercase">
                {resolvedTitle}
              </span>

              <button
                type="button"
                aria-expanded={!desktopCollapsed}
                aria-controls={sidebarPanelId}
                aria-label={messages.toc.collapseAria}
                title={messages.toc.collapse}
                tabIndex={desktopCollapsed ? -1 : 0}
                onClick={() => setDesktopCollapsed(true)}
                className="lab-focus-ring flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-lab-ink-3 transition-colors duration-150 hover:bg-lab-surface hover:text-lab-ink"
              >
                <PanelRightClose className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            <ul className="scrollbar-stable relative max-h-[calc(100vh-11rem)] space-y-0.5 overflow-y-auto overscroll-contain border-l border-lab-rule pr-1">
              {tocHeadings.map((heading) => {
                const isActive = heading.slug === resolvedActiveSlug;
                return (
                  <li key={heading.slug} className="relative pl-4">
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-1 bottom-1 left-0 w-[2px] bg-lab-accent forced-colors:bg-[Highlight]"
                      />
                    ) : null}
                    <a
                      href={`#${heading.slug}`}
                      aria-current={isActive ? 'location' : undefined}
                      tabIndex={desktopCollapsed ? -1 : undefined}
                      onClick={(event) => handleHeadingClick(event, heading.slug, false)}
                      className={cn(
                        'lab-focus-ring block py-1 leading-snug transition-colors duration-150',
                        heading.depth === 3 ? 'pl-3 text-[12.5px]' : 'text-[13px]',
                        isActive ? 'font-medium text-lab-ink' : 'text-lab-ink-3 hover:text-lab-ink',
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
