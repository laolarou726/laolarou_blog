import type { APIRoute } from 'astro';

import { PAWSH_RELEASE } from '@/data/pawsh';
import {
  getFallbackRelease,
  parseGitHubRelease,
  parseReleaseManifest,
  parseSha256Sums,
  selectPreferredRelease,
  toGitHubReleaseAssets,
  toGitHubReleaseList,
  type PawshReleasePayload,
} from '@/lib/pawsh-release';

export const prerender = false;

const USER_AGENT = 'laolarou-blog-pawsh-release/1.0';
const FETCH_TIMEOUT_MS = 8000;
const EDGE_CACHE_HEADER = 'public, max-age=300, s-maxage=300';
const CLIENT_PUBLISHED_CACHE_HEADER = 'no-cache';
const CLIENT_UNRELEASED_CACHE_HEADER = 'no-store';
const EDGE_CACHE_KEY_PATH = '/api/pawsh/release.json?cache_v=3';

type CacheState = 'HIT' | 'MISS' | 'BYPASS';

interface FetchAttemptResult {
  payload: PawshReleasePayload | null;
  status: number | string;
  error?: string;
}

function getEdgeCache(): Cache | null {
  if (typeof caches === 'undefined') return null;
  const cfCaches = caches as CacheStorage & { default?: Cache };
  return cfCaches.default ?? null;
}

function buildClientResponse(
  body: BodyInit | null,
  published: boolean,
  cacheState: CacheState,
): Response {
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': published ? CLIENT_PUBLISHED_CACHE_HEADER : CLIENT_UNRELEASED_CACHE_HEADER,
      'X-Content-Type-Options': 'nosniff',
      'X-Pawsh-Cache': cacheState,
    },
  });
}

function buildEdgeCacheResponse(bodyText: string): Response {
  return new Response(bodyText, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': EDGE_CACHE_HEADER,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function fetchManifestPrimary(): Promise<FetchAttemptResult> {
  const manifestUrl = `https://github.com/${PAWSH_RELEASE.repoOwner}/${PAWSH_RELEASE.repoName}/releases/latest/download/release-manifest.json`;
  try {
    const res = await fetch(manifestUrl, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      return { payload: null, status: res.status };
    }
    const json: unknown = await res.json();
    const parsed = parseReleaseManifest(json);
    if (parsed && parsed.status === 'published' && parsed.assets.length > 0) {
      return { payload: parsed, status: res.status };
    }
    return { payload: null, status: res.status, error: 'manifest_empty_or_invalid' };
  } catch (error) {
    return {
      payload: null,
      status: 'error',
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function fetchGitHubApiFallback(): Promise<FetchAttemptResult> {
  const apiHeaders: Record<string, string> = {
    'User-Agent': USER_AGENT,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  try {
    const apiUrl = `https://api.github.com/repos/${PAWSH_RELEASE.repoOwner}/${PAWSH_RELEASE.repoName}/releases?per_page=10`;
    const res = await fetch(apiUrl, {
      headers: apiHeaders,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!res.ok) {
      return { payload: null, status: res.status };
    }

    const json: unknown = await res.json();
    if (!Array.isArray(json)) {
      return { payload: null, status: res.status, error: 'api_response_not_array' };
    }

    const preferred = selectPreferredRelease(toGitHubReleaseList(json));
    if (!preferred) {
      return { payload: null, status: res.status, error: 'no_preferred_release' };
    }

    let payload = parseGitHubRelease(preferred);
    const needsChecksums = payload.assets.some((asset) => !asset.sha256);

    if (needsChecksums) {
      const rawAssets = toGitHubReleaseAssets(preferred.assets);
      const manifestAsset = rawAssets.find(
        (item) =>
          item &&
          item.name === 'release-manifest.json' &&
          typeof item.browser_download_url === 'string',
      );
      const sumsAsset = rawAssets.find(
        (item) =>
          item && item.name === 'SHA256SUMS.txt' && typeof item.browser_download_url === 'string',
      );

      if (manifestAsset && typeof manifestAsset.browser_download_url === 'string') {
        try {
          const manifestRes = await fetch(manifestAsset.browser_download_url, {
            headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          });
          if (manifestRes.ok) {
            const parsedManifest = parseReleaseManifest(await manifestRes.json());
            if (parsedManifest && parsedManifest.tag === payload.tag) {
              payload = {
                ...parsedManifest,
                notes: parsedManifest.notes ?? payload.notes,
                releaseNotes: parsedManifest.releaseNotes ?? payload.releaseNotes,
                releaseNotesI18n: parsedManifest.releaseNotesI18n ?? payload.releaseNotesI18n,
                summary: parsedManifest.summary ?? payload.summary,
                summaryI18n: parsedManifest.summaryI18n ?? payload.summaryI18n,
                compareUrl: parsedManifest.compareUrl ?? payload.compareUrl,
                releaseNotesUrl: parsedManifest.releaseNotesUrl ?? payload.releaseNotesUrl,
                checksumsUrl: parsedManifest.checksumsUrl ?? payload.checksumsUrl,
              };
            }
          }
        } catch {
          // Fall through to SHA256SUMS.txt fallback
        }
      }

      if (
        payload.assets.some((asset) => !asset.sha256) &&
        sumsAsset &&
        typeof sumsAsset.browser_download_url === 'string'
      ) {
        try {
          const sumsRes = await fetch(sumsAsset.browser_download_url, {
            headers: { 'User-Agent': USER_AGENT },
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          });
          if (sumsRes.ok) {
            const overrides = parseSha256Sums(await sumsRes.text());
            payload = parseGitHubRelease(preferred, overrides);
          }
        } catch {
          // Keep assets even if checksum hydration fails
        }
      }
    }

    return { payload, status: res.status };
  } catch (error) {
    return {
      payload: null,
      status: 'error',
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function fetchLatestRelease(): Promise<PawshReleasePayload> {
  const manifestResult = await fetchManifestPrimary();
  if (manifestResult.payload) {
    return manifestResult.payload;
  }

  const apiResult = await fetchGitHubApiFallback();
  if (apiResult.payload) {
    return apiResult.payload;
  }

  console.error(
    JSON.stringify({
      event: 'pawsh_release_fallback',
      manifestStatus: manifestResult.status,
      manifestError: manifestResult.error,
      apiStatus: apiResult.status,
      apiError: apiResult.error,
    }),
  );

  return getFallbackRelease();
}

export const GET: APIRoute = async ({ request, locals }) => {
  const cache = getEdgeCache();
  const normalizedUrl = new URL(EDGE_CACHE_KEY_PATH, request.url).toString();
  const cacheKey = new Request(normalizedUrl, { method: 'GET' });

  if (cache) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached && cached.ok) {
        return buildClientResponse(cached.body, true, 'HIT');
      }
    } catch {
      // Ignore cache read failures
    }
  }

  const payload = await fetchLatestRelease();
  const bodyText = JSON.stringify(payload);

  if (payload.status === 'published') {
    if (cache && locals.cfContext) {
      locals.cfContext.waitUntil(
        cache.put(cacheKey, buildEdgeCacheResponse(bodyText)).catch(() => {
          // Ignore transient cache write errors
        }),
      );
    }
    return buildClientResponse(bodyText, true, 'MISS');
  }

  return buildClientResponse(bodyText, false, 'BYPASS');
};
