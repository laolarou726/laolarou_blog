import { ChevronDown, ListTree } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';

import { useM3ReducedMotion } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';

import type { TocHeading } from './types';

export interface TableOfContentsProps {
  headings: TocHeading[];
  variant?: 'sidebar' | 'mobile';
  title?: string;
  className?: string;
}

const HEADING_TOP_OFFSET_PX = 120;

export function TableOfContents({
  headings,
  variant = 'sidebar',
  title = 'On this page',
  className,
}: TableOfContentsProps) {
  const reduced = useM3ReducedMotion();
  const tocHeadings = useMemo(
    () => headings.filter((heading) => heading.depth === 2 || heading.depth === 3),
    [headings],
  );

  const [activeSlug, setActiveSlug] = useState<string>(() => tocHeadings[0]?.slug ?? '');
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleSlugsRef = useRef<Set<string>>(new Set());
  const mobilePanelId = useId();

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
      window.history.replaceState(null, '', `#${slug}`);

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
  const fastSpring = reduced ? { duration: 0 } : getM3Spring('fastSpatial');
  const expandSpring = reduced ? { duration: 0 } : getM3Spring('defaultSpatial');

  if (variant === 'mobile') {
    return (
      <nav
        aria-label="Table of contents"
        className={cn(
          'overflow-hidden rounded-[24px] border border-outline-variant/60 bg-surface-container-low shadow-m3-1',
          className,
        )}
      >
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls={mobilePanelId}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-container"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
              <ListTree className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="block font-display text-xs font-bold tracking-wider text-on-surface-variant uppercase">
                {title}
              </span>
              {activeHeading ? (
                <span className="block truncate text-sm font-semibold text-on-surface">
                  {activeHeading.text}
                </span>
              ) : null}
            </div>
          </div>

          <motion.span
            animate={{ rotate: mobileOpen ? 180 : 0 }}
            transition={fastSpring}
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant"
          >
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {mobileOpen ? (
            <motion.div
              id={mobilePanelId}
              initial={reduced ? false : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={expandSpring}
              className="overflow-hidden border-t border-outline-variant/60"
            >
              <ul className="space-y-1 p-3">
                {tocHeadings.map((heading) => {
                  const isActive = heading.slug === resolvedActiveSlug;
                  return (
                    <li key={heading.slug}>
                      <a
                        href={`#${heading.slug}`}
                        aria-current={isActive ? 'location' : undefined}
                        onClick={(event) => handleHeadingClick(event, heading.slug, true)}
                        className={cn(
                          'block rounded-m3-md py-2 pr-3 transition-colors',
                          heading.depth === 3 ? 'pl-6 text-[13px]' : 'pl-3 text-sm',
                          isActive
                            ? 'bg-primary-container/65 font-semibold text-on-primary-container'
                            : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
                        )}
                      >
                        {heading.text}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </nav>
    );
  }

  // Sidebar variant (default)
  return (
    <nav aria-label="Table of contents" className={cn('sticky top-6', className)}>
      <div className="rounded-[28px] border border-outline-variant/60 bg-surface-container-low p-4 shadow-m3-1 sm:p-5">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
              <ListTree className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="font-display text-xs font-bold tracking-wider text-on-surface-variant uppercase">
              {title}
            </span>
          </div>
          <span className="rounded-full bg-surface-container-highest px-2 py-0.5 font-mono text-[11px] font-semibold text-on-surface-variant">
            {tocHeadings.length}
          </span>
        </div>

        <ul className="relative max-h-[calc(100vh-11rem)] space-y-0.5 overflow-y-auto border-l-2 border-outline-variant/55 pr-1">
          {tocHeadings.map((heading) => {
            const isActive = heading.slug === resolvedActiveSlug;
            return (
              <li key={heading.slug} className="relative">
                {isActive ? (
                  <motion.span
                    layoutId="toc-active-indicator"
                    transition={fastSpring}
                    aria-hidden="true"
                    className="absolute top-1.5 bottom-1.5 -left-[2px] w-[3px] rounded-full bg-primary"
                  />
                ) : null}
                <a
                  href={`#${heading.slug}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(event) => handleHeadingClick(event, heading.slug, false)}
                  className={cn(
                    'block rounded-r-m3-md py-1.5 pr-2.5 leading-snug transition-colors duration-150',
                    heading.depth === 3 ? 'pl-6 text-[13px]' : 'pl-3.5 text-sm',
                    isActive
                      ? 'bg-primary-container/45 font-semibold text-primary'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
                  )}
                >
                  {heading.text}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
