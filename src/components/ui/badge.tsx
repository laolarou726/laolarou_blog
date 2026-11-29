import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  [
    'inline-flex items-center gap-1.5 border font-semibold leading-4 whitespace-nowrap',
    'transition-colors duration-150 ease-fluent-easy-ease fluent-focus-ring',
    '[&_svg]:size-3 [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'border-fluent-brand-stroke-2 bg-fluent-brand-bg-2/85 text-fluent-brand-fg-2 shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight)]',
        secondary:
          'border-fluent-stroke-2 bg-fluent-bg-3/85 text-fluent-fg-2 shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight)]',
        tertiary:
          'border-fluent-important-border bg-fluent-important-bg/90 text-fluent-important-fg',
        outline: 'border-fluent-stroke-1 bg-fluent-bg-1/85 text-fluent-fg-2',
        filled:
          'border-white/15 bg-fluent-brand-bg text-fluent-fg-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]',
        acrylic: 'fluent-acrylic-thin text-fluent-fg-1',
        glass: 'fluent-acrylic-accent text-fluent-brand-fg-2',
        success: 'border-fluent-success-border bg-fluent-success-bg/90 text-fluent-success-fg',
        warning: 'border-fluent-warning-border bg-fluent-warning-bg/90 text-fluent-warning-fg',
        danger: 'border-fluent-danger-border bg-fluent-danger-bg/90 text-fluent-danger-fg',
      },
      size: {
        sm: 'rounded-fluent-sm px-1.5 py-0.5 text-[11px]',
        default: 'rounded-fluent-md px-2 py-0.5 text-xs',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface BadgeProps
  extends React.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ref, ...props }: BadgeProps) {
  return (
    <span
      ref={ref}
      data-slot="badge"
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
