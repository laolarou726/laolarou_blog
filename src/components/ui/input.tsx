import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const inputVariants = cva(
  [
    'fluent-input-bevel relative flex w-full items-center rounded-fluent-md',
    'transition-[background-color,border-color,box-shadow] duration-150 ease-fluent-easy-ease',
    'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
  ].join(' '),
  {
    variants: {
      variant: {
        outlined:
          'border border-fluent-stroke-1 border-b-fluent-stroke-accessible bg-fluent-bg-1/88 shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight)] hover:border-fluent-stroke-1-hover hover:border-b-fluent-stroke-accessible-hover hover:bg-fluent-bg-1/94 focus-within:border-fluent-stroke-1 focus-within:border-b-fluent-compound-brand focus-within:bg-fluent-bg-1/96 focus-within:shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight),var(--fluent-shadow-4)]',
        filled:
          'border border-fluent-stroke-2/70 border-b-fluent-stroke-accessible bg-fluent-bg-3/85 hover:bg-fluent-bg-2/90 hover:border-b-fluent-stroke-accessible-hover focus-within:border-fluent-stroke-2 focus-within:border-b-fluent-compound-brand focus-within:bg-fluent-bg-1/96 focus-within:shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight),var(--fluent-shadow-4)]',
        acrylic:
          'fluent-acrylic-thin border-b-fluent-stroke-accessible hover:border-fluent-stroke-1-hover hover:border-b-fluent-stroke-accessible-hover focus-within:border-fluent-brand-stroke-2 focus-within:border-b-fluent-compound-brand focus-within:shadow-fluent-4',
        glass:
          'fluent-acrylic-thin border-b-fluent-stroke-accessible hover:border-fluent-stroke-1-hover hover:border-b-fluent-stroke-accessible-hover focus-within:border-fluent-brand-stroke-2 focus-within:border-b-fluent-compound-brand focus-within:shadow-fluent-4',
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
