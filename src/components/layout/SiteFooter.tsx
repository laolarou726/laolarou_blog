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
    <footer className="mt-auto w-full bg-lab-band-dark text-lab-band-dark-ink">
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5 px-5 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-lab-band-dark-muted">
          <span
            aria-hidden="true"
            className="inline-block size-2.5 shrink-0 rounded-full bg-lab-accent-fill"
          />
          <a
            href={localizePath('/', locale)}
            className="lab-focus-ring font-serif text-base font-medium text-lab-band-dark-ink transition-opacity duration-150 hover:opacity-80"
          >
            {t.site.title}
          </a>
          <span aria-hidden="true" className="opacity-50">
            ·
          </span>
          <span className="text-xs">© {CURRENT_YEAR}</span>
          {siteConfig.author.github && (
            <>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <a
                href={siteConfig.author.github}
                target="_blank"
                rel="noreferrer"
                className="lab-focus-ring font-mono text-xs text-lab-band-dark-muted transition-colors duration-150 hover:text-lab-band-dark-ink"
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
              className="lab-focus-ring text-sm text-lab-band-dark-muted transition-colors duration-150 hover:text-lab-band-dark-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
