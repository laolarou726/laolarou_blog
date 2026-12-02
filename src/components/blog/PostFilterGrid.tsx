import { FolderOpen, RotateCcw, Search, X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';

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
  const filterInputId = useId();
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
    <div className={cn('space-y-10', className)}>
      {/* Crisp White-on-Ivory Filter Panel */}
      <div className="mai-card space-y-5 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-md">
            <label htmlFor={filterInputId} className="sr-only">
              {messages.posts.filterLabel}
            </label>
            <div className="relative flex items-center rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-4 transition-colors duration-200 focus-within:border-[var(--lab-pill-border)] focus-within:bg-[var(--lab-surface)]">
              <Search className="size-4 shrink-0 text-[var(--lab-ink-muted)]" aria-hidden="true" />
              <input
                id={filterInputId}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={messages.posts.filterPlaceholder}
                className="h-10 w-full bg-transparent px-3 font-sans text-[14px] text-[var(--lab-ink)] placeholder:text-[var(--lab-ink-muted)] focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={messages.search.clear}
                  className="lab-focus-ring inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--lab-ink-muted)] transition-colors duration-150 hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)]"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <output
              aria-live="polite"
              className="rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-3 py-1 font-sans text-[13px] text-[var(--lab-ink-muted)] tabular-nums"
            >
              {filteredPosts.length} / {posts.length}
            </output>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleReset}
                className="mai-pill-outline lab-focus-ring h-8 cursor-pointer gap-1.5 px-3.5 font-sans text-[13px] font-normal"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>{messages.posts.reset}</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Rounded-full Pill Tag Filters */}
        <fieldset
          aria-label={messages.posts.filterRegionLabel}
          className="m-0 flex flex-wrap items-center gap-2 border-0 border-t border-[var(--lab-rule)] p-0 pt-4"
        >
          <button
            type="button"
            aria-pressed={selectedTagSlug === null}
            onClick={() => setSelectedTagSlug(null)}
            className={cn(
              'lab-focus-ring h-8 cursor-pointer gap-1.5 px-3.5 font-sans text-[13px] font-normal',
              selectedTagSlug === null ? 'mai-pill-primary' : 'mai-pill-outline',
            )}
          >
            <span>{messages.posts.allTags}</span>
            <span className="text-[12px] opacity-65 tabular-nums">{posts.length}</span>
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
                  'lab-focus-ring h-8 cursor-pointer gap-1.5 px-3.5 font-sans text-[13px] font-normal',
                  isSelected ? 'mai-pill-primary' : 'mai-pill-outline',
                )}
              >
                <span>{tag.name}</span>
                <span className="text-[12px] opacity-65 tabular-nums">{tag.count}</span>
              </button>
            );
          })}
        </fieldset>
      </div>

      {/* Frameless Editorial Article Grid or Calm Empty State */}
      {filteredPosts.length > 0 ? (
        // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Restore Safari list semantics with list-style: none
        <ul role="list" className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map((post, index) => (
            <li key={post.id} className={index >= 6 ? 'defer-offscreen' : undefined}>
              <PostCard post={post} variant="default" locale={locale} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mai-card flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-full bg-[var(--lab-surface-alt)] text-[var(--lab-ink-muted)]">
            <FolderOpen className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-serif text-[1.5rem] font-normal tracking-[-0.03em] text-[var(--lab-ink)]">
            {messages.posts.noResults}
          </h2>
          <p className="mt-2 max-w-md font-sans text-[14.5px] leading-relaxed text-[var(--lab-ink-muted)]">
            {messages.posts.noResultsHint}
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mai-pill-primary lab-focus-ring mt-6 h-10 cursor-pointer gap-2 px-5 font-sans text-[14px] font-normal"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>{messages.posts.reset}</span>
          </button>
        </div>
      )}
    </div>
  );
}
