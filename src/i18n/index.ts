import { en, type Messages } from './en';
import { zh } from './zh';

export type Locale = 'en' | 'zh';
export type { Messages };

export const LOCALES: readonly Locale[] = ['en', 'zh'] as const;
export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_STORAGE_KEY = 'laolarou-locale';

const MESSAGES: Record<Locale, Messages> = { en, zh };

const UNLOCALIZED_PATHS = new Set([
  '/robots.txt',
  '/rss.xml',
  '/search-index.json',
  '/sitemap-index.xml',
  '/sitemap.xml',
]);

export function isValidLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'zh';
}

export function getMessages(locale: Locale = DEFAULT_LOCALE): Messages {
  return MESSAGES[locale] ?? en;
}

export function getHtmlLang(locale: Locale): string {
  return locale === 'zh' ? 'zh-CN' : 'en';
}

export function getLocaleFromPath(pathname: string): Locale {
  if (!pathname) return DEFAULT_LOCALE;
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (normalized === '/zh' || normalized.startsWith('/zh/')) {
    return 'zh';
  }
  return 'en';
}

export function stripLocalePrefix(pathname: string): string {
  if (!pathname) return '/';
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (normalized === '/zh' || normalized === '/zh/') {
    return '/';
  }
  if (normalized.startsWith('/zh/')) {
    return normalized.slice(3) || '/';
  }
  return normalized;
}

export function localizePath(path: string, locale: Locale): string {
  if (!path) return locale === 'zh' ? '/zh/' : '/';

  // Leave external URLs, protocol-relative links, mailto/tel, and hash-only anchors untouched
  if (
    path.startsWith('#') ||
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('//') ||
    path.startsWith('mailto:') ||
    path.startsWith('tel:')
  ) {
    return path;
  }

  // Split query/hash suffix cleanly so only the pathname is prefixed
  const match = /^([^?#]*)(.*)$/.exec(path);
  const rawPathname = match?.[1] ?? path;
  const suffix = match?.[2] ?? '';

  const normalizedPath = rawPathname.startsWith('/') ? rawPathname : `/${rawPathname}`;

  if (UNLOCALIZED_PATHS.has(normalizedPath)) {
    return `${normalizedPath}${suffix}`;
  }

  const cleanBase = stripLocalePrefix(normalizedPath).replace(/\/{2,}/g, '/');

  if (locale === 'zh') {
    if (cleanBase === '/') {
      return `/zh/${suffix}`;
    }
    return `/zh${cleanBase}${suffix}`;
  }

  return `${cleanBase}${suffix}`;
}

export function switchLocalePath(pathname: string, targetLocale: Locale): string {
  const base = stripLocalePrefix(pathname);
  return localizePath(base, targetLocale);
}

export function formatDate(date: Date | string, locale: Locale = DEFAULT_LOCALE): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) {
    return typeof date === 'string' ? date : '';
  }

  if (locale === 'zh') {
    const year = parsed.getUTCFullYear();
    const month = parsed.getUTCMonth() + 1;
    const day = parsed.getUTCDate();
    return `${year}年${month}月${day}日`;
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export function parseReadingTimeMinutes(readingTime?: string | number): number {
  if (typeof readingTime === 'number' && Number.isFinite(readingTime)) {
    return Math.max(1, Math.round(readingTime));
  }
  if (typeof readingTime === 'string') {
    const match = /(\d+)/.exec(readingTime);
    if (match?.[1]) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }
  }
  return 1;
}

export function formatReadingTime(minutes: number, locale: Locale = DEFAULT_LOCALE): string {
  const safeMinutes = Math.max(1, Math.round(minutes));
  if (locale === 'zh') {
    return `${safeMinutes} 分钟阅读`;
  }
  return `${safeMinutes} min read`;
}

export function getDocumentLocale(): Locale {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.locale;
    if (isValidLocale(attr)) {
      return attr;
    }
  }
  if (typeof window !== 'undefined') {
    return getLocaleFromPath(window.location.pathname);
  }
  return DEFAULT_LOCALE;
}

/** Simple `{key}` placeholder interpolator for localized message strings */
export function interpolate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) =>
    key in params ? String(params[key]) : `{${key}}`,
  );
}
