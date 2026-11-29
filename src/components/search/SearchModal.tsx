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
import { AnimatePresence, motion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';

import { useM3ReducedMotion } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';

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

function getLangLabel(lang: PostLang): string {
  switch (lang) {
    case 'zh':
      return '中文';
    case 'bilingual':
      return 'EN·中';
    default:
      return 'EN';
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
            className="rounded-m3-xs bg-primary-container px-0.5 font-semibold text-on-primary-container"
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
  placeholder = 'Search posts, tags, headings… / 搜索文章、标签、标题…',
}: SearchModalProps) {
  const reduced = useM3ReducedMotion();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [documents, setDocuments] = useState<SearchDocument[]>(
    () => cachedDocumentsByUrl.get(indexUrl) ?? [],
  );
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(() =>
    cachedDocumentsByUrl.has(indexUrl) ? 'ready' : 'idle',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLAnchorElement | null>>([]);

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
        setErrorMessage(error instanceof Error ? error.message : 'Unable to load search index.');
      });
  }, [indexUrl]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen && (status === 'idle' || status === 'error')) {
        loadIndex();
      }
      setOpen(nextOpen);
    },
    [loadIndex, status],
  );

  // Global keyboard shortcut (Cmd+K / Ctrl+K), custom 'open-search-modal' event,
  // and ClientRouter navigation preparation close handler (persisted across navigations).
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

    const handleBeforePreparation = () => {
      setOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(OPEN_SEARCH_MODAL_EVENT, handleCustomOpen);
    document.addEventListener('astro:before-preparation', handleBeforePreparation);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(OPEN_SEARCH_MODAL_EVENT, handleCustomOpen);
      document.removeEventListener('astro:before-preparation', handleBeforePreparation);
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
      navigateWithViewTransitions(selected.doc.url);
    }
  };

  const fastEffectsTransition = reduced ? { duration: 0 } : getM3Spring('fastEffects');
  const fastSpatialTransition = reduced ? { duration: 0 } : getM3Spring('fastSpatial');

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <AnimatePresence
        onExitComplete={() => {
          setQuery('');
          setActiveIndex(0);
        }}
      >
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-on-surface/35 backdrop-blur-sm"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1, transition: fastEffectsTransition }}
                exit={{ opacity: 0, transition: fastEffectsTransition }}
              />
            </Dialog.Overlay>

            <Dialog.Content
              asChild
              forceMount
              onOpenAutoFocus={(event) => {
                event.preventDefault();
                inputRef.current?.focus();
              }}
            >
              <motion.div
                className="fixed inset-x-0 top-[6vh] z-50 mx-auto flex max-h-[84vh] w-[calc(100%-1.5rem)] max-w-2xl flex-col overflow-hidden rounded-[28px] border border-outline-variant/80 bg-surface-container-high text-on-surface shadow-m3-4 outline-none sm:top-[10vh]"
                initial={reduced ? false : { opacity: 0, y: -18, scale: 0.96 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: fastSpatialTransition,
                }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0 } }
                    : {
                        opacity: 0,
                        y: -10,
                        scale: 0.97,
                        transition: fastEffectsTransition,
                      }
                }
              >
                <Dialog.Title className="sr-only">Search Articles</Dialog.Title>
                <Dialog.Description className="sr-only">
                  Instant bilingual search across post titles, tags, headings, and excerpts.
                </Dialog.Description>

                {/* Top M3 Search Input Bar */}
                <div className="flex items-center gap-3 border-b border-outline-variant/70 bg-surface-container-highest/50 px-4 py-3.5 sm:px-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                    {status === 'loading' ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>

                  <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(event) => handleQueryChange(event.target.value)}
                    onKeyDown={handleInputKeyDown}
                    placeholder={placeholder}
                    aria-label="Search blog posts"
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full bg-transparent text-base font-medium text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                  />

                  {hasQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleQueryChange('');
                        inputRef.current?.focus();
                      }}
                      aria-label="Clear search query"
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}

                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close search dialog"
                      className="hidden shrink-0 cursor-pointer items-center rounded-m3-sm border border-outline-variant bg-surface-container px-2 py-1 font-mono text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface sm:inline-flex"
                    >
                      ESC
                    </button>
                  </Dialog.Close>
                </div>

                {/* Scrollable Search Results & Shortcuts */}
                <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-4 sm:py-4">
                  {status === 'loading' && documents.length === 0 ? (
                    <div className="space-y-2.5 px-1 py-2" aria-live="polite">
                      {[0, 1, 2].map((skeletonIdx) => (
                        <div
                          key={skeletonIdx}
                          className="animate-pulse rounded-m3-lg bg-surface-container p-4"
                        >
                          <div className="mb-2.5 flex items-center gap-2">
                            <div className="h-4 w-12 rounded-full bg-surface-container-highest" />
                            <div className="h-4 w-48 rounded-m3-sm bg-surface-container-highest" />
                          </div>
                          <div className="h-3.5 w-4/5 rounded-m3-sm bg-surface-container-highest/80" />
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {status === 'error' ? (
                    <div
                      role="alert"
                      className="flex flex-col items-center gap-3 rounded-m3-lg border border-error/25 bg-error-container/50 px-5 py-8 text-center text-on-error-container"
                    >
                      <AlertCircle className="h-7 w-7 text-error" aria-hidden="true" />
                      <div className="space-y-1">
                        <p className="font-display text-base font-semibold">
                          Could not load the search index
                        </p>
                        <p className="text-sm opacity-85">
                          {errorMessage ?? 'Please check your connection and try again.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={loadIndex}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-m3-1 transition-transform active:scale-95"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Retry
                      </button>
                    </div>
                  ) : null}

                  {status === 'ready' ? (
                    <>
                      {/* Popular Tag Shortcuts when query is empty */}
                      {!hasQuery && popularTags.length > 0 ? (
                        <section aria-label="Popular topics" className="mb-4 px-1">
                          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-on-surface-variant uppercase">
                            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                            <span>Popular Topics · 热门标签</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {popularTags.map((tag) => (
                              <motion.button
                                key={tag.name}
                                type="button"
                                whileHover={reduced ? undefined : { scale: 1.04 }}
                                whileTap={reduced ? undefined : { scale: 0.95 }}
                                transition={fastSpatialTransition}
                                onClick={() => handleTagShortcutClick(tag.name)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-outline-variant/70 bg-surface-container px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:border-primary/40 hover:bg-primary-container hover:text-on-primary-container"
                              >
                                <Tag className="h-3 w-3 opacity-75" aria-hidden="true" />
                                <span>{tag.name}</span>
                                <span className="rounded-full bg-surface-container-highest/80 px-1.5 py-0.25 text-[10px] font-semibold text-on-surface-variant">
                                  {tag.count}
                                </span>
                              </motion.button>
                            ))}
                          </div>
                        </section>
                      ) : null}

                      {/* Section Heading */}
                      {displayEntries.length > 0 ? (
                        <div className="mb-2 flex items-center justify-between px-2">
                          <span className="text-xs font-semibold tracking-wider text-on-surface-variant uppercase">
                            {hasQuery
                              ? `Results (${displayEntries.length})`
                              : 'Recent Articles · 最新文章'}
                          </span>
                          {hasQuery ? (
                            <span className="text-xs text-on-surface-variant">
                              Ranked by relevance
                            </span>
                          ) : null}
                        </div>
                      ) : null}

                      {/* Results List */}
                      {displayEntries.length > 0 ? (
                        <ul
                          aria-label={hasQuery ? 'Search results' : 'Recent articles'}
                          aria-live="polite"
                          className="space-y-1.5"
                        >
                          {displayEntries.map((entry, index) => {
                            const { doc, matchedTerms, matchedHeading, matchedExcerpt } = entry;
                            const isActive = index === clampedActiveIndex;

                            return (
                              <li key={doc.id}>
                                <a
                                  ref={(node) => {
                                    optionRefs.current[index] = node;
                                  }}
                                  href={doc.url}
                                  aria-current={isActive ? 'true' : undefined}
                                  data-active={isActive ? 'true' : 'false'}
                                  onMouseEnter={() => setActiveIndex(index)}
                                  onClick={(event) => handleResultClick(event, doc.url)}
                                  className={cn(
                                    'group flex flex-col gap-1.5 rounded-m3-lg border px-3.5 py-3 transition-colors duration-150',
                                    isActive
                                      ? 'border-primary/40 bg-primary-container/55 text-on-surface shadow-m3-1'
                                      : 'border-transparent bg-surface-container/60 text-on-surface hover:bg-surface-container',
                                  )}
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span
                                          className={cn(
                                            'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide',
                                            doc.lang === 'bilingual'
                                              ? 'bg-tertiary-container text-on-tertiary-container'
                                              : 'bg-secondary-container text-on-secondary-container',
                                          )}
                                        >
                                          {getLangLabel(doc.lang)}
                                        </span>
                                        <span className="font-display text-sm font-bold text-on-surface sm:text-[15px]">
                                          <HighlightedText text={doc.title} terms={matchedTerms} />
                                        </span>
                                      </div>

                                      {/* Description or contextual excerpt snippet */}
                                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-on-surface-variant sm:text-[13px]">
                                        <HighlightedText
                                          text={matchedExcerpt ?? doc.description}
                                          terms={matchedTerms}
                                        />
                                      </p>

                                      {/* Matched heading badge when search matched a section heading */}
                                      {matchedHeading ? (
                                        <div className="mt-1.5 inline-flex max-w-full items-center gap-1 rounded-m3-sm bg-surface-container-highest/80 px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                                          <Hash
                                            className="h-3 w-3 shrink-0 text-primary"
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
                                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors',
                                        isActive
                                          ? 'bg-primary text-on-primary'
                                          : 'bg-surface-container-highest text-on-surface-variant',
                                      )}
                                      aria-hidden="true"
                                    >
                                      {isActive ? (
                                        <CornerDownLeft className="h-3.5 w-3.5" />
                                      ) : (
                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                      )}
                                    </span>
                                  </div>

                                  {/* Meta & Tags row */}
                                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-on-surface-variant">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {doc.tags.slice(0, 4).map((tag) => (
                                        <span
                                          key={tag}
                                          className="rounded-full bg-surface-container-highest/75 px-2 py-0.5 font-medium text-on-surface-variant"
                                        >
                                          #<HighlightedText text={tag} terms={matchedTerms} />
                                        </span>
                                      ))}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2.5 font-medium">
                                      <span>{doc.formattedDate}</span>
                                      <span className="inline-flex items-center gap-1">
                                        <Clock className="h-3 w-3" aria-hidden="true" />
                                        {doc.readingTime}
                                      </span>
                                    </div>
                                  </div>
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      ) : hasQuery ? (
                        <div className="flex flex-col items-center gap-3 rounded-m3-lg bg-surface-container/70 px-6 py-10 text-center">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
                            <FileText className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div className="space-y-1">
                            <p className="font-display text-base font-bold text-on-surface">
                              No matches for &ldquo;{trimmedQuery}&rdquo;
                            </p>
                            <p className="text-sm text-on-surface-variant">
                              Try a shorter English or Chinese keyword, or jump straight to a topic:
                            </p>
                          </div>
                          {popularTags.length > 0 ? (
                            <div className="mt-1 flex flex-wrap justify-center gap-1.5">
                              {popularTags.slice(0, 5).map((tag) => (
                                <button
                                  key={tag.name}
                                  type="button"
                                  onClick={() => handleTagShortcutClick(tag.name)}
                                  className="cursor-pointer rounded-full bg-secondary-container px-3 py-1 text-xs font-semibold text-on-secondary-container transition-colors hover:bg-primary-container hover:text-on-primary-container"
                                >
                                  #{tag.name}
                                </button>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <div className="rounded-m3-lg bg-surface-container/70 px-6 py-8 text-center text-sm text-on-surface-variant">
                          No published articles available yet.
                        </div>
                      )}
                    </>
                  ) : null}
                </div>

                {/* Keyboard Legend Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/70 bg-surface-container px-4 py-2.5 text-xs text-on-surface-variant sm:px-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <kbd className="rounded-m3-xs border border-outline-variant bg-surface-container-lowest px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                        ↑
                      </kbd>
                      <kbd className="rounded-m3-xs border border-outline-variant bg-surface-container-lowest px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                        ↓
                      </kbd>
                      <span>Navigate</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <kbd className="rounded-m3-xs border border-outline-variant bg-surface-container-lowest px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                        ↵
                      </kbd>
                      <span>Open</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <kbd className="rounded-m3-xs border border-outline-variant bg-surface-container-lowest px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                        Esc
                      </kbd>
                      <span>Close</span>
                    </span>
                  </div>
                  <span className="font-mono text-[11px]">
                    {documents.length} {documents.length === 1 ? 'post' : 'posts'} indexed
                  </span>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}
