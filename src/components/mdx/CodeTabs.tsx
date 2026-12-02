import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AlertCircle, Check, Code2, Copy } from 'lucide-react';

import { useFluentReducedMotion } from '@/components/theme/theme-state';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DEFAULT_LOCALE, getDocumentLocale, getMessages, interpolate, type Locale } from '@/i18n';
import { cn } from '@/lib/utils';

export interface CodeTabItem {
  label: string;
  content: string;
  language?: string;
}

export interface CodeTabsProps {
  tabs: CodeTabItem[];
  defaultIndex?: number;
  title?: string;
  locale?: Locale;
  className?: string;
}

function subscribeDocumentLocale(onStoreChange: () => void) {
  if (typeof document === 'undefined') return () => {};
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-locale'],
  });
  document.addEventListener('astro:page-load', onStoreChange);
  return () => {
    observer.disconnect();
    document.removeEventListener('astro:page-load', onStoreChange);
  };
}

export function CodeTabs({ tabs, defaultIndex = 0, title, locale, className }: CodeTabsProps) {
  const prefersReducedMotion = useFluentReducedMotion();
  const docLocale = useSyncExternalStore(
    subscribeDocumentLocale,
    getDocumentLocale,
    () => locale ?? DEFAULT_LOCALE,
  );
  const activeLocale = locale ?? docLocale;
  const messages = getMessages(activeLocale);
  const safeDefault = tabs.length > 0 ? Math.min(Math.max(0, defaultIndex), tabs.length - 1) : 0;

  const [activeIndex, setActiveIndex] = useState(safeDefault);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [announcement, setAnnouncement] = useState('');
  const copyTimerRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef('');

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (tabs.length === 0) {
    return null;
  }

  const clampedIndex = Math.min(activeIndex, tabs.length - 1);
  const activeTab = tabs[clampedIndex];

  function scheduleCopyFeedback(status: 'copied' | 'failed', messageText: string) {
    setCopyState(status);

    let nextAnnouncement = messageText;
    if (nextAnnouncement === lastAnnouncementRef.current) {
      nextAnnouncement += '\u00A0';
    }
    lastAnnouncementRef.current = nextAnnouncement;
    setAnnouncement(nextAnnouncement);

    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyState('idle');
      setAnnouncement('');
    }, 1800);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeTab.content);
      scheduleCopyFeedback('copied', messages.code.copied);
    } catch {
      scheduleCopyFeedback('failed', messages.code.copyFailed);
    }
  }

  function handleSelectTab(nextIndex: number) {
    setActiveIndex(nextIndex);
    setCopyState('idle');
    setAnnouncement('');
  }

  return (
    <div className={cn('mai-card not-prose my-7 overflow-hidden', className)}>
      <Tabs
        value={String(clampedIndex)}
        onValueChange={(value) => {
          const next = Number(value);
          if (!Number.isNaN(next)) {
            handleSelectTab(next);
          }
        }}
      >
        {/* Warm Stone Tab Bar Header + Copy */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-3.5 py-2 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden">
            {title && (
              <>
                <span className="inline-flex shrink-0 items-center gap-1.5 font-sans text-[13px] font-medium text-[var(--lab-ink-secondary)]">
                  <Code2 className="size-3.5 text-[var(--lab-ink-muted)]" aria-hidden={true} />
                  <span>{title}</span>
                </span>
                <span
                  aria-hidden="true"
                  className="hidden h-4 w-px shrink-0 bg-[var(--lab-rule-strong)] sm:inline-block"
                />
              </>
            )}

            <TabsList
              aria-label={title ?? messages.code.codeSnippets}
              className="w-auto min-w-0 flex-1 items-center gap-1 border-b-0 py-0.5"
            >
              {tabs.map((tab, index) => (
                <TabsTrigger
                  key={`${tab.label}-${index}`}
                  value={String(index)}
                  className="min-h-8 rounded-full border border-transparent px-3 py-1 font-sans text-[12.5px] font-normal text-[var(--lab-ink-muted)] after:hidden hover:bg-[var(--lab-sand)]/70 hover:text-[var(--lab-ink)] data-[state=active]:border-[var(--lab-rule)] data-[state=active]:bg-[var(--lab-surface)] data-[state=active]:font-medium data-[state=active]:text-[var(--lab-ink)]"
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activeTab.language && (
              <span className="rounded-full border border-[var(--lab-rule)] bg-[var(--lab-surface)] px-2.5 py-0.5 font-mono text-[11.5px] text-[var(--lab-ink-muted)]">
                {activeTab.language}
              </span>
            )}

            <span className="relative inline-flex items-center">
              <button
                type="button"
                onClick={() => {
                  void handleCopy();
                }}
                aria-label={
                  copyState === 'copied'
                    ? messages.code.copiedSnippet
                    : copyState === 'failed'
                      ? messages.code.copyFailed
                      : interpolate(messages.code.copySnippet, { label: activeTab.label })
                }
                className={cn(
                  'lab-focus-ring inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] px-3 font-sans text-[12px] font-normal text-[var(--lab-ink-secondary)] transition-colors duration-150 hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)]',
                  copyState === 'copied' &&
                    'border-[var(--lab-accent-border)] text-[var(--lab-accent-ink)]',
                  copyState === 'failed' && 'text-fluent-danger-fg',
                )}
              >
                {copyState === 'copied' ? (
                  <>
                    <Check className="size-3" aria-hidden={true} />
                    <span>{messages.code.copied}</span>
                  </>
                ) : copyState === 'failed' ? (
                  <>
                    <AlertCircle className="size-3" aria-hidden={true} />
                    <span>{messages.code.copyFailed}</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3" aria-hidden={true} />
                    <span>{messages.code.copy}</span>
                  </>
                )}
              </button>
              <output className="sr-only">{announcement}</output>
            </span>
          </div>
        </div>

        {/* Code Panels */}
        {tabs.map((tab, index) => (
          <TabsContent
            key={`${tab.label}-${index}`}
            value={String(index)}
            className="bg-[var(--lab-surface)]"
          >
            <pre
              className={cn(
                'm-0 overflow-x-auto px-4 py-4 font-mono text-[0.86rem] leading-[1.68] text-[var(--lab-ink)] sm:px-5',
                !prefersReducedMotion && 'fluent-animate-panel',
              )}
            >
              <code className="block w-max min-w-full whitespace-pre">{tab.content}</code>
            </pre>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
