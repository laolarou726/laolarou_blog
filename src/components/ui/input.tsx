import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const inputVariants = cva(
  [
    'flex h-11 w-full rounded-m3-lg px-4 py-2 text-sm text-on-surface',
    'placeholder:text-on-surface-variant/75',
    'transition-[background-color,border-color,box-shadow] duration-150',
    'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-on-surface',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ].join(' '),
  {
    variants: {
      variant: {
        filled:
          'border border-outline-variant/65 bg-surface-container-high hover:border-outline focus-visible:border-primary focus-visible:bg-surface-container-lowest',
        outlined:
          'border border-outline bg-surface hover:border-on-surface focus-visible:border-primary',
      },
    },
    defaultVariants: {
      variant: 'filled',
    },
  },
);

export interface InputProps
  extends React.ComponentProps<'input'>, VariantProps<typeof inputVariants> {}

function Input({ className, variant, type = 'text', ref, ...props }: InputProps) {
  return (
    <input
      ref={ref}
      type={type}
      data-slot="input"
      className={cn(inputVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Input, inputVariants };
