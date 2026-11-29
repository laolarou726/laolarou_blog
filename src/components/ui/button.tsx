import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center whitespace-nowrap font-semibold',
    'rounded-fluent-md select-none cursor-pointer',
    'transition-[background-color,color,border-color,box-shadow] duration-150 ease-fluent-easy-ease',
    'fluent-focus-ring',
    'disabled:pointer-events-none disabled:opacity-45',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'border border-white/15 border-b-black/25 bg-fluent-brand-bg text-fluent-fg-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.22),var(--fluent-shadow-2)] hover:bg-fluent-brand-bg-hover hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.26),var(--fluent-shadow-4)] active:bg-fluent-brand-bg-pressed active:shadow-none',
        outline:
          'border border-fluent-stroke-1 border-b-fluent-stroke-1-pressed bg-fluent-bg-1/90 text-fluent-fg-1 shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight),var(--fluent-shadow-2)] hover:border-fluent-stroke-1-hover hover:bg-fluent-bg-1-hover/95 active:border-fluent-stroke-1-pressed active:bg-fluent-bg-1-pressed active:shadow-none',
        subtle:
          'border border-transparent bg-transparent text-fluent-fg-2 hover:bg-fluent-subtle-hover/80 hover:text-fluent-fg-1 active:bg-fluent-subtle-pressed active:text-fluent-fg-1',
        tonal:
          'border border-fluent-brand-stroke-2 border-b-fluent-brand-stroke-1/40 bg-fluent-brand-bg-2/88 text-fluent-brand-fg-2 shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight)] hover:border-fluent-brand-stroke-1 hover:bg-fluent-brand-bg-2-hover active:bg-fluent-brand-bg-2',
        elevated:
          'border border-fluent-stroke-2 border-b-fluent-stroke-1 bg-fluent-bg-1/92 text-fluent-brand-fg-1 shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight),var(--fluent-shadow-4)] hover:border-fluent-stroke-1 hover:bg-fluent-bg-1-hover hover:shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight),var(--fluent-shadow-8)] active:bg-fluent-bg-1-pressed active:shadow-fluent-2',
        acrylic:
          'fluent-acrylic-thin fluent-reveal border-b-fluent-stroke-1-pressed text-fluent-fg-1 hover:border-fluent-stroke-1-hover active:shadow-none',
        glass:
          'fluent-acrylic-accent fluent-reveal border-b-fluent-brand-stroke-1/45 text-fluent-brand-fg-2 hover:border-fluent-brand-stroke-1 active:shadow-none',
        ghost:
          'border border-transparent bg-transparent text-fluent-fg-2 hover:bg-fluent-subtle-hover/80 hover:text-fluent-brand-fg-1 active:bg-fluent-subtle-pressed',
        destructive:
          'border border-white/15 border-b-black/25 bg-fluent-danger-accent text-fluent-fg-inverted shadow-[inset_0_1px_0_rgb(255_255_255/0.2),var(--fluent-shadow-2)] hover:brightness-95 active:brightness-90 active:shadow-none',
        link: 'border border-transparent bg-transparent text-fluent-brand-fg-1 font-medium underline-offset-4 hover:text-fluent-brand-fg-2 hover:underline rounded-fluent-sm px-1 h-auto',
      },
      size: {
        sm: 'h-8 px-3 text-xs gap-1.5 rounded-fluent-md [&_svg]:size-3.5',
        default: 'h-9 px-4 text-sm gap-2 rounded-fluent-md [&_svg]:size-4',
        lg: 'h-11 px-5 text-[15px] gap-2 rounded-fluent-lg [&_svg]:size-4',
        icon: 'size-9 p-0 rounded-fluent-md [&_svg]:size-4',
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
