import { useState } from 'react';
import {
  Columns2,
  Container,
  FolderSync,
  Map as MapIcon,
  Minus,
  Network,
  PanelLeft,
  Settings,
  Square,
  Terminal,
  X,
  Zap,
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
import { usePawshRelease } from './pawsh-release-store';
import { cyclePawshBackdrop, cyclePawshTheme, usePawshThemeState } from './pawsh-theme-store';

export interface PawshHeroTerminalProps {
  locale: Locale;
}

const COMMANDS: readonly { id: PawshTerminalCommand; label: string }[] = [
  { id: 'fetch', label: '--fetch' },
  { id: 'bench', label: '--bench' },
  { id: 'plugins', label: '--plugins' },
  { id: 'cli', label: '--cli' },
  { id: 'meow', label: '--meow' },
];

/** Multi-run colored minimap bucket mockup representing Pawsh v1.1 MinimapRun segments */
const MINIMAP_ROWS: readonly (readonly [string, number][])[] = [
  [['--pw-accent', 58]],
  [
    ['--pw-muted', 42],
    ['--pw-success', 28],
  ],
  [['--pw-muted', 66]],
  [
    ['--pw-warning', 36],
    ['--pw-muted', 30],
  ],
  [['--pw-success', 54]],
  [
    ['--pw-accent', 22],
    ['--pw-muted', 40],
    ['--pw-ansi-5', 22],
  ],
  [['--pw-muted', 48]],
  [
    ['--pw-success', 18],
    ['--pw-accent', 42],
  ],
  [
    ['--pw-warning', 20],
    ['--pw-muted', 52],
  ],
  [
    ['--pw-danger', 24],
    ['--pw-muted', 44],
  ],
  [
    ['--pw-success', 32],
    ['--pw-accent', 28],
  ],
  [['--pw-muted', 60]],
  [
    ['--pw-accent', 46],
    ['--pw-success', 20],
  ],
  [
    ['--pw-ansi-6', 38],
    ['--pw-muted', 28],
  ],
  [['--pw-muted', 52]],
  [
    ['--pw-success', 40],
    ['--pw-muted', 22],
  ],
  [
    ['--pw-warning', 28],
    ['--pw-accent', 34],
  ],
  [['--pw-muted', 46]],
];

export function PawshHeroTerminal({ locale }: PawshHeroTerminalProps) {
  const copy = getPawshCopy(locale);
  const { release } = usePawshRelease();
  const { themeId, backdrop } = usePawshThemeState();
  const activeTheme = getPawshTheme(themeId);

  const [activeCmd, setActiveCmd] = useState<PawshTerminalCommand>('fetch');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [splitOpen, setSplitOpen] = useState(true);
  const [minimapOpen, setMinimapOpen] = useState(true);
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
        {/* 38px Unified Custom Titlebar */}
        <div
          className="flex h-[38px] items-center justify-between gap-2 border-b px-2.5"
          style={{
            backgroundColor:
              'color-mix(in srgb, var(--pw-surface) var(--pw-chrome-alpha), transparent)',
            borderColor: 'color-mix(in srgb, var(--pw-border) 75%, transparent)',
          }}
        >
          {/* Left: OS controls + Sidebar toggle + Colored Tab Group & Tabs */}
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

            {/* Colored Tab Group + Tab Strip */}
            <div className="flex min-w-0 items-center gap-1 overflow-hidden">
              <span
                className="hidden h-[20px] shrink-0 items-center gap-1 rounded px-1.5 font-mono text-[9px] font-semibold sm:inline-flex"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--pw-danger) 18%, transparent)',
                  color: 'var(--pw-danger)',
                }}
              >
                PROD
              </span>
              <div
                className="flex h-[26px] max-w-[152px] shrink-0 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium"
                style={{
                  backgroundColor: 'var(--pw-elevated)',
                  borderColor: 'var(--pw-border)',
                  boxShadow: 'inset 0 -2px 0 var(--pw-accent)',
                  color: 'var(--pw-text)',
                }}
              >
                <Terminal className="size-3 shrink-0 text-[var(--pw-accent)]" aria-hidden="true" />
                <span className="truncate">zsh — ~/Pawsh</span>
              </div>

              <div className="hidden h-[26px] items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-[var(--pw-muted)] sm:flex">
                <Container className="size-3 shrink-0" aria-hidden="true" />
                <span className="truncate">k8s://api-01</span>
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
              onClick={() => setMinimapOpen((prev) => !prev)}
              aria-label={minimapOpen ? 'Hide color minimap preview' : 'Show color minimap preview'}
              title={minimapOpen ? 'Hide color minimap' : 'Show color minimap'}
              className="hidden size-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--pw-elevated)] sm:inline-flex"
              style={{
                color: minimapOpen ? 'var(--pw-accent)' : 'var(--pw-muted)',
              }}
            >
              <MapIcon className="size-3.5" aria-hidden="true" />
            </button>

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

        {/* Slim Telemetry Bar (pawsh.telemetry) */}
        <div
          className="flex h-[24px] items-center justify-between gap-2 overflow-hidden border-b px-2.5 font-mono text-[9.5px] text-[var(--pw-muted)] tabular-nums"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--pw-bg) var(--pw-chrome-alpha), transparent)',
            borderColor: 'color-mix(in srgb, var(--pw-border) 65%, transparent)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
            <span className="shrink-0 font-semibold text-[var(--pw-text)]">LOCAL</span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <span>CPU</span>
              <span className="inline-block h-1.5 w-8 overflow-hidden rounded-full bg-[var(--pw-elevated)]">
                <span
                  className="block h-full w-[18%] rounded-full"
                  style={{ backgroundColor: 'var(--pw-accent)' }}
                />
              </span>
              <span className="text-[var(--pw-text)]">9%</span>
            </span>
            <span className="hidden shrink-0 items-center gap-1 sm:inline-flex">
              <span>QUEUE</span>
              <span style={{ color: 'var(--pw-success)' }}>0.15 MiB</span>
            </span>
            <span className="hidden shrink-0 items-center gap-1 md:inline-flex">
              <span style={{ color: 'var(--pw-success)' }}>↓3.0K</span>
              <span style={{ color: 'var(--pw-accent)' }}>↑621B</span>
            </span>
          </div>
          <span className="shrink-0">120Hz · GPU</span>
        </div>

        {/* Main Terminal Body */}
        <div className="pw-z1 flex min-h-[344px] sm:min-h-[364px]">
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
                Saved Hosts (3)
              </p>
              <div className="space-y-1.5 text-[10.5px]">
                <div
                  className="rounded-md px-2 py-1"
                  style={{ backgroundColor: 'var(--pw-elevated)' }}
                >
                  <div className="flex items-center justify-between gap-1 text-[var(--pw-text)]">
                    <span className="truncate font-medium">★ api-01</span>
                    <span
                      className="shrink-0 rounded px-1 font-mono text-[8px] font-semibold"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--pw-danger) 20%, transparent)',
                        color: 'var(--pw-danger)',
                      }}
                    >
                      PROD
                    </span>
                  </div>
                  <div className="truncate font-mono text-[8.5px] text-[var(--pw-muted)]">
                    deploy@10.0.1.10
                  </div>
                </div>
                <div className="rounded-md px-2 py-1">
                  <div className="flex items-center justify-between gap-1 text-[var(--pw-text)]">
                    <span className="truncate">k8s-01</span>
                    <span
                      className="shrink-0 rounded px-1 font-mono text-[8px] font-semibold"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--pw-warning) 20%, transparent)',
                        color: 'var(--pw-warning)',
                      }}
                    >
                      STG
                    </span>
                  </div>
                  <div className="truncate font-mono text-[8.5px] text-[var(--pw-muted)]">
                    via SSH exec · pods (6)
                  </div>
                </div>
                <div className="rounded-md px-2 py-1">
                  <div className="flex items-center justify-between gap-1 text-[var(--pw-muted)]">
                    <span className="truncate">dev-01</span>
                    <span
                      className="shrink-0 rounded px-1 font-mono text-[8px] font-semibold"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--pw-success) 18%, transparent)',
                        color: 'var(--pw-success)',
                      }}
                    >
                      DEV
                    </span>
                  </div>
                  <div className="truncate font-mono text-[8.5px] text-[var(--pw-muted)] opacity-80">
                    dev@10.0.3.42
                  </div>
                </div>
              </div>

              <div className="mt-auto space-y-2 border-t border-[var(--pw-border)] pt-2">
                <div className="grid grid-cols-2 gap-1 font-mono text-[9px] text-[var(--pw-muted)]">
                  <span
                    className="inline-flex items-center justify-center gap-1 rounded border py-1"
                    style={{
                      backgroundColor: 'var(--pw-elevated)',
                      borderColor: 'var(--pw-border)',
                    }}
                  >
                    <FolderSync className="size-2.5" aria-hidden="true" />
                    SFTP
                  </span>
                  <span
                    className="inline-flex items-center justify-center gap-1 rounded border py-1"
                    style={{
                      backgroundColor: 'var(--pw-elevated)',
                      borderColor: 'var(--pw-border)',
                    }}
                  >
                    <Network className="size-2.5" aria-hidden="true" />
                    Tunnels
                  </span>
                </div>
                <div className="font-mono text-[8.5px] text-[var(--pw-muted)]">
                  ~/.ssh/config · Vault v2
                </div>
              </div>
            </aside>
          )}

          {/* Split Terminal Panes + Multi-Run Minimap */}
          <div className="flex min-w-0 flex-1">
            <div
              className={`grid min-w-0 flex-1 ${splitOpen ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}
            >
              {/* Focused Pane: Interactive ASCII Cat Shell */}
              <div
                className={`pw-focus-pane flex min-w-0 flex-col overflow-hidden p-3.5 sm:p-4 ${splitOpen ? 'lg:col-span-7' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] sm:text-[12px]">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span style={{ color: 'var(--pw-success)' }}>~/Pawsh</span>
                    <span className="text-[var(--pw-muted)]">$</span>
                    <span className="truncate text-[var(--pw-text)]">pawsh --{activeCmd}</span>
                    <span className="pw-cursor-block shrink-0" aria-hidden="true" />
                  </div>
                  <span
                    className="hidden shrink-0 rounded px-1.5 py-0.5 text-[9px] sm:inline"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--pw-success) 15%, transparent)',
                      color: 'var(--pw-success)',
                    }}
                  >
                    ✓ 0
                  </span>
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
                          {PAWSH_RELEASE.name} {release.tag}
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
                        <dt style={{ color: 'var(--pw-accent)' }}>protos</dt>
                        <dd style={{ color: 'var(--pw-success)' }}>
                          SSH · SFTP · K8s · Serial · Mux
                        </dd>
                      </div>
                      <div className="flex gap-2">
                        <dt style={{ color: 'var(--pw-accent)' }}>plugins</dt>
                        <dd className="min-w-0 text-[var(--pw-text)]">
                          31 built-in + WASM/Lua sandbox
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
                    <div className="space-y-0.5 text-[10.5px]">
                      {[
                        ['●', 'pawsh.ssh / sftp / tunnels', 'var(--pw-success)'],
                        ['●', 'pawsh.containers (SSH exec)', 'var(--pw-success)'],
                        ['●', 'pawsh.minimap (multi-run)', 'var(--pw-success)'],
                        ['●', 'pawsh.cloud_sync (Vault v2)', 'var(--pw-success)'],
                        ['●', 'pawsh.snippets / triggers / cast', 'var(--pw-success)'],
                        ['○', 'pawsh.ai (opt-in, off)', 'var(--pw-muted)'],
                      ].map(([dot, label, color]) => (
                        <div key={label} className="flex items-center gap-2">
                          <span style={{ color }}>[{dot}]</span>
                          <span className="truncate text-[var(--pw-text)]">{label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeCmd === 'cli' && (
                    <div className="space-y-1 text-[10.5px]">
                      <div style={{ color: 'var(--pw-accent)' }}>
                        $ pawsh cli split-pane --direction right
                      </div>
                      <div className="text-[var(--pw-muted)]">
                        {'{ "paneId": "p-02", "ok": true }'}
                      </div>
                      <div className="pt-1" style={{ color: 'var(--pw-accent)' }}>
                        $ pawsh cli set-theme tokyo-night-day
                      </div>
                      <div style={{ color: 'var(--pw-success)' }}>
                        ✓ theme updated live over local IPC
                      </div>
                    </div>
                  )}

                  {activeCmd === 'meow' && (
                    <div className="space-y-1 text-[11px]">
                      <p style={{ color: 'var(--pw-warning)' }}>
                        purr.rs: terminal happiness = 100% (0.00 ns latency)
                      </p>
                      <p className="text-[var(--pw-muted)]">{copy.hero.meowTip}</p>
                    </div>
                  )}
                </div>

                {/* Interactive Prompt Switcher */}
                <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-[var(--pw-border)] pt-2.5">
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
                          backgroundColor: selected
                            ? 'var(--pw-selection-bg)'
                            : 'var(--pw-elevated)',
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

              {/* Unfocused Pane: Remote SSH Containers & SIMD Highlighted Logs */}
              {splitOpen && (
                <div
                  className="hidden min-w-0 flex-col overflow-hidden border-l p-3.5 opacity-90 lg:col-span-5 lg:flex"
                  style={{
                    borderColor: 'color-mix(in srgb, var(--pw-border) 75%, transparent)',
                    backgroundColor: 'color-mix(in srgb, var(--pw-bg) 18%, transparent)',
                  }}
                >
                  <div className="mb-2 flex items-center justify-between gap-2 border-b border-[var(--pw-border)] pb-1.5 font-mono text-[9.5px] text-[var(--pw-muted)]">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: 'var(--pw-success)' }}
                      />
                      <span className="truncate">k8s://api-01 (via SSH)</span>
                    </span>
                    <span className="shrink-0" style={{ color: 'var(--pw-accent)' }}>
                      exec
                    </span>
                  </div>

                  <div className="space-y-1.5 font-mono text-[9.5px] leading-[1.45]">
                    <p className="text-[var(--pw-muted)]">$ kubectl logs -f deploy/gw</p>
                    <p>
                      <span style={{ color: 'var(--pw-success)' }}>INFO</span>{' '}
                      <span className="text-[var(--pw-text)]">listening :443</span>
                    </p>
                    <p>
                      <span style={{ color: 'var(--pw-accent)' }}>INFO</span>{' '}
                      <span className="text-[var(--pw-text)]">ssh exec mux active</span>
                    </p>
                    <p>
                      <span style={{ color: 'var(--pw-warning)' }}>WARN</span>{' '}
                      <span className="text-[var(--pw-text)]">p99 spike 28ms</span>
                    </p>
                    <p>
                      <span style={{ color: 'var(--pw-danger)' }}>ERROR</span>{' '}
                      <span className="text-[var(--pw-text)]">upstream 502 retry</span>
                    </p>

                    <div
                      className="mt-3 rounded-lg border p-2 text-[9px]"
                      style={{
                        backgroundColor: 'var(--pw-surface)',
                        borderColor: 'var(--pw-border)',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--pw-muted)]">OSC 133 Block</span>
                        <span style={{ color: 'var(--pw-success)' }}>✓ 0 · 0.42s</span>
                      </div>
                      <div className="mt-1 text-[var(--pw-text)]">cargo check --workspace</div>
                    </div>
                  </div>

                  <div className="mt-auto border-t border-[var(--pw-border)] pt-2 font-mono text-[9px] text-[var(--pw-muted)]">
                    Tier 1 ASCII · 0 shape calls
                  </div>
                </div>
              )}
            </div>

            {/* Right-edge Multi-Run Colored GPU Minimap Preview (v1.1) */}
            {minimapOpen && (
              <div
                aria-hidden="true"
                className="relative hidden w-[34px] shrink-0 flex-col gap-[6px] border-l px-1.5 py-2.5 sm:flex"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--pw-bg) 72%, transparent)',
                  borderColor: 'color-mix(in srgb, var(--pw-border) 68%, transparent)',
                }}
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-2 h-24 rounded-sm border-y"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--pw-accent) 12%, transparent)',
                    borderColor: 'color-mix(in srgb, var(--pw-accent) 38%, transparent)',
                  }}
                />
                {MINIMAP_ROWS.map((segments, rowIdx) => (
                  <div key={rowIdx} className="flex h-[3px] w-full gap-[2px]">
                    {segments.map(([cssVar, widthPct], segIdx) => (
                      <span
                        key={segIdx}
                        className="h-full rounded-[1px]"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: `var(${cssVar})`,
                          opacity: rowIdx < 6 ? 0.9 : 0.62,
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 28px Quiet Bottom Status Bar + OSC 9;4 Progress Hairline */}
        <div
          className="relative flex h-[28px] items-center justify-between gap-2 border-t px-2.5 font-mono text-[10.5px] tabular-nums"
          style={{
            backgroundColor:
              'color-mix(in srgb, var(--pw-surface) var(--pw-chrome-alpha), transparent)',
            borderColor: 'color-mix(in srgb, var(--pw-border) 75%, transparent)',
            color: 'var(--pw-muted)',
          }}
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, var(--pw-accent) 0%, var(--pw-success) 38%, transparent 38%)',
            }}
          />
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
            <span className="hidden truncate sm:inline">k8s://api-01 · 18ms</span>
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
