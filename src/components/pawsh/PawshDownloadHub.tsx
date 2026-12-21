import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  HardDrive,
  Package,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import {
  PAWSH_PACKAGING_CHANNELS,
  PAWSH_RELEASE,
  getPawshCopy,
  type PawshOsId,
} from '@/data/pawsh';
import type { Locale } from '@/i18n';
import {
  formatFileSize,
  formatReleaseDate,
  getAssetsForPlatform,
  getInstallCommands,
  getLocalizedReleaseNotes,
  getLocalizedReleaseSummary,
  type PawshArchId,
  type PawshPackageFormat,
  type PawshReleaseAsset,
} from '@/lib/pawsh-release';
import { AppleIcon, LinuxIcon, WindowsIcon } from './PawshIcons';
import { PAWSH_EASE, PAWSH_SPRING } from './PawshMotion';
import { detectClientPlatform, usePawshRelease } from './pawsh-release-store';

export interface PawshDownloadHubProps {
  locale: Locale;
}

const OS_LIST: readonly PawshOsId[] = ['macos', 'windows', 'linux'] as const;

const ARCH_OPTIONS: Record<PawshOsId, readonly PawshArchId[]> = {
  macos: ['arm64', 'x86_64'],
  windows: ['x86_64', 'arm64'],
  linux: ['x86_64', 'arm64'],
};

const UPCOMING_MATRIX: readonly {
  os: PawshOsId;
  arches: string;
  formats: string;
}[] = [
  { os: 'macos', arches: 'arm64 · x86_64', formats: '.dmg' },
  { os: 'windows', arches: 'x86_64 · arm64', formats: '.exe · .zip' },
  { os: 'linux', arches: 'x86_64 · arm64', formats: '.AppImage · .deb · .rpm · .tar.gz' },
];

let lastAnnouncedCopyMsg = '';

function legacyCopyText(text: string): boolean {
  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    prevFocus?.focus({ preventScroll: true });
  }
}

interface CopyCommandButtonProps {
  command: string;
  labelCopy: string;
  labelCopied: string;
  labelFailed: string;
  ariaLabel: string;
}

function CopyCommandButton({
  command,
  labelCopy,
  labelCopied,
  labelFailed,
  ariaLabel,
}: CopyCommandButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const tipRef = useRef<HTMLOutputElement | null>(null);
  const timerRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(command);
      ok = true;
    } catch {
      ok = legacyCopyText(command);
    }

    window.clearTimeout(timerRef.current);
    setStatus(ok ? 'copied' : 'failed');

    const btn = buttonRef.current;
    const tip = tipRef.current;
    if (btn && tip) {
      btn.removeAttribute('data-copied');
      btn.removeAttribute('data-failed');
      let msg = ok ? labelCopied : labelFailed;
      if (msg === lastAnnouncedCopyMsg) msg += '\u00A0';
      lastAnnouncedCopyMsg = msg;
      tip.textContent = '';
      btn.setAttribute(ok ? 'data-copied' : 'data-failed', '');
      window.requestAnimationFrame(() => {
        tip.textContent = msg;
      });
    }

    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
      if (btn) {
        btn.removeAttribute('data-copied');
        btn.removeAttribute('data-failed');
      }
      if (tip) tip.textContent = '';
    }, 2000);
  };

  return (
    <span className="relative inline-flex shrink-0 items-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => void handleCopy()}
        aria-label={ariaLabel}
        className="pw-copy-btn inline-flex min-h-[28px] min-w-[28px] cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-medium text-[var(--pw-muted)] transition-colors hover:border-[var(--pw-accent)] hover:text-[var(--pw-text)]"
        style={{
          backgroundColor: 'var(--pw-surface)',
          borderColor: 'var(--pw-border)',
        }}
      >
        {status === 'copied' ? (
          <Check className="size-3.5 text-[var(--pw-success)]" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
        <span>
          {status === 'copied' ? labelCopied : status === 'failed' ? labelFailed : labelCopy}
        </span>
      </button>
      <output ref={tipRef} className="pw-copy-tip sr-only" />
    </span>
  );
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--pw-text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded border px-1 py-0.5 font-mono text-[10.5px] text-[var(--pw-text)]"
          style={{
            backgroundColor: 'var(--pw-elevated)',
            borderColor: 'var(--pw-border)',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function ReleaseNotesBody({ markdown }: { markdown: string }) {
  const blocks: ReactNode[] = [];
  const lines = markdown.split(/\r?\n/);
  let listItems: string[] = [];

  const flushList = (keyBase: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul
        key={`ul-${keyBase}`}
        className="list-disc space-y-1.5 pl-5 text-[12.5px] leading-relaxed text-[var(--pw-muted)]"
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineMarkdown(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith('### ')) {
      flushList(idx);
      blocks.push(
        <h5 key={`h-${idx}`} className="pt-2 text-[12.5px] font-semibold text-[var(--pw-text)]">
          {line.slice(4)}
        </h5>,
      );
      return;
    }
    if (line.startsWith('## ')) {
      flushList(idx);
      blocks.push(
        <h4 key={`h2-${idx}`} className="pt-2 text-[13.5px] font-semibold text-[var(--pw-text)]">
          {line.slice(3)}
        </h4>,
      );
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
      return;
    }
    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className="text-[12.5px] leading-relaxed text-[var(--pw-muted)]">
        {renderInlineMarkdown(line)}
      </p>,
    );
  });
  flushList(lines.length);

  return <div className="space-y-2">{blocks}</div>;
}

function FormatIcon({ format }: { format: PawshPackageFormat }) {
  if (format === 'dmg') return <HardDrive className="size-4 shrink-0" aria-hidden="true" />;
  if (format === 'zip' || format === 'tar.gz') {
    return <FileArchive className="size-4 shrink-0" aria-hidden="true" />;
  }
  if (format === 'appimage') return <Terminal className="size-4 shrink-0" aria-hidden="true" />;
  return <Package className="size-4 shrink-0" aria-hidden="true" />;
}

interface AssetDownloadCardProps {
  asset: PawshReleaseAsset;
  os: PawshOsId;
  locale: Locale;
  highlightPrimary: boolean;
}

function AssetDownloadCard({ asset, os, locale, highlightPrimary }: AssetDownloadCardProps) {
  const copy = getPawshCopy(locale);
  const meta = copy.download.formats[asset.format];
  const installCommands = getInstallCommands(asset, os, locale);
  const firstInstallCmd = installCommands[0];
  const shaShort = asset.sha256 ? `${asset.sha256.slice(0, 12)}…` : null;

  return (
    <article
      className="pw-card-interactive flex flex-col justify-between gap-4 rounded-2xl border p-5"
      style={{
        backgroundColor: highlightPrimary
          ? 'color-mix(in srgb, var(--pw-accent) 8%, var(--pw-term-bg))'
          : 'var(--pw-term-bg)',
        borderColor: highlightPrimary
          ? 'color-mix(in srgb, var(--pw-accent) 52%, var(--pw-border))'
          : 'var(--pw-border)',
      }}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--pw-elevated)',
                borderColor: 'var(--pw-border)',
                color: highlightPrimary ? 'var(--pw-accent)' : 'var(--pw-text)',
              }}
            >
              <FormatIcon format={asset.format} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-[15px] font-semibold text-[var(--pw-text)]">{meta.title}</h4>
                {highlightPrimary && (
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--pw-accent) 20%, transparent)',
                      color: 'var(--pw-accent)',
                    }}
                  >
                    {copy.download.recommendedBadge}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-[var(--pw-muted)]">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <span className="shrink-0 font-mono text-[11px] font-medium text-[var(--pw-muted)] tabular-nums">
            {formatFileSize(asset.size)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={asset.url}
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-opacity hover:opacity-90"
            style={
              highlightPrimary
                ? { backgroundColor: 'var(--pw-accent)', color: 'var(--pw-cursor-text)' }
                : {
                    backgroundColor: 'var(--pw-elevated)',
                    color: 'var(--pw-text)',
                    border: '1px solid var(--pw-border)',
                  }
            }
          >
            <Download className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.download.downloadButton}</span>
          </a>

          <span className="truncate font-mono text-[10.5px] text-[var(--pw-muted)]">
            {asset.filename}
          </span>
        </div>
      </div>

      {(firstInstallCmd || (asset.sha256 && shaShort)) && (
        <div className="space-y-2 border-t border-[var(--pw-border)] pt-3">
          {firstInstallCmd && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--pw-border)] bg-[var(--pw-surface)] px-3 py-1.5">
              <pre
                className="min-w-0 flex-1 overflow-x-auto font-mono text-[10.5px] whitespace-nowrap text-[var(--pw-term-fg)] [&::-webkit-scrollbar]:hidden"
                style={{ scrollbarWidth: 'none' }}
              >
                <code>{firstInstallCmd.command}</code>
              </pre>
              <CopyCommandButton
                command={firstInstallCmd.command}
                labelCopy={copy.download.copy}
                labelCopied={copy.download.copied}
                labelFailed={copy.download.copyFailed}
                ariaLabel={`${copy.download.copy}: ${firstInstallCmd.label}`}
              />
            </div>
          )}

          {asset.sha256 && shaShort && (
            <div className="flex items-center justify-between gap-2 text-[10.5px] text-[var(--pw-muted)]">
              <span className="inline-flex min-w-0 items-center gap-1.5 font-mono">
                <ShieldCheck
                  className="size-3.5 shrink-0 text-[var(--pw-success)]"
                  aria-hidden="true"
                />
                <span>{copy.download.verifyShaLabel}:</span>
                <code className="truncate text-[var(--pw-text)]">{shaShort}</code>
              </span>
              <CopyCommandButton
                command={asset.sha256}
                labelCopy={copy.download.copy}
                labelCopied={copy.download.copied}
                labelFailed={copy.download.copyFailed}
                ariaLabel={`${copy.download.copyShaAria}: ${asset.filename}`}
              />
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export function PawshDownloadHub({ locale }: PawshDownloadHubProps) {
  const copy = getPawshCopy(locale);
  const { release } = usePawshRelease();
  const reduced = useReducedMotion();
  const [selectedOs, setSelectedOs] = useState<PawshOsId>('macos');
  const [selectedArchByOs, setSelectedArchByOs] = useState<Record<PawshOsId, PawshArchId>>({
    macos: 'arm64',
    windows: 'x86_64',
    linux: 'x86_64',
  });
  const [detectedNote, setDetectedNote] = useState(false);

  const tabRefs = useRef<Partial<Record<PawshOsId, HTMLButtonElement | null>>>({});
  const panelRefs = useRef<Partial<Record<PawshOsId, HTMLDivElement | null>>>({});

  useEffect(() => {
    let active = true;
    void detectClientPlatform().then((info) => {
      if (!active) return;
      setSelectedOs(info.os);
      setSelectedArchByOs((prev) => ({
        ...prev,
        [info.os]: info.arch,
      }));
      setDetectedNote(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const cleanups: Array<() => void> = [];

    for (const os of OS_LIST) {
      const panel = panelRefs.current[os];
      if (!panel) continue;

      if (os === selectedOs) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }

      const handleBeforeMatch = () => {
        setSelectedOs(os);
      };
      panel.addEventListener('beforematch', handleBeforeMatch);
      cleanups.push(() => panel.removeEventListener('beforematch', handleBeforeMatch));
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [selectedOs]);

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
    let nextIdx = -1;
    if (event.key === 'ArrowRight') nextIdx = (currentIdx + 1) % OS_LIST.length;
    else if (event.key === 'ArrowLeft')
      nextIdx = (currentIdx - 1 + OS_LIST.length) % OS_LIST.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = OS_LIST.length - 1;

    if (nextIdx >= 0) {
      event.preventDefault();
      const nextOs = OS_LIST[nextIdx];
      if (!nextOs) return;
      setSelectedOs(nextOs);
      tabRefs.current[nextOs]?.focus();
    }
  };

  const isPublished = release.status === 'published';
  const publishedDate = formatReleaseDate(release.publishedAt, locale);
  const releaseSummary = getLocalizedReleaseSummary(release, locale);
  const releaseNotes = getLocalizedReleaseNotes(release, locale);

  return (
    <div className="pw-stage-glow mx-auto max-w-[1000px]">
      <div className="pw-z4 overflow-hidden rounded-[24px]">
        {/* OS Tablist Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 pt-2.5 sm:px-7"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--pw-surface) 90%, transparent)',
            borderColor: 'var(--pw-border)',
          }}
        >
          <div
            role="tablist"
            aria-label={copy.download.buildLabel}
            className="pw-tablist-scroll flex items-center gap-1"
          >
            {OS_LIST.map((os, idx) => {
              const selected = os === selectedOs;
              return (
                <button
                  key={os}
                  ref={(el) => {
                    tabRefs.current[os] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`pawsh-tab-${os}`}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setSelectedOs(os)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className="relative inline-flex shrink-0 cursor-pointer items-center gap-2 px-4 py-3 text-[13.5px] font-medium transition-colors"
                  style={{ color: selected ? 'var(--pw-text)' : 'var(--pw-muted)' }}
                >
                  {os === 'macos' && <AppleIcon className="size-4" />}
                  {os === 'windows' && <WindowsIcon className="size-4" />}
                  {os === 'linux' && <LinuxIcon className="size-4" />}
                  <span>{copy.download.tabs[os]}</span>
                  {selected && (
                    <motion.span
                      layoutId="pawsh-os-tab"
                      transition={reduced ? { duration: 0 } : PAWSH_SPRING}
                      className="absolute inset-x-1 bottom-0 h-[2px] rounded-full"
                      style={{ backgroundColor: 'var(--pw-accent)' }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[var(--pw-muted)]">
            <span
              className="size-1.5 rounded-full"
              style={{
                backgroundColor: isPublished
                  ? release.prerelease
                    ? 'var(--pw-warning)'
                    : 'var(--pw-success)'
                  : 'var(--pw-accent)',
              }}
              aria-hidden="true"
            />
            <span>
              {detectedNote ? `${copy.download.autoDetectNote} · ` : ''}
              {release.tag}
              {isPublished && release.prerelease ? ` (${copy.download.prereleaseBadge})` : ''}
            </span>
          </div>
        </div>

        {/* OS Tab Panels (no padding/bg on panel itself for hidden="until-found") */}
        <div>
          {OS_LIST.map((os) => {
            const info = copy.download.platforms[os];
            const selected = os === selectedOs;
            const activeArch = selectedArchByOs[os];
            const archAssets = getAssetsForPlatform(release.assets, os, activeArch);

            return (
              <div
                key={os}
                ref={(el) => {
                  panelRefs.current[os] = el;
                }}
                role="tabpanel"
                id={`pawsh-panel-${os}`}
                aria-labelledby={`pawsh-tab-${os}`}
                hidden={!selected}
              >
                <motion.div
                  key={`${os}-${activeArch}`}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduced ? { duration: 0 } : { duration: 0.24, ease: PAWSH_EASE }}
                  className="p-6 sm:p-8"
                >
                  {/* Platform Header + Architecture Switcher */}
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-[20px] font-semibold tracking-tight text-[var(--pw-text)]">
                          {info.title}
                        </h3>
                        <span
                          className="inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium"
                          style={{
                            backgroundColor: 'var(--pw-elevated)',
                            borderColor: 'var(--pw-border)',
                            color: 'var(--pw-accent)',
                          }}
                        >
                          {info.badge}
                        </span>
                      </div>

                      {isPublished && publishedDate && (
                        <p className="mt-1 font-mono text-[11px] text-[var(--pw-muted)]">
                          {release.prerelease
                            ? copy.download.prereleaseBadge
                            : copy.download.latestReleaseBadge}{' '}
                          · {copy.download.publishedLabel} {publishedDate}
                        </p>
                      )}
                    </div>

                    <fieldset
                      aria-label={copy.download.archLabel}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border p-1"
                      style={{
                        backgroundColor: 'var(--pw-term-bg)',
                        borderColor: 'var(--pw-border)',
                      }}
                    >
                      {ARCH_OPTIONS[os].map((arch) => {
                        const isArchActive = arch === activeArch;
                        return (
                          <button
                            key={arch}
                            type="button"
                            aria-pressed={isArchActive}
                            onClick={() =>
                              setSelectedArchByOs((prev) => ({
                                ...prev,
                                [os]: arch,
                              }))
                            }
                            className="relative cursor-pointer rounded-full px-3 py-1.5 font-mono text-[11px] font-medium transition-colors"
                            style={{
                              color: isArchActive ? 'var(--pw-cursor-text)' : 'var(--pw-muted)',
                            }}
                          >
                            {isArchActive && (
                              <motion.span
                                layoutId={`pawsh-arch-${os}`}
                                transition={reduced ? { duration: 0 } : PAWSH_SPRING}
                                className="absolute inset-0 rounded-full"
                                style={{ backgroundColor: 'var(--pw-accent)' }}
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">
                              {copy.download.archLabels[os][arch]}
                            </span>
                          </button>
                        );
                      })}
                    </fieldset>
                  </div>

                  {/* Published Prebuilt Binary Downloads */}
                  {isPublished && archAssets.length > 0 ? (
                    <div className="mt-6 space-y-4">
                      <div
                        className={
                          os === 'macos'
                            ? 'grid grid-cols-1 gap-3.5'
                            : 'grid grid-cols-1 gap-3.5 md:grid-cols-2'
                        }
                      >
                        {archAssets.map((asset) => (
                          <AssetDownloadCard
                            key={asset.filename}
                            asset={asset}
                            os={os}
                            locale={locale}
                            highlightPrimary={asset.primary}
                          />
                        ))}
                      </div>

                      {os === 'macos' && (
                        <p className="rounded-xl border border-[var(--pw-border)] bg-[var(--pw-elevated)] px-4 py-3 font-mono text-[11px] leading-relaxed text-[var(--pw-muted)]">
                          {copy.download.macosUnsignedTip}
                        </p>
                      )}

                      {/* Live Bilingual What's New Card */}
                      {(releaseSummary || releaseNotes) && (
                        <div className="rounded-2xl border border-[var(--pw-border)] bg-[var(--pw-surface)] p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-[14px] font-semibold text-[var(--pw-text)]">
                              {copy.download.whatsNewHeading(release.tag)}
                            </h4>
                            {release.compareUrl && (
                              <a
                                href={release.compareUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--pw-accent)] hover:underline"
                              >
                                <span>{copy.download.compareChangesLabel}</span>
                                <ExternalLink className="size-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                          {releaseSummary && (
                            <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--pw-muted)]">
                              {releaseSummary}
                            </p>
                          )}
                          {releaseNotes && (
                            <details className="pw-disclosure mt-3 border-t border-[var(--pw-border)] pt-3">
                              <summary className="text-[12.5px] font-medium text-[var(--pw-text)] select-none">
                                {copy.download.whatsNewToggle}
                              </summary>
                              <div className="pt-3">
                                <ReleaseNotesBody markdown={releaseNotes} />
                              </div>
                            </details>
                          )}
                        </div>
                      )}

                      {/* Package Managers & OS Context Menus */}
                      <details className="pw-disclosure rounded-2xl border border-[var(--pw-border)] bg-[var(--pw-surface)]">
                        <summary className="px-5 py-3.5 text-[13px] font-medium text-[var(--pw-text)] select-none">
                          {copy.download.packagingToggle}
                        </summary>
                        <div className="space-y-3 border-t border-[var(--pw-border)] px-5 pt-3.5 pb-5">
                          <p className="max-w-[70ch] text-[12.5px] leading-relaxed text-[var(--pw-muted)]">
                            {copy.download.packagingNote}
                          </p>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                            {PAWSH_PACKAGING_CHANNELS.map((pkg) => (
                              <a
                                key={pkg.id}
                                href={pkg.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-xl border border-[var(--pw-border)] bg-[var(--pw-term-bg)] px-3.5 py-2.5 transition-colors hover:border-[var(--pw-accent)]"
                              >
                                <div className="font-mono text-[9.5px] text-[var(--pw-muted)]">
                                  {pkg.os}
                                </div>
                                <div className="mt-0.5 text-[12.5px] font-semibold text-[var(--pw-text)]">
                                  {pkg.channel} ↗
                                </div>
                                <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--pw-accent)]">
                                  {pkg.identifier}
                                </div>
                              </a>
                            ))}
                          </div>
                        </div>
                      </details>

                      {/* Build from Source */}
                      <details className="pw-disclosure rounded-2xl border border-[var(--pw-border)] bg-[var(--pw-surface)]">
                        <summary className="px-5 py-3.5 text-[13px] font-medium text-[var(--pw-text)] select-none">
                          {copy.download.buildFromSourceToggle}
                        </summary>
                        <div className="space-y-3 border-t border-[var(--pw-border)] px-5 pt-3.5 pb-5">
                          <p className="max-w-[68ch] text-[12.5px] leading-relaxed text-[var(--pw-muted)]">
                            <strong className="font-medium text-[var(--pw-text)]">
                              {copy.download.prereqLabel}:
                            </strong>{' '}
                            {info.prereqs}
                          </p>
                          <div className="grid grid-cols-1 gap-2.5">
                            {info.cards.map((card) => (
                              <div
                                key={card.command}
                                className="flex flex-col justify-between gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:px-4"
                                style={{
                                  backgroundColor: 'var(--pw-term-bg)',
                                  borderColor: 'var(--pw-border)',
                                }}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="mb-1 text-[11px] font-medium text-[var(--pw-muted)]">
                                    {card.label}
                                  </div>
                                  <pre className="overflow-x-auto font-mono text-[11.5px] text-[var(--pw-term-fg)]">
                                    <code>{card.command}</code>
                                  </pre>
                                </div>
                                <CopyCommandButton
                                  command={card.command}
                                  labelCopy={copy.download.copy}
                                  labelCopied={copy.download.copied}
                                  labelFailed={copy.download.copyFailed}
                                  ariaLabel={`${copy.download.copy}: ${card.label}`}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      </details>
                    </div>
                  ) : (
                    /* Unreleased fallback */
                    <div className="mt-6 space-y-5">
                      <div
                        className="rounded-2xl border p-5"
                        style={{
                          backgroundColor:
                            'color-mix(in srgb, var(--pw-accent) 7%, var(--pw-elevated))',
                          borderColor: 'color-mix(in srgb, var(--pw-accent) 36%, var(--pw-border))',
                        }}
                      >
                        <h4 className="text-[14px] font-semibold text-[var(--pw-text)]">
                          {copy.download.upcomingTitle}
                        </h4>
                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--pw-muted)]">
                          {copy.download.upcomingDesc}
                        </p>
                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                          {UPCOMING_MATRIX.map((row) => (
                            <div
                              key={row.os}
                              className="rounded-xl border border-[var(--pw-border)] bg-[var(--pw-term-bg)] px-3 py-2 font-mono text-[10.5px]"
                            >
                              <div className="font-semibold text-[var(--pw-text)]">
                                {copy.download.tabs[row.os]} · {row.arches}
                              </div>
                              <div className="mt-0.5 text-[var(--pw-muted)]">{row.formats}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3">
                        {info.cards.map((card) => (
                          <div
                            key={card.command}
                            className="flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:px-4"
                            style={{
                              backgroundColor: 'var(--pw-term-bg)',
                              borderColor: 'var(--pw-border)',
                            }}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="mb-1 text-[11px] font-medium text-[var(--pw-muted)]">
                                {card.label}
                              </div>
                              <pre className="overflow-x-auto font-mono text-[12px] text-[var(--pw-term-fg)]">
                                <code>{card.command}</code>
                              </pre>
                            </div>
                            <CopyCommandButton
                              command={card.command}
                              labelCopy={copy.download.copy}
                              labelCopied={copy.download.copied}
                              labelFailed={copy.download.copyFailed}
                              ariaLabel={`${copy.download.copy}: ${card.label}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Footer Links Bar */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pw-border)] pt-4">
                    <div className="flex flex-wrap items-center gap-4 font-mono text-[11.5px] text-[var(--pw-muted)]">
                      {isPublished && release.checksumsUrl && (
                        <a
                          href={release.checksumsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--pw-text)]"
                        >
                          <ShieldCheck
                            className="size-3.5 text-[var(--pw-success)]"
                            aria-hidden="true"
                          />
                          <span>{copy.download.checksumsLabel}</span>
                        </a>
                      )}
                      {isPublished && (
                        <a
                          href={release.releaseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 transition-colors hover:text-[var(--pw-text)]"
                        >
                          <span>{copy.download.releaseNotesLabel}</span>
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    <a
                      href={PAWSH_RELEASE.releasesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-[12.5px] font-medium text-[var(--pw-text)] transition-colors hover:border-[var(--pw-accent)]"
                      style={{
                        backgroundColor: 'var(--pw-elevated)',
                        borderColor: 'var(--pw-border)',
                      }}
                    >
                      <span>{copy.download.allReleasesLabel}</span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
