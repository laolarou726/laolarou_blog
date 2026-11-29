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
        'inline-flex w-full flex-wrap items-center gap-1 border-b border-fluent-stroke-2 bg-transparent text-fluent-fg-2',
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
        'relative inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-fluent-md px-3 py-2 text-sm font-normal text-fluent-fg-2 select-none',
        'transition-[background-color,color] duration-150 ease-fluent-easy-ease',
        'hover:bg-fluent-subtle-hover hover:text-fluent-fg-1 active:bg-fluent-subtle-pressed',
        'fluent-focus-ring',
        'disabled:pointer-events-none disabled:opacity-45',
        'data-[state=active]:font-semibold data-[state=active]:text-fluent-fg-1',
        'after:pointer-events-none after:absolute after:right-2.5 after:-bottom-px after:left-2.5 after:h-[2.5px] after:rounded-full after:bg-fluent-stroke-1 after:opacity-0 after:scale-x-50 after:transition-[opacity,transform,background-color] after:duration-200 after:ease-fluent-easy-ease-max',
        'hover:after:opacity-100 hover:after:scale-x-100',
        'data-[state=active]:after:bg-fluent-compound-brand data-[state=active]:after:opacity-100 data-[state=active]:after:scale-x-100',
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
      className={cn('fluent-focus-ring mt-4 rounded-fluent-md', className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
