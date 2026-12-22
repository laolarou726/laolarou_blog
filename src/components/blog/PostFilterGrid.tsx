import { FolderOpen, LayoutGrid, List, RotateCcw, Search, X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';

import { DEFAULT_LOCALE, getMessages, interpolate, type Locale } from '@/i18n';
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

const DEFAULT_VISIBLE_TAG_COUNT = 9;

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
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [tagsExpanded, setTagsExpanded] = useState(false);

  const trimmedQuery = query.trim();

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      const cat = post.category?.trim();
      if (!cat) continue;
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [posts]);

  const visibleTags = useMemo(() => {
    if (tagsExpanded || allTags.length <= DEFAULT_VISIBLE_TAG_COUNT) {
      return allTags;
    }
    const baseSlice = allTags.slice(0, DEFAULT_VISIBLE_TAG_COUNT);
    if (selectedTagSlug && !baseSlice.some((tag) => tag.slug === selectedTagSlug)) {
      const selectedTag = allTags.find((tag) => tag.slug === selectedTagSlug);
      if (selectedTag) {
        return [...baseSlice, selectedTag];
      }
    }
    return baseSlice;
  }, [allTags, selectedTagSlug, tagsExpanded]);

  const hiddenTagCount = Math.max(0, allTags.length - visibleTags.length);

  const filteredPosts = useMemo(() => {
    const normalizedQuery = trimmedQuery.toLowerCase();

    return posts.filter((post) => {
      if (selectedCategory && post.category !== selectedCategory) {
        return false;
      }

      const matchesTag =
        !selectedTagSlug || post.tags.some((rawTag) => slugifyTag(rawTag) === selectedTagSlug);
      if (!matchesTag) return false;

      if (!normalizedQuery) return true;

      return (
        post.title.toLowerCase().includes(normalizedQuery) ||
        post.description.toLowerCase().includes(normalizedQuery) ||
        (post.category?.toLowerCase().includes(normalizedQuery) ?? false) ||
        (post.series?.name.toLowerCase().includes(normalizedQuery) ?? false) ||
        post.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [posts, selectedCategory, selectedTagSlug, trimmedQuery]);

  const hasActiveFilters = Boolean(selectedTagSlug || selectedCategory || trimmedQuery);

  const handleReset = () => {
    setSelectedTagSlug(null);
    setSelectedCategory(null);
    setQuery('');
  };

  return (
    <div className={cn('space-y-9', className)}>
      {/* Crisp Compact Filter & View Toolbar */}
      <div className="mai-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="w-full sm:max-w-xs md:max-w-sm">
              <label htmlFor={filterInputId} className="sr-only">
                {messages.posts.filterLabel}
              </label>
              <div className="relative flex items-center rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-3.5 transition-colors duration-200 focus-within:border-[var(--lab-pill-border)] focus-within:bg-[var(--lab-surface)]">
                <Search
                  className="size-4 shrink-0 text-[var(--lab-ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  id={filterInputId}
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={messages.posts.filterPlaceholder}
                  className="h-9 w-full bg-transparent px-2.5 font-sans text-[14px] text-[var(--lab-ink)] placeholder:text-[var(--lab-ink-muted)] focus:outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={messages.search.clear}
                    className="lab-focus-ring inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--lab-ink-muted)] transition-colors duration-150 hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)]"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>

            {categories.length > 1 && (
              <fieldset
                aria-label={messages.posts.allCategories}
                className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0"
              >
                <button
                  type="button"
                  aria-pressed={selectedCategory === null}
                  onClick={() => setSelectedCategory(null)}
                  className={cn(
                    'lab-focus-ring inline-flex h-8 cursor-pointer items-center rounded-full border px-3 font-sans text-[12.5px] transition-colors duration-150',
                    selectedCategory === null
                      ? 'border-[var(--lab-accent-border)] bg-[var(--lab-accent-soft)] font-medium text-[var(--lab-accent-ink)]'
                      : 'border-[var(--lab-rule)] bg-transparent text-[var(--lab-ink-muted)] hover:border-[var(--lab-rule-strong)] hover:text-[var(--lab-ink)]',
                  )}
                >
                  {messages.posts.allCategories}
                </button>
                {categories.map((cat) => {
                  const active = selectedCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedCategory(active ? null : cat.name)}
                      className={cn(
                        'lab-focus-ring inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 font-sans text-[12.5px] transition-colors duration-150',
                        active
                          ? 'border-[var(--lab-accent-border)] bg-[var(--lab-accent-soft)] font-medium text-[var(--lab-accent-ink)]'
                          : 'border-[var(--lab-rule)] bg-transparent text-[var(--lab-ink-muted)] hover:border-[var(--lab-rule-strong)] hover:text-[var(--lab-ink)]',
                      )}
                    >
                      <span>{cat.name}</span>
                      <span className="text-[11px] opacity-65 tabular-nums">{cat.count}</span>
                    </button>
                  );
                })}
              </fieldset>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
            <output
              aria-live="polite"
              className="rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-3 py-1 font-sans text-[12.5px] text-[var(--lab-ink-muted)] tabular-nums"
            >
              {filteredPosts.length} / {posts.length}
            </output>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleReset}
                className="mai-pill-outline lab-focus-ring h-8 cursor-pointer gap-1.5 px-3 font-sans text-[12.5px] font-normal"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>{messages.posts.reset}</span>
              </button>
            ) : null}

            {/* View Mode Toggle: Gallery Grid vs Index List */}
            <fieldset
              aria-label={messages.posts.viewModeLabel}
              className="m-0 inline-flex items-center rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] p-0.5"
            >
              <button
                type="button"
                aria-label={messages.posts.viewGrid}
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={cn(
                  'lab-focus-ring inline-flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors duration-150',
                  viewMode === 'grid'
                    ? 'bg-[var(--lab-surface)] text-[var(--lab-ink)] shadow-xs'
                    : 'text-[var(--lab-ink-muted)] hover:text-[var(--lab-ink)]',
                )}
              >
                <LayoutGrid className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={messages.posts.viewList}
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={cn(
                  'lab-focus-ring inline-flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors duration-150',
                  viewMode === 'list'
                    ? 'bg-[var(--lab-surface)] text-[var(--lab-ink)] shadow-xs'
                    : 'text-[var(--lab-ink-muted)] hover:text-[var(--lab-ink)]',
                )}
              >
                <List className="size-3.5" aria-hidden="true" />
              </button>
            </fieldset>
          </div>
        </div>

        {/* Compact Top-9 Pill Tag Ribbon with Expand Toggle */}
        <fieldset
          aria-label={messages.posts.filterRegionLabel}
          className="m-0 flex flex-wrap items-center gap-1.5 border-0 border-t border-[var(--lab-rule)] p-0 pt-3.5"
        >
          <button
            type="button"
            aria-pressed={selectedTagSlug === null}
            onClick={() => setSelectedTagSlug(null)}
            className={cn(
              'lab-focus-ring h-7 cursor-pointer gap-1.5 px-3 font-sans text-[12.5px] font-normal',
              selectedTagSlug === null ? 'mai-pill-primary' : 'mai-pill-outline',
            )}
          >
            <span>{messages.posts.allTags}</span>
            <span className="text-[11.5px] opacity-65 tabular-nums">{posts.length}</span>
          </button>

          {visibleTags.map((tag) => {
            const isSelected = selectedTagSlug === tag.slug;
            return (
              <button
                key={tag.slug}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedTagSlug(isSelected ? null : tag.slug)}
                className={cn(
                  'lab-focus-ring h-7 cursor-pointer gap-1.5 px-3 font-sans text-[12.5px] font-normal',
                  isSelected ? 'mai-pill-primary' : 'mai-pill-outline',
                )}
              >
                <span>{tag.name}</span>
                <span className="text-[11.5px] opacity-65 tabular-nums">{tag.count}</span>
              </button>
            );
          })}

          {allTags.length > DEFAULT_VISIBLE_TAG_COUNT && (
            <button
              type="button"
              aria-expanded={tagsExpanded}
              onClick={() => setTagsExpanded((prev) => !prev)}
              className="lab-focus-ring inline-flex h-7 cursor-pointer items-center rounded-full border border-dashed border-[var(--lab-rule-strong)] bg-transparent px-3 font-sans text-[12px] text-[var(--lab-ink-muted)] transition-colors duration-150 hover:border-[var(--lab-pill-border)] hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)]"
            >
              {tagsExpanded
                ? messages.posts.lessTags
                : interpolate(messages.posts.moreTags, { count: hiddenTagCount })}
            </button>
          )}
        </fieldset>
      </div>

      {/* Gallery Grid, Compact Index List, or Calm Empty State */}
      {filteredPosts.length > 0 ? (
        viewMode === 'grid' ? (
          <ul
            // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Restore Safari list semantics with list-style: none
            role="list"
            className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3"
          >
            {filteredPosts.map((post, index) => (
              <li key={post.id} className={index >= 6 ? 'defer-offscreen' : undefined}>
                <PostCard post={post} variant="default" locale={locale} />
              </li>
            ))}
          </ul>
        ) : (
          // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Restore Safari list semantics with list-style: none
          <ul role="list" className="mai-card divide-y divide-[var(--lab-rule)] overflow-hidden">
            {filteredPosts.map((post) => (
              <li key={post.id}>
                <PostCard post={post} variant="compact" locale={locale} />
              </li>
            ))}
          </ul>
        )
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
