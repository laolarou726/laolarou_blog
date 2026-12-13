import {
  AlertCircle,
  ArrowUpRight,
  CornerDownLeft,
  FileText,
  Hash,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { Skeleton } from '@/components/ui/skeleton';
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

function resolveSearchDocUrl(doc: SearchDocument, activeLocale: Locale): string {
  if (doc.lang === 'bilingual') {
    return localizePath(doc.url, activeLocale);
  }
  return doc.url;
}

function HighlightedText({ text, terms }: { text: string; terms: readonly string[] }) {
  const segments = useMemo(() => splitHighlightSegments(text, terms), [text, terms]);

  return (
    <>
      {segments.map((segment, idx) =>
        segment.highlighted ? (
          <mark
            key={`${idx}-${segment.text}`}
            className="rounded-[4px] bg-[var(--lab-sand)] px-0.5 font-medium text-[var(--lab-ink)]"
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
  const searchInputId = useId();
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
  const [langFilter, setLangFilter] = useState<'all' | 'en' | 'zh'>('all');

  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const keyboardNavRef = useRef(false);
  const lastCompositionEndAtRef = useRef<number | null>(null);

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
        setLangFilter('all');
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

  const scopedDocuments = useMemo(() => {
    if (langFilter === 'en') {
      return documents.filter((doc) => doc.lang === 'en' || doc.lang === 'bilingual');
    }
    if (langFilter === 'zh') {
      return documents.filter((doc) => doc.lang === 'zh' || doc.lang === 'bilingual');
    }
    return documents;
  }, [documents, langFilter]);

  const searchMatches: SearchMatch[] = useMemo(() => {
    if (!hasQuery) return [];
    return searchDocuments(scopedDocuments, trimmedQuery);
  }, [scopedDocuments, hasQuery, trimmedQuery]);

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
    const baseDocs =
      langFilter === 'all'
        ? documents.filter((doc) => doc.lang === activeLocale || doc.lang === 'bilingual')
        : scopedDocuments;
    return baseDocs.slice(0, RECENT_POSTS_LIMIT).map((doc) => ({
      doc,
      matchedTerms: [],
    }));
  }, [activeLocale, documents, hasQuery, langFilter, scopedDocuments, searchMatches]);

  const clampedActiveIndex =
    displayEntries.length === 0 ? 0 : Math.min(activeIndex, displayEntries.length - 1);

  useEffect(() => {
    if (!keyboardNavRef.current) return;
    keyboardNavRef.current = false;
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
      keyboardNavRef.current = true;
      setActiveIndex((prev) => (prev + 1) % displayEntries.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      if (displayEntries.length === 0) return;
      event.preventDefault();
      keyboardNavRef.current = true;
      setActiveIndex((prev) => (prev - 1 + displayEntries.length) % displayEntries.length);
      return;
    }

    if (event.key === 'Enter') {
      if (
        lastCompositionEndAtRef.current !== null &&
        Math.abs(event.nativeEvent.timeStamp - lastCompositionEndAtRef.current) < 50
      ) {
        return;
      }

      const selected = displayEntries[clampedActiveIndex];
      if (!selected) return;
      event.preventDefault();
      setOpen(false);
      navigateWithViewTransitions(resolveSearchDocUrl(selected.doc, activeLocale));
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {open ? (
        <DialogContent
          variant="command"
          showCloseButton={false}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
          className="rounded-[12px] border border-[var(--lab-rule-strong)] bg-[var(--lab-paper)] text-[var(--lab-ink)] shadow-fluent-28"
        >
          <DialogTitle className="sr-only">{t.search.title}</DialogTitle>
          <DialogDescription className="sr-only">{t.search.emptyInitial}</DialogDescription>

          {/* Top Search Input Bar */}
          <div className="relative flex items-center gap-2 border-b border-[var(--lab-rule)] bg-[var(--lab-surface)] px-4 py-2.5 after:pointer-events-none after:absolute after:right-0 after:-bottom-px after:left-0 after:h-[1.5px] after:scale-x-0 after:bg-[var(--lab-taupe)] after:transition-transform after:duration-200 focus-within:after:scale-x-100 sm:px-5">
            <label htmlFor={searchInputId} className="sr-only">
              {t.search.inputLabel}
            </label>
            <Input
              ref={inputRef}
              id={searchInputId}
              variant="ghost"
              type="search"
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              onCompositionEnd={(event) => {
                lastCompositionEndAtRef.current = event.nativeEvent.timeStamp;
              }}
              onKeyDown={handleInputKeyDown}
              placeholder={resolvedPlaceholder}
              autoComplete="off"
              spellCheck={false}
              wrapperClassName="flex-1"
              className="font-sans text-[0.95rem] font-normal text-[var(--lab-ink)] placeholder:text-[var(--lab-ink-muted)] [&::-webkit-search-cancel-button]:hidden"
              startIcon={
                status === 'loading' ? (
                  <Loader2
                    className="size-4 animate-spin text-[var(--lab-taupe)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Search
                    className="size-4 text-[var(--lab-ink-muted)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )
              }
              endAction={
                hasQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleQueryChange('');
                      inputRef.current?.focus();
                    }}
                    aria-label={t.search.clear}
                    className="lab-focus-ring inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-[var(--lab-ink-muted)] transition-colors duration-150 hover:bg-[var(--lab-surface-alt)] hover:text-[var(--lab-ink)]"
                  >
                    <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                ) : null
              }
            />

            <DialogClose asChild>
              <button
                type="button"
                aria-label={t.common.close}
                className="lab-focus-ring hidden h-7 shrink-0 cursor-pointer items-center rounded-full border border-[var(--lab-rule-strong)] bg-[var(--lab-surface-alt)] px-2.5 font-mono text-[10px] leading-none font-medium text-[var(--lab-ink-muted)] transition-colors duration-200 hover:border-[var(--lab-pill-border)] hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)] sm:inline-flex"
              >
                ESC
              </button>
            </DialogClose>
          </div>

          {/* Scrollable Results & Popular Topics */}
          <div className="scroll-shadow-y scrollbar-stable flex-1 overscroll-contain px-4 py-4 sm:px-5">
            {status === 'loading' && documents.length === 0 ? (
              <div className="space-y-3 py-2" aria-live="polite" aria-label={t.search.loading}>
                {[0, 1, 2].map((skeletonIdx) => (
                  <div
                    key={skeletonIdx}
                    className="space-y-2 rounded-[12px] border border-[var(--lab-rule)] bg-[var(--lab-surface)] p-3.5"
                  >
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-4/5" />
                  </div>
                ))}
              </div>
            ) : null}

            {status === 'error' ? (
              <Alert variant="caution" role="alert" className="my-2 rounded-[12px] text-center">
                <AlertTitle className="justify-center">
                  <AlertCircle aria-hidden="true" />
                  <span>{t.search.error}</span>
                </AlertTitle>
                <AlertDescription className="flex flex-col items-center gap-3">
                  {errorMessage ? <p className="text-sm opacity-90">{errorMessage}</p> : null}
                  <button
                    type="button"
                    onClick={loadIndex}
                    className="mai-pill-primary lab-focus-ring cursor-pointer gap-1.5 px-4 py-1.5 font-sans text-[13px] font-normal"
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    <span>{activeLocale === 'zh' ? '重试' : 'Retry'}</span>
                  </button>
                </AlertDescription>
              </Alert>
            ) : null}

            {status === 'ready' ? (
              <>
                {!hasQuery && popularTags.length > 0 ? (
                  <section
                    aria-label={activeLocale === 'zh' ? '热门标签' : 'Popular topics'}
                    className="mb-5"
                  >
                    <p className="mb-2.5 font-sans text-[13px] font-normal text-[var(--lab-ink-muted)]">
                      {activeLocale === 'zh' ? '热门标签' : 'Popular topics'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {popularTags.map((tag) => (
                        <button
                          key={tag.name}
                          type="button"
                          onClick={() => handleTagShortcutClick(tag.name)}
                          className="lab-focus-ring inline-flex min-h-[var(--target-size)] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] px-3 py-1 font-sans text-[13px] font-normal text-[var(--lab-ink-secondary)] transition-colors duration-200 hover:border-[var(--lab-pill-border)] hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)]"
                        >
                          <span>#{tag.name}</span>
                          <span className="text-[12px] text-[var(--lab-ink-muted)] tabular-nums">
                            {tag.count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                ) : null}

                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lab-rule)] pb-2">
                  <span className="font-sans text-[13px] font-normal text-[var(--lab-ink-muted)]">
                    {hasQuery
                      ? interpolate(t.search.resultsCount, { count: displayEntries.length })
                      : t.home.latest}
                  </span>

                  <fieldset
                    aria-label={t.controls.languageLabel}
                    className="m-0 inline-flex items-center rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] p-0.5"
                  >
                    {(
                      [
                        { id: 'all', label: t.search.scopeAll },
                        { id: 'en', label: t.search.scopeEn },
                        { id: 'zh', label: t.search.scopeZh },
                      ] as const
                    ).map((scope) => {
                      const activeScope = langFilter === scope.id;
                      return (
                        <button
                          key={scope.id}
                          type="button"
                          aria-pressed={activeScope}
                          onClick={() => {
                            setLangFilter(scope.id);
                            setActiveIndex(0);
                          }}
                          className={cn(
                            'lab-focus-ring cursor-pointer rounded-full px-2.5 py-0.5 font-sans text-[11.5px] transition-colors duration-150',
                            activeScope
                              ? 'bg-[var(--lab-surface)] font-medium text-[var(--lab-ink)] shadow-xs'
                              : 'text-[var(--lab-ink-muted)] hover:text-[var(--lab-ink)]',
                          )}
                        >
                          {scope.label}
                        </button>
                      );
                    })}
                  </fieldset>
                </div>

                {displayEntries.length > 0 ? (
                  <ul
                    aria-label={hasQuery ? t.search.title : t.home.latest}
                    aria-live="polite"
                    className="space-y-1.5"
                  >
                    {displayEntries.map((entry, index) => {
                      const { doc, matchedTerms, matchedHeading, matchedExcerpt } = entry;
                      const isActive = index === clampedActiveIndex;
                      const localizedUrl = resolveSearchDocUrl(doc, activeLocale);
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
                            aria-label={doc.title}
                            aria-current={isActive ? 'true' : undefined}
                            data-active={isActive ? 'true' : 'false'}
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={(event) => handleResultClick(event, localizedUrl)}
                            className={cn(
                              'lab-focus-ring group relative flex flex-col gap-1.5 rounded-[12px] border px-4 py-3 transition-colors duration-150 before:absolute before:inset-y-2.5 before:left-1.5 before:w-[2.5px] before:rounded-full before:bg-[var(--lab-accent)] before:transition-opacity before:duration-150',
                              isActive
                                ? 'border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] pl-5 before:opacity-100'
                                : 'border-transparent before:opacity-0 hover:bg-[var(--lab-surface)]/70',
                            )}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <span className="font-serif text-[1.0625rem] font-normal tracking-[-0.02em] text-[var(--lab-ink)] sm:text-[1.125rem]">
                                  <HighlightedText text={doc.title} terms={matchedTerms} />
                                </span>

                                <p className="mt-1 line-clamp-2 font-sans text-[13px] leading-[1.55] text-[var(--lab-ink-secondary)]">
                                  <HighlightedText
                                    text={matchedExcerpt ?? doc.description}
                                    terms={matchedTerms}
                                  />
                                </p>

                                {matchedHeading ? (
                                  <div className="mt-1.5 inline-flex max-w-full items-center gap-1 font-sans text-[12px] font-medium text-[var(--lab-taupe)]">
                                    <Hash className="size-3 shrink-0" aria-hidden="true" />
                                    <span className="truncate">
                                      <HighlightedText text={matchedHeading} terms={matchedTerms} />
                                    </span>
                                  </div>
                                ) : null}
                              </div>

                              <span
                                className={cn(
                                  'mt-0.5 shrink-0 transition-colors duration-150',
                                  isActive
                                    ? 'text-[var(--lab-ink)]'
                                    : 'text-[var(--lab-ink-muted)]/60',
                                )}
                                aria-hidden="true"
                              >
                                {isActive ? (
                                  <CornerDownLeft className="size-3.5" strokeWidth={1.75} />
                                ) : (
                                  <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
                                )}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 font-sans text-[12px] text-[var(--lab-ink-muted)]">
                              <div className="flex flex-wrap items-center gap-2">
                                {doc.tags.slice(0, 3).map((tag) => (
                                  <span key={tag}>
                                    #<HighlightedText text={tag} terms={matchedTerms} />
                                  </span>
                                ))}
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                                <span>{formattedDate}</span>
                                <span aria-hidden="true" className="opacity-45">
                                  ·
                                </span>
                                <span>{formattedReadTime}</span>
                                <span aria-hidden="true" className="opacity-45">
                                  ·
                                </span>
                                <span>{getLangLabel(doc.lang, t)}</span>
                              </div>
                            </div>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                ) : hasQuery ? (
                  <Empty className="border-0 py-8">
                    <EmptyHeader>
                      <EmptyMedia className="rounded-full border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] text-[var(--lab-ink-muted)]">
                        <FileText className="size-5" strokeWidth={1.65} aria-hidden="true" />
                      </EmptyMedia>
                      <EmptyTitle className="font-serif text-[1.25rem] font-normal tracking-[-0.02em] text-[var(--lab-ink)]">
                        {interpolate(t.search.noResults, { query: trimmedQuery })}
                      </EmptyTitle>
                      <EmptyDescription className="font-sans text-[14px] text-[var(--lab-ink-muted)]">
                        {t.search.noResultsHint}
                      </EmptyDescription>
                    </EmptyHeader>
                    {popularTags.length > 0 ? (
                      <EmptyContent>
                        {popularTags.slice(0, 5).map((tag) => (
                          <button
                            key={tag.name}
                            type="button"
                            onClick={() => handleTagShortcutClick(tag.name)}
                            className="lab-focus-ring inline-flex min-h-[var(--target-size)] cursor-pointer items-center rounded-full border border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] px-3 py-1 font-sans text-[13px] font-normal text-[var(--lab-ink-secondary)] transition-colors duration-200 hover:border-[var(--lab-pill-border)] hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)]"
                          >
                            #{tag.name}
                          </button>
                        ))}
                      </EmptyContent>
                    ) : null}
                  </Empty>
                ) : (
                  <Empty className="border-0 py-8">
                    <EmptyHeader>
                      <EmptyTitle className="font-serif text-[1.25rem] font-normal text-[var(--lab-ink)]">
                        {t.home.emptyTitle}
                      </EmptyTitle>
                    </EmptyHeader>
                  </Empty>
                )}
              </>
            ) : null}
          </div>

          {/* Keyboard Legend Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--lab-rule)] bg-[var(--lab-surface-alt)]/75 px-4 py-2.5 font-sans text-[12px] text-[var(--lab-ink-muted)] sm:px-5">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <KbdGroup>
                  <Kbd className="rounded-full border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] text-[var(--lab-ink-secondary)]">
                    ↑
                  </Kbd>
                  <Kbd className="rounded-full border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] text-[var(--lab-ink-secondary)]">
                    ↓
                  </Kbd>
                </KbdGroup>
                <span>{t.search.navigate}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd className="rounded-full border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] text-[var(--lab-ink-secondary)]">
                  ↵
                </Kbd>
                <span>{t.search.open}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd className="rounded-full border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] px-2 text-[var(--lab-ink-secondary)]">
                  Esc
                </Kbd>
                <span>{t.search.close}</span>
              </span>
            </div>
            <span className="tabular-nums">
              {interpolate(t.search.indexedCount, { count: documents.length })}
            </span>
          </div>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
