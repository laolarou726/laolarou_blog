import { visit } from 'unist-util-visit';

const LATIN_WPM = 220;
const CJK_CPM = 380;

// CJK Unified Ideographs, Extension A, Hiragana, Katakana, Hangul Syllables, Compatibility Ideographs
const CJK_CHAR_REGEX =
  /[\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF]/g;

// Latin / alphanumeric word sequences (evaluated after CJK characters are removed)
const LATIN_WORD_REGEX = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/**
 * Extracts readable prose text from an MDAST tree, skipping Mermaid diagram code,
 * frontmatter nodes, raw HTML, and MDX ESM import/export blocks.
 */
function extractReadableText(tree) {
  const chunks = [];

  visit(tree, (node) => {
    if (node.type === 'text' || node.type === 'inlineCode') {
      if (typeof node.value === 'string' && node.value.trim().length > 0) {
        chunks.push(node.value);
      }
      return;
    }

    if (node.type === 'code') {
      const lang = typeof node.lang === 'string' ? node.lang.toLowerCase() : '';
      if (lang === 'mermaid') {
        return;
      }
      if (typeof node.value === 'string' && node.value.trim().length > 0) {
        chunks.push(node.value);
      }
    }
  });

  return chunks.join(' ');
}

/**
 * Computes CJK + Latin aware word count and reading time for a string.
 */
export function computeReadingStats(text) {
  const cjkMatches = text.match(CJK_CHAR_REGEX);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;

  const nonCjkText = text.replace(CJK_CHAR_REGEX, ' ');
  const latinMatches = nonCjkText.match(LATIN_WORD_REGEX);
  const latinCount = latinMatches ? latinMatches.length : 0;

  const wordCount = cjkCount + latinCount;
  const rawMinutes = cjkCount / CJK_CPM + latinCount / LATIN_WPM;
  const readingMinutes = Math.max(1, Math.ceil(rawMinutes));
  const readingTime = `${readingMinutes} min read`;

  return {
    wordCount,
    readingMinutes,
    readingTime,
  };
}

/**
 * Remark plugin populating Astro frontmatter with CJK + Latin aware
 * `readingTime`, `readingMinutes`, and `wordCount`.
 */
export default function remarkReadingTime() {
  return (tree, file) => {
    const text = extractReadableText(tree);
    const { wordCount, readingMinutes, readingTime } = computeReadingStats(text);

    file.data.astro ??= {};
    file.data.astro.frontmatter ??= {};
    file.data.astro.frontmatter.readingTime ??= readingTime;
    file.data.astro.frontmatter.readingMinutes ??= readingMinutes;
    file.data.astro.frontmatter.wordCount ??= wordCount;
  };
}
