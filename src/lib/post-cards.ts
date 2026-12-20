import type { PostCardItem } from '@/components/blog/types';
import {
  DEFAULT_LOCALE,
  formatDate,
  formatReadingTime,
  localizePath,
  parseReadingTimeMinutes,
  type Locale,
} from '@/i18n';
import { getPostSlug, type BlogPost } from '@/lib/posts';
import { parsePostSeriesInfo } from '@/lib/series';

const LATIN_WPM = 220;
const CJK_CPM = 380;
const CJK_CHAR_REGEX =
  /[\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF]/g;
const LATIN_WORD_REGEX = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/**
 * Computes CJK + Latin aware reading time directly from raw Markdown/MDX body
 * (matching `src/plugins/remark-reading-time.mjs`) without invoking the full
 * Shiki/KaTeX/MDX `render(post)` pipeline on listing pages.
 */
function computeBodyReadingMeta(body: string | undefined, locale: Locale): PostRenderMeta {
  if (!body) {
    return { readingTime: formatReadingTime(1, locale), readingTimeMinutes: 1 };
  }

  const cleaned = body
    .replace(/^---[\s\S]*?---\s*/m, '')
    .replace(/```mermaid[\s\S]*?```/gi, ' ')
    .replace(/```[^\n]*\n?/g, ' ')
    .replace(/~~~[^\n]*\n?/g, ' ')
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, ' ')
    .replace(/^\s*import\s+['"][^'"]+['"];?\s*$/gm, ' ')
    .replace(/^\s*export\s+(?:default|const|let|var|function|type|interface)\b.*$/gm, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[A-Za-z][^>]*\/>/g, ' ')
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, ' $1 ');

  const cjkMatches = cleaned.match(CJK_CHAR_REGEX);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const nonCjkText = cleaned.replace(CJK_CHAR_REGEX, ' ');
  const latinMatches = nonCjkText.match(LATIN_WORD_REGEX);
  const latinCount = latinMatches ? latinMatches.length : 0;

  const wordCount = cjkCount + latinCount;
  const readingTimeMinutes = Math.max(1, Math.ceil(cjkCount / CJK_CPM + latinCount / LATIN_WPM));

  return {
    readingTime: formatReadingTime(readingTimeMinutes, locale),
    readingTimeMinutes,
    ...(wordCount > 0 ? { wordCount } : {}),
  };
}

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

export function toPostCardItem(
  post: BlogPost,
  locale: Locale = DEFAULT_LOCALE,
  seriesTotalsById?: ReadonlyMap<string, number>,
): Promise<PostCardItem> {
  const { readingTime, readingTimeMinutes } = computeBodyReadingMeta(post.body, locale);
  const slug = getPostSlug(post);
  const parsedSeries = parsePostSeriesInfo(post, locale);
  const resolvedTotal = parsedSeries
    ? (parsedSeries.totalFromTitle ?? seriesTotalsById?.get(parsedSeries.id) ?? 1)
    : 0;
  const series =
    parsedSeries && resolvedTotal >= 2
      ? {
          id: parsedSeries.id,
          name: parsedSeries.name,
          part: parsedSeries.part,
          total: resolvedTotal,
        }
      : undefined;

  return Promise.resolve({
    id: post.id,
    slug,
    url: localizePath(`/posts/${slug}`, locale),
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
    ...(series ? { series } : {}),
  });
}

export async function toPostCardItems(
  posts: BlogPost[],
  locale: Locale = DEFAULT_LOCALE,
): Promise<PostCardItem[]> {
  const seriesCounts = new Map<string, number>();
  for (const post of posts) {
    const info = parsePostSeriesInfo(post, locale);
    if (!info) continue;
    seriesCounts.set(
      info.id,
      Math.max(seriesCounts.get(info.id) ?? 0, info.totalFromTitle ?? 0, info.part),
    );
  }
  return Promise.all(posts.map((post) => toPostCardItem(post, locale, seriesCounts)));
}
