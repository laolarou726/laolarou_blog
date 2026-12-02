import * as React from 'react';
import { cn } from '@/lib/utils';

function Skeleton({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="skeleton"
      className={cn('animate-pulse rounded-md bg-lab-surface-alt', className)}
      {...props}
    />
  );
}

export { Skeleton };
