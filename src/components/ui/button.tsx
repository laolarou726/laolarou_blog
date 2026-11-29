import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center whitespace-nowrap font-medium',
    'rounded-full select-none cursor-pointer',
    'transition-[background-color,color,border-color,box-shadow,transform,border-radius] duration-200 ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
    'disabled:pointer-events-none disabled:opacity-45',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'bg-primary text-on-primary shadow-m3-1 hover:shadow-m3-2 hover:brightness-105 active:scale-[0.97] active:rounded-m3-lg',
        tonal:
          'bg-secondary-container text-on-secondary-container hover:bg-secondary-container/85 hover:shadow-m3-1 active:scale-[0.97] active:rounded-m3-lg',
        elevated:
          'bg-surface-container-low text-primary border border-outline-variant/50 shadow-m3-1 hover:bg-surface-container hover:shadow-m3-2 active:scale-[0.97] active:rounded-m3-lg',
        outline:
          'border border-outline bg-transparent text-primary hover:bg-primary/8 hover:border-primary active:scale-[0.97] active:rounded-m3-lg',
        ghost:
          'bg-transparent text-on-surface hover:bg-surface-container-high/85 active:scale-[0.97]',
        destructive:
          'bg-error text-on-error shadow-m3-1 hover:shadow-m3-2 hover:brightness-105 active:scale-[0.97] active:rounded-m3-lg',
        link: 'text-primary underline-offset-4 hover:underline rounded-m3-sm px-1 h-auto',
      },
      size: {
        sm: 'h-8 px-3.5 text-xs gap-1.5 [&_svg]:size-3.5',
        default: 'h-10 px-5 text-sm gap-2 [&_svg]:size-4',
        lg: 'h-12 px-7 text-base gap-2.5 [&_svg]:size-5',
        icon: 'size-10 p-0 [&_svg]:size-4',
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
  if (asChild) {
    return (
      <Slot
        ref={ref}
        data-slot="button"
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
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
