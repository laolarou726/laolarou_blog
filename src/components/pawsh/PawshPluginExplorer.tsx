import { useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { PAWSH_PLUGINS, getPawshCopy, type PawshPluginCategory } from '@/data/pawsh';
import type { Locale } from '@/i18n';

export interface PawshPluginExplorerProps {
  locale: Locale;
}

type FilterCategory = 'all' | PawshPluginCategory;

const CATEGORIES: readonly FilterCategory[] = [
  'all',
  'transports',
  'navigation',
  'productivity',
  'appearance',
] as const;

export function PawshPluginExplorer({ locale }: PawshPluginExplorerProps) {
  const copy = getPawshCopy(locale);
  const isZh = locale === 'zh';

  const [category, setCategory] = useState<FilterCategory>('all');
  const [query, setQuery] = useState('');
  const tabRefs = useRef<Partial<Record<FilterCategory, HTMLButtonElement | null>>>({});

  const countFor = (cat: FilterCategory) =>
    cat === 'all' ? PAWSH_PLUGINS.length : PAWSH_PLUGINS.filter((p) => p.category === cat).length;

  const trimmed = query.trim().toLowerCase();
  const filtered = PAWSH_PLUGINS.filter((plugin) => {
    if (category !== 'all' && plugin.category !== category) return false;
    if (!trimmed) return true;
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
    <div className="space-y-5">
      {/* Category Tablist + Search Bar */}
      <div className="pw-z2 flex flex-col gap-3 rounded-2xl p-3 sm:p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label={copy.pluginsSection.heading}
          className="pw-tablist-scroll flex items-center gap-1 border-b border-[var(--pw-border)] lg:border-b-0"
        >
          {CATEGORIES.map((cat, idx) => {
            const selected = cat === category;
            return (
              <button
                key={cat}
                ref={(el) => {
                  tabRefs.current[cat] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={(e) => {
                  setCategory(cat);
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                }}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="pw-tab inline-flex shrink-0 cursor-pointer items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium whitespace-nowrap transition-colors"
                style={{
                  color: selected ? 'var(--pw-text)' : 'var(--pw-muted)',
                }}
              >
                <span>{copy.pluginsSection.categories[cat]}</span>
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                  style={{
                    backgroundColor: selected
                      ? 'color-mix(in srgb, var(--pw-accent) 18%, transparent)'
                      : 'var(--pw-elevated)',
                    color: selected ? 'var(--pw-accent)' : 'var(--pw-muted)',
                  }}
                >
                  {countFor(cat)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 lg:w-[310px] lg:shrink-0">
          <div
            className="flex h-9 flex-1 items-center gap-2 rounded-lg border px-2.5"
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
                className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--pw-muted)] hover:text-[var(--pw-text)]"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <span className="shrink-0 font-mono text-[10.5px] text-[var(--pw-muted)] tabular-nums">
            {copy.pluginsSection.matchCount(filtered.length, PAWSH_PLUGINS.length)}
          </span>
        </div>
      </div>

      {/* Plugin Cards Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((plugin) => (
            <article
              key={plugin.id}
              className="pw-z2 flex flex-col justify-between rounded-xl p-4 transition-colors hover:border-[var(--pw-accent)]"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-[15px] font-semibold text-[var(--pw-text)]">
                        {isZh ? plugin.nameZh : plugin.nameEn}
                      </h3>
                      {plugin.highlightTag && (
                        <span
                          className="rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold"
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
                    <p
                      className="mt-0.5 truncate font-mono text-[10.5px]"
                      style={{ color: 'var(--pw-accent)' }}
                    >
                      {plugin.id}
                    </p>
                  </div>
                  <span
                    className="max-w-full shrink-0 truncate rounded-md border px-2 py-0.5 font-mono text-[9.5px] text-[var(--pw-muted)]"
                    style={{
                      backgroundColor: 'var(--pw-elevated)',
                      borderColor: 'var(--pw-border)',
                    }}
                  >
                    {plugin.feature}
                  </span>
                </div>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-[var(--pw-muted)]">
                  {isZh ? plugin.descriptionZh : plugin.descriptionEn}
                </p>
              </div>

              <div className="mt-3.5 space-y-2 border-t border-[var(--pw-border)] pt-2.5 text-[11px] text-[var(--pw-muted)]">
                <p>
                  <span className="font-mono text-[9.5px] uppercase opacity-75">
                    {copy.pluginsSection.whenOffLabel}
                  </span>{' '}
                  {isZh ? plugin.disableBehaviorZh : plugin.disableBehaviorEn}
                </p>
                {plugin.shortcutMac && plugin.shortcutWin && (
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9.5px]">
                    <kbd
                      className="rounded border px-1.5 py-0.5"
                      style={{
                        backgroundColor: 'var(--pw-elevated)',
                        borderColor: 'var(--pw-border)',
                      }}
                    >
                      {plugin.shortcutMac}
                    </kbd>
                    <span className="opacity-45">/</span>
                    <kbd
                      className="rounded border px-1.5 py-0.5"
                      style={{
                        backgroundColor: 'var(--pw-elevated)',
                        borderColor: 'var(--pw-border)',
                      }}
                    >
                      {plugin.shortcutWin}
                    </kbd>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="pw-z2 rounded-xl px-6 py-10 text-center text-[13.5px] text-[var(--pw-muted)]">
          {copy.pluginsSection.emptySearch}
        </div>
      )}

      {/* External WASM/Lua Runtime & Zero-Plugin Core Strip */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <article className="pw-z3 flex flex-col justify-between gap-4 rounded-xl p-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div
              className="font-mono text-[10.5px] font-semibold"
              style={{ color: 'var(--pw-success)' }}
            >
              EXTERNAL-PLUGINS
            </div>
            <h3 className="mt-1 text-[15.5px] font-semibold text-[var(--pw-text)]">
              {copy.pluginsSection.externalTitle}
            </h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--pw-muted)]">
              {copy.pluginsSection.externalDesc}
            </p>
          </div>
          <pre
            className="shrink-0 overflow-x-auto rounded-lg border px-3 py-2 font-mono text-[10.5px] leading-relaxed text-[var(--pw-term-fg)]"
            style={{ backgroundColor: 'var(--pw-term-bg)', borderColor: 'var(--pw-border)' }}
          >
            <code>{`plugins/external/\n  plugin.toml\n  plugin.wasm | .lua`}</code>
          </pre>
        </article>

        <article
          className="pw-z3 flex flex-col justify-between gap-4 rounded-xl p-5 sm:flex-row sm:items-center"
          style={{ borderStyle: 'dashed', borderColor: 'var(--pw-accent)' }}
        >
          <div className="min-w-0">
            <div
              className="font-mono text-[10.5px] font-semibold"
              style={{ color: 'var(--pw-accent)' }}
            >
              CORE BASELINE
            </div>
            <h3 className="mt-1 text-[15.5px] font-semibold text-[var(--pw-text)]">
              {copy.pluginsSection.safeModeTitle}
            </h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--pw-muted)]">
              {copy.pluginsSection.safeModeHint}
            </p>
          </div>
          <pre
            className="shrink-0 overflow-x-auto rounded-lg border px-3 py-2 font-mono text-[10.5px] leading-relaxed text-[var(--pw-term-fg)]"
            style={{ backgroundColor: 'var(--pw-term-bg)', borderColor: 'var(--pw-border)' }}
          >
            <code>{`pawsh --no-plugins\ncargo run --no-default-features`}</code>
          </pre>
        </article>
      </div>
    </div>
  );
}
