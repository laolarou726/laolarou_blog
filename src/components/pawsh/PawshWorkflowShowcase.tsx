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
  Zap,
} from 'lucide-react';
import {
  PAWSH_BACKDROP_MODES,
  PAWSH_PLUGINS,
  PAWSH_SHORTCUTS,
  PAWSH_THEMES,
  getPawshCopy,
  getPawshTheme,
} from '@/data/pawsh';
import type { Locale } from '@/i18n';
import { setPawshBackdrop, setPawshTheme, usePawshThemeState } from './pawsh-theme-store';

export interface PawshWorkflowShowcaseProps {
  locale: Locale;
}

const SAMPLE_FINGERPRINT = 'SHA256:47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU';

export function PawshWorkflowShowcase({ locale }: PawshWorkflowShowcaseProps) {
  const copy = getPawshCopy(locale);
  const { themeId, backdrop } = usePawshThemeState();
  const activeTheme = getPawshTheme(themeId);
  const isZh = locale === 'zh';

  const [activeStep, setActiveStep] = useState(0);

  // Step 01: Interactive plugin microkernel toggles
  const [pluginMap, setPluginMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(PAWSH_PLUGINS.map((p) => [p.id, p.defaultEnabled])),
  );

  // Step 02: Z5 unknown host-key verification modal preview
  const [showHostModal, setShowHostModal] = useState(false);
  const [copiedFp, setCopiedFp] = useState(false);

  // Step 04: Interactive Command Palette + OS keymap toggle
  const [paletteQuery, setPaletteQuery] = useState('');
  const [shortcutOs, setShortcutOs] = useState<'mac' | 'win'>('mac');

  const enabledCount = PAWSH_PLUGINS.filter((p) => pluginMap[p.id]).length;

  const togglePlugin = (id: string) => {
    setPluginMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllPlugins = (enabled: boolean) => {
    setPluginMap(Object.fromEntries(PAWSH_PLUGINS.map((p) => [p.id, enabled])));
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

  const paletteItems = [
    {
      kind: 'host',
      label: 'prod-api-01',
      sub: 'ubuntu@10.0.1.42:22',
      badge: 'Favorite',
    },
    {
      kind: 'host',
      label: 'homelab-nas',
      sub: 'paul@nas.local:22',
      badge: 'ssh_config',
    },
    {
      kind: 'cmd',
      label: isZh ? '> 新建本地 Shell 标签' : '> New Local Shell',
      sub: 'Core',
      badge: shortcutOs === 'mac' ? 'Cmd+T' : 'Ctrl+Shift+T',
    },
    {
      kind: 'cmd',
      label: isZh ? '> 向右分屏' : '> Split Pane Right',
      sub: 'pawsh.split_panes',
      badge: shortcutOs === 'mac' ? 'Cmd+D' : 'Ctrl+Shift+D',
    },
    {
      kind: 'cmd',
      label: isZh ? '> 切换主题' : '> Switch Theme',
      sub: 'pawsh.themes',
      badge: shortcutOs === 'mac' ? 'Cmd+Alt+T' : 'Ctrl+Alt+T',
    },
    {
      kind: 'cmd',
      label: isZh ? '> 切换背景材质模式' : '> Cycle Backdrop Mode',
      sub: 'pawsh.window_effects',
      badge: shortcutOs === 'mac' ? 'Cmd+Alt+U' : 'Ctrl+Alt+U',
    },
  ];

  const trimmed = paletteQuery.trim().toLowerCase();
  const isCommandOnly = trimmed.startsWith('>');
  const looksLikeSsh =
    !isCommandOnly &&
    (trimmed.includes('@') || trimmed.includes('.') || trimmed.startsWith('ssh '));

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
                    <span className="text-[var(--pw-muted)]">
                      {step.num} / {step.total}
                    </span>
                  </div>

                  <h3
                    className="mt-1.5 text-[18px] leading-snug font-semibold"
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
              <span className="flex items-center gap-2">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: 'var(--pw-accent)' }}
                  aria-hidden="true"
                />
                <span className="font-semibold text-[var(--pw-text)]">
                  PAWSH / {currentStep.eyebrow}
                </span>
              </span>
              <span>
                {currentStep.num} / {currentStep.total}
              </span>
            </div>

            {/* Dynamic Panel Body */}
            <div className="min-h-[410px] p-4 sm:p-5">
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
                      borderColor: 'var(--pw-border)',
                    }}
                  >
                    <div
                      className="flex h-7 items-center justify-between border-b px-2.5 font-mono text-[10px]"
                      style={{
                        borderColor: 'var(--pw-border)',
                        backgroundColor: 'var(--pw-surface)',
                      }}
                    >
                      <span className="flex items-center gap-1.5 text-[var(--pw-text)]">
                        <Terminal className="size-3 text-[var(--pw-accent)]" aria-hidden="true" />
                        <span>{enabledCount === 0 ? 'pawsh (Core Only)' : 'pawsh'}</span>
                      </span>
                      <div className="flex items-center gap-1.5 text-[var(--pw-muted)]">
                        {pluginMap['pawsh.command_palette'] && (
                          <span
                            className="rounded border px-1 text-[9px]"
                            style={{ borderColor: 'var(--pw-border)' }}
                          >
                            ⌘K
                          </span>
                        )}
                        {pluginMap['pawsh.window_effects'] ? (
                          <span style={{ color: 'var(--pw-accent)' }}>Acrylic</span>
                        ) : (
                          <span>Opaque</span>
                        )}
                      </div>
                    </div>

                    <div className="flex h-24">
                      {pluginMap['pawsh.ssh'] && (
                        <div
                          className="w-24 shrink-0 border-r p-2 font-mono text-[9.5px] text-[var(--pw-muted)]"
                          style={{
                            borderColor: 'var(--pw-border)',
                            backgroundColor: 'var(--pw-surface)',
                          }}
                        >
                          <div className="text-[var(--pw-text)]">★ prod-api</div>
                          <div className="opacity-70">nas.local</div>
                        </div>
                      )}
                      <div className="grid flex-1 grid-cols-2">
                        <div className="p-2.5 font-mono text-[10px] text-[var(--pw-text)]">
                          <span style={{ color: 'var(--pw-success)' }}>~ $</span> ls
                          <div className="text-[var(--pw-muted)]">
                            {pluginMap['pawsh.motion'] ? '30fps breathe' : '530ms blink'}
                          </div>
                        </div>
                        {pluginMap['pawsh.split_panes'] && (
                          <div
                            className="border-l p-2.5 font-mono text-[10px] text-[var(--pw-muted)]"
                            style={{ borderColor: 'var(--pw-border)' }}
                          >
                            <div className="flex items-center gap-1">
                              <Columns2 className="size-3" aria-hidden="true" />
                              <span>pane #2</span>
                            </div>
                            <div className="opacity-75">promoted if off</div>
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
                        <span>
                          {pluginMap['pawsh.themes'] ? activeTheme.name : 'Core Default'} · 120×38
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quick toggles toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[var(--pw-muted)]">
                      {copy.workflow.ui.enabledCount(enabledCount, PAWSH_PLUGINS.length)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAllPlugins(false)}
                        className="pw-z3 cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium text-[var(--pw-muted)] hover:text-[var(--pw-text)]"
                      >
                        {copy.workflow.ui.disableAll}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllPlugins(true)}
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

                  {/* 7 Plugin Switches */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {PAWSH_PLUGINS.map((plugin) => {
                      const on = pluginMap[plugin.id] ?? false;
                      return (
                        <button
                          key={plugin.id}
                          type="button"
                          role="switch"
                          aria-checked={on}
                          aria-label={isZh ? plugin.nameZh : plugin.nameEn}
                          onClick={() => togglePlugin(plugin.id)}
                          className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors"
                          style={{
                            backgroundColor: on ? 'var(--pw-elevated)' : 'transparent',
                            borderColor: on ? 'var(--pw-accent)' : 'var(--pw-border)',
                          }}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-[12px] font-medium text-[var(--pw-text)]">
                              {isZh ? plugin.nameZh : plugin.nameEn}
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

              {/* STEP 02: Pure-Rust SSH & Z5 Host Key Verification Modal */}
              {activeStep === 1 && (
                <div className="relative flex min-h-[360px] flex-col justify-between gap-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="pw-z3 rounded-lg p-3.5">
                      <div className="font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-accent)] uppercase">
                        Transport
                      </div>
                      <div className="mt-1 text-[15px] font-semibold text-[var(--pw-text)]">
                        russh 0.66 + ring
                      </div>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--pw-muted)]">
                        {isZh
                          ? '纯 Rust 异步 SSH 实现，完全摆脱 OpenSSL、libssh2 与 CMake 编译依赖。'
                          : 'Pure-Rust async SSH with zero OpenSSL, libssh2, or CMake build dependencies.'}
                      </p>
                    </div>
                    <div className="pw-z3 rounded-lg p-3.5">
                      <div className="font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-success)] uppercase">
                        Compatibility
                      </div>
                      <div className="mt-1 text-[15px] font-semibold text-[var(--pw-text)]">
                        ~/.ssh/config
                      </div>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--pw-muted)]">
                        {isZh
                          ? '自动同步 OpenSSH 配置与 known_hosts，支持 Agent、Ed25519 私钥与 2FA 交互认证。'
                          : 'Auto-imports OpenSSH hosts and known_hosts; supports Agent, keys, and keyboard-interactive 2FA.'}
                      </p>
                    </div>
                  </div>

                  {/* Z5 Modal Preview Card */}
                  <div className={showHostModal ? 'pw-z5 rounded-xl p-4' : 'pw-z3 rounded-xl p-4'}>
                    <div className="flex items-start justify-between gap-3">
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

                      <button
                        type="button"
                        onClick={() => setShowHostModal((prev) => !prev)}
                        className="shrink-0 cursor-pointer rounded-md border px-2 py-1 font-mono text-[10px] text-[var(--pw-muted)] hover:text-[var(--pw-text)]"
                        style={{ borderColor: 'var(--pw-border)' }}
                      >
                        {showHostModal ? 'Z5 Active' : copy.workflow.ui.previewHostModal}
                      </button>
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
                        <span className="text-[var(--pw-text)]">ssh-ed25519</span>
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
                            <Check className="size-3 text-[var(--pw-success)]" aria-hidden="true" />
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

                  <p className="font-mono text-[11px] text-[var(--pw-muted)]">
                    {isZh
                      ? '提示：握手弹窗仅作用域于单个请求会话，不会阻塞其他分屏与标签。'
                      : 'Scoped per-session handshake: never freezes sibling tabs or split panes.'}
                  </p>
                </div>
              )}

              {/* STEP 03: Live 8-Theme Preset Grid + ANSI Matrix + Backdrop Modes */}
              {activeStep === 2 && (
                <div className="space-y-4">
                  {/* Backdrop Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--pw-muted)]">
                      <Sparkles className="size-3.5 text-[var(--pw-accent)]" aria-hidden="true" />
                      <span>
                        {activeTheme.name} · {activeTheme.contrastRatio}
                      </span>
                    </span>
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
                            className="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors"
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

                  {/* 2×4 Authentic Theme Cards (`docs/design-spec.md` §3.2) */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {PAWSH_THEMES.map((theme) => {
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
                          {/* Mini Titlebar */}
                          <div
                            className="flex h-4 items-center justify-between px-1.5"
                            style={{ backgroundColor: theme.colors.surface }}
                          >
                            <span className="inline-flex gap-1" aria-hidden="true">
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
                          {/* Mini Terminal Body */}
                          <div
                            className="px-2 py-2 font-mono text-[9px] leading-tight"
                            style={{
                              backgroundColor: theme.colors.termBg,
                              color: theme.colors.termFg,
                            }}
                          >
                            <div>
                              <span style={{ color: theme.colors.success }}>~</span>{' '}
                              <span style={{ color: theme.colors.accent }}>$</span> ls
                            </div>
                            <div
                              className="mt-1 inline-block rounded px-1"
                              style={{ backgroundColor: theme.colors.selectionBg }}
                            >
                              pawsh
                            </div>
                          </div>
                          {/* Mini 8-color strip */}
                          <div className="grid h-1.5 grid-cols-8" aria-hidden="true">
                            {theme.ansi.slice(1, 7).map((c) => (
                              <span key={c} style={{ backgroundColor: c }} />
                            ))}
                            <span style={{ backgroundColor: theme.colors.accent }} />
                            <span style={{ backgroundColor: theme.colors.termFg }} />
                          </div>
                          <div
                            className="flex items-center justify-between px-2 py-1 text-[10.5px] font-medium"
                            style={{ color: theme.colors.text }}
                          >
                            <span className="truncate">{theme.name}</span>
                            {selected && (
                              <Check
                                className="size-3 shrink-0"
                                style={{ color: theme.colors.accent }}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Live 16-Color ANSI Palette */}
                  <div>
                    <div className="mb-1.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                      {copy.workflow.ui.ansiLabel}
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
                            color: i === 0 || i === 8 ? '#e6edf7' : '#0b0e14',
                          }}
                        >
                          {i}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 04: Interactive Command Palette + OS Shortcuts */}
              {activeStep === 3 && (
                <div className="space-y-4">
                  {/* Mock 560px Command Palette */}
                  <div className="pw-z3 overflow-hidden rounded-xl">
                    <div
                      className="flex h-11 items-center gap-2.5 border-b px-3.5"
                      style={{ borderColor: 'var(--pw-border)' }}
                    >
                      {looksLikeSsh ? (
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
                      {looksLikeSsh && (
                        <div
                          className="flex items-center justify-between rounded-lg px-3 py-2 text-[12px]"
                          style={{
                            backgroundColor: 'var(--pw-selection-bg)',
                            color: 'var(--pw-text)',
                          }}
                        >
                          <span>Connect via SSH → {paletteQuery.trim()}</span>
                          <span
                            className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                            style={{
                              backgroundColor: 'var(--pw-accent)',
                              color: 'var(--pw-cursor-text)',
                            }}
                          >
                            Quick SSH
                          </span>
                        </div>
                      )}
                      {filteredItems.map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between rounded-lg px-3 py-1.5 text-[12px] hover:bg-[var(--pw-surface)]"
                        >
                          <div className="min-w-0">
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
                      {!looksLikeSsh && filteredItems.length === 0 && (
                        <p className="px-3 py-4 text-center text-[12px] text-[var(--pw-muted)]">
                          {copy.workflow.ui.paletteEmpty}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* OS Keymap Switcher */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                        {isZh ? '核心与插件快捷键' : 'Keybindings'}
                      </span>
                      <div
                        className="inline-flex rounded-md border p-0.5 text-[11px]"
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
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {PAWSH_SHORTCUTS.slice(0, 6).map((sc) => (
                        <div
                          key={sc.actionEn}
                          className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11.5px]"
                          style={{
                            borderColor: 'color-mix(in srgb, var(--pw-border) 75%, transparent)',
                          }}
                        >
                          <span className="truncate text-[var(--pw-text)]">
                            {isZh ? sc.actionZh : sc.actionEn}
                          </span>
                          <kbd
                            className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] text-[var(--pw-muted)]"
                            style={{ backgroundColor: 'var(--pw-elevated)' }}
                          >
                            {shortcutOs === 'mac' ? sc.mac : sc.winLinux}
                          </kbd>
                        </div>
                      ))}
                    </div>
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
