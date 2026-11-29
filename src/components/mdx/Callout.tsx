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

interface CalloutVariantMeta {
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  containerClass: string;
  iconClass: string;
  titleClass: string;
}

const CALLOUT_META: Record<CalloutType, CalloutVariantMeta> = {
  note: {
    icon: Info,
    containerClass:
      'bg-fluent-info-bg/70 dark:bg-fluent-info-bg/55 border-fluent-info-border/75 border-l-fluent-info-accent',
    iconClass: 'text-fluent-info-accent',
    titleClass: 'text-fluent-info-fg',
  },
  tip: {
    icon: Lightbulb,
    containerClass:
      'bg-fluent-success-bg/70 dark:bg-fluent-success-bg/55 border-fluent-success-border/75 border-l-fluent-success-accent',
    iconClass: 'text-fluent-success-accent',
    titleClass: 'text-fluent-success-fg',
  },
  important: {
    icon: MessageSquareWarning,
    containerClass:
      'bg-fluent-important-bg/70 dark:bg-fluent-important-bg/55 border-fluent-important-border/75 border-l-fluent-important-accent',
    iconClass: 'text-fluent-important-accent',
    titleClass: 'text-fluent-important-fg',
  },
  warning: {
    icon: TriangleAlert,
    containerClass:
      'bg-fluent-warning-bg/70 dark:bg-fluent-warning-bg/55 border-fluent-warning-border/75 border-l-fluent-warning-accent',
    iconClass: 'text-fluent-warning-accent',
    titleClass: 'text-fluent-warning-fg',
  },
  caution: {
    icon: OctagonAlert,
    containerClass:
      'bg-fluent-danger-bg/70 dark:bg-fluent-danger-bg/55 border-fluent-danger-border/75 border-l-fluent-danger-accent',
    iconClass: 'text-fluent-danger-accent',
    titleClass: 'text-fluent-danger-fg',
  },
};

export function Callout({ type = 'note', title, locale, children, className }: CalloutProps) {
  const meta = CALLOUT_META[type];
  const Icon = meta.icon;
  const resolvedLocale = locale ?? getDocumentLocale();
  const messages = getMessages(resolvedLocale);
  const resolvedTitle = title ?? messages.callout[type];

  return (
    <aside
      data-callout={type}
      role="note"
      aria-label={resolvedTitle}
      className={cn(
        'my-6 rounded-fluent-xl border border-l-[3px] px-4 py-3.5 text-fluent-fg-1 shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight-soft)] backdrop-blur-md',
        meta.containerClass,
        className,
      )}
    >
      <div className="not-prose mb-1.5 flex items-center gap-2">
        <Icon className={cn('size-[1.05rem] shrink-0', meta.iconClass)} aria-hidden={true} />
        <span
          className={cn(
            'font-display text-[0.9375rem] font-semibold tracking-[0.005em]',
            meta.titleClass,
          )}
        >
          {resolvedTitle}
        </span>
      </div>
      <div className="fluent-callout-body md-callout-body text-fluent-fg-1 [&>:first-child]:mt-0 [&>:last-child]:mb-0">
        {children}
      </div>
    </aside>
  );
}
