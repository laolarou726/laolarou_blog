import * as React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

function Breadcrumb({ className, ref, ...props }: React.ComponentProps<'nav'>) {
  return <nav ref={ref} data-slot="breadcrumb" className={cn(className)} {...props} />;
}

function BreadcrumbList({ className, ref, ...props }: React.ComponentProps<'ol'>) {
  return (
    <ol
      ref={ref}
      data-slot="breadcrumb-list"
      className={cn(
        'flex flex-wrap items-center gap-1.5 font-mono text-xs text-lab-ink-3 sm:gap-2',
        className,
      )}
      {...props}
    />
  );
}

function BreadcrumbItem({ className, ref, ...props }: React.ComponentProps<'li'>) {
  return (
    <li
      ref={ref}
      data-slot="breadcrumb-item"
      className={cn('inline-flex items-center gap-1.5', className)}
      {...props}
    />
  );
}

function BreadcrumbLink({ className, children, ref, ...props }: React.ComponentProps<'a'>) {
  return (
    <a
      ref={ref}
      data-slot="breadcrumb-link"
      className={cn(
        'lab-focus-ring inline-flex min-h-[var(--target-size)] items-center text-lab-ink-3 underline-offset-4 transition-colors duration-150 hover:text-lab-ink hover:underline',
        className,
      )}
      {...props}
    >
      {children}
    </a>
  );
}

function BreadcrumbPage({ className, children, ref, ...props }: React.ComponentProps<'a'>) {
  return (
    <a
      ref={ref}
      data-slot="breadcrumb-page"
      aria-current="page"
      className={cn(
        'lab-focus-ring inline-flex min-h-[var(--target-size)] max-w-[28ch] items-center truncate font-medium text-lab-ink underline-offset-4 hover:underline sm:max-w-[44ch]',
        className,
      )}
      {...props}
    >
      {children}
    </a>
  );
}

function BreadcrumbSeparator({ className, children, ...props }: React.ComponentProps<'li'>) {
  return (
    <li
      role="presentation"
      aria-hidden="true"
      data-slot="breadcrumb-separator"
      className={cn('inline-flex items-center text-lab-ink-4 select-none', className)}
      {...props}
    >
      {children ?? <ChevronRight className="size-3.5" aria-hidden="true" />}
    </li>
  );
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
};
