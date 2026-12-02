import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const alertVariants = cva('rounded-xl border border-l-[3px] px-5 py-4 text-lab-ink', {
  variants: {
    variant: {
      note: 'border-fluent-info-border border-l-fluent-info-accent bg-fluent-info-bg [--alert-fg:var(--fluent-status-info-fg)] [--alert-accent:var(--fluent-status-info-accent)]',
      tip: 'border-fluent-success-border border-l-fluent-success-accent bg-fluent-success-bg [--alert-fg:var(--fluent-status-success-fg)] [--alert-accent:var(--fluent-status-success-accent)]',
      important:
        'border-fluent-important-border border-l-fluent-important-accent bg-fluent-important-bg [--alert-fg:var(--fluent-status-important-fg)] [--alert-accent:var(--fluent-status-important-accent)]',
      warning:
        'border-fluent-warning-border border-l-fluent-warning-accent bg-fluent-warning-bg [--alert-fg:var(--fluent-status-warning-fg)] [--alert-accent:var(--fluent-status-warning-accent)]',
      caution:
        'border-fluent-danger-border border-l-fluent-danger-accent bg-fluent-danger-bg [--alert-fg:var(--fluent-status-danger-fg)] [--alert-accent:var(--fluent-status-danger-accent)]',
      destructive:
        'border-fluent-danger-border border-l-fluent-danger-accent bg-fluent-danger-bg [--alert-fg:var(--fluent-status-danger-fg)] [--alert-accent:var(--fluent-status-danger-accent)]',
    },
  },
  defaultVariants: {
    variant: 'note',
  },
});

export interface AlertProps
  extends React.ComponentProps<'aside'>, VariantProps<typeof alertVariants> {}

function Alert({ className, variant, role = 'note', ref, ...props }: AlertProps) {
  return (
    <aside
      ref={ref}
      role={role}
      data-slot="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

function AlertTitle({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="alert-title"
      className={cn(
        'not-prose mb-2 flex items-center gap-2 font-sans text-[0.8125rem] font-semibold tracking-[0.05em] text-[var(--alert-fg)] uppercase [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-[var(--alert-accent)]',
        className,
      )}
      {...props}
    />
  );
}

function AlertDescription({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="alert-description"
      className={cn(
        'fluent-callout-body md-callout-body text-lab-ink [&>:first-child]:mt-0 [&>:last-child]:mb-0',
        className,
      )}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription, alertVariants };
