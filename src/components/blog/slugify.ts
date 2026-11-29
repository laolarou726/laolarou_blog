/**
 * Client-safe Unicode/CJK-preserving tag slugifier matching `src/lib/posts.ts`
 * without importing server-only `astro:content`.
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
