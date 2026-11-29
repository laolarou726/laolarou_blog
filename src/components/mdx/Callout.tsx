import type { ComponentType, ReactNode } from 'react';
import { Info, Lightbulb, MessageSquareWarning, OctagonAlert, TriangleAlert } from 'lucide-react';

import { cn } from '@/lib/utils';

export type CalloutType = 'note' | 'tip' | 'important' | 'warning' | 'caution';

export interface CalloutProps {
  type?: CalloutType;
  title?: string;
  children: ReactNode;
  className?: string;
}

interface CalloutVariantMeta {
  defaultTitle: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  containerClass: string;
  badgeClass: string;
  titleClass: string;
}

const CALLOUT_META: Record<CalloutType, CalloutVariantMeta> = {
  note: {
    defaultTitle: 'Note',
    icon: Info,
    containerClass: 'md-callout md-callout-note',
    badgeClass: 'bg-primary/14 text-primary',
    titleClass: 'text-on-primary-container',
  },
  tip: {
    defaultTitle: 'Tip',
    icon: Lightbulb,
    containerClass: 'md-callout md-callout-tip',
    badgeClass:
      'bg-[color-mix(in_srgb,var(--callout-accent)_16%,transparent)] text-[var(--callout-accent)]',
    titleClass: 'text-[var(--callout-fg)]',
  },
  important: {
    defaultTitle: 'Important',
    icon: MessageSquareWarning,
    containerClass: 'md-callout md-callout-important',
    badgeClass: 'bg-tertiary/14 text-tertiary',
    titleClass: 'text-on-tertiary-container',
  },
  warning: {
    defaultTitle: 'Warning',
    icon: TriangleAlert,
    containerClass: 'md-callout md-callout-warning',
    badgeClass:
      'bg-[color-mix(in_srgb,var(--callout-accent)_18%,transparent)] text-[var(--callout-accent)]',
    titleClass: 'text-[var(--callout-fg)]',
  },
  caution: {
    defaultTitle: 'Caution',
    icon: OctagonAlert,
    containerClass: 'md-callout md-callout-caution',
    badgeClass: 'bg-error/14 text-error',
    titleClass: 'text-on-error-container',
  },
};

export function Callout({ type = 'note', title, children, className }: CalloutProps) {
  const meta = CALLOUT_META[type];
  const Icon = meta.icon;
  const resolvedTitle = title ?? meta.defaultTitle;

  return (
    <aside
      data-callout={type}
      role="note"
      aria-label={resolvedTitle}
      className={cn('rounded-m3-xl shadow-m3-1', meta.containerClass, className)}
    >
      <div className="not-prose mb-2 flex items-center gap-2.5">
        <span
          className={cn(
            'inline-flex size-6 shrink-0 items-center justify-center rounded-m3-full',
            meta.badgeClass,
          )}
        >
          <Icon className="size-3.5" aria-hidden={true} />
        </span>
        <span className={cn('font-display text-sm font-bold tracking-wide', meta.titleClass)}>
          {resolvedTitle}
        </span>
      </div>
      <div className="md-callout-body text-on-surface [&>:first-child]:mt-0 [&>:last-child]:mb-0">
        {children}
      </div>
    </aside>
  );
}
