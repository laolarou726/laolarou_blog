import { render } from 'astro:content';

import type { PostCardItem } from '@/components/blog/types';
import { formatDate, type BlogPost } from '@/lib/posts';

export interface PostRenderMeta {
  readingTime: string;
  wordCount?: number;
}

export function extractFrontmatterMeta(remarkPluginFrontmatter: unknown): PostRenderMeta {
  if (typeof remarkPluginFrontmatter !== 'object' || remarkPluginFrontmatter === null) {
    return { readingTime: '1 min read' };
  }

  const rawReadingTime =
    'readingTime' in remarkPluginFrontmatter ? remarkPluginFrontmatter.readingTime : undefined;
  const rawWordCount =
    'wordCount' in remarkPluginFrontmatter ? remarkPluginFrontmatter.wordCount : undefined;

  const readingTime =
    typeof rawReadingTime === 'string' && rawReadingTime.trim().length > 0
      ? rawReadingTime
      : '1 min read';

  const wordCount = typeof rawWordCount === 'number' && rawWordCount > 0 ? rawWordCount : undefined;

  return wordCount !== undefined ? { readingTime, wordCount } : { readingTime };
}

export async function toPostCardItem(post: BlogPost): Promise<PostCardItem> {
  const { remarkPluginFrontmatter } = await render(post);
  const { readingTime } = extractFrontmatterMeta(remarkPluginFrontmatter);

  return {
    id: post.id,
    url: `/posts/${post.id}`,
    title: post.data.title,
    description: post.data.description,
    pubDate: post.data.pubDate.toISOString(),
    formattedDate: formatDate(post.data.pubDate, post.data.lang === 'zh' ? 'zh' : 'en'),
    tags: post.data.tags,
    ...(post.data.category !== undefined ? { category: post.data.category } : {}),
    lang: post.data.lang,
    featured: post.data.featured,
    readingTime,
  };
}

export async function toPostCardItems(posts: BlogPost[]): Promise<PostCardItem[]> {
  return Promise.all(posts.map((post) => toPostCardItem(post)));
}
