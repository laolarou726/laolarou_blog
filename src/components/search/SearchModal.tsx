import * as Dialog from '@radix-ui/react-dialog';
import {
  AlertCircle,
  ArrowUpRight,
  Clock,
  CornerDownLeft,
  FileText,
  Hash,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';

import { useFluentReducedMotion } from '@/components/theme/theme-state';
import {
  DEFAULT_LOCALE,
  formatDate,
  formatReadingTime,
  getLocaleFromPath,
  getMessages,
  interpolate,
  localizePath,
  parseReadingTimeMinutes,
  type Locale,
  type Messages,
} from '@/i18n';
import { cn } from '@/lib/utils';

import {
  getPopularTags,
  searchDocuments,
  splitHighlightSegments,
  type SearchMatch,
} from './searchEngine';
import type { PostLang, SearchDocument } from './types';

export const OPEN_SEARCH_MODAL_EVENT = 'open-search-modal';

export function openSearchModal(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_SEARCH_MODAL_EVENT));
  }
}

export interface SearchModalProps {
  indexUrl?: string;
  placeholder?: string;
  defaultOpen?: boolean;
  locale?: Locale;
}

const DEFAULT_INDEX_URL = '/search-index.json';
const RECENT_POSTS_LIMIT = 5;

const cachedDocumentsByUrl = new Map<string, SearchDocument[]>();
const inflightRequestsByUrl = new Map<string, Promise<SearchDocument[]>>();

function navigateWithViewTransitions(url: string): void {
  void import('astro:transitions/client')
    .then(({ navigate }) => navigate(url))
    .catch(() => {
      window.location.assign(url);
    });
}

function isValidSearchDocument(item: unknown): item is SearchDocument {
  if (typeof item !== 'object' || item === null) return false;
  return (
    'id' in item &&
    typeof item.id === 'string' &&
    'slug' in item &&
    typeof item.slug === 'string' &&
    'url' in item &&
    typeof item.url === 'string' &&
    'title' in item &&
    typeof item.title === 'string' &&
    'description' in item &&
    typeof item.description === 'string' &&
    'pubDate' in item &&
    typeof item.pubDate === 'string' &&
    'formattedDate' in item &&
    typeof item.formattedDate === 'string' &&
    'tags' in item &&
    Array.isArray(item.tags) &&
    'lang' in item &&
    (item.lang === 'en' || item.lang === 'zh' || item.lang === 'bilingual') &&
    'readingTime' in item &&
    typeof item.readingTime === 'string' &&
    'headings' in item &&
    Array.isArray(item.headings) &&
    'excerpt' in item &&
    typeof item.excerpt === 'string'
  );
}

async function fetchSearchIndex(url: string): Promise<SearchDocument[]> {
  const cached = cachedDocumentsByUrl.get(url);
  if (cached) {
    return cached;
  }

  const inflight = inflightRequestsByUrl.get(url);
  if (inflight) {
    return inflight;
  }

  const request = (async () => {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Failed to load search index (${response.status})`);
    }
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error('Unexpected search index format');
    }
    const validDocs = payload.filter(isValidSearchDocument);
    cachedDocumentsByUrl.set(url, validDocs);
    return validDocs;
  })();

  inflightRequestsByUrl.set(url, request);

  try {
    return await request;
  } catch (error) {
    inflightRequestsByUrl.delete(url);
    throw error;
  }
}

function getLangLabel(lang: PostLang, t: Messages): string {
  switch (lang) {
    case 'zh':
      return t.posts.langZh;
    case 'bilingual':
      return t.posts.langBilingual;
    default:
      return t.posts.langEn;
  }
}

function HighlightedText({ text, terms }: { text: string; terms: readonly string[] }) {
  const segments = useMemo(() => splitHighlightSegments(text, terms), [text, terms]);

  return (
    <>
      {segments.map((segment, idx) =>
        segment.highlighted ? (
          <mark
            key={`${idx}-${segment.text}`}
            className="rounded-fluent-sm bg-fluent-brand-bg-2 px-0.5 font-semibold text-fluent-brand-fg-2"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={`${idx}-${segment.text}`}>{segment.text}</span>
        ),
      )}
    </>
  );
}

interface DisplayEntry {
  doc: SearchDocument;
  matchedTerms: readonly string[];
  matchedHeading?: string;
  matchedExcerpt?: string;
}

export function SearchModal({
  indexUrl = DEFAULT_INDEX_URL,
  placeholder,
  defaultOpen = false,
  locale,
}: SearchModalProps) {
  const reduced = useFluentReducedMotion();
  const [activeLocale, setActiveLocale] = useState<Locale>(
    () =>
      locale ??
      (typeof window !== 'undefined'
        ? getLocaleFromPath(window.location.pathname)
        : DEFAULT_LOCALE),
  );
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState('');
  const [documents, setDocuments] = useState<SearchDocument[]>(
    () => cachedDocumentsByUrl.get(indexUrl) ?? [],
  );
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(() =>
    cachedDocumentsByUrl.has(indexUrl) ? 'ready' : defaultOpen ? 'loading' : 'idle',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  const t = getMessages(activeLocale);
  const resolvedPlaceholder = placeholder ?? t.search.placeholder;

  const loadIndex = useCallback(() => {
    const cached = cachedDocumentsByUrl.get(indexUrl);
    if (cached) {
      setDocuments(cached);
      setStatus('ready');
      setErrorMessage(null);
      return;
    }

    setStatus('loading');
    setErrorMessage(null);

    void fetchSearchIndex(indexUrl)
      .then((docs) => {
        setDocuments(docs);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        setStatus('error');
        setErrorMessage(error instanceof Error ? error.message : null);
      });
  }, [indexUrl]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen && (status === 'idle' || status === 'error')) {
        loadIndex();
      }
      if (!nextOpen) {
        setQuery('');
        setActiveIndex(0);
      }
      setOpen(nextOpen);
    },
    [loadIndex, status],
  );

  useEffect(() => {
    if (!defaultOpen || cachedDocumentsByUrl.has(indexUrl)) return undefined;
    let cancelled = false;
    void fetchSearchIndex(indexUrl)
      .then((docs) => {
        if (cancelled) return;
        setDocuments(docs);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setErrorMessage(error instanceof Error ? error.message : null);
      });
    return () => {
      cancelled = true;
    };
  }, [defaultOpen, indexUrl]);

  // Global keyboard shortcut (Cmd+K / Ctrl+K), custom 'open-search-modal' event,
  // and ClientRouter navigation locale sync + close handler (persisted across navigations).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        handleOpenChange(!open);
      }
    };

    const handleCustomOpen = () => {
      handleOpenChange(true);
    };

    const handleBeforePreparation = (event: Event) => {
      const targetUrl = (event as Event & { to?: URL }).to;
      if (targetUrl?.pathname) {
        setActiveLocale(getLocaleFromPath(targetUrl.pathname));
      }
      setOpen(false);
    };

    const syncLocale = () => {
      setActiveLocale(getLocaleFromPath(window.location.pathname));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(OPEN_SEARCH_MODAL_EVENT, handleCustomOpen);
    document.addEventListener('astro:before-preparation', handleBeforePreparation);
    document.addEventListener('astro:after-swap', syncLocale);
    document.addEventListener('astro:page-load', syncLocale);
    window.addEventListener('popstate', syncLocale);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(OPEN_SEARCH_MODAL_EVENT, handleCustomOpen);
      document.removeEventListener('astro:before-preparation', handleBeforePreparation);
      document.removeEventListener('astro:after-swap', syncLocale);
      document.removeEventListener('astro:page-load', syncLocale);
      window.removeEventListener('popstate', syncLocale);
    };
  }, [open, handleOpenChange]);

  const trimmedQuery = query.trim();
  const hasQuery = trimmedQuery.length > 0;

  const searchMatches: SearchMatch[] = useMemo(() => {
    if (!hasQuery) return [];
    return searchDocuments(documents, trimmedQuery);
  }, [documents, hasQuery, trimmedQuery]);

  const popularTags = useMemo(() => getPopularTags(documents, 8), [documents]);

  const displayEntries: DisplayEntry[] = useMemo(() => {
    if (hasQuery) {
      return searchMatches.map((match) => ({
        doc: match.doc,
        matchedTerms: match.matchedTerms,
        ...(match.matchedHeading ? { matchedHeading: match.matchedHeading } : {}),
        ...(match.matchedExcerpt ? { matchedExcerpt: match.matchedExcerpt } : {}),
      }));
    }
    return documents.slice(0, RECENT_POSTS_LIMIT).map((doc) => ({
      doc,
      matchedTerms: [],
    }));
  }, [documents, hasQuery, searchMatches]);

  const clampedActiveIndex =
    displayEntries.length === 0 ? 0 : Math.min(activeIndex, displayEntries.length - 1);

  useEffect(() => {
    const activeEl = optionRefs.current[clampedActiveIndex];
    if (activeEl && open) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [clampedActiveIndex, open]);

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setActiveIndex(0);
  };

  const handleTagShortcutClick = (tagName: string) => {
    setQuery(tagName);
    setActiveIndex(0);
    inputRef.current?.focus();
  };

  const handleResultClick = (event: ReactMouseEvent<HTMLAnchorElement>, url: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      setOpen(false);
      return;
    }
    event.preventDefault();
    setOpen(false);
    navigateWithViewTransitions(url);
  };

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === 'ArrowDown') {
      if (displayEntries.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % displayEntries.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      if (displayEntries.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + displayEntries.length) % displayEntries.length);
      return;
    }

    if (event.key === 'Enter') {
      const selected = displayEntries[clampedActiveIndex];
      if (!selected) return;
      event.preventDefault();
      setOpen(false);
      navigateWithViewTransitions(localizePath(selected.doc.url, activeLocale));
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      {open ? (
        <Dialog.Portal>
          <Dialog.Overlay
            className={cn(
              'fluent-smoke-blur fixed inset-0 z-50',
              !reduced &&
                'fluent-animate-fade animate-[fluent-fade-in_150ms_var(--fluent-curve-decelerate-max)_both]',
            )}
          />

          <Dialog.Content
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              inputRef.current?.focus();
            }}
            className={cn(
              'fluent-acrylic-thick fixed inset-x-0 top-[6vh] z-50 mx-auto flex max-h-[84vh] w-[calc(100%-1.5rem)] max-w-2xl flex-col overflow-hidden rounded-fluent-2xl text-fluent-fg-1 shadow-fluent-28 outline-none sm:top-[10vh]',
              !reduced &&
                'fluent-animate-dialog animate-[fluent-dialog-in_200ms_var(--fluent-curve-decelerate-max)_both]',
            )}
          >
            <Dialog.Title className="sr-only">{t.search.title}</Dialog.Title>
            <Dialog.Description className="sr-only">{t.search.emptyInitial}</Dialog.Description>

            {/* Top Fluent Search Input Bar with Bottom-Accent Focus Line */}
            <div className="relative flex items-center gap-3 border-b border-fluent-stroke-2/80 bg-fluent-bg-1/40 px-4 py-3 after:pointer-events-none after:absolute after:right-0 after:-bottom-px after:left-0 after:h-[2px] after:scale-x-0 after:bg-fluent-compound-brand after:transition-transform after:duration-200 after:ease-fluent-decelerate-max focus-within:after:scale-x-100 sm:px-5">
              <span className="fluent-acrylic-accent flex size-8 shrink-0 items-center justify-center rounded-fluent-md text-fluent-brand-fg-1">
                {status === 'loading' ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="size-4" aria-hidden="true" />
                )}
              </span>

              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder={resolvedPlaceholder}
                aria-label={t.search.inputLabel}
                autoComplete="off"
                spellCheck={false}
                className="w-full bg-transparent text-base font-medium text-fluent-fg-1 placeholder:text-fluent-fg-4 focus:outline-none focus-visible:shadow-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
              />

              {hasQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    handleQueryChange('');
                    inputRef.current?.focus();
                  }}
                  data-fluent-reveal=""
                  aria-label={t.search.clear}
                  className="fluent-focus-ring fluent-reveal flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-fluent-md text-fluent-fg-3 transition-colors duration-150 ease-fluent-easy-ease hover:bg-fluent-subtle-hover/70 hover:text-fluent-fg-1 active:bg-fluent-subtle-pressed"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}

              <Dialog.Close asChild>
                <button
                  type="button"
                  data-fluent-reveal=""
                  aria-label={t.common.close}
                  className="fluent-focus-ring fluent-acrylic-thin fluent-reveal hidden shrink-0 cursor-pointer items-center rounded-fluent-sm px-1.5 py-0.5 font-mono text-[11px] font-medium text-fluent-fg-3 transition-colors duration-150 ease-fluent-easy-ease hover:text-fluent-fg-1 sm:inline-flex"
                >
                  ESC
                </button>
              </Dialog.Close>
            </div>

            {/* Scrollable Search Results & Shortcuts */}
            <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-4 sm:py-4">
              {status === 'loading' && documents.length === 0 ? (
                <div
                  className="space-y-2 px-1 py-2"
                  aria-live="polite"
                  aria-label={t.search.loading}
                >
                  {[0, 1, 2].map((skeletonIdx) => (
                    <div
                      key={skeletonIdx}
                      className="animate-pulse rounded-fluent-lg border border-fluent-stroke-2/70 bg-fluent-bg-2/50 p-4"
                    >
                      <div className="mb-2.5 flex items-center gap-2">
                        <div className="h-4 w-12 rounded-fluent-sm bg-fluent-stencil-1" />
                        <div className="h-4 w-48 rounded-fluent-sm bg-fluent-stencil-1" />
                      </div>
                      <div className="h-3.5 w-4/5 rounded-fluent-sm bg-fluent-stencil-2" />
                    </div>
                  ))}
                </div>
              ) : null}

              {status === 'error' ? (
                <div
                  role="alert"
                  className="flex flex-col items-center gap-3 rounded-fluent-lg border border-fluent-danger-border border-l-[3px] border-l-fluent-danger-accent bg-fluent-danger-bg px-5 py-7 text-center text-fluent-danger-fg"
                >
                  <AlertCircle className="size-6 text-fluent-danger-accent" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold">{t.search.error}</p>
                    {errorMessage ? <p className="text-sm opacity-90">{errorMessage}</p> : null}
                  </div>
                  <button
                    type="button"
                    onClick={loadIndex}
                    className="fluent-focus-ring inline-flex cursor-pointer items-center gap-2 rounded-fluent-md bg-fluent-brand-bg px-4 py-2 text-sm font-semibold text-fluent-fg-on-brand shadow-fluent-2 transition-colors duration-150 ease-fluent-easy-ease hover:bg-fluent-brand-bg-hover active:bg-fluent-brand-bg-pressed"
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    {activeLocale === 'zh' ? '重试' : 'Retry'}
                  </button>
                </div>
              ) : null}

              {status === 'ready' ? (
                <>
                  {/* Popular Tag Shortcuts when query is empty */}
                  {!hasQuery && popularTags.length > 0 ? (
                    <section
                      aria-label={activeLocale === 'zh' ? '热门标签' : 'Popular topics'}
                      className="mb-4 px-1"
                    >
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-fluent-fg-3 uppercase">
                        <Sparkles className="size-3.5 text-fluent-brand-fg-1" aria-hidden="true" />
                        <span>{activeLocale === 'zh' ? '热门标签' : 'Popular Topics'}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {popularTags.map((tag) => (
                          <button
                            key={tag.name}
                            type="button"
                            data-fluent-reveal=""
                            onClick={() => handleTagShortcutClick(tag.name)}
                            className="fluent-focus-ring fluent-acrylic-thin fluent-reveal inline-flex cursor-pointer items-center gap-1.5 rounded-fluent-md px-2.5 py-1 text-xs font-medium text-fluent-fg-2 transition-colors duration-150 ease-fluent-easy-ease hover:border-fluent-brand-stroke-2 hover:bg-fluent-brand-bg-2/75 hover:text-fluent-brand-fg-2 active:bg-fluent-brand-bg-2-hover"
                          >
                            <Tag className="size-3 opacity-75" aria-hidden="true" />
                            <span>{tag.name}</span>
                            <span className="rounded-fluent-sm bg-fluent-bg-3/80 px-1.5 py-0.25 text-[10px] font-semibold text-fluent-fg-3">
                              {tag.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  {/* Section Heading */}
                  {displayEntries.length > 0 ? (
                    <div className="mb-2 flex items-center justify-between px-2">
                      <span className="text-xs font-semibold tracking-wider text-fluent-fg-3 uppercase">
                        {hasQuery
                          ? interpolate(t.search.resultsCount, { count: displayEntries.length })
                          : t.home.latest}
                      </span>
                    </div>
                  ) : null}

                  {/* Results List */}
                  {displayEntries.length > 0 ? (
                    <ul
                      aria-label={hasQuery ? t.search.title : t.home.latest}
                      aria-live="polite"
                      className="space-y-1"
                    >
                      {displayEntries.map((entry, index) => {
                        const { doc, matchedTerms, matchedHeading, matchedExcerpt } = entry;
                        const isActive = index === clampedActiveIndex;
                        const localizedUrl = localizePath(doc.url, activeLocale);
                        const formattedDate = formatDate(doc.pubDate, activeLocale);
                        const formattedReadTime = formatReadingTime(
                          parseReadingTimeMinutes(doc.readingTime),
                          activeLocale,
                        );

                        return (
                          <li key={doc.id}>
                            <a
                              ref={(node) => {
                                optionRefs.current[index] = node;
                              }}
                              href={localizedUrl}
                              data-fluent-reveal=""
                              aria-current={isActive ? 'true' : undefined}
                              data-active={isActive ? 'true' : 'false'}
                              onMouseEnter={() => setActiveIndex(index)}
                              onClick={(event) => handleResultClick(event, localizedUrl)}
                              className={cn(
                                'fluent-focus-ring fluent-reveal group relative flex flex-col gap-1.5 rounded-fluent-lg border px-3.5 py-2.5 transition-[background-color,border-color,box-shadow] duration-150 ease-fluent-easy-ease',
                                isActive
                                  ? 'border-fluent-brand-stroke-2/80 bg-fluent-brand-bg-2/55 text-fluent-fg-1 shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight),var(--fluent-shadow-4)]'
                                  : 'border-transparent bg-transparent text-fluent-fg-1 hover:border-fluent-stroke-2/60 hover:bg-fluent-bg-1/45 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.05]',
                              )}
                            >
                              {isActive && (
                                <span
                                  aria-hidden="true"
                                  className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-r-full bg-fluent-compound-brand"
                                />
                              )}

                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={cn(
                                        'inline-flex shrink-0 items-center rounded-fluent-sm border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide',
                                        doc.lang === 'bilingual'
                                          ? 'border-fluent-important-border bg-fluent-important-bg text-fluent-important-fg'
                                          : 'border-fluent-stroke-2 bg-fluent-bg-3 text-fluent-fg-2',
                                      )}
                                    >
                                      {getLangLabel(doc.lang, t)}
                                    </span>
                                    <span className="font-display text-sm font-semibold text-fluent-fg-1 sm:text-[15px]">
                                      <HighlightedText text={doc.title} terms={matchedTerms} />
                                    </span>
                                  </div>

                                  {/* Description or contextual excerpt snippet */}
                                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fluent-fg-3 sm:text-[13px]">
                                    <HighlightedText
                                      text={matchedExcerpt ?? doc.description}
                                      terms={matchedTerms}
                                    />
                                  </p>

                                  {/* Matched heading badge when search matched a section heading */}
                                  {matchedHeading ? (
                                    <div className="mt-1.5 inline-flex max-w-full items-center gap-1 rounded-fluent-sm border border-fluent-stroke-2 bg-fluent-bg-2 px-2 py-0.5 text-[11px] font-medium text-fluent-fg-2">
                                      <Hash
                                        className="size-3 shrink-0 text-fluent-brand-fg-1"
                                        aria-hidden="true"
                                      />
                                      <span className="truncate">
                                        <HighlightedText
                                          text={matchedHeading}
                                          terms={matchedTerms}
                                        />
                                      </span>
                                    </div>
                                  ) : null}
                                </div>

                                <span
                                  className={cn(
                                    'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-fluent-md transition-colors duration-150 ease-fluent-easy-ease',
                                    isActive
                                      ? 'bg-fluent-brand-bg text-fluent-fg-on-brand'
                                      : 'bg-fluent-bg-3 text-fluent-fg-3',
                                  )}
                                  aria-hidden="true"
                                >
                                  {isActive ? (
                                    <CornerDownLeft className="size-3.5" />
                                  ) : (
                                    <ArrowUpRight className="size-3.5" />
                                  )}
                                </span>
                              </div>

                              {/* Meta & Tags row */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-fluent-fg-3">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {doc.tags.slice(0, 4).map((tag) => (
                                    <span
                                      key={tag}
                                      className="rounded-fluent-sm bg-fluent-bg-3 px-1.5 py-0.5 font-medium text-fluent-fg-3"
                                    >
                                      #<HighlightedText text={tag} terms={matchedTerms} />
                                    </span>
                                  ))}
                                </div>
                                <div className="flex shrink-0 items-center gap-2.5 font-medium">
                                  <span>{formattedDate}</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="size-3" aria-hidden="true" />
                                    {formattedReadTime}
                                  </span>
                                </div>
                              </div>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  ) : hasQuery ? (
                    <div className="fluent-mica-card flex flex-col items-center gap-3 rounded-fluent-lg px-6 py-9 text-center">
                      <span className="fluent-acrylic-thin flex size-11 items-center justify-center rounded-fluent-lg text-fluent-fg-3">
                        <FileText className="size-5" aria-hidden="true" />
                      </span>
                      <div className="space-y-1">
                        <p className="font-display text-base font-semibold text-fluent-fg-1">
                          {interpolate(t.search.noResults, { query: trimmedQuery })}
                        </p>
                        <p className="text-sm text-fluent-fg-3">{t.search.noResultsHint}</p>
                      </div>
                      {popularTags.length > 0 ? (
                        <div className="mt-1 flex flex-wrap justify-center gap-1.5">
                          {popularTags.slice(0, 5).map((tag) => (
                            <button
                              key={tag.name}
                              type="button"
                              data-fluent-reveal=""
                              onClick={() => handleTagShortcutClick(tag.name)}
                              className="fluent-focus-ring fluent-acrylic-accent fluent-reveal cursor-pointer rounded-fluent-md px-2.5 py-1 text-xs font-semibold text-fluent-brand-fg-2 transition-colors duration-150 ease-fluent-easy-ease hover:border-fluent-brand-stroke-1"
                            >
                              #{tag.name}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="fluent-mica-card rounded-fluent-lg px-6 py-8 text-center text-sm text-fluent-fg-3">
                      {t.home.emptyTitle}
                    </div>
                  )}
                </>
              ) : null}
            </div>

            {/* Keyboard Legend Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-fluent-stroke-2/80 bg-fluent-bg-2/40 px-4 py-2.5 text-xs text-fluent-fg-3 sm:px-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded-fluent-sm border border-fluent-stroke-1/80 bg-fluent-bg-1/75 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fluent-fg-2 shadow-fluent-2">
                    ↑
                  </kbd>
                  <kbd className="rounded-fluent-sm border border-fluent-stroke-1/80 bg-fluent-bg-1/75 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fluent-fg-2 shadow-fluent-2">
                    ↓
                  </kbd>
                  <span>{t.search.navigate}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded-fluent-sm border border-fluent-stroke-1/80 bg-fluent-bg-1/75 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fluent-fg-2 shadow-fluent-2">
                    ↵
                  </kbd>
                  <span>{t.search.open}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded-fluent-sm border border-fluent-stroke-1/80 bg-fluent-bg-1/75 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fluent-fg-2 shadow-fluent-2">
                    Esc
                  </kbd>
                  <span>{t.search.close}</span>
                </span>
              </div>
              <span className="font-mono text-[11px]">
                {interpolate(t.search.indexedCount, { count: documents.length })}
              </span>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      ) : null}
    </Dialog.Root>
  );
}
