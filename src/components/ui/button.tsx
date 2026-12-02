import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center whitespace-nowrap font-medium',
    'rounded-lg select-none cursor-pointer',
    'transition-[background-color,color,border-color,opacity,transform] duration-150',
    'motion-safe:active:scale-[0.985]',
    'lab-focus-ring',
    'disabled:pointer-events-none disabled:opacity-45',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'border border-transparent bg-lab-ink text-lab-canvas hover:opacity-90 active:opacity-80',
        accent:
          'border border-transparent bg-lab-accent text-lab-on-accent hover:bg-lab-accent-hover active:bg-lab-accent-pressed',
        secondary:
          'border border-lab-rule-control bg-lab-surface text-lab-ink hover:bg-lab-surface-alt',
        outline:
          'border border-lab-rule bg-lab-canvas text-lab-ink hover:border-lab-ink hover:bg-lab-surface active:bg-lab-surface-alt',
        tonal:
          'border border-lab-accent-border bg-lab-accent-soft text-lab-accent-ink hover:bg-lab-accent-soft-hover',
        ghost:
          'border border-transparent bg-transparent text-lab-ink-2 hover:bg-lab-surface hover:text-lab-ink active:bg-lab-surface-alt',
        link: 'border border-transparent bg-transparent text-lab-accent-ink font-medium underline-offset-4 hover:text-lab-accent hover:underline rounded-md px-1 min-h-[var(--target-size)] h-auto',
        destructive:
          'border border-transparent bg-fluent-danger-accent text-white hover:brightness-95 active:brightness-90',
        subtle:
          'border border-transparent bg-transparent text-lab-ink-2 hover:bg-lab-surface hover:text-lab-ink active:bg-lab-surface-alt',
        elevated:
          'border border-lab-rule bg-lab-surface text-lab-accent-ink hover:border-lab-ink hover:bg-lab-surface-alt',
        acrylic: 'border border-lab-rule bg-lab-surface text-lab-ink hover:border-lab-ink',
        glass:
          'border border-lab-accent-border bg-lab-accent-soft text-lab-accent-ink hover:border-lab-accent',
      },
      size: {
        xs: 'min-h-[max(1.75rem,var(--target-size))] px-2.5 py-1 text-xs gap-1.5 rounded-md [&_svg]:size-3.5',
        sm: 'min-h-[max(2rem,var(--target-size))] px-3 py-1.5 text-xs gap-1.5 rounded-lg [&_svg]:size-3.5',
        default:
          'min-h-[max(2.25rem,var(--target-size))] px-4 py-2 text-sm gap-2 rounded-lg [&_svg]:size-4',
        lg: 'min-h-[max(2.75rem,var(--target-size))] px-5 py-2.5 text-sm gap-2 rounded-lg [&_svg]:size-4',
        icon: 'min-h-[max(2.25rem,var(--target-size))] min-w-[max(2.25rem,var(--target-size))] p-0 rounded-lg [&_svg]:size-4',
        'icon-sm':
          'min-h-[max(2rem,var(--target-size))] min-w-[max(2rem,var(--target-size))] p-0 rounded-lg [&_svg]:size-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

function Button({ className, variant, size, asChild = false, type, ref, ...props }: ButtonProps) {
  const usesReveal = variant === 'acrylic' || variant === 'glass';

  if (asChild) {
    return (
      <Slot
        ref={ref}
        data-slot="button"
        data-fluent-reveal={usesReveal ? '' : undefined}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }

  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      data-slot="button"
      data-fluent-reveal={usesReveal ? '' : undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export interface ButtonLinkProps
  extends React.ComponentProps<'a'>, VariantProps<typeof buttonVariants> {}

function ButtonLink({ className, variant, size, children, ref, ...props }: ButtonLinkProps) {
  return (
    <a
      ref={ref}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {children}
    </a>
  );
}

export { Button, ButtonLink, buttonVariants };
