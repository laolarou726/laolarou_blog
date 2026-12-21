import { PAWSH_RELEASE, type PawshOsId } from '@/data/pawsh';
import type { Locale } from '@/i18n';

export type PawshArchId = 'arm64' | 'x86_64';

export type PawshPackageFormat = 'dmg' | 'exe' | 'zip' | 'appimage' | 'deb' | 'rpm' | 'tar.gz';

export interface PawshReleaseAsset {
  os: PawshOsId;
  arch: PawshArchId;
  target: string;
  format: PawshPackageFormat;
  filename: string;
  size: number;
  sha256: string | null;
  url: string;
  primary: boolean;
}

export interface PawshLocalizedReleaseText {
  en?: string;
  'zh-CN'?: string;
}

export interface PawshReleasePayload {
  schemaVersion: 1;
  status: 'published' | 'unreleased';
  source: 'github-api' | 'release-manifest' | 'fallback';
  name: string;
  version: string;
  tag: string;
  prerelease: boolean;
  publishedAt: string | null;
  releaseUrl: string;
  checksumsUrl: string | null;
  releaseNotesUrl: string | null;
  compareUrl: string | null;
  notes: string | null;
  releaseNotes: string | null;
  releaseNotesI18n: PawshLocalizedReleaseText | null;
  summary: string | null;
  summaryI18n: PawshLocalizedReleaseText | null;
  assets: PawshReleaseAsset[];
}

export interface GitHubReleaseAssetRaw {
  name?: unknown;
  size?: unknown;
  digest?: unknown;
  browser_download_url?: unknown;
}

export interface GitHubReleaseRaw {
  tag_name?: unknown;
  name?: unknown;
  draft?: unknown;
  prerelease?: unknown;
  published_at?: unknown;
  created_at?: unknown;
  html_url?: unknown;
  body?: unknown;
  assets?: unknown;
}

export interface ClassifiedAsset {
  os: PawshOsId;
  arch: PawshArchId;
  target: string;
  format: PawshPackageFormat;
  primary: boolean;
}

const VALID_OS = new Set<string>(['macos', 'windows', 'linux']);
const VALID_ARCH = new Set<string>(['arm64', 'x86_64']);
const VALID_FORMAT = new Set<string>(['dmg', 'exe', 'zip', 'appimage', 'deb', 'rpm', 'tar.gz']);

function isOsId(value: unknown): value is PawshOsId {
  return typeof value === 'string' && VALID_OS.has(value);
}

function isArchId(value: unknown): value is PawshArchId {
  return typeof value === 'string' && VALID_ARCH.has(value);
}

function isPackageFormat(value: unknown): value is PawshPackageFormat {
  return typeof value === 'string' && VALID_FORMAT.has(value);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function toGitHubReleaseList(value: unknown): GitHubReleaseRaw[] {
  if (!Array.isArray(value)) return [];
  const list: GitHubReleaseRaw[] = [];
  for (const item of value) {
    if (isRecord(item)) {
      list.push(item);
    }
  }
  return list;
}

export function toGitHubReleaseAssets(value: unknown): GitHubReleaseAssetRaw[] {
  if (!Array.isArray(value)) return [];
  const list: GitHubReleaseAssetRaw[] = [];
  for (const item of value) {
    if (isRecord(item)) {
      list.push(item);
    }
  }
  return list;
}

const FORMAT_ORDER: Record<PawshOsId, readonly PawshPackageFormat[]> = {
  macos: ['dmg'],
  windows: ['exe', 'zip'],
  linux: ['appimage', 'deb', 'rpm', 'tar.gz'],
};

const TARGET_MAP: Record<PawshOsId, Record<PawshArchId, string>> = {
  macos: {
    arm64: 'aarch64-apple-darwin',
    x86_64: 'x86_64-apple-darwin',
  },
  windows: {
    arm64: 'aarch64-pc-windows-msvc',
    x86_64: 'x86_64-pc-windows-msvc',
  },
  linux: {
    arm64: 'aarch64-unknown-linux-gnu',
    x86_64: 'x86_64-unknown-linux-gnu',
  },
};

function parseLocalizedText(value: unknown): PawshLocalizedReleaseText | null {
  if (!isRecord(value)) return null;
  const en = typeof value.en === 'string' && value.en.trim() ? value.en.trim() : undefined;
  const zhRaw = value['zh-CN'];
  const zh = typeof zhRaw === 'string' && zhRaw.trim() ? zhRaw.trim() : undefined;
  if (!en && !zh) return null;
  const out: PawshLocalizedReleaseText = {};
  if (en) out.en = en;
  if (zh) out['zh-CN'] = zh;
  return out;
}

/**
 * Extracts localized release notes from GitHub Release markdown markers defined in
 * `docs/release-manifest.md`.
 */
function extractMarkedNotes(body: string): PawshLocalizedReleaseText | null {
  const enMatch = body.match(
    /<!--\s*pawsh:notes:en:start\s*-->([\s\S]*?)<!--\s*pawsh:notes:en:end\s*-->/,
  );
  const zhMatch = body.match(
    /<!--\s*pawsh:notes:zh-CN:start\s*-->([\s\S]*?)<!--\s*pawsh:notes:zh-CN:end\s*-->/,
  );
  const en = enMatch?.[1]?.trim() || undefined;
  const zh = zhMatch?.[1]?.trim() || undefined;
  if (!en && !zh) return null;
  const out: PawshLocalizedReleaseText = {};
  if (en) out.en = en;
  if (zh) out['zh-CN'] = zh;
  return out;
}

function normalizeSha256(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw
    .trim()
    .toLowerCase()
    .replace(/^sha256:/, '');
  return /^[0-9a-f]{64}$/.test(trimmed) ? trimmed : null;
}

/**
 * Classifies a Pawsh release asset filename into OS, architecture, format, and primary flag.
 * Matches the canonical 14-asset matrix produced by Pawsh CI as well as common arch aliases.
 */
export function classifyAssetFilename(filename: string): ClassifiedAsset | null {
  const lower = filename.trim().toLowerCase();

  // Exclude metadata files
  if (
    lower === 'sha256sums.txt' ||
    lower === 'release-manifest.json' ||
    lower.endsWith('.sha256') ||
    lower.endsWith('.sig')
  ) {
    return null;
  }

  let os: PawshOsId | null = null;
  if (lower.includes('macos') || lower.includes('darwin') || lower.endsWith('.dmg')) {
    os = 'macos';
  } else if (
    lower.includes('windows') ||
    lower.includes('win32') ||
    lower.includes('win64') ||
    lower.endsWith('.exe') ||
    lower.endsWith('.zip')
  ) {
    os = 'windows';
  } else if (
    lower.includes('linux') ||
    lower.endsWith('.appimage') ||
    lower.endsWith('.deb') ||
    lower.endsWith('.rpm') ||
    lower.endsWith('.tar.gz')
  ) {
    os = 'linux';
  }
  if (!os) return null;

  let arch: PawshArchId | null = null;
  if (lower.includes('arm64') || lower.includes('aarch64')) {
    arch = 'arm64';
  } else if (lower.includes('x86_64') || lower.includes('amd64') || lower.includes('x64')) {
    arch = 'x86_64';
  }
  if (!arch) return null;

  let format: PawshPackageFormat | null = null;
  if (lower.endsWith('.dmg')) format = 'dmg';
  else if (lower.endsWith('.exe')) format = 'exe';
  else if (lower.endsWith('.zip')) format = 'zip';
  else if (lower.endsWith('.appimage')) format = 'appimage';
  else if (lower.endsWith('.deb')) format = 'deb';
  else if (lower.endsWith('.rpm')) format = 'rpm';
  else if (lower.endsWith('.tar.gz')) format = 'tar.gz';
  if (!format) return null;

  const primary =
    (os === 'macos' && format === 'dmg') ||
    (os === 'windows' && format === 'exe') ||
    (os === 'linux' && format === 'appimage');

  return {
    os,
    arch,
    target: TARGET_MAP[os][arch],
    format,
    primary,
  };
}

/**
 * Selects the newest non-draft stable release, falling back to the newest non-draft prerelease.
 */
export function selectPreferredRelease(
  releases: readonly GitHubReleaseRaw[],
): GitHubReleaseRaw | null {
  const nonDrafts = releases.filter(
    (rel) =>
      rel && rel.draft !== true && typeof rel.tag_name === 'string' && rel.tag_name.length > 0,
  );
  if (nonDrafts.length === 0) return null;

  const stable = nonDrafts.find((rel) => rel.prerelease !== true);
  return stable ?? nonDrafts[0] ?? null;
}

/**
 * Parses a standard `SHA256SUMS.txt` file into a filename -> sha256 map.
 */
export function parseSha256Sums(text: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^([0-9a-fA-F]{64})\s+\*?(.+)$/);
    if (!match) continue;
    const digest = match[1]?.toLowerCase();
    const filename = match[2]?.trim();
    if (digest && filename) {
      map.set(filename, digest);
    }
  }
  return map;
}

/**
 * Strictly validates a `release-manifest.json` payload produced by Pawsh CI.
 */
export function parseReleaseManifest(input: unknown): PawshReleasePayload | null {
  if (!isRecord(input) || input.schemaVersion !== 1) return null;

  const version = typeof input.version === 'string' ? input.version.trim() : '';
  const tag = typeof input.tag === 'string' ? input.tag.trim() : '';
  const releaseUrl = typeof input.releaseUrl === 'string' ? input.releaseUrl.trim() : '';
  if (!version || !tag || !releaseUrl || !Array.isArray(input.assets)) return null;

  const assets: PawshReleaseAsset[] = [];
  for (const raw of input.assets) {
    if (!isRecord(raw)) continue;
    const os = raw.os;
    const arch = raw.arch;
    const format = raw.format;
    const filename = typeof raw.filename === 'string' ? raw.filename.trim() : '';
    const url = typeof raw.url === 'string' ? raw.url.trim() : '';
    const size =
      typeof raw.size === 'number' && Number.isFinite(raw.size) && raw.size >= 0 ? raw.size : 0;

    if (!isOsId(os) || !isArchId(arch) || !isPackageFormat(format) || !filename || !url) {
      continue;
    }

    const target =
      typeof raw.target === 'string' && raw.target.trim()
        ? raw.target.trim()
        : TARGET_MAP[os][arch];
    const primary = typeof raw.primary === 'boolean' ? raw.primary : format === FORMAT_ORDER[os][0];

    assets.push({
      os,
      arch,
      target,
      format,
      filename,
      size,
      sha256: normalizeSha256(raw.sha256),
      url,
      primary,
    });
  }

  const releaseNotes =
    typeof input.releaseNotes === 'string' && input.releaseNotes.trim()
      ? input.releaseNotes.trim()
      : null;
  const notes =
    typeof input.notes === 'string' && input.notes.trim() ? input.notes.trim() : releaseNotes;
  const releaseNotesI18n = parseLocalizedText(input.releaseNotesI18n);
  const summary =
    typeof input.summary === 'string' && input.summary.trim() ? input.summary.trim() : null;
  const summaryI18n = parseLocalizedText(input.summaryI18n);

  return {
    schemaVersion: 1,
    status: assets.length > 0 ? 'published' : 'unreleased',
    source: 'release-manifest',
    name:
      typeof input.name === 'string' && input.name.trim() ? input.name.trim() : PAWSH_RELEASE.name,
    version,
    tag,
    prerelease: input.prerelease === true,
    publishedAt: typeof input.publishedAt === 'string' ? input.publishedAt : null,
    releaseUrl,
    checksumsUrl: typeof input.checksumsUrl === 'string' ? input.checksumsUrl : null,
    releaseNotesUrl: typeof input.releaseNotesUrl === 'string' ? input.releaseNotesUrl : null,
    compareUrl: typeof input.compareUrl === 'string' ? input.compareUrl : null,
    notes,
    releaseNotes,
    releaseNotesI18n,
    summary,
    summaryI18n,
    assets,
  };
}

/**
 * Converts a raw GitHub Releases API object into a normalized PawshReleasePayload.
 */
export function parseGitHubRelease(
  raw: GitHubReleaseRaw,
  shaOverrides?: ReadonlyMap<string, string>,
): PawshReleasePayload {
  const tag = typeof raw.tag_name === 'string' ? raw.tag_name.trim() : `v${PAWSH_RELEASE.version}`;
  const version = tag.replace(/^v/i, '') || PAWSH_RELEASE.version;
  const releaseUrl =
    typeof raw.html_url === 'string' && raw.html_url.trim()
      ? raw.html_url.trim()
      : `${PAWSH_RELEASE.releasesUrl}/tag/${encodeURIComponent(tag)}`;
  const publishedAt =
    typeof raw.published_at === 'string'
      ? raw.published_at
      : typeof raw.created_at === 'string'
        ? raw.created_at
        : null;
  const notes = typeof raw.body === 'string' && raw.body.trim() ? raw.body : null;

  const rawAssets = toGitHubReleaseAssets(raw.assets);
  const assets: PawshReleaseAsset[] = [];
  let checksumsUrl: string | null = null;

  for (const item of rawAssets) {
    if (!item || typeof item.name !== 'string' || typeof item.browser_download_url !== 'string') {
      continue;
    }
    const filename = item.name.trim();
    const url = item.browser_download_url.trim();
    if (!filename || !url) continue;

    if (filename === 'SHA256SUMS.txt') {
      checksumsUrl = url;
      continue;
    }

    const classified = classifyAssetFilename(filename);
    if (!classified) continue;

    const size =
      typeof item.size === 'number' && Number.isFinite(item.size) && item.size >= 0 ? item.size : 0;
    const sha256 = normalizeSha256(item.digest) ?? shaOverrides?.get(filename) ?? null;

    assets.push({
      ...classified,
      filename,
      size,
      sha256,
      url,
    });
  }

  const markedNotes = notes ? extractMarkedNotes(notes) : null;

  return {
    schemaVersion: 1,
    status: assets.length > 0 ? 'published' : 'unreleased',
    source: 'github-api',
    name: PAWSH_RELEASE.name,
    version,
    tag,
    prerelease: raw.prerelease === true,
    publishedAt,
    releaseUrl,
    checksumsUrl,
    releaseNotesUrl: null,
    compareUrl: null,
    notes,
    releaseNotes: markedNotes?.en ?? notes,
    releaseNotesI18n: markedNotes,
    summary: null,
    summaryI18n: null,
    assets,
  };
}

export function getFallbackRelease(): PawshReleasePayload {
  return {
    schemaVersion: 1,
    status: 'unreleased',
    source: 'fallback',
    name: PAWSH_RELEASE.name,
    version: PAWSH_RELEASE.version,
    tag: `v${PAWSH_RELEASE.version}`,
    prerelease: false,
    publishedAt: null,
    releaseUrl: PAWSH_RELEASE.releasesUrl,
    checksumsUrl: null,
    releaseNotesUrl: null,
    compareUrl: null,
    notes: null,
    releaseNotes: null,
    releaseNotesI18n: null,
    summary: null,
    summaryI18n: null,
    assets: [],
  };
}

export function getLocalizedReleaseSummary(
  release: PawshReleasePayload,
  locale: Locale,
): string | null {
  const key = locale === 'zh' ? 'zh-CN' : 'en';
  const candidate =
    release.summaryI18n?.[key] ?? release.summaryI18n?.en ?? release.summary ?? null;
  return candidate?.trim() || null;
}

export function getLocalizedReleaseNotes(
  release: PawshReleasePayload,
  locale: Locale,
): string | null {
  const key = locale === 'zh' ? 'zh-CN' : 'en';
  const candidate =
    release.releaseNotesI18n?.[key] ??
    release.releaseNotesI18n?.en ??
    release.releaseNotes ??
    release.notes ??
    null;
  return candidate?.trim() || null;
}

export function getAssetsForPlatform(
  assets: readonly PawshReleaseAsset[],
  os: PawshOsId,
  arch: PawshArchId,
): PawshReleaseAsset[] {
  const order = FORMAT_ORDER[os];
  return assets
    .filter((asset) => asset.os === os && asset.arch === arch)
    .toSorted((a, b) => {
      const ia = order.indexOf(a.format);
      const ib = order.indexOf(b.format);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
}

export function getPrimaryAsset(
  assets: readonly PawshReleaseAsset[],
  os: PawshOsId,
  arch: PawshArchId,
): PawshReleaseAsset | null {
  const matching = getAssetsForPlatform(assets, os, arch);
  return matching.find((asset) => asset.primary) ?? matching[0] ?? null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatReleaseDate(iso: string | null, locale: Locale): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export interface InstallCommandItem {
  label: string;
  command: string;
}

export function getInstallCommands(
  asset: PawshReleaseAsset,
  os: PawshOsId,
  locale: Locale,
): InstallCommandItem[] {
  const isZh = locale === 'zh';
  const file = asset.filename;

  if (os === 'macos') {
    const items: InstallCommandItem[] = [
      {
        label: isZh
          ? 'Gatekeeper 解除隔离（未公证预览包）'
          : 'Clear Gatekeeper quarantine (if prompted)',
        command: 'xattr -cr /Applications/Pawsh.app',
      },
    ];
    if (asset.sha256) {
      items.push({
        label: isZh ? '校验 SHA-256 完整性' : 'Verify SHA-256 checksum',
        command: `shasum -a 256 ~/Downloads/${file}`,
      });
    }
    return items;
  }

  if (os === 'windows') {
    if (asset.sha256) {
      return [
        {
          label: isZh ? 'PowerShell 校验 SHA-256' : 'Verify SHA-256 in PowerShell',
          command: `Get-FileHash "$HOME\\Downloads\\${file}" -Algorithm SHA256`,
        },
      ];
    }
    return [];
  }

  // Linux format-specific quick commands
  if (asset.format === 'appimage') {
    return [
      {
        label: isZh ? '赋予执行权限并启动' : 'Make executable & run',
        command: `chmod +x ${file} && ./${file}`,
      },
    ];
  }
  if (asset.format === 'deb') {
    return [
      {
        label: isZh ? '使用 apt 安装（自动处理依赖）' : 'Install with apt',
        command: `sudo apt install ./${file}`,
      },
    ];
  }
  if (asset.format === 'rpm') {
    return [
      {
        label: isZh ? '使用 dnf 安装' : 'Install with dnf',
        command: `sudo dnf install ./${file}`,
      },
    ];
  }
  if (asset.format === 'tar.gz') {
    const folder = file.replace(/\.tar\.gz$/i, '').replace(/^Pawsh-/, 'pawsh-');
    return [
      {
        label: isZh ? '解压并运行安装脚本' : 'Extract & run install.sh',
        command: `tar -xzf ${file} && ./${folder}/install.sh`,
      },
    ];
  }
  return [];
}
