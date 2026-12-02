import * as React from 'react';
import { cn } from '@/lib/utils';

function Kbd({ className, ref, ...props }: React.ComponentProps<'kbd'>) {
  return (
    <kbd
      ref={ref}
      data-slot="kbd"
      className={cn(
        'text-box-trim inline-flex min-h-5 min-w-5 items-center justify-center rounded border border-lab-rule bg-lab-canvas px-1.5 py-0.5 font-mono text-[10px] leading-none font-medium text-lab-ink-3 select-none',
        className,
      )}
      {...props}
    />
  );
}

function KbdGroup({ className, ref, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      ref={ref}
      data-slot="kbd-group"
      className={cn('inline-flex items-center gap-1', className)}
      {...props}
    />
  );
}

export { Kbd, KbdGroup };
