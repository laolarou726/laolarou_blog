import { FolderOpen, RotateCcw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Input } from '@/components/ui/input';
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
    <div className={cn('space-y-5', className)}>
      {/* Clean Compact Frosted Acrylic Filter Strip */}
      <div className="fluent-acrylic-thin flex flex-col gap-3 rounded-fluent-xl px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <fieldset className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0">
          <legend className="sr-only">{messages.posts.filterRegionLabel}</legend>

          {/* "All" Pill */}
          <button
            type="button"
            aria-pressed={selectedTagSlug === null}
            onClick={() => setSelectedTagSlug(null)}
            className={cn(
              'relative isolate inline-flex cursor-pointer items-center rounded-fluent-circular px-3 py-1 text-xs font-medium transition-colors duration-150 sm:text-sm',
              selectedTagSlug === null
                ? 'bg-fluent-brand-bg font-semibold text-fluent-fg-on-brand shadow-fluent-2'
                : 'text-fluent-fg-2 hover:bg-fluent-subtle-hover/70 hover:text-fluent-fg-1',
            )}
          >
            <span>{messages.posts.allTags}</span>
          </button>

          {/* Topic Pills */}
          {allTags.map((tag) => {
            const isSelected = selectedTagSlug === tag.slug;
            return (
              <button
                key={tag.slug}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedTagSlug(isSelected ? null : tag.slug)}
                className={cn(
                  'relative isolate inline-flex cursor-pointer items-center rounded-fluent-circular px-3 py-1 text-xs font-medium transition-colors duration-150 sm:text-sm',
                  isSelected
                    ? 'bg-fluent-brand-bg font-semibold text-fluent-fg-on-brand shadow-fluent-2'
                    : 'text-fluent-fg-2 hover:bg-fluent-subtle-hover/70 hover:text-fluent-fg-1',
                )}
              >
                <span>{tag.name}</span>
              </button>
            );
          })}

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleReset}
              className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-fluent-circular px-2.5 py-1 text-xs font-medium text-fluent-brand-fg-1 transition-colors duration-150 hover:text-fluent-brand-fg-2"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {messages.posts.reset}
            </button>
          ) : null}
        </fieldset>

        {/* Quiet Inline Keyword Filter */}
        <div className="relative w-full shrink-0 sm:w-56">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 z-10 h-3.5 w-3.5 -translate-y-1/2 text-fluent-fg-3"
            aria-hidden="true"
          />
          <Input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={messages.posts.filterPlaceholder}
            aria-label={messages.posts.filterLabel}
            className="h-8 pr-7 pl-8 text-xs sm:text-sm"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={messages.search.clear}
              className="absolute top-1/2 right-1.5 z-10 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-fluent-sm text-fluent-fg-3 transition-colors duration-150 hover:bg-fluent-subtle-hover hover:text-fluent-fg-1"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Responsive Fluent Card Grid or Empty State */}
      {filteredPosts.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {filteredPosts.map((post) => (
            <div key={post.id} className="h-full">
              <PostCard post={post} variant="default" locale={locale} />
            </div>
          ))}
        </div>
      ) : (
        <div className="fluent-mica-card flex flex-col items-center gap-4 rounded-fluent-2xl px-6 py-12 text-center">
          <span className="fluent-acrylic-thin flex h-11 w-11 items-center justify-center rounded-fluent-xl text-fluent-fg-2">
            <FolderOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-fluent-fg-1 sm:text-lg">
              {messages.posts.noResults}
            </h3>
            <p className="max-w-md text-sm text-fluent-fg-3">{messages.posts.noResultsHint}</p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex cursor-pointer items-center gap-2 rounded-fluent-md bg-fluent-brand-bg px-4 py-2 text-sm font-semibold text-fluent-fg-on-brand shadow-fluent-2 transition-colors duration-150 hover:bg-fluent-brand-bg-hover active:bg-fluent-brand-bg-pressed"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {messages.posts.reset}
          </button>
        </div>
      )}
    </div>
  );
}
