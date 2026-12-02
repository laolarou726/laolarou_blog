import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  [
    'inline-flex items-center gap-1.5 border font-mono font-medium leading-4 whitespace-nowrap',
    'text-box-trim transition-colors duration-150 lab-focus-ring',
    '[&_svg]:size-3 [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default: 'border-lab-accent-border bg-lab-accent-soft text-lab-accent-ink',
        secondary: 'border-lab-rule bg-lab-surface text-lab-ink-2',
        outline: 'border-lab-rule bg-lab-canvas text-lab-ink-2',
        filled: 'border-transparent bg-lab-ink text-lab-canvas',
        ghost: 'border-transparent bg-transparent text-lab-ink-3',
        tertiary: 'border-fluent-important-border bg-fluent-important-bg text-fluent-important-fg',
        success: 'border-fluent-success-border bg-fluent-success-bg text-fluent-success-fg',
        warning: 'border-fluent-warning-border bg-fluent-warning-bg text-fluent-warning-fg',
        danger: 'border-fluent-danger-border bg-fluent-danger-bg text-fluent-danger-fg',
        acrylic: 'border-lab-rule bg-lab-surface text-lab-ink',
        glass: 'border-lab-accent-border bg-lab-accent-soft text-lab-accent-ink',
      },
      size: {
        sm: 'rounded-md px-2 py-0.5 text-[11px]',
        default: 'rounded-md px-2.5 py-0.5 text-xs',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface BadgeProps
  extends React.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {
  asChild?: boolean;
}

function Badge({ className, variant, size, asChild = false, ref, ...props }: BadgeProps) {
  if (asChild) {
    return (
      <Slot
        ref={ref}
        data-slot="badge"
        className={cn(badgeVariants({ variant, size }), className)}
        {...props}
      />
    );
  }

  return (
    <span
      ref={ref}
      data-slot="badge"
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export interface BadgeLinkProps
  extends React.ComponentProps<'a'>, VariantProps<typeof badgeVariants> {}

function BadgeLink({ className, variant, size, children, ref, ...props }: BadgeLinkProps) {
  return (
    <a
      ref={ref}
      data-slot="badge"
      className={cn(
        badgeVariants({ variant, size }),
        'min-h-[var(--target-size)] cursor-pointer hover:border-lab-ink-3 hover:text-lab-ink',
        className,
      )}
      {...props}
    >
      {children}
    </a>
  );
}

export { Badge, BadgeLink, badgeVariants };
