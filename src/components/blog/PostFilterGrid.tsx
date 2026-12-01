import { FolderOpen, RotateCcw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DEFAULT_LOCALE, getMessages, type Locale } from '@/i18n';
import { cn } from '@/lib/utils';

import { PostCard } from './PostCard';
import { slugifyTag } from './slugify';
import type { PostCardItem, TagFilterItem } from './types';

export interface PostFilterGridProps {
  posts: PostCardItem[];
  allTags: TagFilterItem[];
  initialTag?: string;
  locale?: Locale;
  className?: string;
}

function normalizeInitialTag(initialTag?: string): string | null {
  if (!initialTag) return null;
  const normalized = slugifyTag(initialTag);
  if (!normalized || normalized === 'all') return null;
  return normalized;
}

export function PostFilterGrid({
  posts,
  allTags,
  initialTag,
  locale = DEFAULT_LOCALE,
  className,
}: PostFilterGridProps) {
  const messages = getMessages(locale);
  const [selectedTagSlug, setSelectedTagSlug] = useState<string | null>(() =>
    normalizeInitialTag(initialTag),
  );
  const [query, setQuery] = useState('');

  const trimmedQuery = query.trim();

  const filteredPosts = useMemo(() => {
    const normalizedQuery = trimmedQuery.toLowerCase();

    return posts.filter((post) => {
      const matchesTag =
        !selectedTagSlug || post.tags.some((rawTag) => slugifyTag(rawTag) === selectedTagSlug);
      if (!matchesTag) return false;

      if (!normalizedQuery) return true;

      return (
        post.title.toLowerCase().includes(normalizedQuery) ||
        post.description.toLowerCase().includes(normalizedQuery) ||
        (post.category?.toLowerCase().includes(normalizedQuery) ?? false) ||
        post.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [posts, selectedTagSlug, trimmedQuery]);

  const hasActiveFilters = Boolean(selectedTagSlug || trimmedQuery);

  const handleReset = () => {
    setSelectedTagSlug(null);
    setQuery('');
  };

  return (
    <div className={cn('space-y-6', className)}>
      {/* Architectural Matte Filter Band */}
      <div className="space-y-4 border-b border-lab-rule bg-lab-surface px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex w-full items-center border-b border-lab-rule transition-colors focus-within:border-lab-ink sm:max-w-sm">
            <Search
              className="pointer-events-none size-4 shrink-0 text-lab-ink-3"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={messages.posts.filterPlaceholder}
              aria-label={messages.posts.filterLabel}
              className="min-h-9 w-full bg-transparent px-2.5 py-1.5 text-sm text-lab-ink placeholder:text-lab-ink-4 focus:outline-none focus-visible:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={messages.search.clear}
                className="lab-focus-ring flex min-h-7 min-w-7 shrink-0 cursor-pointer items-center justify-center rounded-[2px] text-lab-ink-3 transition-colors duration-150 hover:text-lab-ink"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {hasActiveFilters ? (
            <div className="flex items-center gap-4 font-mono text-xs text-lab-ink-3">
              <span className="tabular-nums">
                {filteredPosts.length} / {posts.length}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="lab-focus-ring inline-flex min-h-7 cursor-pointer items-center gap-1.5 font-medium text-lab-accent hover:underline"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>{messages.posts.reset}</span>
              </button>
            </div>
          ) : null}
        </div>

        <fieldset className="m-0 flex flex-wrap-balanced items-center gap-x-5 gap-y-2 border-0 p-0">
          <legend className="sr-only">{messages.posts.filterRegionLabel}</legend>

          <button
            type="button"
            aria-pressed={selectedTagSlug === null}
            onClick={() => setSelectedTagSlug(null)}
            className={cn(
              'lab-focus-ring inline-flex min-h-7 cursor-pointer items-center border-b-2 py-1 font-mono text-xs transition-colors duration-150',
              selectedTagSlug === null
                ? 'border-lab-accent font-semibold text-lab-ink'
                : 'border-transparent text-lab-ink-3 hover:text-lab-ink',
            )}
          >
            {messages.posts.allTags}
          </button>

          {allTags.map((tag) => {
            const isSelected = selectedTagSlug === tag.slug;
            return (
              <button
                key={tag.slug}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedTagSlug(isSelected ? null : tag.slug)}
                className={cn(
                  'lab-focus-ring inline-flex min-h-7 cursor-pointer items-center border-b-2 py-1 font-mono text-xs transition-colors duration-150',
                  isSelected
                    ? 'border-lab-accent font-semibold text-lab-ink'
                    : 'border-transparent text-lab-ink-3 hover:text-lab-ink',
                )}
              >
                {tag.name}
              </button>
            );
          })}
        </fieldset>
      </div>

      {/* Publication Ledger or Clean Empty State */}
      {filteredPosts.length > 0 ? (
        // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Restore Safari list semantics with list-style: none
        <ul role="list" className="divide-y divide-lab-rule">
          {filteredPosts.map((post) => (
            <li key={post.id}>
              <PostCard post={post} variant="default" locale={locale} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-4 border-b border-lab-rule py-16 text-center">
          <FolderOpen className="size-6 text-lab-ink-3" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold text-lab-ink">
              {messages.posts.noResults}
            </h3>
            <p className="max-w-md text-sm text-lab-ink-3">{messages.posts.noResultsHint}</p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="lab-focus-ring inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-[2px] bg-lab-ink px-4 py-2 text-xs font-semibold text-lab-canvas transition-colors duration-150 hover:bg-lab-accent hover:text-lab-on-accent"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>{messages.posts.reset}</span>
          </button>
        </div>
      )}
    </div>
  );
}
