import type { ComponentType, ReactNode } from 'react';
import { Info, Lightbulb, MessageSquareWarning, OctagonAlert, TriangleAlert } from 'lucide-react';

import { getDocumentLocale, getMessages, type Locale } from '@/i18n';
import { cn } from '@/lib/utils';

export type CalloutType = 'note' | 'tip' | 'important' | 'warning' | 'caution';

export interface CalloutProps {
  type?: CalloutType;
  title?: string;
  locale?: Locale;
  children: ReactNode;
  className?: string;
}

const CALLOUT_ICONS: Record<
  CalloutType,
  ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
> = {
  note: Info,
  tip: Lightbulb,
  important: MessageSquareWarning,
  warning: TriangleAlert,
  caution: OctagonAlert,
};

const CALLOUT_STYLES: Record<CalloutType, string> = {
  note: 'border-[var(--fluent-status-info-border)] border-l-[var(--fluent-status-info-accent)] bg-[var(--fluent-status-info-bg)] [--callout-fg:var(--fluent-status-info-fg)] [--callout-accent:var(--fluent-status-info-accent)]',
  tip: 'border-[var(--fluent-status-success-border)] border-l-[var(--fluent-status-success-accent)] bg-[var(--fluent-status-success-bg)] [--callout-fg:var(--fluent-status-success-fg)] [--callout-accent:var(--fluent-status-success-accent)]',
  important:
    'border-[var(--fluent-status-important-border)] border-l-[var(--fluent-status-important-accent)] bg-[var(--fluent-status-important-bg)] [--callout-fg:var(--fluent-status-important-fg)] [--callout-accent:var(--fluent-status-important-accent)]',
  warning:
    'border-[var(--fluent-status-warning-border)] border-l-[var(--fluent-status-warning-accent)] bg-[var(--fluent-status-warning-bg)] [--callout-fg:var(--fluent-status-warning-fg)] [--callout-accent:var(--fluent-status-warning-accent)]',
  caution:
    'border-[var(--fluent-status-danger-border)] border-l-[var(--fluent-status-danger-accent)] bg-[var(--fluent-status-danger-bg)] [--callout-fg:var(--fluent-status-danger-fg)] [--callout-accent:var(--fluent-status-danger-accent)]',
};

export function Callout({ type = 'note', title, locale, children, className }: CalloutProps) {
  const Icon = CALLOUT_ICONS[type];
  const resolvedLocale = locale ?? getDocumentLocale();
  const messages = getMessages(resolvedLocale);
  const resolvedTitle = title ?? messages.callout[type];

  return (
    <aside
      role="note"
      data-callout={type}
      aria-label={resolvedTitle}
      className={cn(
        'my-7 rounded-[12px] border border-l-[3px] px-5 py-4 text-[var(--lab-ink)]',
        CALLOUT_STYLES[type],
        className,
      )}
    >
      <div className="not-prose mb-2 flex items-center gap-2 font-sans text-[14px] font-medium text-[var(--callout-fg)]">
        <Icon className="size-4 shrink-0 text-[var(--callout-accent)]" aria-hidden={true} />
        <span>{resolvedTitle}</span>
      </div>
      <div className="fluent-callout-body md-callout-body text-[var(--lab-ink)] [&>:first-child]:mt-0 [&>:last-child]:mb-0">
        {children}
      </div>
    </aside>
  );
}
