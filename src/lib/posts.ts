import { getCollection, type CollectionEntry } from 'astro:content';

import type { Locale } from '@/i18n';

export type BlogPost = CollectionEntry<'blog'>;

export interface TagSummary {
  name: string;
  slug: string;
  count: number;
}

export interface YearGroup {
  year: number;
  posts: BlogPost[];
}

export interface AdjacentPosts {
  /** Chronologically earlier (older) post */
  prev: BlogPost | null;
  /** Chronologically later (newer) post */
  next: BlogPost | null;
}

export interface GetPublishedPostsOptions {
  includeDrafts?: boolean;
  locale?: Locale;
}

/**
 * Resolves the canonical URL slug for a post by stripping any optional
 * locale folder prefix (`en/` or `zh/`) from `post.id`.
 */
export function getPostSlug(post: BlogPost): string {
  return post.id.replace(/^(?:en|zh)\//, '');
}

/**
 * Converts a tag string into a URL-safe slug while safely preserving
 * CJK (Chinese, Japanese, Korean) and other Unicode letters/numbers.
 */
export function slugifyTag(tag: string): string {
  return tag
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Returns published blog posts sorted newest-first by `pubDate`
 * (with deterministic fallback sort by canonical slug).
 *
 * When `locale` is provided, paired translations sharing the same canonical
 * slug resolve to the variant matching `locale`, while single-language posts
 * remain visible in every locale.
 */
export async function getPublishedPosts(
  options: GetPublishedPostsOptions = {},
): Promise<BlogPost[]> {
  const { includeDrafts = false, locale } = options;
  const posts = await getCollection('blog', ({ data }) => (includeDrafts ? true : !data.draft));

  let resolvedPosts = posts;
  if (locale) {
    const bySlug = new Map<string, BlogPost[]>();
    for (const post of posts) {
      const slug = getPostSlug(post);
      const group = bySlug.get(slug);
      if (group) {
        group.push(post);
      } else {
        bySlug.set(slug, [post]);
      }
    }

    resolvedPosts = [];
    for (const variants of bySlug.values()) {
      const first = variants[0];
      if (!first) continue;
      if (variants.length === 1) {
        resolvedPosts.push(first);
        continue;
      }
      resolvedPosts.push(
        variants.find((item) => item.data.lang === locale) ??
          variants.find((item) => item.id.startsWith(`${locale}/`)) ??
          variants.find((item) => item.data.lang === 'bilingual') ??
          first,
      );
    }
  }

  return resolvedPosts.toSorted((a, b) => {
    const diff = b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
    if (diff !== 0) return diff;
    return getPostSlug(a).localeCompare(getPostSlug(b));
  });
}

/**
 * Aggregates all unique tags across the given posts, preserving display names,
 * generating CJK-safe slugs, and sorting by frequency desc then alphabetically.
 */
export function getAllTags(posts: BlogPost[]): TagSummary[] {
  const map = new Map<string, TagSummary>();

  for (const post of posts) {
    const seenInPost = new Set<string>();
    for (const rawTag of post.data.tags) {
      const slug = slugifyTag(rawTag);
      if (!slug || seenInPost.has(slug)) continue;
      seenInPost.add(slug);

      const existing = map.get(slug);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(slug, {
          name: rawTag.trim(),
          slug,
          count: 1,
        });
      }
    }
  }

  return Array.from(map.values()).toSorted((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name, 'zh-Hans-CN');
  });
}

/**
 * Filters posts that contain a tag matching the given slug (or raw tag name).
 */
export function getPostsByTag(posts: BlogPost[], tagSlug: string): BlogPost[] {
  let decoded = tagSlug;
  try {
    decoded = decodeURIComponent(tagSlug);
  } catch {
    // Keep original string if not valid percent-encoding
  }
  const normalizedTarget = slugifyTag(decoded);
  if (!normalizedTarget) return [];

  return posts.filter((post) => post.data.tags.some((tag) => slugifyTag(tag) === normalizedTarget));
}

/**
 * Groups posts by publication year (UTC), sorted descending by year and
 * newest-first within each year.
 */
export function groupPostsByYear(posts: BlogPost[]): YearGroup[] {
  const sorted = posts.toSorted((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
  const groups = new Map<number, BlogPost[]>();

  for (const post of sorted) {
    const year = post.data.pubDate.getUTCFullYear();
    const list = groups.get(year);
    if (list) {
      list.push(post);
    } else {
      groups.set(year, [post]);
    }
  }

  return Array.from(groups.entries())
    .toSorted(([yearA], [yearB]) => yearB - yearA)
    .map(([year, yearPosts]) => ({ year, posts: yearPosts }));
}

/**
 * Given a newest-first sorted list of posts and a current post `id`,
 * returns the chronologically previous (older) and next (newer) posts.
 */
export function getAdjacentPosts(posts: BlogPost[], currentIdOrSlug: string): AdjacentPosts {
  const index = posts.findIndex(
    (post) => post.id === currentIdOrSlug || getPostSlug(post) === currentIdOrSlug,
  );
  if (index === -1) {
    return { prev: null, next: null };
  }

  return {
    prev: posts[index + 1] ?? null,
    next: posts[index - 1] ?? null,
  };
}

/**
 * Formats a post date in UTC to prevent timezone off-by-one shifts on date-only frontmatter.
 * Supports `'en'` (default), `'zh'`, or any BCP-47 locale tag.
 */
export function formatDate(date: Date | string, locale: string = 'en'): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';

  const resolvedLocale = locale === 'zh' ? 'zh-CN' : locale === 'en' ? 'en-US' : locale;

  if (resolvedLocale.toLowerCase().startsWith('zh')) {
    return new Intl.DateTimeFormat(resolvedLocale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  }

  return new Intl.DateTimeFormat(resolvedLocale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}
