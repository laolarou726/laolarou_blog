import * as React from 'react';
import { cn } from '@/lib/utils';

function Empty({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="empty"
      className={cn(
        'flex flex-col items-center justify-center gap-4 border-t border-b border-lab-rule px-6 py-14 text-center',
        className,
      )}
      {...props}
    />
  );
}

function EmptyHeader({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="empty-header"
      className={cn('flex flex-col items-center gap-2', className)}
      {...props}
    />
  );
}

function EmptyMedia({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="empty-media"
      className={cn(
        'flex size-10 items-center justify-center rounded-xl border border-lab-rule bg-lab-surface text-lab-ink-3',
        className,
      )}
      {...props}
    />
  );
}

function EmptyTitle({ className, children, ref, ...props }: React.ComponentProps<'h3'>) {
  return (
    <h3
      ref={ref}
      data-slot="empty-title"
      className={cn('font-serif text-lg font-normal text-lab-ink', className)}
      {...props}
    >
      {children}
    </h3>
  );
}

function EmptyDescription({ className, ref, ...props }: React.ComponentProps<'p'>) {
  return (
    <p
      ref={ref}
      data-slot="empty-description"
      className={cn('max-w-md text-sm leading-relaxed text-lab-ink-3', className)}
      {...props}
    />
  );
}

function EmptyContent({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="empty-content"
      className={cn('flex flex-wrap items-center justify-center gap-2', className)}
      {...props}
    />
  );
}

export { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent };
