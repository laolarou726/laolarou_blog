import { ArrowUpRight, Calendar, Clock, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

import { Clover4, Scallop12 } from '@/components/motion/M3Shapes';
import { useM3ReducedMotion } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';

import { slugifyTag } from './slugify';
import type { PostCardItem, PostLang } from './types';

export interface PostCardProps {
  post: PostCardItem;
  variant?: 'default' | 'featured' | 'compact';
  className?: string;
}

function getLangBadge(lang: PostLang): { label: string; className: string } {
  switch (lang) {
    case 'zh':
      return {
        label: '中文',
        className: 'bg-secondary-container text-on-secondary-container',
      };
    case 'bilingual':
      return {
        label: 'EN·中',
        className: 'bg-tertiary-container text-on-tertiary-container',
      };
    default:
      return {
        label: 'EN',
        className: 'bg-secondary-container text-on-secondary-container',
      };
  }
}

export function PostCard({ post, variant = 'default', className }: PostCardProps) {
  const reduced = useM3ReducedMotion();
  const langBadge = getLangBadge(post.lang);
  const springTransition = reduced ? { duration: 0 } : getM3Spring('fastSpatial');

  if (variant === 'compact') {
    return (
      <motion.article
        whileHover={reduced ? undefined : { y: -2, scale: 1.004, borderRadius: '18px' }}
        whileTap={reduced ? undefined : { y: 0, scale: 0.99, borderRadius: '14px' }}
        transition={springTransition}
        className={cn(
          'group relative flex items-center justify-between gap-4 rounded-[24px] border border-outline-variant/65 bg-surface-container-low px-5 py-4 shadow-m3-1 transition-colors duration-200 hover:border-primary/40 hover:bg-surface-container hover:shadow-m3-2 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:ring-offset-surface sm:px-6',
          className,
        )}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide',
                langBadge.className,
              )}
            >
              {langBadge.label}
            </span>
            <time dateTime={post.pubDate} className="inline-flex items-center gap-1 font-medium">
              <Calendar className="h-3 w-3 opacity-75" aria-hidden="true" />
              {post.formattedDate}
            </time>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span className="inline-flex items-center gap-1 font-medium">
              <Clock className="h-3 w-3 opacity-75" aria-hidden="true" />
              {post.readingTime}
            </span>
          </div>

          <h3 className="font-display text-base font-bold tracking-tight text-on-surface transition-colors group-hover:text-primary sm:text-lg">
            <a
              href={post.url}
              className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
            >
              {post.title}
            </a>
          </h3>

          <p className="line-clamp-1 text-sm text-on-surface-variant">{post.description}</p>

          {post.tags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {post.tags.slice(0, 3).map((tag) => {
                const slug = slugifyTag(tag);
                return (
                  <a
                    key={tag}
                    href={`/tags/${slug}`}
                    className="relative z-10 inline-flex items-center rounded-full bg-surface-container-highest/80 px-2.5 py-0.5 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-primary-container hover:text-on-primary-container"
                  >
                    #{tag}
                  </a>
                );
              })}
            </div>
          ) : null}
        </div>

        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant transition-all duration-200 group-hover:bg-primary group-hover:text-on-primary"
        >
          <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </motion.article>
    );
  }

  if (variant === 'featured') {
    return (
      <motion.article
        whileHover={reduced ? undefined : { y: -4, scale: 1.005, borderRadius: '24px' }}
        whileTap={reduced ? undefined : { y: 0, scale: 0.992, borderRadius: '20px' }}
        transition={springTransition}
        className={cn(
          'group relative overflow-hidden rounded-[28px] border border-outline-variant/65 bg-surface-container-low p-7 shadow-m3-2 transition-colors duration-200 hover:border-primary/45 hover:bg-surface-container hover:shadow-m3-3 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:ring-offset-surface sm:p-9 lg:rounded-[34px] lg:p-11',
          className,
        )}
      >
        {/* Expressive M3 ambient glow & decorative shape motifs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-primary-container/50 opacity-70 blur-3xl transition-opacity duration-300 group-hover:opacity-100 dark:bg-primary-container/25"
        />
        <Scallop12
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 right-12 hidden size-44 text-primary-container/55 transition-transform duration-500 group-hover:rotate-12 dark:text-primary-container/22 lg:block"
        />
        <Clover4
          aria-hidden="true"
          className="pointer-events-none absolute right-4 bottom-4 hidden size-24 text-tertiary-container/65 transition-transform duration-500 group-hover:-rotate-12 dark:text-tertiary-container/28 xl:block"
        />

        <div className="relative flex flex-col gap-5">
          {/* Top badges & metadata */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-3.5 py-1 text-xs font-bold text-on-primary-container">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Featured
              </span>
              <span
                className={cn(
                  'inline-flex items-center rounded-full px-3 py-1 text-xs font-bold tracking-wide',
                  langBadge.className,
                )}
              >
                {langBadge.label}
              </span>
              {post.category ? (
                <span className="inline-flex items-center rounded-full border border-outline-variant/80 bg-surface-container-lowest/70 px-3 py-0.5 text-xs font-medium text-on-surface-variant">
                  {post.category}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-3 text-xs font-medium text-on-surface-variant sm:text-sm">
              <time dateTime={post.pubDate} className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                {post.formattedDate}
              </time>
              <span aria-hidden="true" className="opacity-45">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                {post.readingTime}
              </span>
            </div>
          </div>

          {/* Title & Description */}
          <div className="space-y-3">
            <h3 className="max-w-4xl font-display text-2xl leading-[1.15] font-extrabold tracking-tight text-on-surface transition-colors group-hover:text-primary sm:text-3xl lg:text-[2.15rem]">
              <a
                href={post.url}
                className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
              >
                {post.title}
              </a>
            </h3>

            <p className="line-clamp-3 max-w-3xl text-base leading-relaxed text-on-surface-variant sm:text-lg">
              {post.description}
            </p>
          </div>

          {/* Tags & Read CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-outline-variant/60 pt-5">
            <div className="flex flex-wrap items-center gap-2">
              {post.tags.slice(0, 5).map((tag) => {
                const slug = slugifyTag(tag);
                return (
                  <a
                    key={tag}
                    href={`/tags/${slug}`}
                    className="relative z-10 inline-flex items-center rounded-full bg-surface-container-highest px-3.5 py-1 text-xs font-medium text-on-surface-variant transition-colors hover:bg-primary-container hover:text-on-primary-container"
                  >
                    #{tag}
                  </a>
                );
              })}
            </div>

            <span
              aria-hidden="true"
              className="inline-flex items-center gap-2 rounded-full bg-primary-container/90 px-5 py-2.5 text-xs font-bold text-on-primary-container transition-all duration-200 group-hover:bg-primary group-hover:text-on-primary"
            >
              <span>Read article</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </div>
      </motion.article>
    );
  }

  // Default variant with authentic M3 Expressive corner-radius morphing
  return (
    <motion.article
      whileHover={reduced ? undefined : { y: -4, scale: 1.008, borderRadius: '22px' }}
      whileTap={reduced ? undefined : { y: 0, scale: 0.986, borderRadius: '18px' }}
      transition={springTransition}
      className={cn(
        'group relative flex h-full flex-col justify-between rounded-[28px] border border-outline-variant/65 bg-surface-container-low p-6 shadow-m3-1 transition-colors duration-200 hover:border-primary/40 hover:bg-surface-container hover:shadow-m3-3 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:ring-offset-surface sm:p-7',
        className,
      )}
    >
      <div className="space-y-3.5">
        {/* Top Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide',
                langBadge.className,
              )}
            >
              {langBadge.label}
            </span>
            {post.featured ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-semibold text-on-primary-container">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Featured
              </span>
            ) : null}
            {post.category ? (
              <span className="inline-flex items-center rounded-full border border-outline-variant/70 bg-surface-container-lowest/60 px-2.5 py-0.5 text-[11px] font-medium text-on-surface-variant">
                {post.category}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-on-surface-variant">
            <time dateTime={post.pubDate}>{post.formattedDate}</time>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 opacity-75" aria-hidden="true" />
              {post.readingTime}
            </span>
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-2">
          <h3 className="font-display text-xl leading-snug font-bold tracking-tight text-on-surface transition-colors group-hover:text-primary">
            <a
              href={post.url}
              className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
            >
              {post.title}
            </a>
          </h3>

          <p className="line-clamp-3 text-sm leading-relaxed text-on-surface-variant">
            {post.description}
          </p>
        </div>
      </div>

      {/* Footer: Tag Pills + Arrow Affordance */}
      <div className="mt-6 flex items-end justify-between gap-3 border-t border-outline-variant/55 pt-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {post.tags.slice(0, 4).map((tag) => {
            const slug = slugifyTag(tag);
            return (
              <a
                key={tag}
                href={`/tags/${slug}`}
                className="relative z-10 inline-flex items-center rounded-full bg-surface-container-highest/85 px-2.5 py-1 text-xs font-medium text-on-surface-variant transition-colors hover:bg-primary-container hover:text-on-primary-container"
              >
                #{tag}
              </a>
            );
          })}
        </div>

        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant transition-all duration-200 group-hover:bg-primary group-hover:text-on-primary"
        >
          <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </motion.article>
  );
}
