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
      {/* Warm Oat Matte Filter Toolbar */}
      <div className="space-y-3.5 rounded-xl border border-lab-rule bg-lab-surface/85 px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex w-full items-center rounded-lg border border-lab-rule-control bg-lab-canvas px-3 transition-colors focus-within:border-lab-ink sm:max-w-sm">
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
              className="min-h-10 w-full bg-transparent px-2.5 py-1.5 text-sm text-lab-ink placeholder:text-lab-ink-4 focus:outline-none focus-visible:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={messages.search.clear}
                className="lab-focus-ring flex min-h-7 min-w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-lab-ink-3 transition-colors duration-150 hover:text-lab-ink"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-4 text-xs text-lab-ink-3">
            <output aria-live="polite" className="font-mono tabular-nums">
              {filteredPosts.length} / {posts.length}
            </output>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleReset}
                className="lab-focus-ring inline-flex min-h-7 cursor-pointer items-center gap-1.5 font-medium text-lab-accent-ink hover:underline"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>{messages.posts.reset}</span>
              </button>
            ) : null}
          </div>
        </div>

        <fieldset className="m-0 flex flex-wrap-balanced items-center gap-x-5 gap-y-1.5 border-0 border-t border-lab-rule pt-2.5 p-0">
          <legend className="sr-only">{messages.posts.filterRegionLabel}</legend>

          <button
            type="button"
            aria-pressed={selectedTagSlug === null}
            onClick={() => setSelectedTagSlug(null)}
            className={cn(
              'lab-focus-ring inline-flex min-h-8 cursor-pointer items-center gap-1.5 border-b-2 py-1 text-[0.8125rem] transition-colors duration-150',
              selectedTagSlug === null
                ? 'border-lab-accent font-medium text-lab-ink'
                : 'border-transparent text-lab-ink-3 hover:text-lab-ink',
            )}
          >
            <span>{messages.posts.allTags}</span>
            <span className="font-mono text-[11px] text-lab-ink-4 tabular-nums">
              {posts.length}
            </span>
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
                  'lab-focus-ring inline-flex min-h-8 cursor-pointer items-center gap-1.5 border-b-2 py-1 text-[0.8125rem] transition-colors duration-150',
                  isSelected
                    ? 'border-lab-accent font-medium text-lab-ink'
                    : 'border-transparent text-lab-ink-3 hover:text-lab-ink',
                )}
              >
                <span>{tag.name}</span>
                <span className="font-mono text-[11px] text-lab-ink-4 tabular-nums">
                  {tag.count}
                </span>
              </button>
            );
          })}
        </fieldset>
      </div>

      {/* Editorial Publication List or Clean Empty State */}
      {filteredPosts.length > 0 ? (
        // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Restore Safari list semantics with list-style: none
        <ul role="list" className="divide-y divide-lab-rule border-t border-lab-rule">
          {filteredPosts.map((post) => (
            <li key={post.id}>
              <PostCard post={post} variant="default" locale={locale} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-4 border-t border-b border-lab-rule py-16 text-center">
          <FolderOpen className="size-6 text-lab-ink-3" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-medium text-lab-ink">
              {messages.posts.noResults}
            </h3>
            <p className="max-w-md text-sm text-lab-ink-3">{messages.posts.noResultsHint}</p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="lab-focus-ring inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg bg-lab-ink px-4 py-2 text-xs font-medium text-lab-canvas transition-opacity duration-150 hover:opacity-90"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>{messages.posts.reset}</span>
          </button>
        </div>
      )}
    </div>
  );
}
