import type { SearchDocument } from './types';

export interface SearchMatch {
  doc: SearchDocument;
  score: number;
  matchedTerms: string[];
  matchedHeading?: string;
  matchedExcerpt?: string;
}

export interface PopularTag {
  name: string;
  count: number;
}

const CJK_CHAR_PATTERN =
  /[\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF]/;
const REGEX_META_CHARS = /[.*+?^${}()|[\]\\]/g;

export function normalizeText(value: string): string {
  return value.normalize('NFKC').toLowerCase();
}

export function tokenizeQuery(rawQuery: string): string[] {
  const normalized = normalizeText(rawQuery).trim();
  if (!normalized) return [];

  const tokens = normalized.split(/\s+/).filter((token) => token.length > 0);
  return Array.from(new Set(tokens));
}

export function escapeRegExp(value: string): string {
  return value.replace(REGEX_META_CHARS, '\\$&');
}

function isWordBoundaryMatch(haystack: string, term: string): boolean {
  if (CJK_CHAR_PATTERN.test(term)) return false;
  const boundaryRegex = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(term)}`, 'u');
  return boundaryRegex.test(haystack);
}

function extractContextSnippet(
  excerpt: string,
  terms: string[],
  maxLength = 150,
): string | undefined {
  if (!excerpt) return undefined;
  const normalizedExcerpt = normalizeText(excerpt);

  let earliestIndex = -1;
  for (const term of terms) {
    const idx = normalizedExcerpt.indexOf(term);
    if (idx !== -1 && (earliestIndex === -1 || idx < earliestIndex)) {
      earliestIndex = idx;
    }
  }

  if (earliestIndex === -1) return undefined;

  const leadingContext = 42;
  let start = Math.max(0, earliestIndex - leadingContext);
  if (start > 0) {
    const spaceAfter = excerpt.indexOf(' ', start);
    if (spaceAfter !== -1 && spaceAfter < earliestIndex) {
      start = spaceAfter + 1;
    }
  }

  let end = Math.min(excerpt.length, start + maxLength);
  if (end < excerpt.length) {
    const spaceBefore = excerpt.lastIndexOf(' ', end);
    if (spaceBefore > start + 60) {
      end = spaceBefore;
    }
  }

  const prefix = start > 0 ? '…' : '';
  const suffix = end < excerpt.length ? '…' : '';
  return `${prefix}${excerpt.slice(start, end).trim()}${suffix}`;
}

interface TermFieldScore {
  score: number;
  headingMatch?: string;
  matchedInExcerpt: boolean;
}

function scoreTermAgainstDoc(
  term: string,
  normalizedTitle: string,
  normalizedTags: string[],
  normalizedCategory: string,
  headings: string[],
  normalizedHeadings: string[],
  normalizedDescription: string,
  normalizedExcerpt: string,
): TermFieldScore {
  let score = 0;
  let headingMatch: string | undefined;
  let matchedInExcerpt = false;

  // 1. Title (highest priority)
  if (normalizedTitle.includes(term)) {
    score += 75;
    if (normalizedTitle.startsWith(term)) {
      score += 35;
    } else if (isWordBoundaryMatch(normalizedTitle, term)) {
      score += 20;
    }
  }

  // 2. Tags (second priority)
  for (const tag of normalizedTags) {
    if (tag === term) {
      score += 65;
      break;
    }
    if (tag.includes(term)) {
      score += 48;
      break;
    }
  }

  // Category bonus (comparable to tags)
  if (normalizedCategory && normalizedCategory.includes(term)) {
    score += normalizedCategory === term ? 42 : 28;
  }

  // 3. Headings (third priority)
  for (let i = 0; i < normalizedHeadings.length; i += 1) {
    const hNorm = normalizedHeadings[i];
    if (hNorm && hNorm.includes(term)) {
      score += 34;
      if (isWordBoundaryMatch(hNorm, term)) {
        score += 8;
      }
      headingMatch ??= headings[i];
      break;
    }
  }

  // 4. Description (fourth priority)
  if (normalizedDescription.includes(term)) {
    score += 22;
    if (isWordBoundaryMatch(normalizedDescription, term)) {
      score += 6;
    }
  }

  // 5. Excerpt (fifth priority)
  if (normalizedExcerpt.includes(term)) {
    score += 11;
    matchedInExcerpt = true;
  }

  return { score, headingMatch, matchedInExcerpt };
}

/**
 * Fast bilingual (English + Chinese) search with relevance ranking:
 * title > tags > headings > description > excerpt.
 */
export function searchDocuments(
  documents: readonly SearchDocument[],
  rawQuery: string,
): SearchMatch[] {
  const fullQuery = normalizeText(rawQuery).trim();
  const terms = tokenizeQuery(rawQuery);
  if (!fullQuery || terms.length === 0) {
    return [];
  }

  const results: SearchMatch[] = [];

  for (const doc of documents) {
    const normalizedTitle = normalizeText(doc.title);
    const normalizedTags = doc.tags.map((tag) => normalizeText(tag));
    const normalizedCategory = doc.category ? normalizeText(doc.category) : '';
    const normalizedHeadings = doc.headings.map((heading) => normalizeText(heading));
    const normalizedDescription = normalizeText(doc.description);
    const normalizedExcerpt = normalizeText(doc.excerpt);

    let totalScore = 0;
    let matchedHeading: string | undefined;
    let matchedInExcerpt = false;
    let allTermsMatched = true;
    const highlightTerms: string[] = [];

    for (const term of terms) {
      const direct = scoreTermAgainstDoc(
        term,
        normalizedTitle,
        normalizedTags,
        normalizedCategory,
        doc.headings,
        normalizedHeadings,
        normalizedDescription,
        normalizedExcerpt,
      );

      if (direct.score > 0) {
        totalScore += direct.score;
        matchedHeading ??= direct.headingMatch;
        if (direct.matchedInExcerpt) matchedInExcerpt = true;
        highlightTerms.push(term);
        continue;
      }

      // Fallback for unspaced multi-character CJK phrases: allow matching when every
      // CJK character appears in the document (ranked strictly below exact contiguous matches).
      if (CJK_CHAR_PATTERN.test(term) && term.length >= 2) {
        const chars = Array.from(
          new Set(Array.from(term).filter((ch) => CJK_CHAR_PATTERN.test(ch))),
        );
        if (chars.length >= 2) {
          let charScoreSum = 0;
          let allCharsFound = true;

          for (const ch of chars) {
            const charResult = scoreTermAgainstDoc(
              ch,
              normalizedTitle,
              normalizedTags,
              normalizedCategory,
              doc.headings,
              normalizedHeadings,
              normalizedDescription,
              normalizedExcerpt,
            );
            if (charResult.score === 0) {
              allCharsFound = false;
              break;
            }
            charScoreSum += charResult.score * 0.28;
            matchedHeading ??= charResult.headingMatch;
            if (charResult.matchedInExcerpt) matchedInExcerpt = true;
          }

          if (allCharsFound) {
            totalScore += charScoreSum;
            highlightTerms.push(...chars);
            continue;
          }
        }
      }

      allTermsMatched = false;
      break;
    }

    if (!allTermsMatched || totalScore <= 0) {
      continue;
    }

    // Exact full-query phrase bonuses preserve strict field hierarchy.
    if (normalizedTitle.includes(fullQuery)) {
      totalScore += normalizedTitle === fullQuery ? 180 : 110;
    }
    if (normalizedTags.some((tag) => tag === fullQuery)) {
      totalScore += 95;
    } else if (normalizedTags.some((tag) => tag.includes(fullQuery))) {
      totalScore += 55;
    }
    if (normalizedHeadings.some((h) => h.includes(fullQuery))) {
      totalScore += 45;
    }
    if (normalizedDescription.includes(fullQuery)) {
      totalScore += 28;
    }
    if (normalizedExcerpt.includes(fullQuery)) {
      totalScore += 14;
      matchedInExcerpt = true;
    }

    const dedupedHighlightTerms = Array.from(new Set([fullQuery, ...highlightTerms])).toSorted(
      (a, b) => b.length - a.length,
    );

    const matchedExcerpt = matchedInExcerpt
      ? extractContextSnippet(doc.excerpt, dedupedHighlightTerms)
      : undefined;

    results.push({
      doc,
      score: totalScore,
      matchedTerms: dedupedHighlightTerms,
      ...(matchedHeading ? { matchedHeading } : {}),
      ...(matchedExcerpt ? { matchedExcerpt } : {}),
    });
  }

  return results.toSorted((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.doc.pubDate.localeCompare(a.doc.pubDate);
  });
}

export function getPopularTags(documents: readonly SearchDocument[], limit = 8): PopularTag[] {
  const counts = new Map<string, PopularTag>();

  for (const doc of documents) {
    const seen = new Set<string>();
    for (const rawTag of doc.tags) {
      const trimmed = rawTag.trim();
      const key = normalizeText(trimmed);
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { name: trimmed, count: 1 });
      }
    }
  }

  return Array.from(counts.values())
    .toSorted((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name, 'zh-Hans-CN');
    })
    .slice(0, limit);
}

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

export function splitHighlightSegments(text: string, terms: readonly string[]): HighlightSegment[] {
  if (!text || terms.length === 0) {
    return [{ text, highlighted: false }];
  }

  const validTerms = Array.from(
    new Set(terms.map((t) => t.trim()).filter((t) => t.length > 0)),
  ).toSorted((a, b) => b.length - a.length);

  if (validTerms.length === 0) {
    return [{ text, highlighted: false }];
  }

  const pattern = new RegExp(`(${validTerms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  const segments: HighlightSegment[] = [];

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) continue;
    segments.push({
      text: part,
      highlighted: i % 2 === 1,
    });
  }

  return segments.length > 0 ? segments : [{ text, highlighted: false }];
}
