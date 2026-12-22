import { localizePath, parseReadingTimeMinutes, type Locale } from '@/i18n';
import type { PostCardItem } from '@/components/blog/types';
import { getPostSlug, type BlogPost } from '@/lib/posts';

export interface PostSeriesBadge {
  id: string;
  name: string;
  part: number;
  total: number;
}

export interface SeriesChapter {
  part: number;
  total: number;
  slug: string;
  url: string;
  title: string;
  shortTitle: string;
  description: string;
  pubDate: string;
  readingTimeMinutes: number;
  post: BlogPost;
}

export interface BlogSeries {
  id: string;
  name: string;
  description: string;
  category?: string;
  coverSlug: string;
  totalParts: number;
  totalReadingMinutes: number;
  chapters: SeriesChapter[];
  firstUrl: string;
  latestDate: Date;
}

export interface PostSeriesContext {
  series: BlogSeries;
  currentIndex: number;
  currentPart: number;
  prevInSeries: BlogPost | null;
  nextInSeries: BlogPost | null;
}

const SLUG_SERIES_PATTERN = /^([a-z0-9]+)-(\d+)(?:-|$)/i;
const TITLE_SERIES_PATTERN = /^(.+?)\s*[（(]\s*(\d+)\s*\/\s*(\d+)\s*[）)]\s*[:：]\s*(.+)$/;

const SERIES_FALLBACK_NAMES: Record<string, { en: string; zh: string }> = {
  aegisbeacon: { en: 'Aegis Beacon', zh: '铁幕信标' },
  firstfractal: { en: 'FirstFractal', zh: 'FirstFractal' },
  pawsh: { en: 'Pawsh', zh: 'Pawsh' },
  runner00: { en: 'RUNNER // 00', zh: 'RUNNER // 00' },
};

export interface ParsedSeriesMeta {
  id: string;
  name: string;
  part: number;
  totalFromTitle?: number;
  shortTitle: string;
}

/**
 * Extracts deterministic series metadata from a post's canonical slug and title.
 */
export function parsePostSeriesInfo(
  post: BlogPost,
  locale: Locale = 'en',
): ParsedSeriesMeta | null {
  const slug = getPostSlug(post);
  const slugMatch = SLUG_SERIES_PATTERN.exec(slug);
  if (!slugMatch?.[1] || !slugMatch[2]) {
    return null;
  }

  const id = slugMatch[1].toLowerCase();
  const slugPart = Number.parseInt(slugMatch[2], 10);
  if (!Number.isFinite(slugPart) || slugPart <= 0) {
    return null;
  }

  const rawTitle = post.data.title.trim();
  const titleMatch = TITLE_SERIES_PATTERN.exec(rawTitle);

  if (titleMatch?.[1] && titleMatch[2] && titleMatch[3] && titleMatch[4]) {
    const titlePart = Number.parseInt(titleMatch[2], 10);
    const titleTotal = Number.parseInt(titleMatch[3], 10);
    return {
      id,
      name: titleMatch[1].trim(),
      part: Number.isFinite(titlePart) && titlePart > 0 ? titlePart : slugPart,
      ...(Number.isFinite(titleTotal) && titleTotal > 0 ? { totalFromTitle: titleTotal } : {}),
      shortTitle: titleMatch[4].trim(),
    };
  }

  const fallback = SERIES_FALLBACK_NAMES[id];
  const name = fallback
    ? locale === 'zh'
      ? fallback.zh
      : fallback.en
    : id.charAt(0).toUpperCase() + id.slice(1);

  return {
    id,
    name,
    part: slugPart,
    shortTitle: rawTitle,
  };
}

/**
 * Groups multi-part series posts (>= 2 chapters) sorted ascending by chapter number,
 * and orders series by their most recent update descending.
 */
export function extractAllSeries(
  posts: BlogPost[],
  items: readonly PostCardItem[] = [],
  locale: Locale = 'en',
): BlogSeries[] {
  const itemById = new Map(items.map((item) => [item.id, item]));
  const grouped = new Map<
    string,
    {
      name: string;
      chapters: SeriesChapter[];
      category?: string;
      latestDate: Date;
    }
  >();

  for (const post of posts) {
    const meta = parsePostSeriesInfo(post, locale);
    if (!meta) continue;

    const slug = getPostSlug(post);
    const cardItem = itemById.get(post.id);
    const readingTimeMinutes =
      cardItem?.readingTimeMinutes ??
      (cardItem ? parseReadingTimeMinutes(cardItem.readingTime) : 6);

    const chapter: SeriesChapter = {
      part: meta.part,
      total: meta.totalFromTitle ?? 1,
      slug,
      url: localizePath(`/posts/${slug}`, locale),
      title: post.data.title,
      shortTitle: meta.shortTitle,
      description: post.data.description,
      pubDate: post.data.pubDate.toISOString(),
      readingTimeMinutes,
      post,
    };

    const existing = grouped.get(meta.id);
    if (existing) {
      existing.chapters.push(chapter);
      if (post.data.pubDate.valueOf() > existing.latestDate.valueOf()) {
        existing.latestDate = post.data.pubDate;
      }
      if (!existing.category && post.data.category) {
        existing.category = post.data.category;
      }
    } else {
      grouped.set(meta.id, {
        name: meta.name,
        chapters: [chapter],
        ...(post.data.category ? { category: post.data.category } : {}),
        latestDate: post.data.pubDate,
      });
    }
  }

  const result: BlogSeries[] = [];

  for (const [id, entry] of grouped.entries()) {
    if (entry.chapters.length < 2) continue;

    const sortedChapters = entry.chapters.toSorted((a, b) => a.part - b.part);
    const totalParts = Math.max(sortedChapters.length, ...sortedChapters.map((c) => c.total));

    const normalizedChapters = sortedChapters.map((chapter) => ({
      ...chapter,
      total: totalParts,
    }));

    const firstChapter = normalizedChapters[0];
    if (!firstChapter) continue;

    const totalReadingMinutes = normalizedChapters.reduce(
      (sum, ch) => sum + ch.readingTimeMinutes,
      0,
    );

    result.push({
      id,
      name: entry.name,
      description: firstChapter.description,
      ...(entry.category ? { category: entry.category } : {}),
      coverSlug: firstChapter.slug,
      totalParts,
      totalReadingMinutes,
      chapters: normalizedChapters,
      firstUrl: firstChapter.url,
      latestDate: entry.latestDate,
    });
  }

  return result.toSorted((a, b) => b.latestDate.valueOf() - a.latestDate.valueOf());
}

/**
 * Resolves the series context and previous/next chapter links for a single article page.
 */
export function getPostSeriesContext(
  posts: BlogPost[],
  currentSlug: string,
  locale: Locale = 'en',
  items: readonly PostCardItem[] = [],
): PostSeriesContext | null {
  const allSeries = extractAllSeries(posts, items, locale);
  for (const series of allSeries) {
    const idx = series.chapters.findIndex((chapter) => chapter.slug === currentSlug);
    if (idx === -1) continue;

    const current = series.chapters[idx];
    if (!current) continue;

    return {
      series,
      currentIndex: idx,
      currentPart: current.part,
      prevInSeries: idx > 0 ? (series.chapters[idx - 1]?.post ?? null) : null,
      nextInSeries:
        idx < series.chapters.length - 1 ? (series.chapters[idx + 1]?.post ?? null) : null,
    };
  }

  return null;
}
