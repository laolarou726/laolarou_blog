import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center whitespace-nowrap font-semibold',
    'rounded-[2px] select-none cursor-pointer',
    'transition-[background-color,color,border-color] duration-150',
    'lab-focus-ring',
    'disabled:pointer-events-none disabled:opacity-45',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'border border-transparent bg-lab-ink text-lab-canvas hover:bg-lab-accent hover:text-lab-on-accent active:bg-lab-accent-pressed',
        outline:
          'border border-lab-rule bg-lab-canvas text-lab-ink hover:border-lab-ink hover:bg-lab-surface active:bg-lab-surface-alt',
        subtle:
          'border border-transparent bg-transparent text-lab-ink-2 hover:bg-lab-surface hover:text-lab-ink active:bg-lab-surface-alt',
        tonal:
          'border border-lab-accent-border bg-lab-accent-soft text-lab-accent-ink hover:bg-lab-accent-soft-hover',
        elevated:
          'border border-lab-rule bg-lab-surface text-lab-accent hover:border-lab-ink hover:bg-lab-surface-alt',
        acrylic: 'border border-lab-rule bg-lab-surface text-lab-ink hover:border-lab-ink',
        glass:
          'border border-lab-accent-border bg-lab-accent-soft text-lab-accent-ink hover:border-lab-accent',
        ghost:
          'border border-transparent bg-transparent text-lab-ink-2 hover:bg-lab-surface hover:text-lab-ink active:bg-lab-surface-alt',
        destructive:
          'border border-transparent bg-fluent-danger-accent text-white hover:brightness-95 active:brightness-90',
        link: 'border border-transparent bg-transparent text-lab-accent font-medium underline-offset-4 hover:text-lab-accent-hover hover:underline rounded-[2px] px-1 h-auto',
      },
      size: {
        sm: 'min-h-8 px-3 py-1.5 text-xs gap-1.5 rounded-[2px] [&_svg]:size-3.5',
        default: 'min-h-9 px-4 py-2 text-sm gap-2 rounded-[2px] [&_svg]:size-4',
        lg: 'min-h-11 px-5 py-2.5 text-[15px] gap-2 rounded-[2px] [&_svg]:size-4',
        icon: 'size-9 p-0 rounded-[2px] [&_svg]:size-4',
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

export { Button, buttonVariants };
