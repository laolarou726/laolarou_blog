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
        data-fluent-reveal=""
        className={cn(
          'fluent-acrylic-card fluent-card-lift fluent-card-lift-subtle fluent-reveal group relative flex items-center justify-between gap-4 overflow-hidden rounded-fluent-xl px-5 py-4 focus-within:ring-2 focus-within:ring-fluent-brand-stroke-1 sm:px-6',
          className,
        )}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-fluent-fg-3">
            <time dateTime={post.pubDate}>{localizedDate}</time>
            <span aria-hidden="true" className="text-fluent-stroke-1">
              ·
            </span>
            <span>{localizedReadingTime}</span>
            {quietLang ? (
              <>
                <span aria-hidden="true" className="text-fluent-stroke-1">
                  ·
                </span>
                <span className="text-fluent-fg-4">{quietLang}</span>
              </>
            ) : null}
          </div>

          <h3 className="font-display text-base font-semibold tracking-tight text-fluent-fg-1 transition-colors duration-150 group-hover:text-fluent-brand-fg-1 sm:text-lg">
            <a
              href={postHref}
              className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
            >
              {post.title}
            </a>
          </h3>

          <p className="line-clamp-1 text-sm text-fluent-fg-2">{post.description}</p>

          {post.tags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {post.tags.slice(0, 3).map((tag) => {
                const slug = slugifyTag(tag);
                return (
                  <a
                    key={tag}
                    href={localizePath(`/tags/${slug}`, locale)}
                    className="fluent-acrylic-thin relative z-10 inline-flex items-center rounded-fluent-md px-2 py-0.5 text-[11px] font-medium text-fluent-fg-3 transition-colors duration-150 hover:border-fluent-brand-stroke-2 hover:text-fluent-brand-fg-1"
                  >
                    #{tag}
                  </a>
                );
              })}
            </div>
          ) : null}
        </div>

        <ArrowUpRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-fluent-fg-3 transition-[color,transform] duration-150 ease-fluent-easy-ease group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fluent-brand-fg-1"
        />
      </article>
    );
  }

  if (variant === 'featured') {
    return (
      <article
        data-fluent-reveal=""
        className={cn(
          'fluent-acrylic-card fluent-card-lift fluent-reveal group relative overflow-hidden rounded-fluent-2xl focus-within:ring-2 focus-within:ring-fluent-brand-stroke-1',
          className,
        )}
      >
        {/* Subtle top compound-brand hairline accent */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-gradient-to-r from-fluent-compound-brand via-fluent-brand-fg-1/70 to-transparent opacity-85"
        />

        {/* Split Editorial Layout when coverImage exists; clean single-column card otherwise */}
        <div
          className={cn(
            coverImage
              ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(18rem,0.85fr)]'
              : '',
          )}
        >
          {/* Editorial Content */}
          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:p-10">
            <div className="space-y-4">
              {/* Single Concise Meta Row */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-fluent-fg-3">
                <span className="font-semibold text-fluent-brand-fg-1">
                  {messages.posts.featured}
                </span>
                <span aria-hidden="true" className="text-fluent-stroke-1">
                  ·
                </span>
                <time dateTime={post.pubDate}>{localizedDate}</time>
                <span aria-hidden="true" className="text-fluent-stroke-1">
                  ·
                </span>
                <span>{localizedReadingTime}</span>
                {quietLang ? (
                  <>
                    <span aria-hidden="true" className="text-fluent-stroke-1">
                      ·
                    </span>
                    <span className="text-fluent-fg-4">{quietLang}</span>
                  </>
                ) : null}
              </div>

              {/* Crisp Title & Excerpt */}
              <div className="space-y-3">
                <h3
                  className={cn(
                    'font-display text-2xl leading-[1.2] font-semibold tracking-tight text-fluent-fg-1 transition-colors duration-150 group-hover:text-fluent-brand-fg-1 sm:text-3xl',
                    !coverImage && 'max-w-4xl',
                  )}
                >
                  <a
                    href={postHref}
                    className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
                  >
                    {post.title}
                  </a>
                </h3>

                <p
                  className={cn(
                    'line-clamp-3 text-sm leading-relaxed text-fluent-fg-2 sm:text-base',
                    coverImage ? 'max-w-2xl' : 'max-w-3xl',
                  )}
                >
                  {post.description}
                </p>
              </div>
            </div>

            {/* Footer: Understated Tag Chips + Clean Read Cue */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-fluent-stroke-2/50 pt-5">
              <div className="flex flex-wrap items-center gap-1.5">
                {post.tags.slice(0, 3).map((tag) => {
                  const slug = slugifyTag(tag);
                  return (
                    <a
                      key={tag}
                      href={localizePath(`/tags/${slug}`, locale)}
                      className="fluent-acrylic-thin relative z-20 inline-flex items-center rounded-fluent-md px-2.5 py-0.5 text-xs font-medium text-fluent-fg-3 transition-colors duration-150 hover:border-fluent-brand-stroke-2 hover:text-fluent-brand-fg-1"
                    >
                      #{tag}
                    </a>
                  );
                })}
              </div>

              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-fluent-brand-fg-1 transition-colors duration-150 group-hover:text-fluent-brand-fg-2"
              >
                <span>{messages.posts.readArticle}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 ease-fluent-easy-ease group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>

          {/* Optional Cover Image Pane (only rendered when post.coverImage exists) */}
          {coverImage ? (
            <div
              aria-hidden="true"
              className="pointer-events-none relative min-h-[13rem] overflow-hidden border-t border-fluent-stroke-2/45 select-none lg:min-h-full lg:border-t-0 lg:border-l"
            >
              <img
                src={coverImage}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-fluent-decelerate-max group-hover:scale-[1.03]"
              />
            </div>
          ) : null}
        </div>
      </article>
    );
  }

  // Default Fluent Design 2 Acrylic Glass Article Card
  return (
    <article
      data-fluent-reveal=""
      className={cn(
        'fluent-acrylic-card fluent-card-lift fluent-reveal group relative flex h-full flex-col justify-between overflow-hidden rounded-fluent-xl p-5 focus-within:ring-2 focus-within:ring-fluent-brand-stroke-1 sm:p-6',
        className,
      )}
    >
      {/* Subtle Top Luminous Accent Shimmer on Hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-fluent-compound-brand to-transparent opacity-0 transition-opacity duration-200 ease-fluent-decelerate-max group-hover:opacity-100"
      />

      <div className="space-y-3">
        {/* Single Concise Meta Line */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-fluent-fg-3">
          <time dateTime={post.pubDate}>{localizedDate}</time>
          <span aria-hidden="true" className="text-fluent-stroke-1">
            ·
          </span>
          <span>{localizedReadingTime}</span>
          {quietLang ? (
            <>
              <span aria-hidden="true" className="text-fluent-stroke-1">
                ·
              </span>
              <span className="text-fluent-fg-4">{quietLang}</span>
            </>
          ) : null}
        </div>

        {/* Crisp Title & Readable Excerpt */}
        <div className="space-y-2">
          <h3 className="font-display text-lg leading-snug font-semibold tracking-tight text-fluent-fg-1 transition-colors duration-150 group-hover:text-fluent-brand-fg-1 sm:text-xl">
            <a
              href={postHref}
              className="after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
            >
              {post.title}
            </a>
          </h3>

          <p className="line-clamp-3 text-sm leading-relaxed text-fluent-fg-2">
            {post.description}
          </p>
        </div>
      </div>

      {/* Footer: Up to 3 Quiet Tag Chips + Minimal Arrow Cue */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-fluent-stroke-2/45 pt-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {post.tags.slice(0, 3).map((tag) => {
            const slug = slugifyTag(tag);
            return (
              <a
                key={tag}
                href={localizePath(`/tags/${slug}`, locale)}
                className="fluent-acrylic-thin relative z-10 inline-flex items-center rounded-fluent-md px-2 py-0.5 text-xs font-medium text-fluent-fg-3 transition-colors duration-150 hover:border-fluent-brand-stroke-2 hover:text-fluent-brand-fg-1"
              >
                #{tag}
              </a>
            );
          })}
        </div>

        <ArrowUpRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-fluent-fg-3 transition-[color,transform] duration-150 ease-fluent-easy-ease group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fluent-brand-fg-1"
        />
      </div>
    </article>
  );
}
