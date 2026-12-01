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
    containerClass: 'bg-fluent-info-bg border-fluent-info-border border-l-fluent-info-accent',
    iconClass: 'text-fluent-info-accent',
    titleClass: 'text-fluent-info-fg',
  },
  tip: {
    icon: Lightbulb,
    containerClass:
      'bg-fluent-success-bg border-fluent-success-border border-l-fluent-success-accent',
    iconClass: 'text-fluent-success-accent',
    titleClass: 'text-fluent-success-fg',
  },
  important: {
    icon: MessageSquareWarning,
    containerClass:
      'bg-fluent-important-bg border-fluent-important-border border-l-fluent-important-accent',
    iconClass: 'text-fluent-important-accent',
    titleClass: 'text-fluent-important-fg',
  },
  warning: {
    icon: TriangleAlert,
    containerClass:
      'bg-fluent-warning-bg border-fluent-warning-border border-l-fluent-warning-accent',
    iconClass: 'text-fluent-warning-accent',
    titleClass: 'text-fluent-warning-fg',
  },
  caution: {
    icon: OctagonAlert,
    containerClass: 'bg-fluent-danger-bg border-fluent-danger-border border-l-fluent-danger-accent',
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
        'my-7 rounded-xl border border-l-[3px] px-5 py-4 text-lab-ink',
        meta.containerClass,
        className,
      )}
    >
      <div className="not-prose mb-2 flex items-center gap-2">
        <Icon className={cn('size-4 shrink-0', meta.iconClass)} aria-hidden={true} />
        <span
          className={cn(
            'font-sans text-[0.8125rem] font-semibold tracking-[0.05em] uppercase',
            meta.titleClass,
          )}
        >
          {resolvedTitle}
        </span>
      </div>
      <div className="fluent-callout-body md-callout-body text-lab-ink [&>:first-child]:mt-0 [&>:last-child]:mb-0">
        {children}
      </div>
    </aside>
  );
}
