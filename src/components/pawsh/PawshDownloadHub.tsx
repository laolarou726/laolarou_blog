import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { PAWSH_ASCII_CATS, PAWSH_RELEASE, getPawshCopy, type PawshOsId } from '@/data/pawsh';
import type { Locale } from '@/i18n';
import { AppleIcon, LinuxIcon, WindowsIcon } from './PawshIcons';

export interface PawshDownloadHubProps {
  locale: Locale;
}

const OS_LIST: readonly PawshOsId[] = ['macos', 'windows', 'linux'] as const;

let lastAnnouncedCopyMsg = '';

function detectOs(): PawshOsId {
  if (typeof navigator === 'undefined') return 'macos';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux') && !ua.includes('android')) return 'linux';
  return 'macos';
}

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
        className="pw-copy-btn inline-flex min-h-[28px] min-w-[28px] cursor-pointer items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10.5px] font-medium text-[var(--pw-muted)] transition-colors hover:border-[var(--pw-accent)] hover:text-[var(--pw-text)]"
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

export function PawshDownloadHub({ locale }: PawshDownloadHubProps) {
  const copy = getPawshCopy(locale);
  const [selectedOs, setSelectedOs] = useState<PawshOsId>('macos');
  const [latestTag, setLatestTag] = useState<string>(`v${PAWSH_RELEASE.version}`);
  const [detectedNote, setDetectedNote] = useState(false);

  const tabRefs = useRef<Partial<Record<PawshOsId, HTMLButtonElement | null>>>({});
  const panelRefs = useRef<Partial<Record<PawshOsId, HTMLDivElement | null>>>({});

  // Auto-detect visitor OS and silently hydrate GitHub release tag if public
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      const detected = detectOs();
      setSelectedOs(detected);
      setDetectedNote(true);
    });

    const controller = new AbortController();
    void fetch(
      `https://api.github.com/repos/${PAWSH_RELEASE.repoOwner}/${PAWSH_RELEASE.repoName}/releases/latest`,
      { signal: controller.signal },
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tag_name?: string } | null) => {
        if (data && typeof data.tag_name === 'string' && data.tag_name.length > 0) {
          setLatestTag(data.tag_name);
        }
      })
      .catch(() => {
        // Repo may be private or rate-limited; keep static v0.1.0 fallback silently
      });

    return () => {
      window.cancelAnimationFrame(rafId);
      controller.abort();
    };
  }, []);

  // Upgrade inactive panels to hidden="until-found" and listen for find-in-page beforematch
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

  return (
    <div className="relative">
      {/* Peeking ASCII cat perched cleanly on top-right of the download card */}
      <pre
        aria-hidden="true"
        className="pointer-events-none mr-6 mb-[-5px] hidden text-right font-mono text-[11px] leading-[1.15] whitespace-pre select-none sm:block"
        style={{ color: 'var(--pw-accent)' }}
      >
        {PAWSH_ASCII_CATS.peek}
      </pre>

      <div className="pw-z4 overflow-hidden rounded-2xl">
        {/* OS Tablist Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-3 pt-2 sm:px-5"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--pw-surface) 90%, transparent)',
            borderColor: 'var(--pw-border)',
          }}
        >
          <div
            role="tablist"
            aria-label={copy.download.buildLabel}
            className="flex items-center gap-1 overflow-x-auto"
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
                  className="pw-tab inline-flex shrink-0 cursor-pointer items-center gap-2 px-3.5 py-2.5 text-[13.5px] font-medium transition-colors"
                  style={{
                    color: selected ? 'var(--pw-text)' : 'var(--pw-muted)',
                  }}
                >
                  {os === 'macos' && <AppleIcon className="size-4" />}
                  {os === 'windows' && <WindowsIcon className="size-4" />}
                  {os === 'linux' && <LinuxIcon className="size-4" />}
                  <span>{copy.download.tabs[os]}</span>
                </button>
              );
            })}
          </div>

          <div className="mb-2 flex items-center gap-2 font-mono text-[10.5px] text-[var(--pw-muted)]">
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: 'var(--pw-success)' }}
              aria-hidden="true"
            />
            <span>
              {detectedNote ? `${copy.download.autoDetectNote} · ${latestTag}` : latestTag}
            </span>
          </div>
        </div>

        {/* OS Tab Panels (no padding/bg on panel itself for hidden="until-found") */}
        <div>
          {OS_LIST.map((os) => {
            const info = copy.download.platforms[os];
            const selected = os === selectedOs;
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
                <div className="p-5 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[19px] font-semibold text-[var(--pw-text)]">
                        {info.title}
                      </h3>
                      <p className="mt-1.5 max-w-[66ch] text-[13.5px] leading-relaxed text-[var(--pw-muted)]">
                        <strong className="font-medium text-[var(--pw-text)]">
                          {copy.download.prereqLabel}:
                        </strong>{' '}
                        {info.prereqs}
                      </p>
                    </div>
                    <span
                      className="inline-flex shrink-0 items-center rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-medium"
                      style={{
                        backgroundColor: 'var(--pw-elevated)',
                        borderColor: 'var(--pw-border)',
                        color: 'var(--pw-accent)',
                      }}
                    >
                      {info.badge}
                    </span>
                  </div>

                  {/* Command Cards */}
                  <div className="mt-5 grid grid-cols-1 gap-3">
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

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pw-border)] pt-4">
                    <p className="text-[12px] text-[var(--pw-muted)]">
                      {copy.download.privateNote}
                    </p>
                    <a
                      href={PAWSH_RELEASE.releasesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[12.5px] font-medium text-[var(--pw-text)] transition-colors hover:border-[var(--pw-accent)]"
                      style={{
                        backgroundColor: 'var(--pw-elevated)',
                        borderColor: 'var(--pw-border)',
                      }}
                    >
                      <span>{copy.download.releaseLinkLabel}</span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
