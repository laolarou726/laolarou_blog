import { useState } from 'react';
import {
  Check,
  Columns2,
  Copy,
  ExternalLink,
  Search,
  ShieldAlert,
  Sparkles,
  Terminal,
  TriangleAlert,
  Zap,
} from 'lucide-react';
import {
  PAWSH_BACKDROP_MODES,
  PAWSH_CLI_COMMANDS,
  PAWSH_SHORTCUTS,
  PAWSH_THEMES,
  getPawshCopy,
  getPawshTheme,
  getReadableTextOnHex,
} from '@/data/pawsh';
import type { Locale } from '@/i18n';
import { setPawshBackdrop, setPawshTheme, usePawshThemeState } from './pawsh-theme-store';

export interface PawshWorkflowShowcaseProps {
  locale: Locale;
}

const SAMPLE_FINGERPRINT = 'SHA256:47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU';

const PREVIEW_TOGGLE_IDS = [
  { id: 'pawsh.ssh', labelEn: 'SSH Client', labelZh: 'SSH 客户端', defaultOn: true },
  { id: 'pawsh.split_panes', labelEn: 'Split Panes', labelZh: '空间分屏', defaultOn: true },
  { id: 'pawsh.minimap', labelEn: 'Color Minimap', labelZh: '彩色小地图', defaultOn: true },
  { id: 'pawsh.env_isolation', labelEn: 'Env Isolation', labelZh: '环境隔离', defaultOn: true },
  { id: 'pawsh.telemetry', labelEn: 'Telemetry Bar', labelZh: '系统监控条', defaultOn: true },
  { id: 'pawsh.window_effects', labelEn: 'Window Effects', labelZh: '亚克力特效', defaultOn: true },
  { id: 'pawsh.status_bar', labelEn: 'Status Bar', labelZh: '状态栏', defaultOn: true },
  {
    id: 'pawsh.ai',
    labelEn: 'AI Assistant (Opt-in)',
    labelZh: 'AI 助手（可选）',
    defaultOn: false,
  },
] as const;

export function PawshWorkflowShowcase({ locale }: PawshWorkflowShowcaseProps) {
  const copy = getPawshCopy(locale);
  const { themeId, backdrop } = usePawshThemeState();
  const activeTheme = getPawshTheme(themeId);
  const isZh = locale === 'zh';

  const [activeStep, setActiveStep] = useState(0);

  // Step 01: Representative SettingsGroup plugin toggle lab (8 switches incl. opt-in AI off)
  const [pluginMap, setPluginMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(PREVIEW_TOGGLE_IDS.map((p) => [p.id, p.defaultOn])),
  );

  // Step 02: Z5 security guard preview switcher
  const [guardMode, setGuardMode] = useState<'host' | 'prod'>('host');
  const [copiedFp, setCopiedFp] = useState(false);

  // Step 03: Theme filter chips
  const [themeFilter, setThemeFilter] = useState<'all' | 'dark' | 'light'>('all');

  // Step 04: Interactive Command Palette + keymaps vs IPC tab
  const [paletteQuery, setPaletteQuery] = useState('');
  const [bottomTab, setBottomTab] = useState<'keybindings' | 'cli'>('keybindings');
  const [shortcutOs, setShortcutOs] = useState<'mac' | 'win'>('mac');

  const enabledCount = PREVIEW_TOGGLE_IDS.filter((p) => pluginMap[p.id]).length;

  const togglePlugin = (id: string) => {
    setPluginMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const applyPreset = (mode: 'core' | 'default' | 'all') => {
    if (mode === 'core') {
      setPluginMap(Object.fromEntries(PREVIEW_TOGGLE_IDS.map((p) => [p.id, false])));
    } else if (mode === 'all') {
      setPluginMap(Object.fromEntries(PREVIEW_TOGGLE_IDS.map((p) => [p.id, true])));
    } else {
      setPluginMap(Object.fromEntries(PREVIEW_TOGGLE_IDS.map((p) => [p.id, p.defaultOn])));
    }
  };

  const handleCopyFingerprint = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_FINGERPRINT);
      setCopiedFp(true);
      window.setTimeout(() => setCopiedFp(false), 1800);
    } catch {
      setCopiedFp(false);
    }
  };

  const visibleThemes = PAWSH_THEMES.filter((theme) => {
    if (themeFilter === 'dark') return !theme.isLight;
    if (themeFilter === 'light') return theme.isLight;
    return true;
  });

  const paletteItems = [
    {
      kind: 'host',
      label: 'prod-api-01',
      sub: 'ubuntu@10.0.1.42:22',
      badge: 'SSH',
    },
    {
      kind: 'host',
      label: 'k8s://prod/gateway',
      sub: 'via SSH exec (zero re-auth)',
      badge: 'Containers',
    },
    {
      kind: 'snippet',
      label: isZh ? '尾随网关错误日志' : 'Tail Gateway Error Logs',
      sub: 'kubectl logs -f {{pod|Pod|gw}}',
      badge: 'Snippet',
    },
    {
      kind: 'cmd',
      label: isZh ? '> 向右分屏' : '> Split Pane Right',
      sub: 'pawsh.split_panes',
      badge: shortcutOs === 'mac' ? 'Cmd+D' : 'Ctrl+Shift+D',
    },
    {
      kind: 'cmd',
      label: isZh ? '> 切换容器侧边栏' : '> Toggle Containers Sidebar',
      sub: 'pawsh.containers',
      badge: shortcutOs === 'mac' ? 'Cmd+Alt+D' : 'Ctrl+Alt+D',
    },
    {
      kind: 'cmd',
      label: isZh ? '> 切换主题' : '> Switch Theme',
      sub: 'pawsh.themes',
      badge: shortcutOs === 'mac' ? 'Cmd+Alt+T' : 'Ctrl+Alt+T',
    },
  ];

  const trimmed = paletteQuery.trim().toLowerCase();
  const isCommandOnly = trimmed.startsWith('>');
  const looksLikeTransport =
    !isCommandOnly &&
    (trimmed.includes('://') ||
      trimmed.includes('@') ||
      trimmed.includes('.') ||
      trimmed.startsWith('ssh '));

  const filteredItems = paletteItems.filter((item) => {
    if (!trimmed) return true;
    if (isCommandOnly && item.kind !== 'cmd') return false;
    const clean = isCommandOnly ? trimmed.slice(1).trim() : trimmed;
    if (!clean) return true;
    return (
      item.label.toLowerCase().includes(clean) ||
      item.sub.toLowerCase().includes(clean) ||
      item.badge.toLowerCase().includes(clean)
    );
  });

  const currentStep = copy.workflow.steps[activeStep] ?? copy.workflow.steps[0];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left Rail: 4 Interactive Workflow Steps */}
      <div className="space-y-3 lg:col-span-5">
        {copy.workflow.steps.map((step, index) => {
          const isActive = index === activeStep;
          return (
            <div
              key={step.num}
              className="rounded-xl border transition-colors"
              style={{
                backgroundColor: isActive
                  ? 'color-mix(in srgb, var(--pw-elevated) var(--pw-elevated-alpha), transparent)'
                  : 'color-mix(in srgb, var(--pw-surface) 42%, transparent)',
                borderColor: isActive
                  ? 'var(--pw-accent)'
                  : 'color-mix(in srgb, var(--pw-border) 68%, transparent)',
              }}
            >
              <button
                type="button"
                onClick={() => setActiveStep(index)}
                aria-expanded={isActive}
                className="flex w-full cursor-pointer items-start gap-3.5 p-4 text-left sm:p-5"
              >
                <span
                  className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold"
                  style={{
                    backgroundColor: isActive ? 'var(--pw-accent)' : 'var(--pw-elevated)',
                    color: isActive ? 'var(--pw-cursor-text)' : 'var(--pw-muted)',
                  }}
                >
                  {step.num}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-wider uppercase">
                    <span
                      style={{
                        color: isActive ? 'var(--pw-accent)' : 'var(--pw-muted)',
                      }}
                    >
                      {step.eyebrow}
                    </span>
                    <span className="shrink-0 text-[var(--pw-muted)]">
                      {step.num} / {step.total}
                    </span>
                  </div>

                  <h3
                    className="mt-1.5 text-[17px] leading-snug font-semibold"
                    style={{
                      color: isActive ? 'var(--pw-text)' : 'var(--pw-muted)',
                    }}
                  >
                    {step.title}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-[var(--pw-muted)]">
                    {step.subtitle}
                  </p>
                </div>
              </button>

              {isActive && (
                <div className="px-4 pb-4 pl-[3.6rem] sm:px-5 sm:pb-5 sm:pl-[4.1rem]">
                  <p className="text-[13.5px] leading-relaxed text-[var(--pw-muted)]">
                    {step.body}
                  </p>
                  <a
                    href={step.actionHref}
                    target={step.actionHref.startsWith('http') ? '_blank' : undefined}
                    rel={step.actionHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium transition-opacity hover:opacity-80"
                    style={{ color: 'var(--pw-accent)' }}
                  >
                    <span>{step.actionLabel}</span>
                    {step.actionHref.startsWith('http') && (
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    )}
                  </a>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Right Sticky Frosted Showcase Window */}
      <div className="lg:sticky lg:top-24 lg:col-span-7">
        <div className="pw-window-frame">
          <div className="pw-z4 relative overflow-hidden rounded-xl">
            {/* Showcase Window Chrome */}
            <div
              className="flex h-10 items-center justify-between border-b px-4 font-mono text-[11px]"
              style={{
                borderColor: 'color-mix(in srgb, var(--pw-border) 80%, transparent)',
                color: 'var(--pw-muted)',
              }}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: 'var(--pw-accent)' }}
                  aria-hidden="true"
                />
                <span className="truncate font-semibold text-[var(--pw-text)]">
                  PAWSH / {currentStep.eyebrow}
                </span>
              </span>
              <span className="shrink-0">
                {currentStep.num} / {currentStep.total}
              </span>
            </div>

            {/* Dynamic Panel Body */}
            <div className="min-h-[428px] p-4 sm:p-5">
              {/* STEP 01: Live Microkernel Plugin Toggle Lab */}
              {activeStep === 0 && (
                <div className="space-y-4">
                  {/* Live mini Pawsh preview reacting to switches */}
                  <div
                    className="overflow-hidden rounded-lg border"
                    style={{
                      backgroundColor: pluginMap['pawsh.window_effects']
                        ? 'color-mix(in srgb, var(--pw-term-bg) 82%, transparent)'
                        : 'var(--pw-term-bg)',
                      borderColor: pluginMap['pawsh.env_isolation']
                        ? 'color-mix(in srgb, var(--pw-danger) 55%, var(--pw-border))'
                        : 'var(--pw-border)',
                    }}
                  >
                    <div
                      className="flex h-7 items-center justify-between border-b px-2.5 font-mono text-[10px]"
                      style={{
                        borderColor: 'var(--pw-border)',
                        backgroundColor: pluginMap['pawsh.env_isolation']
                          ? 'color-mix(in srgb, var(--pw-danger) 12%, var(--pw-surface))'
                          : 'var(--pw-surface)',
                      }}
                    >
                      <span className="flex items-center gap-1.5 text-[var(--pw-text)]">
                        <Terminal className="size-3 text-[var(--pw-accent)]" aria-hidden="true" />
                        <span>{enabledCount === 0 ? 'pawsh (Core Only)' : 'pawsh'}</span>
                        {pluginMap['pawsh.env_isolation'] && (
                          <span
                            className="rounded px-1 text-[8.5px] font-semibold"
                            style={{
                              backgroundColor:
                                'color-mix(in srgb, var(--pw-danger) 20%, transparent)',
                              color: 'var(--pw-danger)',
                            }}
                          >
                            PROD
                          </span>
                        )}
                      </span>
                      <span style={{ color: 'var(--pw-accent)' }}>
                        {pluginMap['pawsh.window_effects'] ? 'Acrylic' : 'Opaque'}
                      </span>
                    </div>

                    {pluginMap['pawsh.telemetry'] && (
                      <div
                        className="flex h-5 items-center justify-between border-b px-2.5 font-mono text-[9px] text-[var(--pw-muted)]"
                        style={{ borderColor: 'var(--pw-border)' }}
                      >
                        <span>CPU 9% · MEM 0.15 MiB</span>
                        <span style={{ color: 'var(--pw-success)' }}>↓3.0K ↑621B</span>
                      </div>
                    )}

                    <div className="flex h-24">
                      {pluginMap['pawsh.ssh'] && (
                        <div
                          className="w-24 shrink-0 border-r p-2 font-mono text-[9.5px] text-[var(--pw-muted)]"
                          style={{
                            borderColor: 'var(--pw-border)',
                            backgroundColor: 'var(--pw-surface)',
                          }}
                        >
                          <div className="text-[var(--pw-text)]">★ api-01</div>
                          <div className="opacity-70">k8s-01</div>
                        </div>
                      )}
                      <div className="flex min-w-0 flex-1">
                        <div className="grid flex-1 grid-cols-2">
                          <div className="min-w-0 p-2.5 font-mono text-[9.5px] text-[var(--pw-text)]">
                            <div>
                              <span style={{ color: 'var(--pw-danger)' }}>✗ 127</span> cargo buld
                            </div>
                            {pluginMap['pawsh.ai'] ? (
                              <span
                                className="mt-1.5 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[8.5px]"
                                style={{
                                  borderColor: 'var(--pw-accent)',
                                  color: 'var(--pw-accent)',
                                }}
                              >
                                <Sparkles className="size-2.5" aria-hidden="true" />
                                Explain & Fix
                              </span>
                            ) : (
                              <div className="mt-1 text-[var(--pw-muted)]">AI dormant (0 B)</div>
                            )}
                          </div>
                          {pluginMap['pawsh.split_panes'] && (
                            <div
                              className="min-w-0 border-l p-2.5 font-mono text-[9.5px] text-[var(--pw-muted)]"
                              style={{ borderColor: 'var(--pw-border)' }}
                            >
                              <div className="flex items-center gap-1">
                                <Columns2 className="size-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">pane #2</span>
                              </div>
                              <div className="opacity-75">tab if off</div>
                            </div>
                          )}
                        </div>
                        {pluginMap['pawsh.minimap'] && (
                          <div
                            className="flex w-5 shrink-0 flex-col gap-1 border-l px-1 py-2"
                            style={{ borderColor: 'var(--pw-border)' }}
                            aria-hidden="true"
                          >
                            <span
                              className="h-1 w-full rounded-sm"
                              style={{ backgroundColor: 'var(--pw-accent)' }}
                            />
                            <span
                              className="h-1 w-3/4 rounded-sm"
                              style={{ backgroundColor: 'var(--pw-success)' }}
                            />
                            <span
                              className="h-1 w-full rounded-sm"
                              style={{ backgroundColor: 'var(--pw-warning)' }}
                            />
                            <span
                              className="h-1 w-2/3 rounded-sm"
                              style={{ backgroundColor: 'var(--pw-danger)' }}
                            />
                            <span
                              className="h-1 w-full rounded-sm"
                              style={{ backgroundColor: 'var(--pw-muted)' }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {pluginMap['pawsh.status_bar'] && (
                      <div
                        className="flex h-6 items-center justify-between border-t px-2.5 font-mono text-[9.5px] text-[var(--pw-muted)]"
                        style={{
                          borderColor: 'var(--pw-border)',
                          backgroundColor: 'var(--pw-surface)',
                        }}
                      >
                        <span>● LOCAL zsh</span>
                        <span>{activeTheme.name} · 120×38</span>
                      </div>
                    )}
                  </div>

                  {/* Quick toggles toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[var(--pw-muted)]">
                      {copy.workflow.ui.enabledCount(enabledCount, PREVIEW_TOGGLE_IDS.length)}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => applyPreset('core')}
                        className="pw-z3 cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium text-[var(--pw-muted)] hover:text-[var(--pw-text)]"
                      >
                        {copy.workflow.ui.disableAll}
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPreset('default')}
                        className="pw-z3 cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium text-[var(--pw-text)] hover:border-[var(--pw-accent)]"
                      >
                        {copy.workflow.ui.defaultMode}
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPreset('all')}
                        className="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--pw-accent)',
                          color: 'var(--pw-cursor-text)',
                        }}
                      >
                        {copy.workflow.ui.fullMode}
                      </button>
                    </div>
                  </div>

                  {/* 8 Representative SettingsGroup Switches */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {PREVIEW_TOGGLE_IDS.map((plugin) => {
                      const on = pluginMap[plugin.id] ?? false;
                      return (
                        <button
                          key={plugin.id}
                          type="button"
                          role="switch"
                          aria-checked={on}
                          aria-label={isZh ? plugin.labelZh : plugin.labelEn}
                          onClick={() => togglePlugin(plugin.id)}
                          className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors"
                          style={{
                            backgroundColor: on ? 'var(--pw-elevated)' : 'transparent',
                            borderColor: on ? 'var(--pw-accent)' : 'var(--pw-border)',
                          }}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-[12px] font-medium text-[var(--pw-text)]">
                              {isZh ? plugin.labelZh : plugin.labelEn}
                            </div>
                            <div className="truncate font-mono text-[10px] text-[var(--pw-muted)]">
                              {plugin.id}
                            </div>
                          </div>
                          <span
                            className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors"
                            style={{
                              backgroundColor: on ? 'var(--pw-accent)' : 'var(--pw-border)',
                            }}
                            aria-hidden="true"
                          >
                            <span
                              className="inline-block size-3.5 rounded-full bg-white shadow transition-transform"
                              style={{
                                transform: on ? 'translateX(18px)' : 'translateX(3px)',
                              }}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 02: SSH, Remote Containers & Z5 Security Guards */}
              {activeStep === 1 && (
                <div className="flex min-h-[376px] flex-col justify-between gap-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="pw-z3 rounded-lg p-3.5">
                      <div className="font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-accent)] uppercase">
                        v1.1 · SshExecTransport
                      </div>
                      <div className="mt-1 text-[14.5px] font-semibold text-[var(--pw-text)]">
                        {isZh ? '远程 SSH 容器与 K8s' : 'Remote SSH Docker & K8s'}
                      </div>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--pw-muted)]">
                        {isZh
                          ? '直接复用已认证 SSH 会话发现并执行 Docker、Podman 与 kubectl exec/logs，零二次认证。'
                          : 'Discover and run interactive exec or streaming logs on remote Docker, Podman & kubectl over active SSH with zero re-auth.'}
                      </p>
                    </div>
                    <div className="pw-z3 rounded-lg p-3.5">
                      <div className="font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-success)] uppercase">
                        Vault v2 · Zero-Knowledge
                      </div>
                      <div className="mt-1 text-[14.5px] font-semibold text-[var(--pw-text)]">
                        Argon2id + HKDF + AEAD
                      </div>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--pw-muted)]">
                        {isZh
                          ? '端到端加密同步凭据、密钥、命令片段与触发器，支持字段级冲突合并、版本回滚与团队保险库。'
                          : 'Client-side encrypted sync for credentials, SSH keys, snippets & triggers with conflict diff, rollback & Team Vaults.'}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Z5 Security Guard Preview */}
                  <div className="space-y-2.5">
                    <div className="inline-flex rounded-lg border border-[var(--pw-border)] bg-[var(--pw-elevated)] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setGuardMode('host')}
                        className="cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors"
                        style={{
                          backgroundColor:
                            guardMode === 'host' ? 'var(--pw-accent)' : 'transparent',
                          color: guardMode === 'host' ? 'var(--pw-cursor-text)' : 'var(--pw-muted)',
                        }}
                      >
                        {copy.workflow.ui.guardHostTab}
                      </button>
                      <button
                        type="button"
                        onClick={() => setGuardMode('prod')}
                        className="cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors"
                        style={{
                          backgroundColor:
                            guardMode === 'prod' ? 'var(--pw-danger)' : 'transparent',
                          color: guardMode === 'prod' ? '#ffffff' : 'var(--pw-muted)',
                        }}
                      >
                        {copy.workflow.ui.guardProdTab}
                      </button>
                    </div>

                    {guardMode === 'host' ? (
                      <div className="pw-z5 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                          <span
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full"
                            style={{
                              backgroundColor:
                                'color-mix(in srgb, var(--pw-warning) 18%, transparent)',
                              color: 'var(--pw-warning)',
                            }}
                          >
                            <ShieldAlert className="size-4" aria-hidden="true" />
                          </span>
                          <div>
                            <h4 className="text-[14px] font-semibold text-[var(--pw-text)]">
                              {copy.workflow.ui.hostModalTitle}
                            </h4>
                            <p className="mt-0.5 text-[12px] text-[var(--pw-muted)]">
                              {copy.workflow.ui.hostModalSub}
                            </p>
                          </div>
                        </div>

                        <div
                          className="mt-3 rounded-lg border p-3 font-mono text-[11px]"
                          style={{
                            backgroundColor: 'var(--pw-elevated)',
                            borderColor: 'var(--pw-border)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2 text-[var(--pw-muted)]">
                            <span>Algorithm</span>
                            <span className="text-[var(--pw-text)]">
                              ssh-ed25519 · @cert-authority
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <span className="min-w-0 truncate text-[var(--pw-text)]">
                              {SAMPLE_FINGERPRINT}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyFingerprint()}
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] text-[var(--pw-muted)] hover:text-[var(--pw-text)]"
                              style={{ borderColor: 'var(--pw-border)' }}
                            >
                              {copiedFp ? (
                                <Check
                                  className="size-3 text-[var(--pw-success)]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Copy className="size-3" aria-hidden="true" />
                              )}
                              <span>{copiedFp ? copy.download.copied : copy.download.copy}</span>
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11.5px] text-[var(--pw-muted)]">
                            ☑ {copy.workflow.ui.hostModalSave}
                          </span>
                          <span
                            className="rounded-md px-3 py-1 text-[11.5px] font-semibold"
                            style={{
                              backgroundColor: 'var(--pw-accent)',
                              color: 'var(--pw-cursor-text)',
                            }}
                          >
                            {copy.workflow.ui.hostModalTrust}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="rounded-xl border p-4"
                        style={{
                          backgroundColor:
                            'color-mix(in srgb, var(--pw-danger) 8%, var(--pw-surface))',
                          borderColor: 'color-mix(in srgb, var(--pw-danger) 55%, var(--pw-border))',
                        }}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full"
                            style={{
                              backgroundColor:
                                'color-mix(in srgb, var(--pw-danger) 20%, transparent)',
                              color: 'var(--pw-danger)',
                            }}
                          >
                            <TriangleAlert className="size-4" aria-hidden="true" />
                          </span>
                          <div>
                            <h4 className="text-[14px] font-semibold text-[var(--pw-text)]">
                              {copy.workflow.ui.prodModalTitle}
                            </h4>
                            <p className="mt-0.5 text-[12px] text-[var(--pw-muted)]">
                              {copy.workflow.ui.prodModalSub}
                            </p>
                          </div>
                        </div>

                        <pre
                          className="mt-3 overflow-x-auto rounded-lg border px-3 py-2 font-mono text-[11px]"
                          style={{
                            backgroundColor: 'var(--pw-term-bg)',
                            borderColor: 'var(--pw-border)',
                            color: 'var(--pw-danger)',
                          }}
                        >
                          <code>kubectl delete namespace prod-payments --force</code>
                        </pre>

                        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                          <span
                            className="rounded-md border px-3 py-1 text-[11.5px] font-medium text-[var(--pw-text)]"
                            style={{
                              borderColor: 'var(--pw-border)',
                              backgroundColor: 'var(--pw-elevated)',
                            }}
                          >
                            {copy.workflow.ui.prodModalCancel}
                          </span>
                          <span
                            className="rounded-md px-3 py-1 text-[11.5px] font-semibold text-white"
                            style={{ backgroundColor: 'var(--pw-danger)' }}
                          >
                            {copy.workflow.ui.prodModalConfirm}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="font-mono text-[10.5px] text-[var(--pw-muted)]">
                    {isZh
                      ? '支持 6 款竞品主机导入：Termius · Tabby · MobaXterm · Xshell · PuTTY · FinalShell'
                      : '6 competitor importers: Termius · Tabby · MobaXterm · Xshell · PuTTY · FinalShell'}
                  </p>
                </div>
              )}

              {/* STEP 03: Live 10-Theme Preset Grid + ANSI Matrix + Backdrop Modes */}
              {activeStep === 2 && (
                <div className="space-y-4">
                  {/* Filter Chips + Backdrop Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          ['all', copy.workflow.ui.themeFilterAll],
                          ['dark', copy.workflow.ui.themeFilterDark],
                          ['light', copy.workflow.ui.themeFilterLight],
                        ] as const
                      ).map(([filterKey, label]) => {
                        const selected = themeFilter === filterKey;
                        return (
                          <button
                            key={filterKey}
                            type="button"
                            onClick={() => setThemeFilter(filterKey)}
                            className="cursor-pointer rounded-md border px-2 py-1 font-mono text-[10px] font-medium transition-colors"
                            style={{
                              backgroundColor: selected ? 'var(--pw-elevated)' : 'transparent',
                              borderColor: selected ? 'var(--pw-accent)' : 'var(--pw-border)',
                              color: selected ? 'var(--pw-text)' : 'var(--pw-muted)',
                            }}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className="inline-flex rounded-lg border p-0.5"
                      style={{
                        backgroundColor: 'var(--pw-elevated)',
                        borderColor: 'var(--pw-border)',
                      }}
                    >
                      {PAWSH_BACKDROP_MODES.map((mode) => {
                        const selected = mode === backdrop;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setPawshBackdrop(mode)}
                            className="cursor-pointer rounded-md px-2 py-1 text-[10.5px] font-medium transition-colors"
                            style={{
                              backgroundColor: selected ? 'var(--pw-accent)' : 'transparent',
                              color: selected ? 'var(--pw-cursor-text)' : 'var(--pw-muted)',
                            }}
                          >
                            {copy.workflow.ui.backdropModes[mode]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 10 Authentic Theme Cards */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {visibleThemes.map((theme) => {
                      const selected = theme.id === themeId;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setPawshTheme(theme.id)}
                          className="cursor-pointer overflow-hidden rounded-lg text-left transition-transform hover:-translate-y-0.5"
                          style={{
                            border: selected
                              ? `2px solid ${theme.colors.accent}`
                              : `1px solid ${theme.colors.border}`,
                            backgroundColor: theme.colors.surface,
                          }}
                        >
                          <div
                            className="flex h-3.5 items-center justify-between px-1.5"
                            style={{ backgroundColor: theme.colors.surface }}
                          >
                            <span className="inline-flex gap-0.5" aria-hidden="true">
                              <span
                                className="size-1.5 rounded-full"
                                style={{ backgroundColor: theme.colors.danger }}
                              />
                              <span
                                className="size-1.5 rounded-full"
                                style={{ backgroundColor: theme.colors.warning }}
                              />
                              <span
                                className="size-1.5 rounded-full"
                                style={{ backgroundColor: theme.colors.success }}
                              />
                            </span>
                            <span
                              className="font-mono text-[8px]"
                              style={{ color: theme.colors.textMuted }}
                            >
                              {theme.isLight ? 'L' : 'D'}
                            </span>
                          </div>
                          <div
                            className="px-1.5 py-1.5 font-mono text-[8.5px] leading-tight"
                            style={{
                              backgroundColor: theme.colors.termBg,
                              color: theme.colors.termFg,
                            }}
                          >
                            <div>
                              <span style={{ color: theme.colors.success }}>~</span>{' '}
                              <span style={{ color: theme.colors.accent }}>$</span> ls
                            </div>
                          </div>
                          <div className="grid h-1.5 grid-cols-8" aria-hidden="true">
                            {theme.ansi.slice(1, 7).map((c) => (
                              <span key={c} style={{ backgroundColor: c }} />
                            ))}
                            <span style={{ backgroundColor: theme.colors.accent }} />
                            <span style={{ backgroundColor: theme.colors.termFg }} />
                          </div>
                          <div
                            className="flex items-center justify-between gap-1 px-1.5 py-1 text-[9.5px] font-medium"
                            style={{ color: theme.colors.text }}
                          >
                            <span className="truncate">{theme.name}</span>
                            {selected && (
                              <Check
                                className="size-2.5 shrink-0"
                                style={{ color: theme.colors.accent }}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Live 16-Color ANSI Palette with dynamic WCAG text color */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                      <span>{copy.workflow.ui.ansiLabel}</span>
                      <span>
                        {activeTheme.name} · {activeTheme.contrastRatio}
                      </span>
                    </div>
                    <div className="grid grid-cols-8 gap-1.5">
                      {activeTheme.ansi.map((hex, i) => (
                        <div
                          key={`${activeTheme.id}-${i}`}
                          title={`ANSI ${i}: ${hex}`}
                          className="flex h-7 items-center justify-center rounded-md border font-mono text-[9.5px] font-semibold"
                          style={{
                            backgroundColor: hex,
                            borderColor: 'rgba(128,128,128,0.28)',
                            color: getReadableTextOnHex(hex),
                          }}
                        >
                          {i}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Importers & Shaders Badges */}
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--pw-border)] pt-3 font-mono text-[10px] text-[var(--pw-muted)]">
                    <span className="inline-flex items-center gap-1 text-[var(--pw-accent)]">
                      <Sparkles className="size-3" aria-hidden="true" />
                      {isZh ? '导入与着色器：' : 'Importers & FX:'}
                    </span>
                    {[
                      '.itermcolors',
                      'Alacritty TOML',
                      'Kitty .conf',
                      'Base16 YAML',
                      'Win Terminal',
                      'Subtle CRT',
                      'Soft Bloom',
                      'Cursor Trail',
                    ].map((tag) => (
                      <span
                        key={tag}
                        className="rounded border px-1.5 py-0.5"
                        style={{
                          borderColor: 'var(--pw-border)',
                          backgroundColor: 'var(--pw-elevated)',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 04: Interactive Command Palette + Keybindings / pawsh cli IPC */}
              {activeStep === 3 && (
                <div className="space-y-4">
                  {/* Mock 560px Command Palette */}
                  <div className="pw-z3 overflow-hidden rounded-xl">
                    <div
                      className="flex h-11 items-center gap-2.5 border-b px-3.5"
                      style={{ borderColor: 'var(--pw-border)' }}
                    >
                      {looksLikeTransport ? (
                        <Zap className="size-4 text-[var(--pw-accent)]" aria-hidden="true" />
                      ) : (
                        <Search className="size-4 text-[var(--pw-muted)]" aria-hidden="true" />
                      )}
                      <input
                        type="text"
                        value={paletteQuery}
                        onChange={(e) => setPaletteQuery(e.target.value)}
                        placeholder={copy.workflow.ui.palettePlaceholder}
                        aria-label={copy.workflow.ui.palettePlaceholder}
                        className="w-full bg-transparent text-[13px] text-[var(--pw-text)] placeholder:text-[var(--pw-muted)] focus:outline-none"
                      />
                    </div>
                    <div className="max-h-44 space-y-1 overflow-y-auto p-2">
                      {looksLikeTransport && (
                        <div
                          className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[12px]"
                          style={{
                            backgroundColor: 'var(--pw-selection-bg)',
                            color: 'var(--pw-text)',
                          }}
                        >
                          <span className="truncate">
                            {isZh ? '快速连接 → ' : 'Quick Connect → '}
                            {paletteQuery.trim()}
                          </span>
                          <span
                            className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px]"
                            style={{
                              backgroundColor: 'var(--pw-accent)',
                              color: 'var(--pw-cursor-text)',
                            }}
                          >
                            Connect
                          </span>
                        </div>
                      )}
                      {filteredItems.map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-[12px] hover:bg-[var(--pw-surface)]"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-medium text-[var(--pw-text)]">{item.label}</span>
                            <span className="ml-2 font-mono text-[10px] text-[var(--pw-muted)]">
                              {item.sub}
                            </span>
                          </div>
                          <kbd
                            className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] text-[var(--pw-muted)]"
                            style={{ borderColor: 'var(--pw-border)' }}
                          >
                            {item.badge}
                          </kbd>
                        </div>
                      ))}
                      {!looksLikeTransport && filteredItems.length === 0 && (
                        <p className="px-3 py-4 text-center text-[12px] text-[var(--pw-muted)]">
                          {copy.workflow.ui.paletteEmpty}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Bottom Toggle: Keybindings vs pawsh cli IPC */}
                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div
                        className="inline-flex rounded-md border p-0.5 text-[11px]"
                        style={{
                          backgroundColor: 'var(--pw-elevated)',
                          borderColor: 'var(--pw-border)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setBottomTab('keybindings')}
                          className="cursor-pointer rounded px-2.5 py-0.5 font-medium"
                          style={{
                            backgroundColor:
                              bottomTab === 'keybindings' ? 'var(--pw-accent)' : 'transparent',
                            color:
                              bottomTab === 'keybindings'
                                ? 'var(--pw-cursor-text)'
                                : 'var(--pw-muted)',
                          }}
                        >
                          {copy.workflow.ui.keybindingsTab}
                        </button>
                        <button
                          type="button"
                          onClick={() => setBottomTab('cli')}
                          className="cursor-pointer rounded px-2.5 py-0.5 font-medium"
                          style={{
                            backgroundColor:
                              bottomTab === 'cli' ? 'var(--pw-accent)' : 'transparent',
                            color:
                              bottomTab === 'cli' ? 'var(--pw-cursor-text)' : 'var(--pw-muted)',
                          }}
                        >
                          {copy.workflow.ui.ipcCliTab}
                        </button>
                      </div>

                      {bottomTab === 'keybindings' && (
                        <div
                          className="inline-flex rounded-md border p-0.5 text-[10.5px]"
                          style={{
                            backgroundColor: 'var(--pw-elevated)',
                            borderColor: 'var(--pw-border)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setShortcutOs('mac')}
                            className="cursor-pointer rounded px-2 py-0.5 font-medium"
                            style={{
                              backgroundColor:
                                shortcutOs === 'mac' ? 'var(--pw-accent)' : 'transparent',
                              color:
                                shortcutOs === 'mac' ? 'var(--pw-cursor-text)' : 'var(--pw-muted)',
                            }}
                          >
                            macOS
                          </button>
                          <button
                            type="button"
                            onClick={() => setShortcutOs('win')}
                            className="cursor-pointer rounded px-2 py-0.5 font-medium"
                            style={{
                              backgroundColor:
                                shortcutOs === 'win' ? 'var(--pw-accent)' : 'transparent',
                              color:
                                shortcutOs === 'win' ? 'var(--pw-cursor-text)' : 'var(--pw-muted)',
                            }}
                          >
                            Win / Linux
                          </button>
                        </div>
                      )}
                    </div>

                    {bottomTab === 'keybindings' ? (
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {PAWSH_SHORTCUTS.slice(0, 6).map((sc) => (
                          <div
                            key={sc.actionEn}
                            className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]"
                            style={{
                              borderColor: 'color-mix(in srgb, var(--pw-border) 75%, transparent)',
                            }}
                          >
                            <span className="truncate text-[var(--pw-text)]">
                              {isZh ? sc.actionZh : sc.actionEn}
                            </span>
                            <kbd
                              className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--pw-muted)]"
                              style={{ backgroundColor: 'var(--pw-elevated)' }}
                            >
                              {shortcutOs === 'mac' ? sc.mac : sc.winLinux}
                            </kbd>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        className="space-y-1.5 rounded-xl border p-3 font-mono text-[10.5px]"
                        style={{
                          backgroundColor: 'var(--pw-term-bg)',
                          borderColor: 'var(--pw-border)',
                        }}
                      >
                        {PAWSH_CLI_COMMANDS.slice(0, 4).map((cmd) => (
                          <div key={cmd.command} className="truncate">
                            <span style={{ color: 'var(--pw-success)' }}>$</span>{' '}
                            <span className="text-[var(--pw-term-fg)]">{cmd.command}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
