import { ChevronRight } from 'lucide-react';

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

import { EditorialCover } from './EditorialCover';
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
  const coverSlug = post.slug ?? post.id;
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
          'editorial-card group flex flex-col justify-between gap-2.5 px-5 py-4.5 transition-colors duration-150 hover:bg-[var(--lab-surface-alt)]/65 sm:flex-row sm:items-center sm:gap-6 sm:px-6',
          className,
        )}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[12.5px] text-[var(--lab-ink-muted)] tabular-nums">
            <time dateTime={post.pubDate}>{localizedDate}</time>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span>{localizedReadingTime}</span>
            {post.series ? (
              <>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <span className="rounded-full border border-[var(--lab-accent-border)] bg-[var(--lab-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--lab-accent-ink)]">
                  {post.series.name} · {post.series.part}/{post.series.total}
                </span>
              </>
            ) : post.category ? (
              <>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <span>{post.category}</span>
              </>
            ) : null}
            {quietLang ? (
              <span className="rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-2 py-0.5 text-[11px] text-[var(--lab-ink-muted)]">
                {quietLang}
              </span>
            ) : null}
          </div>

          <h3 className="mt-1.5 min-w-0 font-serif text-[1.15rem] leading-snug font-normal tracking-[-0.02em] text-[var(--lab-ink)] transition-colors duration-200 group-hover:text-[var(--lab-accent-ink)] sm:text-[1.225rem]">
            <a href={postHref} className="card-link">
              {post.title}
            </a>
          </h3>

          <p className="mt-1 hidden line-clamp-1 font-sans text-[13.5px] text-[var(--lab-ink-secondary)] md:block">
            {post.description}
          </p>
        </div>

        <ChevronRight
          aria-hidden="true"
          className="hidden size-4 shrink-0 text-[var(--lab-ink-muted)] opacity-50 transition-[transform,opacity,color] duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--lab-ink)] group-hover:opacity-100 sm:block"
        />
      </article>
    );
  }

  if (variant === 'featured') {
    return (
      <article
        className={cn(
          'mai-card editorial-card group overflow-hidden p-5 transition-colors duration-200 hover:border-[var(--lab-rule-strong)] sm:p-7',
          className,
        )}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center lg:gap-9">
          <div className="mai-cover-zoom aspect-[8/5] w-full lg:col-span-7">
            {coverImage ? (
              <img
                src={coverImage}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <EditorialCover
                slug={coverSlug}
                category={post.category}
                title={post.title}
                variant="featured"
                className="h-full w-full rounded-none"
              />
            )}
          </div>

          <div className="flex flex-col justify-between gap-5 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[13.5px] text-[var(--lab-ink-muted)]">
                {post.series ? (
                  <span className="rounded-full border border-[var(--lab-accent-border)] bg-[var(--lab-accent-soft)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--lab-accent-ink)] tabular-nums">
                    {post.series.name} · {post.series.part}/{post.series.total}
                  </span>
                ) : (
                  <span className="text-[var(--lab-ink-secondary)]">{messages.posts.featured}</span>
                )}
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <time dateTime={post.pubDate} className="tabular-nums">
                  {localizedDate}
                </time>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <span className="tabular-nums">{localizedReadingTime}</span>
                {quietLang ? (
                  <span className="rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-2 py-0.5 text-[11.5px] text-[var(--lab-ink-muted)]">
                    {quietLang}
                  </span>
                ) : null}
              </div>

              <h3 className="mt-3 font-serif text-[1.75rem] leading-[1.16] font-normal tracking-[-0.03em] text-[var(--lab-ink)] transition-colors duration-200 group-hover:text-[var(--lab-accent-ink)] sm:text-[2rem]">
                <a href={postHref} className="card-link">
                  {post.title}
                </a>
              </h3>

              <p className="mt-3 line-clamp-3 font-sans text-[14.5px] leading-[1.68] text-[var(--lab-ink-secondary)]">
                {post.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--lab-rule)] pt-4">
              {post.tags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {post.tags.slice(0, 3).map((tag) => {
                    const slug = slugifyTag(tag);
                    return (
                      <a
                        key={tag}
                        href={localizePath(`/tags/${slug}`, locale)}
                        className="lab-focus-ring inline-flex min-h-[26px] items-center rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-2.5 py-0.5 font-sans text-[12px] text-[var(--lab-ink-muted)] transition-colors duration-150 hover:border-[var(--lab-rule-strong)] hover:text-[var(--lab-ink)]"
                      >
                        {tag}
                      </a>
                    );
                  })}
                </div>
              ) : (
                <span />
              )}

              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1 font-sans text-[14px] text-[var(--lab-ink-secondary)] transition-colors duration-200 group-hover:text-[var(--lab-ink)]"
              >
                <span>{locale === 'zh' ? '继续阅读' : 'Continue reading'}</span>
                <ChevronRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>
        </div>
      </article>
    );
  }

  // Default: Frameless Microsoft AI-inspired Editorial Card
  return (
    <article className={cn('editorial-card group flex h-full flex-col', className)}>
      <div className="mai-cover-zoom aspect-[8/5] w-full">
        {coverImage ? (
          <img
            src={coverImage}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <EditorialCover
            slug={coverSlug}
            category={post.category}
            title={post.title}
            variant="card"
            className="h-full w-full rounded-none"
          />
        )}
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[13px] leading-snug text-[var(--lab-ink-muted)]">
          <time dateTime={post.pubDate} className="tabular-nums">
            {localizedDate}
          </time>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span className="tabular-nums">{localizedReadingTime}</span>
          {post.series ? (
            <span className="rounded-full border border-[var(--lab-accent-border)] bg-[var(--lab-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--lab-accent-ink)] tabular-nums">
              {post.series.name} · {post.series.part}/{post.series.total}
            </span>
          ) : post.category ? (
            <>
              <span aria-hidden="true" className="opacity-45">
                ·
              </span>
              <span>{post.category}</span>
            </>
          ) : null}
          {quietLang ? (
            <span className="rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)] px-2 py-0.5 text-[11.5px] text-[var(--lab-ink-muted)]">
              {quietLang}
            </span>
          ) : null}
        </div>

        <h3
          className={cn(
            'mt-2 font-serif font-normal text-[var(--lab-ink)] transition-colors duration-200 group-hover:text-[var(--lab-accent-ink)]',
            locale === 'zh'
              ? 'text-[1.25rem] leading-[1.34] tracking-[-0.012em] sm:text-[1.35rem]'
              : 'text-[1.325rem] leading-[1.24] tracking-[-0.026em] sm:text-[1.425rem]',
          )}
        >
          <a href={postHref} className="card-link">
            {post.title}
          </a>
        </h3>

        <p className="mt-2.5 line-clamp-2 font-sans text-[14px] leading-[1.65] text-[var(--lab-ink-secondary)]">
          {post.description}
        </p>

        {post.tags.length > 0 ? (
          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
            {post.tags.slice(0, 3).map((tag) => {
              const slug = slugifyTag(tag);
              return (
                <a
                  key={tag}
                  href={localizePath(`/tags/${slug}`, locale)}
                  className="lab-focus-ring inline-flex min-h-[26px] items-center rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)] px-2.5 py-0.5 font-sans text-[12px] text-[var(--lab-ink-muted)] transition-colors duration-150 hover:border-[var(--lab-rule-strong)] hover:text-[var(--lab-ink)]"
                >
                  {tag}
                </a>
              );
            })}
          </div>
        ) : null}
      </div>
    </article>
  );
}
