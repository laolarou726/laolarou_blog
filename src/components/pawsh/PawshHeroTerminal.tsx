import { useState } from 'react';
import {
  Columns2,
  PanelLeft,
  Server,
  Settings,
  Terminal,
  Zap,
  Minus,
  Square,
  X,
} from 'lucide-react';
import {
  PAWSH_ASCII_CATS,
  PAWSH_RELEASE,
  getPawshCopy,
  getPawshTheme,
  type PawshTerminalCommand,
} from '@/data/pawsh';
import type { Locale } from '@/i18n';
import { PawshGlyph } from './PawshIcons';
import { cyclePawshBackdrop, cyclePawshTheme, usePawshThemeState } from './pawsh-theme-store';

export interface PawshHeroTerminalProps {
  locale: Locale;
}

const COMMANDS: readonly { id: PawshTerminalCommand; label: string }[] = [
  { id: 'fetch', label: '--fetch' },
  { id: 'bench', label: '--bench' },
  { id: 'plugins', label: '--plugins' },
  { id: 'meow', label: '--meow' },
];

export function PawshHeroTerminal({ locale }: PawshHeroTerminalProps) {
  const copy = getPawshCopy(locale);
  const { themeId, backdrop } = usePawshThemeState();
  const activeTheme = getPawshTheme(themeId);

  const [activeCmd, setActiveCmd] = useState<PawshTerminalCommand>('fetch');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [splitOpen, setSplitOpen] = useState(true);
  const [chromeOs, setChromeOs] = useState<'mac' | 'win'>('mac');

  const opacityPct =
    backdrop === 'opaque' ? '100%' : `${Math.round(activeTheme.defaultWindowOpacity * 100)}%`;

  const backdropLabel = copy.workflow.ui.backdropModes[backdrop];

  return (
    <div className="pw-window-frame">
      <div
        className="pw-z2 overflow-hidden rounded-xl shadow-2xl"
        style={{
          boxShadow: 'var(--pw-shadow-z4)',
        }}
      >
        {/* 38px Unified Custom Titlebar (docs/design-spec.md §2.2) */}
        <div
          className="flex h-[38px] items-center justify-between gap-2 border-b px-2.5"
          style={{
            backgroundColor:
              'color-mix(in srgb, var(--pw-surface) var(--pw-chrome-alpha), transparent)',
            borderColor: 'color-mix(in srgb, var(--pw-border) 75%, transparent)',
          }}
        >
          {/* Left: OS controls + Sidebar toggle + Tabs */}
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setChromeOs((prev) => (prev === 'mac' ? 'win' : 'mac'))}
              title={chromeOs === 'mac' ? 'Switch to Windows chrome' : 'Switch to macOS chrome'}
              aria-label={
                chromeOs === 'mac'
                  ? 'Toggle window chrome preview (currently macOS)'
                  : 'Toggle window chrome preview (currently Windows)'
              }
              className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 hover:bg-[var(--pw-elevated)]"
            >
              {chromeOs === 'mac' ? (
                <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="size-2.5 rounded-full bg-[#febc2e]" />
                  <span className="size-2.5 rounded-full bg-[#28c840]" />
                </span>
              ) : (
                <PawshGlyph className="size-4 text-[var(--pw-accent)]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Hide SSH sidebar preview' : 'Show SSH sidebar preview'}
              className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors"
              style={{
                backgroundColor: sidebarOpen ? 'var(--pw-elevated)' : 'transparent',
                color: sidebarOpen ? 'var(--pw-accent)' : 'var(--pw-muted)',
              }}
            >
              <PanelLeft className="size-3.5" aria-hidden="true" />
            </button>

            <span aria-hidden="true" className="h-3.5 w-px bg-[var(--pw-border)]" />

            {/* Tab Strip */}
            <div className="flex min-w-0 items-center gap-1 overflow-hidden">
              <div
                className="flex h-[26px] max-w-[164px] shrink-0 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium"
                style={{
                  backgroundColor: 'var(--pw-elevated)',
                  borderColor: 'var(--pw-border)',
                  boxShadow: 'inset 0 -2px 0 var(--pw-accent)',
                  color: 'var(--pw-text)',
                }}
              >
                <Terminal className="size-3 shrink-0 text-[var(--pw-accent)]" aria-hidden="true" />
                <span
                  className="size-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: 'var(--pw-success)' }}
                  aria-hidden="true"
                />
                <span className="truncate">zsh — ~/Pawsh</span>
              </div>

              <div className="hidden h-[26px] items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-[var(--pw-muted)] sm:flex">
                <Server className="size-3 shrink-0" aria-hidden="true" />
                <span className="truncate">prod-api</span>
                <span
                  className="rounded px-1 font-mono text-[9px]"
                  style={{
                    backgroundColor: 'var(--pw-elevated)',
                    color: 'var(--pw-muted)',
                  }}
                >
                  {splitOpen ? '2' : '1'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Action chips + optional Windows controls */}
          <div className="flex shrink-0 items-center gap-1">
            <a
              href="#workflow"
              className="hidden h-6 items-center gap-1 rounded-md border px-2 font-mono text-[10px] font-medium text-[var(--pw-muted)] transition-colors hover:text-[var(--pw-text)] lg:inline-flex"
              style={{
                backgroundColor: 'var(--pw-elevated)',
                borderColor: 'var(--pw-border)',
              }}
            >
              <Zap className="size-2.5 text-[var(--pw-accent)]" aria-hidden="true" />
              <span>⌘K</span>
            </a>

            <button
              type="button"
              onClick={() => setSplitOpen((prev) => !prev)}
              aria-label={splitOpen ? 'Collapse split pane preview' : 'Expand split pane preview'}
              className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--pw-elevated)]"
              style={{
                color: splitOpen ? 'var(--pw-accent)' : 'var(--pw-muted)',
              }}
            >
              <Columns2 className="size-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => cyclePawshTheme()}
              title={copy.hero.liveThemeHint}
              aria-label={copy.hero.liveThemeHint}
              className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-[var(--pw-muted)] transition-colors hover:bg-[var(--pw-elevated)] hover:text-[var(--pw-text)]"
            >
              <Settings className="size-3.5" aria-hidden="true" />
            </button>

            {chromeOs === 'win' && (
              <span
                className="ml-1 hidden items-center gap-1.5 border-l border-[var(--pw-border)] pl-2 text-[var(--pw-muted)] sm:inline-flex"
                aria-hidden="true"
              >
                <Minus className="size-3" />
                <Square className="size-2.5" />
                <X className="size-3" />
              </span>
            )}
          </div>
        </div>

        {/* Main Terminal Body */}
        <div className="pw-z1 flex min-h-[348px] sm:min-h-[372px]">
          {/* Collapsible SSH Sidebar */}
          {sidebarOpen && (
            <aside
              aria-label="SSH sidebar preview"
              className="hidden w-[166px] shrink-0 flex-col border-r p-2.5 sm:flex"
              style={{
                backgroundColor:
                  'color-mix(in srgb, var(--pw-surface) var(--pw-chrome-alpha), transparent)',
                borderColor: 'color-mix(in srgb, var(--pw-border) 72%, transparent)',
              }}
            >
              <div
                className="mb-3 flex h-6 items-center rounded-md border px-2 font-mono text-[10px] text-[var(--pw-muted)]"
                style={{
                  backgroundColor: 'var(--pw-elevated)',
                  borderColor: 'var(--pw-border)',
                }}
              >
                filter hosts…
              </div>

              <p className="mb-1.5 font-mono text-[9px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                Active (2)
              </p>
              <div className="mb-3 space-y-1">
                <div
                  className="flex items-center justify-between rounded-md px-2 py-1 text-[11px]"
                  style={{
                    backgroundColor: 'var(--pw-elevated)',
                    color: 'var(--pw-text)',
                  }}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: 'var(--pw-success)' }}
                    />
                    <span className="truncate">zsh</span>
                  </span>
                  <span className="font-mono text-[9px] text-[var(--pw-muted)]">local</span>
                </div>
                <div className="flex items-center justify-between rounded-md px-2 py-1 text-[11px] text-[var(--pw-muted)]">
                  <span className="flex items-center gap-1.5 truncate">
                    <span
                      className="pw-pulse-dot size-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: 'var(--pw-success)' }}
                    />
                    <span className="truncate">prod-api</span>
                  </span>
                  <span className="font-mono text-[9px]" style={{ color: 'var(--pw-success)' }}>
                    18ms
                  </span>
                </div>
              </div>

              <p className="mb-1.5 font-mono text-[9px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                Favorites
              </p>
              <div className="space-y-1.5 text-[11px]">
                <div className="rounded-md px-2 py-1">
                  <div className="flex items-center justify-between text-[var(--pw-text)]">
                    <span className="truncate font-medium">★ prod-api-01</span>
                  </div>
                  <div className="truncate font-mono text-[9px] text-[var(--pw-muted)]">
                    ubuntu@10.0.1.42
                  </div>
                </div>
                <div className="rounded-md px-2 py-1">
                  <div className="flex items-center justify-between text-[var(--pw-muted)]">
                    <span className="truncate">★ homelab-nas</span>
                    <span
                      className="rounded border px-1 font-mono text-[8px]"
                      style={{ borderColor: 'var(--pw-border)' }}
                    >
                      cfg
                    </span>
                  </div>
                  <div className="truncate font-mono text-[9px] text-[var(--pw-muted)] opacity-80">
                    paul@nas.local
                  </div>
                </div>
              </div>

              <div className="mt-auto border-t border-[var(--pw-border)] pt-2 font-mono text-[9px] text-[var(--pw-muted)]">
                ~/.ssh/config · synced
              </div>
            </aside>
          )}

          {/* Split Terminal Panes */}
          <div
            className={`grid min-w-0 flex-1 ${splitOpen ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}
          >
            {/* Focused Pane: Interactive ASCII Cat Shell */}
            <div
              className={`pw-focus-pane flex min-w-0 flex-col p-3.5 sm:p-4 ${splitOpen ? 'lg:col-span-7' : ''}`}
            >
              <div className="flex items-center gap-1.5 font-mono text-[11px] sm:text-[12px]">
                <span style={{ color: 'var(--pw-success)' }}>~/Pawsh</span>
                <span className="text-[var(--pw-muted)]">$</span>
                <span className="text-[var(--pw-text)]">pawsh --{activeCmd}</span>
                <span className="pw-cursor-block" aria-hidden="true" />
              </div>

              {/* Command Output Area */}
              <div className="mt-3 flex-1 overflow-x-auto font-mono text-[11px] leading-[1.45] sm:text-[11.5px]">
                <pre
                  className="mb-3 leading-[1.18] whitespace-pre"
                  style={{ color: 'var(--pw-accent)' }}
                >
                  {PAWSH_ASCII_CATS[activeCmd]}
                </pre>

                {activeCmd === 'fetch' && (
                  <dl className="space-y-0.5 text-[11px]">
                    <div className="flex gap-2">
                      <dt style={{ color: 'var(--pw-accent)' }}>app</dt>
                      <dd className="text-[var(--pw-text)]">
                        {PAWSH_RELEASE.name} v{PAWSH_RELEASE.version}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt style={{ color: 'var(--pw-accent)' }}>stack</dt>
                      <dd className="text-[var(--pw-text)]">
                        Rust {PAWSH_RELEASE.rustEdition} · GPUI {PAWSH_RELEASE.gpuiVersion}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt style={{ color: 'var(--pw-accent)' }}>theme</dt>
                      <dd className="text-[var(--pw-text)]">
                        {activeTheme.name} ({backdropLabel})
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt style={{ color: 'var(--pw-accent)' }}>ssh</dt>
                      <dd style={{ color: 'var(--pw-success)' }}>russh 0.66 · ring (0 OpenSSL)</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt style={{ color: 'var(--pw-accent)' }}>plugins</dt>
                      <dd className="whitespace-nowrap text-[var(--pw-text)]">
                        7 plugins · 0 overhead
                      </dd>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 pt-1" aria-hidden="true">
                      {activeTheme.ansi.slice(1, 7).map((hex) => (
                        <span
                          key={hex}
                          className="h-2.5 w-4 rounded-sm"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </dl>
                )}

                {activeCmd === 'bench' && (
                  <div className="space-y-1 text-[11px] tabular-nums">
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--pw-muted)]">snapshot_clone</span>
                      <span style={{ color: 'var(--pw-success)' }}>15.81 ns (9,719×)</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--pw-muted)]">idle_cursor_prep</span>
                      <span style={{ color: 'var(--pw-success)' }}>254.5 ns (0 allocs)</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--pw-muted)]">snapshot_120hz_p99</span>
                      <span style={{ color: 'var(--pw-success)' }}>1.08 µs (655×)</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--pw-muted)]">pty_flood_31MiB</span>
                      <span style={{ color: 'var(--pw-accent)' }}>47.92 MiB/s</span>
                    </div>
                  </div>
                )}

                {activeCmd === 'plugins' && (
                  <div className="space-y-0.5 text-[11px]">
                    {[
                      'pawsh.ssh',
                      'pawsh.split_panes',
                      'pawsh.status_bar',
                      'pawsh.themes',
                      'pawsh.window_effects',
                      'pawsh.command_palette',
                      'pawsh.motion',
                    ].map((plugin) => (
                      <div key={plugin} className="flex items-center gap-2">
                        <span style={{ color: 'var(--pw-success)' }}>[●]</span>
                        <span className="text-[var(--pw-text)]">{plugin}</span>
                      </div>
                    ))}
                  </div>
                )}

                {activeCmd === 'meow' && (
                  <div className="space-y-1 text-[11px]">
                    <p style={{ color: 'var(--pw-warning)' }}>
                      purr.rs: terminal happiness = 100% (0.00 ns latency)
                    </p>
                    <p className="text-[var(--pw-muted)]">
                      Tip: click the theme pill in the status bar below to try all 8 built-in themes
                      live!
                    </p>
                  </div>
                )}
              </div>

              {/* Interactive Prompt Switcher */}
              <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-[var(--pw-border)] pt-2.5 sm:flex-nowrap">
                <span className="shrink-0 font-mono text-[9.5px] text-[var(--pw-muted)]">
                  {copy.hero.tryCommandsLabel}
                </span>
                {COMMANDS.map((cmd) => {
                  const selected = cmd.id === activeCmd;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => setActiveCmd(cmd.id)}
                      className="shrink-0 cursor-pointer rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-medium transition-colors"
                      style={{
                        backgroundColor: selected ? 'var(--pw-selection-bg)' : 'var(--pw-elevated)',
                        borderColor: selected ? 'var(--pw-accent)' : 'var(--pw-border)',
                        color: selected ? 'var(--pw-text)' : 'var(--pw-muted)',
                      }}
                    >
                      {cmd.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unfocused Pane: Simulated SSH Remote Monitor */}
            {splitOpen && (
              <div
                className="hidden min-w-0 flex-col border-l p-3.5 opacity-80 lg:col-span-5 lg:flex"
                style={{
                  borderColor: 'color-mix(in srgb, var(--pw-border) 75%, transparent)',
                  backgroundColor: 'color-mix(in srgb, var(--pw-bg) 18%, transparent)',
                }}
              >
                <div className="mb-2 flex items-center justify-between border-b border-[var(--pw-border)] pb-1.5 font-mono text-[10px] text-[var(--pw-muted)]">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--pw-success)' }}
                    />
                    <span>ubuntu@prod-api-01</span>
                  </span>
                  <span>ed25519</span>
                </div>

                <div className="space-y-2.5 font-mono text-[10.5px] leading-relaxed">
                  <p className="text-[var(--pw-muted)]">$ cargo check --workspace</p>
                  <p style={{ color: 'var(--pw-success)' }}>Finished `dev` profile in 0.42s</p>

                  <div className="space-y-1.5 pt-2">
                    <div>
                      <div className="mb-0.5 flex justify-between text-[10px]">
                        <span className="text-[var(--pw-muted)]">CPU</span>
                        <span className="text-[var(--pw-text)] tabular-nums">18.4%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--pw-elevated)]">
                        <div
                          className="h-full w-[18%] rounded-full"
                          style={{ backgroundColor: 'var(--pw-accent)' }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="mb-0.5 flex justify-between text-[10px]">
                        <span className="text-[var(--pw-muted)]">MEM</span>
                        <span className="text-[var(--pw-text)] tabular-nums">0.15 MiB queue</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--pw-elevated)]">
                        <div
                          className="h-full w-[8%] rounded-full"
                          style={{ backgroundColor: 'var(--pw-success)' }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="mb-0.5 flex justify-between text-[10px]">
                        <span className="text-[var(--pw-muted)]">LRU</span>
                        <span className="text-[var(--pw-text)] tabular-nums">59 / 60 hits</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--pw-elevated)]">
                        <div
                          className="h-full w-[98%] rounded-full"
                          style={{ backgroundColor: 'var(--pw-warning)' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-auto border-t border-[var(--pw-border)] pt-2 font-mono text-[9.5px] text-[var(--pw-muted)]">
                  Tier 1 ASCII · 0 shape calls
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 26px Quiet Bottom Status Bar (docs/design-spec.md §2.7) */}
        <div
          className="flex h-[28px] items-center justify-between gap-2 border-t px-2.5 font-mono text-[10.5px] tabular-nums"
          style={{
            backgroundColor:
              'color-mix(in srgb, var(--pw-surface) var(--pw-chrome-alpha), transparent)',
            borderColor: 'color-mix(in srgb, var(--pw-border) 75%, transparent)',
            color: 'var(--pw-muted)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] font-medium"
              style={{
                backgroundColor: 'var(--pw-elevated)',
                color: 'var(--pw-text)',
              }}
            >
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: 'var(--pw-success)' }}
                aria-hidden="true"
              />
              SSH
            </span>
            <span className="hidden truncate sm:inline">ubuntu@prod-api-01 · 18ms</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden md:inline">120 × 38</span>

            {/* Clickable Live Theme Switcher Pill */}
            <button
              type="button"
              onClick={() => cyclePawshTheme()}
              title={copy.hero.liveThemeHint}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-0.5 transition-colors hover:bg-[var(--pw-elevated)] hover:text-[var(--pw-text)]"
            >
              <span className="inline-flex -space-x-0.5" aria-hidden="true">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: activeTheme.colors.termBg }}
                />
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: activeTheme.colors.accent }}
                />
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: activeTheme.colors.success }}
                />
              </span>
              <span className="whitespace-nowrap">{activeTheme.name}</span>
            </button>

            {/* Clickable Backdrop Mode Pill */}
            <button
              type="button"
              onClick={() => cyclePawshBackdrop()}
              title={copy.hero.liveBackdropHint}
              className="hidden cursor-pointer rounded px-1.5 py-0.5 transition-colors hover:bg-[var(--pw-elevated)] hover:text-[var(--pw-text)] sm:inline-flex"
            >
              {backdropLabel} {opacityPct}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
