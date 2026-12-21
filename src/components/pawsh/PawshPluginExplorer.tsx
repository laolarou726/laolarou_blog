import { useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { PAWSH_PLUGINS, getPawshCopy, type PawshPluginCategory } from '@/data/pawsh';
import type { Locale } from '@/i18n';
import { PAWSH_EASE, PAWSH_SPRING } from './PawshMotion';

export interface PawshPluginExplorerProps {
  locale: Locale;
}

type FilterCategory = 'featured' | 'all' | PawshPluginCategory;

const CATEGORIES: readonly FilterCategory[] = [
  'featured',
  'all',
  'transports',
  'navigation',
  'productivity',
  'appearance',
] as const;

export function PawshPluginExplorer({ locale }: PawshPluginExplorerProps) {
  const copy = getPawshCopy(locale);
  const reduced = useReducedMotion();
  const isZh = locale === 'zh';

  const [category, setCategory] = useState<FilterCategory>('featured');
  const [query, setQuery] = useState('');
  const tabRefs = useRef<Partial<Record<FilterCategory, HTMLButtonElement | null>>>({});

  const countFor = (cat: FilterCategory) => {
    if (cat === 'all') return PAWSH_PLUGINS.length;
    if (cat === 'featured') return PAWSH_PLUGINS.filter((p) => p.featured).length;
    return PAWSH_PLUGINS.filter((p) => p.category === cat).length;
  };

  const trimmed = query.trim().toLowerCase();
  const isSearching = trimmed.length > 0;

  // Searching always scans across all 31 built-in plugins so users never hit an empty tab surprise.
  const filtered = PAWSH_PLUGINS.filter((plugin) => {
    if (!isSearching) {
      if (category === 'featured' && !plugin.featured) return false;
      if (category !== 'featured' && category !== 'all' && plugin.category !== category) {
        return false;
      }
      return true;
    }
    return (
      plugin.id.toLowerCase().includes(trimmed) ||
      plugin.feature.toLowerCase().includes(trimmed) ||
      plugin.nameEn.toLowerCase().includes(trimmed) ||
      plugin.nameZh.toLowerCase().includes(trimmed) ||
      plugin.shortEn.toLowerCase().includes(trimmed) ||
      plugin.shortZh.toLowerCase().includes(trimmed) ||
      plugin.descriptionEn.toLowerCase().includes(trimmed) ||
      plugin.descriptionZh.toLowerCase().includes(trimmed)
    );
  });

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
    let nextIdx = -1;
    if (event.key === 'ArrowRight') nextIdx = (currentIdx + 1) % CATEGORIES.length;
    else if (event.key === 'ArrowLeft')
      nextIdx = (currentIdx - 1 + CATEGORIES.length) % CATEGORIES.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = CATEGORIES.length - 1;

    if (nextIdx >= 0) {
      event.preventDefault();
      const nextCat = CATEGORIES[nextIdx];
      if (!nextCat) return;
      setCategory(nextCat);
      const nextEl = tabRefs.current[nextCat];
      nextEl?.focus();
      nextEl?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Category Tablist + Search Bar */}
      <div className="pw-z2 flex flex-col gap-3 rounded-2xl p-2.5 sm:p-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label={copy.pluginsSection.heading}
          className="pw-tablist-scroll flex items-center gap-1"
        >
          {CATEGORIES.map((cat, idx) => {
            const selected = !isSearching && cat === category;
            return (
              <button
                key={cat}
                ref={(el) => {
                  tabRefs.current[cat] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={cat === category ? 0 : -1}
                onClick={(e) => {
                  setQuery('');
                  setCategory(cat);
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                }}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-medium whitespace-nowrap transition-colors"
                style={{ color: selected ? 'var(--pw-cursor-text)' : 'var(--pw-muted)' }}
              >
                {selected && (
                  <motion.span
                    layoutId="pawsh-ext-tab"
                    transition={reduced ? { duration: 0 } : PAWSH_SPRING}
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: 'var(--pw-accent)' }}
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{copy.pluginsSection.categories[cat]}</span>
                <span className="relative z-10 font-mono text-[10px] tabular-nums opacity-80">
                  {countFor(cat)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 lg:w-[290px] lg:shrink-0">
          <div
            className="flex h-9 flex-1 items-center gap-2 rounded-full border px-3"
            style={{
              backgroundColor: 'var(--pw-term-bg)',
              borderColor: 'var(--pw-border)',
            }}
          >
            <Search className="size-3.5 shrink-0 text-[var(--pw-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.pluginsSection.searchPlaceholder}
              aria-label={copy.pluginsSection.searchPlaceholder}
              className="w-full min-w-0 bg-transparent text-[12.5px] text-[var(--pw-text)] placeholder:text-[var(--pw-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={copy.pluginsSection.clearSearch}
                className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--pw-muted)] hover:text-[var(--pw-text)]"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          {isSearching && (
            <span className="shrink-0 font-mono text-[10.5px] text-[var(--pw-muted)] tabular-nums">
              {copy.pluginsSection.matchCount(filtered.length, PAWSH_PLUGINS.length)}
            </span>
          )}
        </div>
      </div>

      {isSearching && (
        <p className="font-mono text-[11px] text-[var(--pw-muted)]">
          {copy.pluginsSection.searchingAllHint}
        </p>
      )}

      {/* Calm Product Cards Grid */}
      {filtered.length > 0 ? (
        <motion.div
          key={isSearching ? `search-${trimmed}` : category}
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.28, ease: PAWSH_EASE }}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {filtered.map((plugin) => (
            <article
              key={plugin.id}
              className="pw-z2 pw-card-interactive flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[15.5px] font-semibold tracking-tight text-[var(--pw-text)]">
                    {isZh ? plugin.nameZh : plugin.nameEn}
                  </h3>
                  {plugin.highlightTag && (
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold"
                      style={{
                        backgroundColor: plugin.defaultEnabled
                          ? 'color-mix(in srgb, var(--pw-accent) 18%, transparent)'
                          : 'color-mix(in srgb, var(--pw-warning) 20%, transparent)',
                        color: plugin.defaultEnabled ? 'var(--pw-accent)' : 'var(--pw-warning)',
                      }}
                    >
                      {plugin.highlightTag}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--pw-muted)]">
                  {isZh ? plugin.descriptionZh : plugin.descriptionEn}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--pw-border)]/70 pt-3 font-mono text-[10px] text-[var(--pw-muted)]">
                <span className="truncate opacity-80">{plugin.id}</span>
                {plugin.shortcutMac && (
                  <kbd
                    className="shrink-0 rounded px-1.5 py-0.5"
                    style={{ backgroundColor: 'var(--pw-elevated)' }}
                  >
                    {plugin.shortcutMac}
                  </kbd>
                )}
              </div>
            </article>
          ))}
        </motion.div>
      ) : (
        <div className="pw-z2 rounded-2xl px-6 py-12 text-center text-[13.5px] text-[var(--pw-muted)]">
          {copy.pluginsSection.emptySearch}
        </div>
      )}

      {/* Expand-to-all CTA when viewing Featured */}
      {!isSearching && category === 'featured' && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className="pw-z3 inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-medium text-[var(--pw-text)] transition-colors hover:border-[var(--pw-accent)]"
          >
            <span>{copy.pluginsSection.exploreAllCta}</span>
            <ArrowRight className="size-3.5 text-[var(--pw-accent)]" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Calm Foundation Strip */}
      <div className="grid grid-cols-1 gap-4 pt-2 lg:grid-cols-2">
        <article className="pw-z2 flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-success)] uppercase">
              WASM &amp; Lua
            </div>
            <h3 className="mt-1 text-[15px] font-semibold text-[var(--pw-text)]">
              {copy.pluginsSection.externalTitle}
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--pw-muted)]">
              {copy.pluginsSection.externalDesc}
            </p>
          </div>
          <pre
            className="shrink-0 overflow-x-auto rounded-xl border px-3 py-2 font-mono text-[10.5px] leading-relaxed text-[var(--pw-term-fg)]"
            style={{ backgroundColor: 'var(--pw-term-bg)', borderColor: 'var(--pw-border)' }}
          >
            <code>{`plugins/external/\n  plugin.wasm | .lua`}</code>
          </pre>
        </article>

        <article className="pw-z2 flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-accent)] uppercase">
              Core Mode
            </div>
            <h3 className="mt-1 text-[15px] font-semibold text-[var(--pw-text)]">
              {copy.pluginsSection.safeModeTitle}
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--pw-muted)]">
              {copy.pluginsSection.safeModeHint}
            </p>
          </div>
          <pre
            className="shrink-0 overflow-x-auto rounded-xl border px-3 py-2 font-mono text-[10.5px] leading-relaxed text-[var(--pw-term-fg)]"
            style={{ backgroundColor: 'var(--pw-term-bg)', borderColor: 'var(--pw-border)' }}
          >
            <code>{`pawsh --no-plugins\n--no-default-features`}</code>
          </pre>
        </article>
      </div>
    </div>
  );
}
