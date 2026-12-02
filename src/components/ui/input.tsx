import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const inputVariants = cva(
  [
    'relative flex w-full items-center rounded-lg',
    'transition-[background-color,border-color] duration-150',
    'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
  ].join(' '),
  {
    variants: {
      variant: {
        outlined:
          'border border-lab-rule-control bg-lab-canvas hover:border-lab-ink-3 focus-within:border-lab-ink',
        filled:
          'border border-lab-rule bg-lab-surface hover:border-lab-ink-3 focus-within:border-lab-ink focus-within:bg-lab-canvas',
        ghost: 'border border-transparent bg-transparent rounded-none',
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
  startIcon?: React.ReactNode;
  endAction?: React.ReactNode;
}

function Input({
  className,
  wrapperClassName,
  variant,
  type = 'text',
  startIcon,
  endAction,
  ref,
  ...props
}: InputProps) {
  return (
    <div data-slot="input-wrapper" className={cn(inputVariants({ variant }), wrapperClassName)}>
      {startIcon ? (
        <span className="pointer-events-none flex shrink-0 items-center pl-3 text-lab-ink-3">
          {startIcon}
        </span>
      ) : null}
      <input
        ref={ref}
        type={type}
        data-slot="input"
        className={cn(
          'min-h-10 w-full rounded-lg bg-transparent py-2 text-sm text-lab-ink',
          startIcon ? 'pr-3 pl-2.5' : 'px-3',
          endAction ? 'pr-2' : undefined,
          'placeholder:text-lab-ink-4',
          'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-lab-ink',
          'focus:outline-none focus-visible:shadow-none focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      />
      {endAction ? <span className="flex shrink-0 items-center pr-1.5">{endAction}</span> : null}
    </div>
  );
}

export { Input, inputVariants };
