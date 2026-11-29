import { render } from 'astro:content';

import type { PostCardItem } from '@/components/blog/types';
import {
  DEFAULT_LOCALE,
  formatDate,
  formatReadingTime,
  localizePath,
  parseReadingTimeMinutes,
  type Locale,
} from '@/i18n';
import type { BlogPost } from '@/lib/posts';

export interface PostRenderMeta {
  readingTime: string;
  readingTimeMinutes: number;
  wordCount?: number;
}

export function extractFrontmatterMeta(
  remarkPluginFrontmatter: unknown,
  locale: Locale = DEFAULT_LOCALE,
): PostRenderMeta {
  if (typeof remarkPluginFrontmatter !== 'object' || remarkPluginFrontmatter === null) {
    return { readingTime: formatReadingTime(1, locale), readingTimeMinutes: 1 };
  }

  const rawReadingTime =
    'readingTime' in remarkPluginFrontmatter ? remarkPluginFrontmatter.readingTime : undefined;
  const rawWordCount =
    'wordCount' in remarkPluginFrontmatter ? remarkPluginFrontmatter.wordCount : undefined;

  const readingTimeMinutes = parseReadingTimeMinutes(
    typeof rawReadingTime === 'string' || typeof rawReadingTime === 'number'
      ? rawReadingTime
      : undefined,
  );
  const readingTime = formatReadingTime(readingTimeMinutes, locale);

  const wordCount = typeof rawWordCount === 'number' && rawWordCount > 0 ? rawWordCount : undefined;

  return wordCount !== undefined
    ? { readingTime, readingTimeMinutes, wordCount }
    : { readingTime, readingTimeMinutes };
}

export async function toPostCardItem(
  post: BlogPost,
  locale: Locale = DEFAULT_LOCALE,
): Promise<PostCardItem> {
  const { remarkPluginFrontmatter } = await render(post);
  const { readingTime, readingTimeMinutes } = extractFrontmatterMeta(
    remarkPluginFrontmatter,
    locale,
  );

  return {
    id: post.id,
    slug: post.id,
    url: localizePath(`/posts/${post.id}`, locale),
    title: post.data.title,
    description: post.data.description,
    pubDate: post.data.pubDate.toISOString(),
    formattedDate: formatDate(post.data.pubDate, locale),
    tags: post.data.tags,
    ...(post.data.category !== undefined ? { category: post.data.category } : {}),
    lang: post.data.lang,
    featured: post.data.featured,
    readingTime,
    readingTimeMinutes,
  };
}

export async function toPostCardItems(
  posts: BlogPost[],
  locale: Locale = DEFAULT_LOCALE,
): Promise<PostCardItem[]> {
  return Promise.all(posts.map((post) => toPostCardItem(post, locale)));
}
