import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Code2, Copy } from 'lucide-react';

import { useFluentReducedMotion } from '@/components/theme/theme-state';
import { DEFAULT_LOCALE, getDocumentLocale, getMessages, interpolate, type Locale } from '@/i18n';
import { cn } from '@/lib/utils';
import { FLUENT_TRANSITIONS } from '@/theme/motion';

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
  const id = useId();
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
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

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

  const indicatorTransition = prefersReducedMotion
    ? FLUENT_TRANSITIONS.reduced
    : FLUENT_TRANSITIONS.indicator;
  const panelTransition = prefersReducedMotion
    ? FLUENT_TRANSITIONS.reduced
    : FLUENT_TRANSITIONS.enter;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeTab.content);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleSelectTab(nextIndex: number) {
    setActiveIndex(nextIndex);
    setCopied(false);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      handleSelectTab(nextIndex);
      tabButtonRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div
      className={cn(
        'not-prose my-7 overflow-hidden rounded-xl border border-lab-rule bg-lab-canvas',
        className,
      )}
    >
      {/* TabBar Header + Copy */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-lab-rule bg-lab-surface px-3 sm:px-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {title && (
            <>
              <span className="inline-flex items-center gap-1.5 py-2.5 font-sans text-xs font-semibold text-lab-ink-2">
                <Code2 className="size-3.5 text-lab-accent" aria-hidden={true} />
                <span>{title}</span>
              </span>
              <span aria-hidden={true} className="hidden h-4 w-px bg-lab-rule sm:inline-block" />
            </>
          )}

          <div
            role="tablist"
            aria-label={title ?? messages.code.codeSnippets}
            className="inline-flex flex-wrap items-stretch gap-0.5"
          >
            {tabs.map((tab, index) => {
              const isSelected = index === clampedIndex;
              return (
                <button
                  key={`${tab.label}-${index}`}
                  ref={(el) => {
                    tabButtonRefs.current[index] = el;
                  }}
                  id={`${id}-tab-${index}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`${id}-panel-${index}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => handleSelectTab(index)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={cn(
                    'lab-focus-ring relative -mb-px inline-flex cursor-pointer items-center px-3 py-2.5 font-mono text-xs transition-colors',
                    isSelected
                      ? 'font-semibold text-lab-ink'
                      : 'font-medium text-lab-ink-3 hover:text-lab-ink',
                  )}
                >
                  <span className="relative z-10">{tab.label}</span>
                  {isSelected && (
                    <motion.span
                      layoutId={`${id}-fluent-code-tab-indicator`}
                      transition={indicatorTransition}
                      className="pointer-events-none absolute inset-x-2 bottom-0 h-[2px] bg-lab-accent"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 py-2">
          {activeTab.language && (
            <span className="font-mono text-[11px] tracking-[0.06em] text-lab-ink-3 uppercase">
              {activeTab.language}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              void handleCopy();
            }}
            aria-label={
              copied
                ? messages.code.copiedSnippet
                : interpolate(messages.code.copySnippet, { label: activeTab.label })
            }
            className={cn(
              'lab-focus-ring inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs font-medium transition-colors',
              copied
                ? 'text-lab-accent'
                : 'text-lab-ink-3 hover:bg-lab-surface-alt hover:text-lab-ink',
            )}
          >
            {copied ? (
              <>
                <Check className="size-3.5" aria-hidden={true} />
                <span>{messages.code.copied}</span>
              </>
            ) : (
              <>
                <Copy className="size-3.5" aria-hidden={true} />
                <span>{messages.code.copy}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Panel */}
      <div
        id={`${id}-panel-${clampedIndex}`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${clampedIndex}`}
        className="bg-lab-canvas"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.pre
            key={clampedIndex}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -3 }}
            transition={panelTransition}
            className="m-0 overflow-x-auto px-4 py-4 font-mono text-[0.86rem] leading-relaxed text-fluent-fg-1 sm:px-5"
          >
            <code className="block w-max min-w-full whitespace-pre">{activeTab.content}</code>
          </motion.pre>
        </AnimatePresence>
      </div>
    </div>
  );
}
