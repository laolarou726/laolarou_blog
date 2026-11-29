import { DEFAULT_LOCALE, getMessages, localizePath, type Locale } from '@/i18n';
import { siteConfig } from '@/theme/theme.config';

export interface SiteFooterProps {
  locale?: Locale;
}

const CURRENT_YEAR = new Date().getFullYear();

export function SiteFooter({ locale = DEFAULT_LOCALE }: SiteFooterProps) {
  const t = getMessages(locale);

  const footerLinks = [
    { label: t.nav.posts, href: localizePath('/posts', locale) },
    { label: t.nav.archive, href: localizePath('/archive', locale) },
    { label: t.nav.tags, href: localizePath('/tags', locale) },
    { label: t.nav.about, href: localizePath('/about', locale) },
    { label: t.nav.rss, href: '/rss.xml' },
  ] as const;

  return (
    <footer className="mt-12 w-full px-3 pb-6 sm:px-5 lg:px-6 xl:px-8">
      <div className="fluent-mica-card relative overflow-hidden rounded-fluent-xl px-5 py-4 shadow-fluent-2 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fluent-stroke-1/50 to-transparent"
        />

        <div className="relative flex flex-col gap-3 text-xs text-fluent-fg-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              © {CURRENT_YEAR}{' '}
              <a
                href={localizePath('/', locale)}
                className="fluent-focus-ring rounded-fluent-sm font-medium text-fluent-fg-2 transition-colors duration-150 ease-fluent-easy-ease hover:text-fluent-fg-1"
              >
                {t.site.title}
              </a>
            </span>
            {siteConfig.author.github && (
              <>
                <span aria-hidden="true" className="text-fluent-fg-4">
                  ·
                </span>
                <a
                  href={siteConfig.author.github}
                  target="_blank"
                  rel="noreferrer"
                  className="fluent-focus-ring rounded-fluent-sm text-fluent-fg-3 transition-colors duration-150 ease-fluent-easy-ease hover:text-fluent-fg-1"
                >
                  @{siteConfig.author.handle.replace(/^@/, '')}
                </a>
              </>
            )}
          </p>

          <nav
            aria-label={t.footer.navigation}
            className="flex flex-wrap items-center gap-x-5 gap-y-1.5"
          >
            {footerLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="fluent-focus-ring rounded-fluent-sm font-medium text-fluent-fg-3 transition-colors duration-150 ease-fluent-easy-ease hover:text-fluent-fg-1"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
