import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const inputVariants = cva(
  [
    'relative flex w-full items-center rounded-[2px]',
    'transition-[background-color,border-color] duration-150',
    'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
  ].join(' '),
  {
    variants: {
      variant: {
        outlined:
          'border border-lab-rule bg-lab-canvas hover:border-lab-ink-3 focus-within:border-lab-ink',
        filled:
          'border border-lab-rule bg-lab-surface hover:border-lab-ink-3 focus-within:border-lab-ink focus-within:bg-lab-canvas',
        acrylic:
          'border border-lab-rule bg-lab-surface hover:border-lab-ink-3 focus-within:border-lab-ink',
        glass:
          'border border-lab-rule bg-lab-surface hover:border-lab-ink-3 focus-within:border-lab-ink',
      },
    },
    defaultVariants: {
      variant: 'outlined',
    },
  },
);

export interface InputProps
  extends React.ComponentProps<'input'>, VariantProps<typeof inputVariants> {
  wrapperClassName?: string;
}

function Input({ className, wrapperClassName, variant, type = 'text', ref, ...props }: InputProps) {
  return (
    <div data-slot="input-wrapper" className={cn(inputVariants({ variant }), wrapperClassName)}>
      <input
        ref={ref}
        type={type}
        data-slot="input"
        className={cn(
          'h-10 w-full rounded-fluent-md bg-transparent px-3 py-2 text-sm text-fluent-fg-1',
          'placeholder:text-fluent-fg-4',
          'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-fluent-fg-1',
          'focus:outline-none focus-visible:shadow-none focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      />
    </div>
  );
}

export { Input, inputVariants };
