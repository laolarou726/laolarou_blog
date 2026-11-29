import { ArrowUpRight, Rss, Sparkles } from 'lucide-react';
import { Scallop12 } from '@/components/motion/M3Shapes';
import { siteConfig } from '@/theme/theme.config';

const FOOTER_EXPLORE_LINKS = [
  { label: 'Posts', labelZh: '文章', href: '/posts' },
  { label: 'Archive', labelZh: '归档', href: '/archive' },
  { label: 'Tags', labelZh: '标签', href: '/tags' },
  { label: 'Theme Studio', labelZh: '主题', href: '/theme' },
  { label: 'About', labelZh: '关于', href: '/about' },
] as const;

const CURRENT_YEAR = new Date().getFullYear();

export function SiteFooter() {
  const year = CURRENT_YEAR;

  return (
    <footer className="mt-14 w-full px-3 pb-6 sm:px-5 lg:px-6 xl:px-8">
      <div className="relative overflow-hidden rounded-[28px] border border-outline-variant/60 bg-surface-container-low px-6 py-9 shadow-m3-1 sm:px-10 sm:py-11">
        <Scallop12
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-14 size-52 text-primary-container/35 dark:text-primary-container/20"
        />

        <div className="relative grid gap-8 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
          {/* Brand & Bilingual Subtitle */}
          <div className="space-y-3">
            <a
              href="/"
              className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span
                className="relative inline-flex size-10 items-center justify-center rounded-2xl bg-primary font-display text-base font-extrabold text-on-primary shadow-m3-1"
                aria-hidden="true"
              >
                L
                <span className="absolute right-1.5 bottom-1.5 size-1.5 rounded-full bg-tertiary-container" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-on-surface">
                {siteConfig.title}
              </span>
            </a>

            <p className="max-w-lg text-sm leading-relaxed text-on-surface-variant">
              {siteConfig.subtitle}
            </p>
            <p className="text-xs text-on-surface-variant/85">
              软件工程 · 设计系统 · 数学笔记与双语随笔
            </p>
          </div>

          {/* Primary Navigation */}
          <div className="space-y-3">
            <h2 className="font-display text-xs font-bold tracking-wider text-on-surface-variant uppercase">
              Explore · 导航
            </h2>
            <ul className="flex flex-wrap gap-2 md:flex-col md:gap-1.5">
              {FOOTER_EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface md:px-0 md:py-0.5 md:hover:bg-transparent md:hover:text-primary"
                  >
                    <span>{link.label}</span>
                    <span className="text-xs opacity-70">{link.labelZh}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Feeds & Links */}
          <div className="space-y-3">
            <h2 className="font-display text-xs font-bold tracking-wider text-on-surface-variant uppercase">
              Subscribe · 订阅
            </h2>
            <ul className="flex flex-wrap gap-2 md:flex-col md:gap-2">
              <li>
                <a
                  href="/rss.xml"
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container/80 px-3.5 py-1.5 text-xs font-semibold text-on-secondary-container transition-colors hover:bg-secondary-container"
                >
                  <Rss className="size-3.5" />
                  RSS Feed
                </a>
              </li>
              <li>
                <a
                  href="/sitemap-index.xml"
                  className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant transition-colors hover:text-primary"
                >
                  Sitemap Index
                  <ArrowUpRight className="size-3.5 opacity-70" />
                </a>
              </li>
              {siteConfig.author.github && (
                <li>
                  <a
                    href={siteConfig.author.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant transition-colors hover:text-primary"
                  >
                    GitHub ({siteConfig.author.handle})
                    <ArrowUpRight className="size-3.5 opacity-70" />
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="relative mt-8 flex flex-col gap-3 border-t border-outline-variant/60 pt-6 text-xs text-on-surface-variant sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year}{' '}
            <strong className="font-semibold text-on-surface">{siteConfig.author.name}</strong>.
            Crafted for bilingual reading in English & 中文.
          </p>
          <a
            href="/theme"
            className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-container/70 px-3.5 py-1.5 font-medium text-on-primary-container transition-colors hover:bg-primary-container"
          >
            <Sparkles className="size-3" />
            Material 3 Expressive · Astro & Motion
          </a>
        </div>
      </div>
    </footer>
  );
}
