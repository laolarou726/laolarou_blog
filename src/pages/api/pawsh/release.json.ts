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
const PUBLISHED_CACHE_HEADER = 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600';
const FALLBACK_CACHE_HEADER = 'public, max-age=60, s-maxage=60, stale-while-revalidate=300';

function getEdgeCache(): Cache | null {
  if (typeof caches === 'undefined') return null;
  const cfCaches = caches as CacheStorage & { default?: Cache };
  return cfCaches.default ?? null;
}

function buildJsonResponse(payload: PawshReleasePayload): Response {
  const cacheControl =
    payload.status === 'published' ? PUBLISHED_CACHE_HEADER : FALLBACK_CACHE_HEADER;
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function fetchManifestFallback(): Promise<PawshReleasePayload | null> {
  const manifestUrl = `https://github.com/${PAWSH_RELEASE.repoOwner}/${PAWSH_RELEASE.repoName}/releases/latest/download/release-manifest.json`;
  const res = await fetch(manifestUrl, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const json: unknown = await res.json();
  return parseReleaseManifest(json);
}

async function fetchLatestRelease(): Promise<PawshReleasePayload> {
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

    if (res.ok) {
      const json: unknown = await res.json();
      const preferred = selectPreferredRelease(toGitHubReleaseList(json));
      if (Array.isArray(json)) {
        if (!preferred) {
          return getFallbackRelease();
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
              item &&
              item.name === 'SHA256SUMS.txt' &&
              typeof item.browser_download_url === 'string',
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
                    notes: payload.notes,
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

        return payload;
      }
    }

    // Rate-limit / upstream 5xx fallback: direct GitHub Releases CDN manifest (no API quota)
    if (res.status === 403 || res.status === 429 || res.status >= 500) {
      const manifestPayload = await fetchManifestFallback();
      if (manifestPayload) return manifestPayload;
    }
  } catch (error) {
    console.error(
      JSON.stringify({
        event: 'pawsh_release_fetch_error',
        error: error instanceof Error ? error.message : String(error),
      }),
    );
    try {
      const manifestPayload = await fetchManifestFallback();
      if (manifestPayload) return manifestPayload;
    } catch {
      // Fall through to static fallback
    }
  }

  return getFallbackRelease();
}

export const GET: APIRoute = async ({ request, locals }) => {
  const cache = getEdgeCache();
  const normalizedUrl = new URL('/api/pawsh/release.json', request.url).toString();
  const cacheKey = new Request(normalizedUrl, { method: 'GET' });

  if (cache) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) {
        return cached;
      }
    } catch {
      // Ignore cache read failures
    }
  }

  const payload = await fetchLatestRelease();
  const response = buildJsonResponse(payload);

  if (cache && locals.cfContext) {
    locals.cfContext.waitUntil(
      cache.put(cacheKey, response.clone()).catch(() => {
        // Ignore transient cache write errors
      }),
    );
  }

  return response;
};
