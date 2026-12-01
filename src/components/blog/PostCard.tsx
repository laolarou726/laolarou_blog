import { ArrowRight, ArrowUpRight } from 'lucide-react';

import {
  DEFAULT_LOCALE,
  formatDate,
  formatReadingTime,
  getMessages,
  localizePath,
  parseReadingTimeMinutes,
  type Locale,
  type Messages,
} from '@/i18n';
import { cn } from '@/lib/utils';

import { slugifyTag } from './slugify';
import type { PostCardItem, PostLang } from './types';

export interface PostCardProps {
  post: PostCardItem & { coverImage?: string | undefined };
  variant?: 'default' | 'featured' | 'compact';
  locale?: Locale;
  className?: string;
}

function getQuietLangLabel(lang: PostLang, locale: Locale, messages: Messages): string | null {
  if (lang === 'bilingual') return messages.posts.langBilingual;
  if (locale === 'en' && lang === 'zh') return messages.posts.langZh;
  if (locale === 'zh' && lang === 'en') return messages.posts.langEn;
  return null;
}

export function PostCard({
  post,
  variant = 'default',
  locale = DEFAULT_LOCALE,
  className,
}: PostCardProps) {
  const messages = getMessages(locale);
  const quietLang = getQuietLangLabel(post.lang, locale, messages);
  const postHref = localizePath(post.slug ? `/posts/${post.slug}` : post.url, locale);
  const localizedDate = formatDate(post.pubDate, locale);
  const localizedReadingTime = formatReadingTime(
    post.readingTimeMinutes ?? parseReadingTimeMinutes(post.readingTime),
    locale,
  );
  const coverImage =
    typeof post.coverImage === 'string' && post.coverImage.trim().length > 0
      ? post.coverImage.trim()
      : undefined;

  if (variant === 'compact') {
    return (
      <article
        className={cn(
          'group relative -mx-3 flex items-baseline justify-between gap-6 rounded-lg px-3 py-3.5 transition-colors duration-150 hover:bg-lab-surface focus-within:bg-lab-surface sm:-mx-4 sm:px-4',
          className,
        )}
      >
        <h3 className="min-w-0 font-serif text-base font-medium tracking-tight text-lab-ink transition-colors duration-150 group-hover:text-lab-accent-ink">
          <a
            href={postHref}
            className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
          >
            {post.title}
          </a>
        </h3>

        <div className="flex shrink-0 items-center gap-2 text-xs text-lab-ink-3 tabular-nums">
          <time dateTime={post.pubDate}>{localizedDate}</time>
          <span aria-hidden="true" className="text-lab-ink-4">
            ·
          </span>
          <span className="hidden sm:inline">{localizedReadingTime}</span>
          <ArrowUpRight
            aria-hidden="true"
            className="size-3.5 text-lab-ink-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-lab-accent-ink"
          />
        </div>
      </article>
    );
  }

  if (variant === 'featured') {
    return (
      <article
        className={cn(
          'group relative rounded-2xl bg-lab-accent-soft p-7 transition-colors duration-150 hover:bg-lab-accent-soft-hover focus-within:bg-lab-accent-soft-hover sm:p-9',
          className,
        )}
      >
        <div
          className={cn(
            coverImage
              ? 'grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,0.7fr)]'
              : '',
          )}
        >
          <div className="flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-lab-accent-ink">
                <span className="font-mono font-medium tracking-wider uppercase">
                  {messages.posts.featured}
                </span>
                <span aria-hidden="true" className="opacity-50">
                  ·
                </span>
                <time dateTime={post.pubDate} className="tabular-nums">
                  {localizedDate}
                </time>
                <span aria-hidden="true" className="opacity-50">
                  ·
                </span>
                <span>{localizedReadingTime}</span>
                {quietLang ? (
                  <>
                    <span aria-hidden="true" className="opacity-50">
                      ·
                    </span>
                    <span>{quietLang}</span>
                  </>
                ) : null}
              </div>

              <h3 className="font-serif text-2xl leading-[1.18] font-medium tracking-[-0.02em] text-lab-ink transition-colors duration-150 group-hover:text-lab-accent-ink sm:text-3xl">
                <a
                  href={postHref}
                  className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
                >
                  {post.title}
                </a>
              </h3>

              <p className="line-clamp-3 max-w-[60ch] text-sm leading-relaxed text-lab-ink-2 sm:text-base">
                {post.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-lab-accent-border pt-4">
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                {post.tags.slice(0, 3).map((tag) => {
                  const slug = slugifyTag(tag);
                  return (
                    <a
                      key={tag}
                      href={localizePath(`/tags/${slug}`, locale)}
                      className="lab-focus-ring relative z-20 inline-flex min-h-6 items-center text-xs text-lab-accent-ink transition-colors duration-150 hover:text-lab-ink"
                    >
                      #{tag}
                    </a>
                  );
                })}
              </div>

              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-lab-accent-ink transition-colors duration-150 group-hover:text-lab-ink"
              >
                <span>{messages.posts.readArticle}</span>
                <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>

          {coverImage ? (
            <div className="relative min-h-[12rem] overflow-hidden rounded-xl border border-lab-accent-border">
              <img
                src={coverImage}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          ) : null}
        </div>
      </article>
    );
  }

  // Default: Literary Editorial Post Row
  return (
    <article
      className={cn(
        'group relative -mx-3 rounded-xl px-3 py-7 transition-colors duration-150 hover:bg-lab-surface focus-within:bg-lab-surface sm:-mx-4 sm:px-4',
        className,
      )}
    >
      <div className="grid grid-cols-1 gap-y-2 md:grid-cols-12 md:items-baseline md:gap-x-6">
        {/* Left Metadata Rail (Date + Category) */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 md:col-span-3 md:flex-col md:items-start md:gap-y-1">
          <time dateTime={post.pubDate} className="text-[0.8125rem] text-lab-ink-3 tabular-nums">
            {localizedDate}
          </time>
          {post.category ? (
            <>
              <span aria-hidden="true" className="text-lab-ink-4 md:hidden">
                ·
              </span>
              <span className="text-xs font-medium text-lab-accent-ink">{post.category}</span>
            </>
          ) : null}
        </div>

        {/* Center Literary Serif Title, Excerpt & Inline Tags */}
        <div className="min-w-0 md:col-span-7">
          <h3 className="font-serif text-xl leading-[1.25] font-medium tracking-[-0.015em] text-lab-ink transition-colors duration-150 group-hover:text-lab-accent-ink sm:text-[1.4rem]">
            <a
              href={postHref}
              className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
            >
              {post.title}
            </a>
          </h3>

          <p className="mt-2 line-clamp-2 max-w-[58ch] text-sm leading-relaxed text-lab-ink-2 sm:text-[0.9375rem]">
            {post.description}
          </p>

          {post.tags.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1">
              {post.tags.slice(0, 3).map((tag) => {
                const slug = slugifyTag(tag);
                return (
                  <a
                    key={tag}
                    href={localizePath(`/tags/${slug}`, locale)}
                    className="lab-focus-ring relative z-10 inline-flex min-h-6 items-center text-xs text-lab-ink-3 transition-colors duration-150 hover:text-lab-ink"
                  >
                    #{tag}
                  </a>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Right Reading Time, Language & Subtle Arrow */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-lab-ink-3 md:col-span-2 md:flex-col md:items-end md:text-right">
          <span>{localizedReadingTime}</span>
          {quietLang ? (
            <>
              <span aria-hidden="true" className="text-lab-ink-4 md:hidden">
                ·
              </span>
              <span className="text-lab-ink-4">{quietLang}</span>
            </>
          ) : null}
          <ArrowUpRight
            aria-hidden="true"
            className="mt-1 hidden size-4 text-lab-ink-4 opacity-0 transition-[opacity,transform,color] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-lab-accent-ink group-hover:opacity-100 group-focus-within:opacity-100 md:inline-block"
          />
        </div>
      </div>
    </article>
  );
}
