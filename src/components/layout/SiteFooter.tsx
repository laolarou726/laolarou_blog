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
    <footer className="mt-auto w-full border-t-2 border-lab-rule-strong bg-lab-surface">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-5 py-10 text-xs text-lab-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span aria-hidden="true" className="inline-block size-2.5 shrink-0 bg-lab-accent" />
          <span>
            © {CURRENT_YEAR}{' '}
            <a
              href={localizePath('/', locale)}
              className="lab-focus-ring font-semibold text-lab-ink transition-colors duration-150 hover:text-lab-accent"
            >
              {t.site.title}
            </a>
          </span>
          {siteConfig.author.github && (
            <>
              <span aria-hidden="true" className="text-lab-ink-4">
                ·
              </span>
              <a
                href={siteConfig.author.github}
                target="_blank"
                rel="noreferrer"
                className="lab-focus-ring font-mono text-lab-ink-3 transition-colors duration-150 hover:text-lab-ink"
              >
                @{siteConfig.author.handle.replace(/^@/, '')}
              </a>
            </>
          )}
        </p>

        <nav
          aria-label={t.footer.navigation}
          className="flex flex-wrap items-center gap-x-6 gap-y-2"
        >
          {footerLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="lab-focus-ring font-medium text-lab-ink-2 transition-colors duration-150 hover:text-lab-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
