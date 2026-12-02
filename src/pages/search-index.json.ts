import type { APIRoute } from 'astro';
import { render } from 'astro:content';

import type { SearchDocument } from '@/components/search/types';
import { formatDate, getPostSlug, getPublishedPosts } from '@/lib/posts';

const MAX_EXCERPT_LENGTH = 1200;

/**
 * Strips Markdown, MDX imports/exports, JSX tags, fenced code blocks, and LaTeX
 * syntax into clean searchable plain text while preserving English & Chinese prose.
 */
function extractSearchableExcerpt(body: string | undefined): string {
  if (!body) return '';

  const cleaned = body
    // Strip frontmatter if ever present in raw body
    .replace(/^---[\s\S]*?---\s*/m, '')
    // Strip fenced code blocks (including mermaid & language fences)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    // Strip MDX ESM import & export statements
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, ' ')
    .replace(/^\s*import\s+['"][^'"]+['"];?\s*$/gm, ' ')
    .replace(/^\s*export\s+(?:default|const|let|var|function|type|interface)\b.*$/gm, ' ')
    // Strip display LaTeX math blocks
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    // Replace inline LaTeX blocks by stripping common TeX commands & delimiters
    .replace(/\$([^$\n]+)\$/g, (_, mathExpr: string) =>
      mathExpr.replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}^_\\]/g, ' '),
    )
    // Strip HTML/JSX comments
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    // Strip self-closing & opening/closing JSX/HTML tags while keeping inner prose
    .replace(/<[A-Za-z][^>]*\/>/g, ' ')
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
    // Markdown images: keep alt text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    // Markdown links: keep link label
    .replace(/\[([^\]]+)\]\([^)]*\)/g, ' $1 ')
    // Reference-style links & link definitions
    .replace(/^\s*\[[^\]]+\]:\s+\S+.*$/gm, ' ')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, ' $1 ')
    // GitHub-style callout markers (preserve any custom callout title)
    .replace(/\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/gi, ' ')
    // Inline code backticks: preserve text inside
    .replace(/`([^`]+)`/g, ' $1 ')
    // Table separator rows & pipe delimiters
    .replace(/^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*$/gm, ' ')
    .replace(/\|/g, ' ')
    // Headings, blockquotes, horizontal rules, list markers
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*(?:[-*_]){3,}\s*$/gm, ' ')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
    // Emphasis & strikethrough markers
    .replace(/(\*\*|__|~~)(.*?)\1/g, '$2')
    .replace(/(^|\s)[*_]([^*_]+)[*_](?=\s|$)/g, '$1$2')
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= MAX_EXCERPT_LENGTH) {
    return cleaned;
  }

  const slice = cleaned.slice(0, MAX_EXCERPT_LENGTH);
  const lastSpace = slice.lastIndexOf(' ');
  // Keep boundary clean for Latin text without over-trimming CJK text (which has fewer spaces)
  const cutoff = lastSpace > MAX_EXCERPT_LENGTH - 80 ? lastSpace : MAX_EXCERPT_LENGTH;
  return `${slice.slice(0, cutoff).trim()}…`;
}

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();
  const slugCounts = new Map<string, number>();
  for (const post of posts) {
    const slug = getPostSlug(post);
    slugCounts.set(slug, (slugCounts.get(slug) ?? 0) + 1);
  }

  const documents: SearchDocument[] = await Promise.all(
    posts.map(async (post): Promise<SearchDocument> => {
      const { headings, remarkPluginFrontmatter } = await render(post);
      const frontmatter = remarkPluginFrontmatter as Record<string, unknown> | undefined;
      const rawReadingTime = frontmatter?.readingTime;
      const readingTime =
        typeof rawReadingTime === 'string' && rawReadingTime.trim().length > 0
          ? rawReadingTime
          : '1 min read';

      const headingTexts = headings
        .map((heading) => heading.text.trim())
        .filter((text) => text.length > 0);

      const formattedDate = formatDate(post.data.pubDate, post.data.lang === 'zh' ? 'zh' : 'en');
      const slug = getPostSlug(post);
      const isPaired = (slugCounts.get(slug) ?? 0) > 1;
      const url = isPaired && post.data.lang === 'zh' ? `/zh/posts/${slug}` : `/posts/${slug}`;

      return {
        id: post.id,
        slug,
        url,
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.pubDate.toISOString(),
        formattedDate,
        tags: post.data.tags,
        ...(post.data.category !== undefined ? { category: post.data.category } : {}),
        lang: post.data.lang,
        readingTime,
        headings: headingTexts,
        excerpt: extractSearchableExcerpt(post.body),
      };
    }),
  );

  return new Response(JSON.stringify(documents), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
