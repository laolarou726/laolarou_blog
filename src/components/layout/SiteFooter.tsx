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

  const colophonNote =
    locale === 'zh'
      ? '静态排版 · Newsreader & Source Serif 4'
      : 'Typeset in Newsreader & Source Serif 4 · Static Press';

  return (
    <footer className="mt-auto w-full border-t border-lab-rule bg-lab-band-dark text-lab-band-dark-ink">
      <div className="mx-auto max-w-[1160px] px-5 pt-12 pb-9 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <a
              href={localizePath('/', locale)}
              className="lab-focus-ring inline-block font-serif text-xl font-normal tracking-[-0.015em] text-lab-band-dark-ink transition-opacity duration-150 hover:opacity-80"
            >
              {t.site.title}
            </a>
            <p className="max-w-md text-xs leading-relaxed text-lab-band-dark-muted">
              {t.site.subtitle}
            </p>
          </div>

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

        <div className="mt-8 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-lab-band-dark-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-mono tabular-nums">© {CURRENT_YEAR}</span>
            {siteConfig.author.github && (
              <>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <a
                  href={siteConfig.author.github}
                  target="_blank"
                  rel="noreferrer"
                  className="lab-focus-ring font-mono text-lab-band-dark-muted transition-colors duration-150 hover:text-lab-band-dark-ink"
                >
                  @{siteConfig.author.handle.replace(/^@/, '')}
                </a>
              </>
            )}
          </p>

          <p className="font-mono text-[11px] tracking-[0.02em] text-lab-band-dark-muted/85">
            {colophonNote}
          </p>
        </div>
      </div>
    </footer>
  );
}
