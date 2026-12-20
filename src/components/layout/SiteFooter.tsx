import { BrandMark } from '@/components/layout/BrandMark';
import { DEFAULT_LOCALE, getMessages, localizePath, type Locale } from '@/i18n';
import { siteConfig } from '@/theme/theme.config';

export interface SiteFooterProps {
  locale?: Locale;
  year: number;
}

export function SiteFooter({ locale = DEFAULT_LOCALE, year }: SiteFooterProps) {
  const t = getMessages(locale);
  const oppositeLocale: Locale = locale === 'en' ? 'zh' : 'en';

  const navigationLinks = [
    { label: t.nav.home, href: localizePath('/', locale) },
    { label: t.nav.posts, href: localizePath('/posts', locale) },
    { label: t.nav.archive, href: localizePath('/archive', locale) },
    { label: t.nav.tags, href: localizePath('/tags', locale) },
  ] as const;

  const resourceLinks = [
    { label: t.nav.about, href: localizePath('/about', locale), reload: false },
    { label: 'Pawsh', href: localizePath('/pawsh', locale), reload: true },
    { label: t.about.rssFeed, href: '/rss.xml', reload: true },
    { label: t.footer.sitemap, href: '/sitemap-index.xml', reload: true },
    {
      label: t.controls.languageSwitchText,
      href: localizePath('/', oppositeLocale),
      reload: false,
    },
  ] as const;

  return (
    <footer className="defer-offscreen-lg mt-auto w-full border-t border-[var(--lab-rule)] bg-[var(--lab-surface-alt)]/55 text-[var(--lab-ink)]">
      <div className="mai-container pt-14 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:pt-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.85fr)] lg:gap-12">
          {/* Left: Wordmark & Concise Colophon */}
          <div className="max-w-sm">
            <a
              href={localizePath('/', locale)}
              className="lab-focus-ring inline-flex min-h-[var(--target-size)] items-center gap-2.5 font-serif text-[1.2rem] font-normal tracking-[-0.02em] text-[var(--lab-ink)] transition-opacity duration-200 hover:opacity-75"
            >
              <BrandMark className="size-[21px] shrink-0" />
              <span>{locale === 'zh' ? t.site.title : 'LAOLAROU'}</span>
            </a>
            <p className="mt-2.5 font-sans text-[14px] leading-[1.6] text-[var(--lab-ink-muted)]">
              {t.site.subtitle}
            </p>
            <p className="mt-3 font-sans text-[13px] leading-[1.55] text-[var(--lab-ink-muted)]">
              {t.footer.colophon}
            </p>
          </div>

          {/* Right: 3 Airy Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-10">
            <nav aria-labelledby="footer-nav-heading">
              <p
                id="footer-nav-heading"
                className="mb-2.5 font-sans text-[14px] font-normal text-[var(--lab-ink-muted)]"
              >
                {t.footer.navigation}
              </p>
              <ul className="space-y-0.5">
                {navigationLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="lab-focus-ring mai-link-underline inline-block font-sans text-[14px] leading-[30px] text-[var(--lab-ink)] transition-colors duration-150 hover:text-[var(--lab-ink-secondary)]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-labelledby="footer-resources-heading">
              <p
                id="footer-resources-heading"
                className="mb-2.5 font-sans text-[14px] font-normal text-[var(--lab-ink-muted)]"
              >
                {t.footer.resources}
              </p>
              <ul className="space-y-0.5">
                {resourceLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      data-astro-reload={link.reload ? '' : undefined}
                      className="lab-focus-ring mai-link-underline inline-block font-sans text-[14px] leading-[30px] text-[var(--lab-ink)] transition-colors duration-150 hover:text-[var(--lab-ink-secondary)]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-labelledby="footer-connect-heading" className="col-span-2 sm:col-span-1">
              <p
                id="footer-connect-heading"
                className="mb-2.5 font-sans text-[14px] font-normal text-[var(--lab-ink-muted)]"
              >
                {t.footer.connect}
              </p>
              <ul className="space-y-0.5">
                {siteConfig.author.links.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lab-focus-ring mai-link-underline inline-flex items-center gap-1 font-sans text-[14px] leading-[30px] text-[var(--lab-ink)] transition-colors duration-150 hover:text-[var(--lab-ink-secondary)]"
                    >
                      <span>{locale === 'zh' ? link.labelZh : link.label}</span>
                      <span aria-hidden="true" className="text-[11px] text-[var(--lab-ink-muted)]">
                        ↗
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/* Slim 13px Bottom Meta Row */}
        <div className="mt-12 flex flex-col gap-3 border-t border-[var(--lab-rule)] pt-6 font-sans text-[13px] text-[var(--lab-ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p className="tabular-nums">
            © {year} {siteConfig.author.handle} · {t.site.title}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <a
              href="/rss.xml"
              data-astro-reload
              className="lab-focus-ring mai-link-underline text-[var(--lab-ink-muted)] transition-colors duration-150 hover:text-[var(--lab-ink)]"
            >
              {t.nav.rss}
            </a>
            <span aria-hidden="true" className="opacity-35">
              ·
            </span>
            <div className="inline-flex items-center gap-2">
              <a
                href={localizePath('/', 'en')}
                aria-current={locale === 'en' ? 'true' : undefined}
                className={
                  locale === 'en'
                    ? 'lab-focus-ring font-medium text-[var(--lab-ink)]'
                    : 'lab-focus-ring mai-link-underline text-[var(--lab-ink-muted)] transition-colors duration-150 hover:text-[var(--lab-ink)]'
                }
              >
                EN
              </a>
              <span aria-hidden="true" className="opacity-35">
                /
              </span>
              <a
                href={localizePath('/', 'zh')}
                aria-current={locale === 'zh' ? 'true' : undefined}
                className={
                  locale === 'zh'
                    ? 'lab-focus-ring font-medium text-[var(--lab-ink)]'
                    : 'lab-focus-ring mai-link-underline text-[var(--lab-ink-muted)] transition-colors duration-150 hover:text-[var(--lab-ink)]'
                }
              >
                中文
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
