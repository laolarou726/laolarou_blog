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
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getPawshCopy, getPawshTheme, type PawshHeroScene } from '@/data/pawsh';
import type { Locale } from '@/i18n';
import { PawshGlyph } from './PawshIcons';
import { PAWSH_EASE, PAWSH_SPRING, PawshHeroStage } from './PawshMotion';
import { cyclePawshBackdrop, cyclePawshTheme, usePawshThemeState } from './pawsh-theme-store';

export interface PawshHeroTerminalProps {
  locale: Locale;
}

const SCENES: readonly PawshHeroScene[] = ['workspace', 'containers', 'speed', 'cli'] as const;

/** Multi-run colored minimap bucket mockup representing Pawsh v1.1 MinimapRun segments */
const MINIMAP_ROWS: readonly (readonly [string, number][])[] = [
  [['--pw-accent', 62]],
  [
    ['--pw-muted', 42],
    ['--pw-success', 28],
  ],
  [['--pw-muted', 70]],
  [
    ['--pw-warning', 36],
    ['--pw-muted', 32],
  ],
  [['--pw-success', 56]],
  [
    ['--pw-accent', 22],
    ['--pw-muted', 40],
    ['--pw-ansi-5', 22],
  ],
  [['--pw-muted', 48]],
  [
    ['--pw-success', 18],
    ['--pw-accent', 44],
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
    ['--pw-success', 34],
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
  [['--pw-muted', 54]],
  [
    ['--pw-success', 40],
    ['--pw-muted', 24],
  ],
  [
    ['--pw-warning', 28],
    ['--pw-accent', 34],
  ],
  [['--pw-muted', 48]],
];

export function PawshHeroTerminal({ locale }: PawshHeroTerminalProps) {
  const copy = getPawshCopy(locale);
  const { themeId, backdrop } = usePawshThemeState();
  const activeTheme = getPawshTheme(themeId);
  const reduced = useReducedMotion();

  const [scene, setScene] = useState<PawshHeroScene>('workspace');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [splitOpen, setSplitOpen] = useState(true);
  const [minimapOpen, setMinimapOpen] = useState(true);
  const [chromeOs, setChromeOs] = useState<'mac' | 'win'>('mac');

  const opacityPct =
    backdrop === 'opaque' ? '100%' : `${Math.round(activeTheme.defaultWindowOpacity * 100)}%`;

  const backdropLabel = copy.workflow.ui.backdropModes[backdrop];

  return (
    <PawshHeroStage className="mx-auto w-full max-w-[1060px]">
      <div className="pw-stage-glow">
        <div className="pw-z4 overflow-hidden rounded-[20px]">
          {/* 40px Unified Custom Titlebar */}
          <div
            className="flex h-[40px] items-center justify-between gap-2 border-b px-3"
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--pw-surface) var(--pw-chrome-alpha), transparent)',
              borderColor: 'color-mix(in srgb, var(--pw-border) 70%, transparent)',
            }}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setChromeOs((prev) => (prev === 'mac' ? 'win' : 'mac'))}
                title={chromeOs === 'mac' ? 'Switch to Windows chrome' : 'Switch to macOS chrome'}
                aria-label="Toggle window chrome preview"
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 transition-colors hover:bg-[var(--pw-elevated)]"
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

              <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
                <span
                  className="hidden h-[20px] shrink-0 items-center rounded-md px-1.5 font-mono text-[9.5px] font-semibold sm:inline-flex"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--pw-danger) 16%, transparent)',
                    color: 'var(--pw-danger)',
                  }}
                >
                  Production
                </span>
                <div
                  className="flex h-[27px] max-w-[168px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-medium"
                  style={{
                    backgroundColor: 'var(--pw-elevated)',
                    borderColor: 'var(--pw-border)',
                    boxShadow: 'inset 0 -2px 0 var(--pw-accent)',
                    color: 'var(--pw-text)',
                  }}
                >
                  <Terminal
                    className="size-3 shrink-0 text-[var(--pw-accent)]"
                    aria-hidden="true"
                  />
                  <span className="truncate">~/pawsh</span>
                </div>
                <div className="hidden h-[27px] items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-medium text-[var(--pw-muted)] sm:flex">
                  <Container className="size-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">k8s://api-01</span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <a
                href="#showcase"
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
                aria-label={minimapOpen ? 'Hide color minimap' : 'Show color minimap'}
                title={minimapOpen ? 'Hide color minimap' : 'Show color minimap'}
                className="hidden size-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--pw-elevated)] sm:inline-flex"
                style={{ color: minimapOpen ? 'var(--pw-accent)' : 'var(--pw-muted)' }}
              >
                <MapIcon className="size-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setSplitOpen((prev) => !prev)}
                aria-label={splitOpen ? 'Collapse split pane' : 'Expand split pane'}
                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--pw-elevated)]"
                style={{ color: splitOpen ? 'var(--pw-accent)' : 'var(--pw-muted)' }}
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

          {/* Slim Telemetry Bar */}
          <div
            className="flex h-[26px] items-center justify-between gap-2 overflow-hidden border-b px-3 font-mono text-[10px] text-[var(--pw-muted)] tabular-nums"
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--pw-bg) var(--pw-chrome-alpha), transparent)',
              borderColor: 'color-mix(in srgb, var(--pw-border) 56%, transparent)',
            }}
          >
            <div className="flex min-w-0 items-center gap-3 overflow-hidden">
              <span className="shrink-0 font-semibold text-[var(--pw-text)]">LOCAL</span>
              <span className="inline-flex shrink-0 items-center gap-1.5">
                <span>CPU</span>
                <span className="inline-block h-1.5 w-10 overflow-hidden rounded-full bg-[var(--pw-elevated)]">
                  <span
                    className="block h-full w-[16%] rounded-full"
                    style={{ backgroundColor: 'var(--pw-accent)' }}
                  />
                </span>
                <span className="text-[var(--pw-text)]">9%</span>
              </span>
              <span className="hidden shrink-0 items-center gap-1 sm:inline-flex">
                <span>MEM</span>
                <span className="text-[var(--pw-text)]">40.7 / 95.3G</span>
              </span>
              <span className="hidden shrink-0 items-center gap-1.5 md:inline-flex">
                <span style={{ color: 'var(--pw-success)' }}>↓3.0K</span>
                <span style={{ color: 'var(--pw-accent)' }}>↑621B</span>
              </span>
            </div>
            <span className="shrink-0">120Hz · GPU</span>
          </div>

          {/* Main Workbench Body */}
          <div className="pw-z1 flex min-h-[372px] sm:min-h-[410px]">
            {/* Collapsible SSH Sidebar */}
            <AnimatePresence initial={false}>
              {sidebarOpen && (
                <motion.aside
                  key="hero-sidebar"
                  initial={reduced ? false : { opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 196 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, width: 0 }}
                  transition={reduced ? { duration: 0 } : { duration: 0.28, ease: PAWSH_EASE }}
                  aria-label="SSH sidebar preview"
                  className="hidden shrink-0 flex-col overflow-hidden border-r sm:flex"
                  style={{
                    backgroundColor:
                      'color-mix(in srgb, var(--pw-surface) var(--pw-chrome-alpha), transparent)',
                    borderColor: 'color-mix(in srgb, var(--pw-border) 66%, transparent)',
                  }}
                >
                  <div className="flex h-full w-[196px] flex-col p-3">
                    <div
                      className="mb-3.5 flex h-7 items-center rounded-lg border px-2.5 font-mono text-[10px] text-[var(--pw-muted)]"
                      style={{
                        backgroundColor: 'var(--pw-elevated)',
                        borderColor: 'var(--pw-border)',
                      }}
                    >
                      Filter hosts…
                    </div>

                    <p className="mb-2 font-mono text-[9.5px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                      Hosts & Clusters
                    </p>
                    <div className="space-y-1.5 text-[11.5px]">
                      <div
                        className="rounded-lg px-2.5 py-2"
                        style={{ backgroundColor: 'var(--pw-elevated)' }}
                      >
                        <div className="flex items-center justify-between gap-1 text-[var(--pw-text)]">
                          <span className="truncate font-medium">api-01</span>
                          <span
                            className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[8.5px] font-semibold"
                            style={{
                              backgroundColor:
                                'color-mix(in srgb, var(--pw-danger) 18%, transparent)',
                              color: 'var(--pw-danger)',
                            }}
                          >
                            PROD
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[9.5px] text-[var(--pw-muted)]">
                          deploy@10.0.1.10
                        </div>
                      </div>

                      <div className="rounded-lg px-2.5 py-2">
                        <div className="flex items-center justify-between gap-1 text-[var(--pw-text)]">
                          <span className="truncate">k8s-edge-01</span>
                          <span
                            className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[8.5px] font-semibold"
                            style={{
                              backgroundColor:
                                'color-mix(in srgb, var(--pw-warning) 18%, transparent)',
                              color: 'var(--pw-warning)',
                            }}
                          >
                            STG
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[9.5px] text-[var(--pw-muted)]">
                          6 pods · via SSH exec
                        </div>
                      </div>

                      <div className="rounded-lg px-2.5 py-2">
                        <div className="flex items-center justify-between gap-1 text-[var(--pw-muted)]">
                          <span className="truncate">dev-box</span>
                          <span
                            className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[8.5px] font-semibold"
                            style={{
                              backgroundColor:
                                'color-mix(in srgb, var(--pw-success) 16%, transparent)',
                              color: 'var(--pw-success)',
                            }}
                          >
                            DEV
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[9.5px] text-[var(--pw-muted)] opacity-80">
                          dev@10.0.3.42
                        </div>
                      </div>
                    </div>

                    <div className="mt-auto grid grid-cols-2 gap-1.5 border-t border-[var(--pw-border)] pt-3 font-mono text-[10px] text-[var(--pw-muted)]">
                      <span
                        className="inline-flex items-center justify-center gap-1 rounded-lg border py-1.5"
                        style={{
                          backgroundColor: 'var(--pw-elevated)',
                          borderColor: 'var(--pw-border)',
                        }}
                      >
                        <FolderSync className="size-3" aria-hidden="true" />
                        SFTP
                      </span>
                      <span
                        className="inline-flex items-center justify-center gap-1 rounded-lg border py-1.5"
                        style={{
                          backgroundColor: 'var(--pw-elevated)',
                          borderColor: 'var(--pw-border)',
                        }}
                      >
                        <Network className="size-3" aria-hidden="true" />
                        Tunnels
                      </span>
                    </div>
                  </div>
                </motion.aside>
              )}
            </AnimatePresence>

            {/* Split Terminal Panes + Colored GPU Minimap */}
            <div className="flex min-w-0 flex-1">
              <div
                className={`grid min-w-0 flex-1 ${splitOpen ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}
              >
                {/* Primary Focused Pane */}
                <div
                  className={`pw-focus-pane flex min-w-0 flex-col overflow-hidden p-5 sm:p-6 ${splitOpen ? 'lg:col-span-7' : ''}`}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={scene}
                      initial={reduced ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={reduced ? { duration: 0 } : { duration: 0.22, ease: PAWSH_EASE }}
                      className="flex flex-1 flex-col font-mono text-[11.5px] leading-[1.65] sm:text-[12px]"
                    >
                      {scene === 'workspace' && (
                        <>
                          <div className="flex items-center gap-2">
                            <span style={{ color: 'var(--pw-success)' }}>➜</span>
                            <span style={{ color: 'var(--pw-accent)' }}>~/pawsh</span>
                            <span className="text-[var(--pw-text)]">git log -n 3 --oneline</span>
                          </div>
                          <div className="mt-1 space-y-0.5 text-[11px] sm:text-[11.5px]">
                            <div>
                              <span style={{ color: 'var(--pw-warning)' }}>ae7ef19</span>{' '}
                              <span className="text-[var(--pw-text)]">
                                release: Pawsh 1.1.0 — remote SSH containers &amp; color minimap
                              </span>
                            </div>
                            <div>
                              <span style={{ color: 'var(--pw-warning)' }}>f634bb7</span>{' '}
                              <span className="text-[var(--pw-muted)]">
                                feat(app): calmer settings, OOBE &amp; layout audit
                              </span>
                            </div>
                            <div>
                              <span style={{ color: 'var(--pw-warning)' }}>9939aad</span>{' '}
                              <span className="text-[var(--pw-muted)]">
                                feat(containers): multiplexed SSH Docker, Podman &amp; K8s
                              </span>
                            </div>
                          </div>

                          <div className="mt-5 flex items-center gap-2">
                            <span style={{ color: 'var(--pw-success)' }}>➜</span>
                            <span style={{ color: 'var(--pw-accent)' }}>~/pawsh</span>
                            <span className="text-[var(--pw-text)]">tail -n 4 gateway.log</span>
                          </div>
                          <div className="mt-1 space-y-0.5 text-[11px] sm:text-[11.5px]">
                            <p className="truncate">
                              <span className="text-[var(--pw-muted)]">12:48:01Z</span>{' '}
                              <span style={{ color: 'var(--pw-success)' }}>INFO</span>{' '}
                              <span className="text-[var(--pw-text)]">
                                listening on 10.0.1.10:443 status=200
                              </span>
                            </p>
                            <p className="truncate">
                              <span className="text-[var(--pw-muted)]">12:48:03Z</span>{' '}
                              <span style={{ color: 'var(--pw-accent)' }}>INFO</span>{' '}
                              <span className="text-[var(--pw-text)]">
                                ssh tunnel -L 5432→10.0.1.24:5432 active
                              </span>
                            </p>
                            <p className="truncate">
                              <span className="text-[var(--pw-muted)]">12:48:05Z</span>{' '}
                              <span style={{ color: 'var(--pw-warning)' }}>WARN</span>{' '}
                              <span className="text-[var(--pw-text)]">
                                upstream latency 284ms on staging-k8s-01
                              </span>
                            </p>
                            <p className="truncate">
                              <span className="text-[var(--pw-muted)]">12:48:07Z</span>{' '}
                              <span style={{ color: 'var(--pw-danger)' }}>ERROR</span>{' '}
                              <span className="text-[var(--pw-text)]">
                                upstream 502 retry scheduled (1/3)
                              </span>
                            </p>
                          </div>

                          <div className="mt-5 text-[11px] text-[var(--pw-text)] sm:text-[11.5px]">
                            <p className="mb-1.5">
                              你好世界 · Pawsh 原生 GPU 终端 · 日本語 · 한국어 · TrueColor
                            </p>
                            <div className="flex items-center gap-1" aria-hidden="true">
                              {activeTheme.ansi.slice(1, 7).map((hex) => (
                                <span
                                  key={`n-${hex}`}
                                  className="h-3 w-7 rounded-[3px]"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                              <span className="w-2" />
                              {activeTheme.ansi.slice(9, 15).map((hex) => (
                                <span
                                  key={`b-${hex}`}
                                  className="h-3 w-7 rounded-[3px]"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="mt-auto flex items-center gap-1.5 pt-5">
                            <span style={{ color: 'var(--pw-success)' }}>➜</span>
                            <span style={{ color: 'var(--pw-accent)' }}>~/pawsh</span>
                            <span className="pw-cursor-block" aria-hidden="true" />
                          </div>
                        </>
                      )}

                      {scene === 'containers' && (
                        <>
                          <div className="flex items-center gap-2">
                            <span style={{ color: 'var(--pw-success)' }}>➜</span>
                            <span style={{ color: 'var(--pw-accent)' }}>ssh://api-01</span>
                            <span className="text-[var(--pw-text)]">
                              discovered 3 runtimes (0 re-auth)
                            </span>
                          </div>
                          <div className="mt-3 space-y-2 text-[11px]">
                            {[
                              ['DOCKER', 'postgres-primary', 'healthy · up 14d', '--pw-accent'],
                              ['PODMAN', 'redis-edge-cache', 'running · 18 MiB', '--pw-success'],
                              ['K8S', 'prod/gateway-7d9f', '2/2 ready · logs', '--pw-warning'],
                            ].map(([kind, name, status, color]) => (
                              <div
                                key={name}
                                className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                                style={{
                                  backgroundColor: 'var(--pw-surface)',
                                  borderColor: 'var(--pw-border)',
                                }}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <span
                                    className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold"
                                    style={{
                                      backgroundColor: `color-mix(in srgb, var(${color}) 18%, transparent)`,
                                      color: `var(${color})`,
                                    }}
                                  >
                                    {kind}
                                  </span>
                                  <span className="truncate text-[var(--pw-text)]">{name}</span>
                                </span>
                                <span className="shrink-0 text-[10px] text-[var(--pw-muted)]">
                                  {status}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 text-[11px] text-[var(--pw-muted)]">
                            Multiplexed over active SSH session via SshExecTransport.
                          </div>
                          <div className="mt-auto flex items-center gap-1.5 pt-5">
                            <span style={{ color: 'var(--pw-success)' }}>➜</span>
                            <span style={{ color: 'var(--pw-accent)' }}>k8s://gateway</span>
                            <span className="pw-cursor-block" aria-hidden="true" />
                          </div>
                        </>
                      )}

                      {scene === 'speed' && (
                        <>
                          <div className="flex items-center gap-2">
                            <span style={{ color: 'var(--pw-success)' }}>➜</span>
                            <span className="text-[var(--pw-text)]">
                              pawsh bench --apple-m3-pro
                            </span>
                          </div>
                          <div className="mt-4 space-y-2.5 text-[11.5px] tabular-nums">
                            {[
                              ['4-pane snapshot clone', '15.81 ns', '9,719×'],
                              ['Idle cursor blink prep', '254.5 ns', '665×'],
                              ['120Hz contended read p99', '1.08 µs', '655×'],
                              ['1-row dirty canvas prep', '1.28 µs', '132×'],
                              ['31.3 MiB real PTY flood', '47.9 MiB/s', '11.4×'],
                            ].map(([label, val, gain]) => (
                              <div
                                key={label}
                                className="flex items-center justify-between gap-2 border-b border-[var(--pw-border)]/60 pb-1.5"
                              >
                                <span className="text-[var(--pw-muted)]">{label}</span>
                                <span className="flex items-center gap-2.5">
                                  <span className="text-[var(--pw-text)]">{val}</span>
                                  <span
                                    className="font-semibold"
                                    style={{ color: 'var(--pw-success)' }}
                                  >
                                    {gain}
                                  </span>
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-auto flex items-center gap-1.5 pt-5 text-[11px] text-[var(--pw-muted)]">
                            Zero heap allocations on idle blink &amp; snapshot clone.
                          </div>
                        </>
                      )}

                      {scene === 'cli' && (
                        <>
                          <div className="space-y-3 text-[11px] sm:text-[11.5px]">
                            <div>
                              <div style={{ color: 'var(--pw-accent)' }}>
                                $ pawsh cli split-pane --direction right
                              </div>
                              <div className="text-[var(--pw-muted)]">
                                {'{ "paneId": "p-02", "ok": true }'}
                              </div>
                            </div>
                            <div>
                              <div style={{ color: 'var(--pw-accent)' }}>
                                $ pawsh cli send-text --session p-02 &quot;cargo test&quot;
                              </div>
                              <div style={{ color: 'var(--pw-success)' }}>
                                ✓ delivered over authenticated local IPC
                              </div>
                            </div>
                            <div>
                              <div style={{ color: 'var(--pw-accent)' }}>
                                $ pawsh cli set-theme pawsh-porcelain
                              </div>
                              <div style={{ color: 'var(--pw-success)' }}>
                                ✓ theme hot-swapped across all windows
                              </div>
                            </div>
                          </div>
                          <div className="mt-auto flex items-center gap-1.5 pt-5">
                            <span style={{ color: 'var(--pw-success)' }}>➜</span>
                            <span style={{ color: 'var(--pw-accent)' }}>~/scripts</span>
                            <span className="pw-cursor-block" aria-hidden="true" />
                          </div>
                        </>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Companion Split Pane */}
                <AnimatePresence initial={false}>
                  {splitOpen && (
                    <motion.div
                      key="hero-split"
                      initial={reduced ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="hidden min-w-0 flex-col overflow-hidden border-l p-5 opacity-92 lg:col-span-5 lg:flex"
                      style={{
                        borderColor: 'color-mix(in srgb, var(--pw-border) 68%, transparent)',
                        backgroundColor: 'color-mix(in srgb, var(--pw-bg) 22%, transparent)',
                      }}
                    >
                      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--pw-border)] pb-2 font-mono text-[10px] text-[var(--pw-muted)]">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className="pw-pulse-dot size-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: 'var(--pw-success)' }}
                          />
                          <span className="truncate">k8s://prod/gateway (SSH)</span>
                        </span>
                        <span className="shrink-0" style={{ color: 'var(--pw-accent)' }}>
                          logs -f
                        </span>
                      </div>

                      <div className="space-y-1.5 font-mono text-[10.5px] leading-[1.55]">
                        <p className="text-[var(--pw-muted)]">$ kubectl logs -f deploy/gw</p>
                        <p>
                          <span style={{ color: 'var(--pw-success)' }}>INFO</span>{' '}
                          <span className="text-[var(--pw-text)]">edge router ready</span>
                        </p>
                        <p>
                          <span style={{ color: 'var(--pw-accent)' }}>INFO</span>{' '}
                          <span className="text-[var(--pw-text)]">tls 1.3 handshake ok</span>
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
                          className="mt-4 rounded-xl border p-3 text-[10px]"
                          style={{
                            backgroundColor: 'var(--pw-surface)',
                            borderColor: 'var(--pw-border)',
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[var(--pw-muted)]">Command Block</span>
                            <span style={{ color: 'var(--pw-success)' }}>✓ 0 · 0.42s</span>
                          </div>
                          <div className="mt-1 text-[var(--pw-text)]">cargo check --workspace</div>
                        </div>
                      </div>

                      <div className="mt-auto border-t border-[var(--pw-border)] pt-2.5 font-mono text-[9.5px] text-[var(--pw-muted)]">
                        OSC 133 · Syntax Highlighted
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Right-edge Multi-Run Colored GPU Minimap */}
              <AnimatePresence initial={false}>
                {minimapOpen && (
                  <motion.div
                    key="hero-minimap"
                    initial={reduced ? false : { opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 38 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, width: 0 }}
                    transition={reduced ? { duration: 0 } : { duration: 0.24, ease: PAWSH_EASE }}
                    aria-hidden="true"
                    className="relative hidden shrink-0 flex-col gap-[7px] overflow-hidden border-l px-1.5 py-3 sm:flex"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--pw-bg) 72%, transparent)',
                      borderColor: 'color-mix(in srgb, var(--pw-border) 62%, transparent)',
                    }}
                  >
                    <div
                      className="pointer-events-none absolute inset-x-0 top-2.5 h-28 rounded-sm border-y"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--pw-accent) 12%, transparent)',
                        borderColor: 'color-mix(in srgb, var(--pw-accent) 36%, transparent)',
                      }}
                    />
                    {MINIMAP_ROWS.map((segments, rowIdx) => (
                      <div key={rowIdx} className="flex h-[3.5px] w-full gap-[2px]">
                        {segments.map(([cssVar, widthPct], segIdx) => (
                          <span
                            key={segIdx}
                            className="h-full rounded-[1px]"
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: `var(${cssVar})`,
                              opacity: rowIdx < 7 ? 0.92 : 0.62,
                            }}
                          />
                        ))}
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* 28px Quiet Bottom Status Bar + OSC 9;4 Progress Hairline */}
          <div
            className="relative flex h-[30px] items-center justify-between gap-2 border-t px-3 font-mono text-[10.5px] tabular-nums"
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--pw-surface) var(--pw-chrome-alpha), transparent)',
              borderColor: 'color-mix(in srgb, var(--pw-border) 70%, transparent)',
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
                style={{ backgroundColor: 'var(--pw-elevated)', color: 'var(--pw-text)' }}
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

      {/* Sleek Gliding Scene Switcher Bar beneath the Stage */}
      <div className="mt-5 flex justify-center">
        <div
          role="tablist"
          aria-label="Preview scenes"
          className="pw-z2 pw-tablist-scroll inline-flex items-center gap-1 rounded-full p-1"
        >
          {SCENES.map((item) => {
            const active = item === scene;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScene(item)}
                className="relative shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors"
                style={{ color: active ? 'var(--pw-cursor-text)' : 'var(--pw-muted)' }}
              >
                {active && (
                  <motion.span
                    layoutId="pawsh-hero-scene"
                    transition={reduced ? { duration: 0 } : PAWSH_SPRING}
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: 'var(--pw-accent)' }}
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{copy.hero.sceneLabels[item]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </PawshHeroStage>
  );
}
