import { useEffect, useSyncExternalStore } from 'react';

import { PAWSH_RELEASE, type PawshOsId } from '@/data/pawsh';
import {
  getFallbackRelease,
  parseGitHubRelease,
  selectPreferredRelease,
  toGitHubReleaseList,
  type PawshArchId,
  type PawshReleasePayload,
} from '@/lib/pawsh-release';

export interface PawshReleaseStoreSnapshot {
  release: PawshReleasePayload;
  loading: boolean;
}

export interface DetectedClientPlatform {
  os: PawshOsId;
  arch: PawshArchId;
  archDetected: boolean;
}

const SERVER_SNAPSHOT: PawshReleaseStoreSnapshot = {
  release: getFallbackRelease(),
  loading: false,
};

let clientSnapshot: PawshReleaseStoreSnapshot = {
  release: getFallbackRelease(),
  loading: true,
};

let hasStartedFetch = false;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

function setSnapshot(next: PawshReleaseStoreSnapshot): void {
  clientSnapshot = next;
  notify();
}

function isValidReleasePayload(value: unknown): value is PawshReleasePayload {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<PawshReleasePayload>;
  return (
    candidate.schemaVersion === 1 &&
    (candidate.status === 'published' || candidate.status === 'unreleased') &&
    typeof candidate.version === 'string' &&
    typeof candidate.tag === 'string' &&
    Array.isArray(candidate.assets)
  );
}

async function hydrateRelease(): Promise<void> {
  if (hasStartedFetch || typeof window === 'undefined') return;
  hasStartedFetch = true;

  try {
    const res = await fetch(PAWSH_RELEASE.releaseApiPath, {
      headers: { Accept: 'application/json' },
      cache: 'no-cache',
    });
    if (res.ok) {
      const data: unknown = await res.json();
      if (isValidReleasePayload(data) && data.status === 'published') {
        setSnapshot({ release: data, loading: false });
        return;
      }
    }
  } catch {
    // Fall through to direct GitHub API fallback for pure static previews
  }

  try {
    const ghRes = await fetch(
      `https://api.github.com/repos/${PAWSH_RELEASE.repoOwner}/${PAWSH_RELEASE.repoName}/releases?per_page=10`,
      {
        headers: { Accept: 'application/vnd.github+json' },
      },
    );
    if (ghRes.ok) {
      const rawList: unknown = await ghRes.json();
      const preferred = selectPreferredRelease(toGitHubReleaseList(rawList));
      if (preferred) {
        setSnapshot({ release: parseGitHubRelease(preferred), loading: false });
        return;
      }
    }
  } catch {
    // Keep static fallback silently when offline or rate-limited
  }

  setSnapshot({ release: getFallbackRelease(), loading: false });
}

function subscribe(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

function getClientSnapshot(): PawshReleaseStoreSnapshot {
  return clientSnapshot;
}

function getServerSnapshot(): PawshReleaseStoreSnapshot {
  return SERVER_SNAPSHOT;
}

/**
 * Shared release metadata hook across all Pawsh islands.
 * Performs at most one deduplicated background fetch per page load and keeps SSR deterministic.
 */
export function usePawshRelease(): PawshReleaseStoreSnapshot {
  const snapshot = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!hasStartedFetch) {
      void hydrateRelease();
    }
  }, []);

  return snapshot;
}

interface NavigatorUADataLike {
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{
    architecture?: string;
    platform?: string;
  }>;
}

function defaultArchForOs(os: PawshOsId): PawshArchId {
  return os === 'macos' ? 'arm64' : 'x86_64';
}

function detectOsFromUserAgent(uaLower: string): PawshOsId {
  if (uaLower.includes('win')) return 'windows';
  if (uaLower.includes('linux') && !uaLower.includes('android')) return 'linux';
  return 'macos';
}

function detectMacArmViaWebGL(): boolean | null {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl');
    if (!gl) return null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return null;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '').toLowerCase();
    if (!renderer) return null;
    if (renderer.includes('apple m') || (renderer.includes('apple') && renderer.includes('gpu'))) {
      return true;
    }
    if (renderer.includes('intel')) return false;
    return null;
  } catch {
    return null;
  }
}

/**
 * Detects the visitor's OS and CPU architecture cleanly using Client Hints with UA/WebGL fallbacks.
 */
export async function detectClientPlatform(): Promise<DetectedClientPlatform> {
  if (typeof navigator === 'undefined') {
    return { os: 'macos', arch: 'arm64', archDetected: false };
  }

  const uaLower = navigator.userAgent.toLowerCase();
  let os = detectOsFromUserAgent(uaLower);
  let arch: PawshArchId = defaultArchForOs(os);
  let archDetected = false;

  const uaData = (navigator as Navigator & { userAgentData?: NavigatorUADataLike }).userAgentData;
  if (uaData?.getHighEntropyValues) {
    try {
      const hints = await uaData.getHighEntropyValues(['architecture', 'platform']);
      const platform = (hints.platform ?? uaData.platform ?? '').toLowerCase();
      if (platform.includes('win')) os = 'windows';
      else if (platform.includes('linux') && !platform.includes('android')) os = 'linux';
      else if (platform.includes('mac')) os = 'macos';

      const rawArch = (hints.architecture ?? '').toLowerCase();
      if (rawArch.includes('arm')) {
        arch = 'arm64';
        archDetected = true;
      } else if (rawArch.includes('x86') || rawArch.includes('amd64')) {
        arch = 'x86_64';
        archDetected = true;
      }
    } catch {
      // Ignore denied Client Hints and use UA fallback below
    }
  }

  if (!archDetected) {
    if (uaLower.includes('aarch64') || uaLower.includes('arm64')) {
      arch = 'arm64';
      archDetected = true;
    } else if (os === 'macos') {
      const isAppleSilicon = detectMacArmViaWebGL();
      if (isAppleSilicon !== null) {
        arch = isAppleSilicon ? 'arm64' : 'x86_64';
        archDetected = true;
      }
    }
  }

  return { os, arch, archDetected };
}
