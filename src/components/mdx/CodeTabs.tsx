import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Code2, Copy } from 'lucide-react';

import { cn } from '@/lib/utils';
import { getM3Spring } from '@/theme/motion';

export interface CodeTabItem {
  label: string;
  content: string;
  language?: string;
}

export interface CodeTabsProps {
  tabs: CodeTabItem[];
  defaultIndex?: number;
  title?: string;
  className?: string;
}

export function CodeTabs({ tabs, defaultIndex = 0, title, className }: CodeTabsProps) {
  const id = useId();
  const prefersReducedMotion = useReducedMotion();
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

  const pillTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : getM3Spring('fastSpatial', 'expressive');
  const panelTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : getM3Spring('fastEffects', 'expressive');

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
        'not-prose my-7 overflow-hidden rounded-m3-xl border border-outline-variant bg-surface-container-low shadow-m3-1',
        className,
      )}
    >
      {/* Header Bar with M3 Sliding Pill Tabs + Copy */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant bg-surface-container px-3 py-2 sm:px-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {title && (
            <span className="mr-1 inline-flex items-center gap-1.5 font-display text-xs font-semibold text-on-surface-variant">
              <Code2 className="size-3.5 text-primary" aria-hidden={true} />
              <span>{title}</span>
            </span>
          )}

          <div
            role="tablist"
            aria-label={title ?? 'Code snippets'}
            className="inline-flex flex-wrap items-center gap-1 rounded-m3-full bg-surface-container-low p-1"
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
                    'relative rounded-m3-full px-3 py-1 font-display text-xs font-semibold transition-colors',
                    isSelected
                      ? 'text-on-primary-container'
                      : 'text-on-surface-variant hover:text-on-surface',
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId={`${id}-code-tab-pill`}
                      transition={pillTransition}
                      className="absolute inset-0 rounded-m3-full bg-primary-container shadow-m3-1"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTab.language && (
            <span className="rounded-m3-full border border-outline-variant bg-surface-container-lowest px-2.5 py-0.5 font-mono text-[11px] font-medium text-on-surface-variant">
              {activeTab.language}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              void handleCopy();
            }}
            aria-label={copied ? 'Copied code snippet' : `Copy ${activeTab.label} code`}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-m3-full border px-2.5 py-1 text-xs font-medium transition-colors',
              copied
                ? 'border-primary/40 bg-primary-container text-on-primary-container'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-outline hover:text-on-surface',
            )}
          >
            {copied ? (
              <>
                <Check className="size-3.5" aria-hidden={true} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="size-3.5" aria-hidden={true} />
                <span>Copy</span>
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
        className="bg-surface-container-lowest"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.pre
            key={clampedIndex}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={panelTransition}
            className="m-0 overflow-x-auto px-4 py-4 font-mono text-[0.86rem] leading-relaxed text-on-surface sm:px-5"
          >
            <code className="block w-max min-w-full whitespace-pre">{activeTab.content}</code>
          </motion.pre>
        </AnimatePresence>
      </div>
    </div>
  );
}
