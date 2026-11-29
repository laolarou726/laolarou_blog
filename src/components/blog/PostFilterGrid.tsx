import { Check, Filter, FolderOpen, RotateCcw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';

import { useM3ReducedMotion } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';

import { PostCard } from './PostCard';
import { slugifyTag } from './slugify';
import type { PostCardItem, TagFilterItem } from './types';

export interface PostFilterGridProps {
  posts: PostCardItem[];
  allTags: TagFilterItem[];
  initialTag?: string;
  className?: string;
}

function normalizeInitialTag(initialTag?: string): string | null {
  if (!initialTag) return null;
  const normalized = slugifyTag(initialTag);
  if (!normalized || normalized === 'all') return null;
  return normalized;
}

export function PostFilterGrid({ posts, allTags, initialTag, className }: PostFilterGridProps) {
  const reduced = useM3ReducedMotion();
  const [selectedTagSlug, setSelectedTagSlug] = useState<string | null>(() =>
    normalizeInitialTag(initialTag),
  );

  const selectedTagInfo = useMemo(() => {
    if (!selectedTagSlug) return null;
    return allTags.find((tag) => tag.slug === selectedTagSlug) ?? null;
  }, [allTags, selectedTagSlug]);

  const filteredPosts = useMemo(() => {
    if (!selectedTagSlug) return posts;
    return posts.filter((post) =>
      post.tags.some((rawTag) => slugifyTag(rawTag) === selectedTagSlug),
    );
  }, [posts, selectedTagSlug]);

  const fastSpring = reduced ? { duration: 0 } : getM3Spring('fastSpatial');
  const layoutSpring = reduced ? { duration: 0 } : getM3Spring('defaultSpatial');

  return (
    <div className={cn('space-y-4', className)}>
      {/* Full-Width M3 Expressive Filter Chips Bar */}
      <div className="rounded-[28px] border border-outline-variant/60 bg-surface-container-low p-4 shadow-m3-1 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-on-surface-variant uppercase">
            <Filter className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Filter by topic · 按标签筛选</span>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-on-surface-variant">
            <span>
              Showing{' '}
              <strong className="font-semibold text-on-surface">{filteredPosts.length}</strong> of{' '}
              {posts.length} {posts.length === 1 ? 'post' : 'posts'}
            </span>
            {selectedTagSlug ? (
              <button
                type="button"
                onClick={() => setSelectedTagSlug(null)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-surface-container-highest px-2.5 py-0.5 font-semibold text-primary transition-colors hover:bg-primary-container hover:text-on-primary-container"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            ) : null}
          </div>
        </div>

        <fieldset className="m-0 flex flex-wrap items-center gap-2 border-0 p-0">
          <legend className="sr-only">Filter posts by tag</legend>
          {/* "All" Filter Chip */}
          <motion.button
            type="button"
            whileTap={reduced ? undefined : { scale: 0.96 }}
            transition={fastSpring}
            aria-pressed={selectedTagSlug === null}
            onClick={() => setSelectedTagSlug(null)}
            className={cn(
              'relative isolate inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors duration-150',
              selectedTagSlug === null
                ? 'border-transparent font-semibold text-on-primary-container'
                : 'border-outline-variant/80 bg-surface-container-lowest/75 text-on-surface-variant hover:border-primary/40 hover:bg-surface-container hover:text-on-surface',
            )}
          >
            {selectedTagSlug === null ? (
              <motion.span
                layoutId="active-tag-pill"
                transition={fastSpring}
                aria-hidden="true"
                className="absolute inset-0 -z-10 rounded-full bg-primary-container shadow-m3-1 ring-1 ring-primary/25"
              />
            ) : null}
            {selectedTagSlug === null ? (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : null}
            <span>All</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                selectedTagSlug === null
                  ? 'bg-primary/15 text-on-primary-container'
                  : 'bg-surface-container-highest text-on-surface-variant',
              )}
            >
              {posts.length}
            </span>
          </motion.button>

          {/* Tag Filter Chips */}
          {allTags.map((tag) => {
            const isSelected = selectedTagSlug === tag.slug;
            return (
              <motion.button
                key={tag.slug}
                type="button"
                whileTap={reduced ? undefined : { scale: 0.96 }}
                transition={fastSpring}
                aria-pressed={isSelected}
                onClick={() => setSelectedTagSlug(isSelected ? null : tag.slug)}
                className={cn(
                  'relative isolate inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors duration-150',
                  isSelected
                    ? 'border-transparent font-semibold text-on-primary-container'
                    : 'border-outline-variant/80 bg-surface-container-lowest/75 text-on-surface-variant hover:border-primary/40 hover:bg-surface-container hover:text-on-surface',
                )}
              >
                {isSelected ? (
                  <motion.span
                    layoutId="active-tag-pill"
                    transition={fastSpring}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-full bg-primary-container shadow-m3-1 ring-1 ring-primary/25"
                  />
                ) : null}
                {isSelected ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
                <span>#{tag.name}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                    isSelected
                      ? 'bg-primary/15 text-on-primary-container'
                      : 'bg-surface-container-highest text-on-surface-variant',
                  )}
                >
                  {tag.count}
                </span>
              </motion.button>
            );
          })}
        </fieldset>
      </div>

      {/* Full-Width Responsive Bento Posts Grid or Empty State */}
      {filteredPosts.length > 0 ? (
        <motion.div
          layout={!reduced}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {filteredPosts.map((post) => (
              <motion.div
                key={post.id}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
                transition={layoutSpring}
              >
                <PostCard post={post} variant="default" />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={layoutSpring}
          className="flex flex-col items-center gap-4 rounded-[28px] border border-outline-variant/65 bg-surface-container-low px-6 py-14 text-center"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
            <FolderOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-bold text-on-surface">
              No articles match{' '}
              {selectedTagInfo
                ? `#${selectedTagInfo.name}`
                : selectedTagSlug
                  ? `#${selectedTagSlug}`
                  : 'this filter'}
            </h3>
            <p className="max-w-md text-sm text-on-surface-variant">
              Try selecting another topic chip above or return to view all published posts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedTagSlug(null)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary-container px-5 py-2.5 text-sm font-semibold text-on-primary-container shadow-m3-1 transition-colors hover:bg-primary hover:text-on-primary"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Show all articles
          </button>
        </motion.div>
      )}
    </div>
  );
}
