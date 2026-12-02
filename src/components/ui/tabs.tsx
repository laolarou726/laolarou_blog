import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

const Tabs = TabsPrimitive.Root;

function TabsList({ className, ref, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      ref={ref}
      data-slot="tabs-list"
      className={cn(
        'scroll-fade-x flex w-full flex-nowrap items-stretch gap-1 border-b border-lab-rule bg-transparent text-lab-ink-3',
        className,
      )}
      {...props}
    />
  );
}

function TabsTrigger({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      data-slot="tabs-trigger"
      className={cn(
        'relative inline-flex min-h-[max(2.25rem,var(--target-size))] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-t-md px-3 py-2 text-xs font-medium whitespace-nowrap text-lab-ink-3 select-none',
        'transition-[background-color,color] duration-150',
        'hover:bg-lab-surface-alt/60 hover:text-lab-ink',
        'lab-focus-ring',
        'disabled:pointer-events-none disabled:opacity-45',
        'data-[state=active]:text-lab-ink',
        'after:pointer-events-none after:absolute after:inset-x-2 after:bottom-0 after:border-b-2 after:border-lab-accent after:opacity-0 after:transition-opacity after:duration-150',
        'data-[state=active]:after:opacity-100',
        'forced-colors:data-[state=active]:after:border-[Highlight]',
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      ref={ref}
      data-slot="tabs-content"
      className={cn('lab-focus-ring mt-0 outline-none', className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
