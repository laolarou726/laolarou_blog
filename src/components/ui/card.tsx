import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const cardVariants = cva(
  'rounded-fluent-xl text-fluent-fg-1 transition-[background-color,border-color,box-shadow] duration-150 ease-fluent-easy-ease',
  {
    variants: {
      variant: {
        filled:
          'border border-fluent-stroke-2 bg-fluent-bg-1/88 backdrop-blur-md shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight),var(--fluent-shadow-2)]',
        elevated:
          'border border-fluent-stroke-2 bg-fluent-bg-1/92 backdrop-blur-md shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight),var(--fluent-shadow-4)]',
        outlined: 'border border-fluent-stroke-1 bg-fluent-bg-1/72 backdrop-blur-sm shadow-none',
        tonal:
          'border border-fluent-brand-stroke-2 bg-fluent-brand-bg-2/60 backdrop-blur-md shadow-[inset_0_1px_0_var(--fluent-acrylic-highlight),var(--fluent-shadow-2)]',
        acrylic: 'fluent-acrylic-card',
        glass: 'fluent-acrylic',
        mica: 'fluent-mica-card',
        accent: 'fluent-acrylic-accent',
      },
    },
    defaultVariants: {
      variant: 'filled',
    },
  },
);

export interface CardProps extends React.ComponentProps<'div'>, VariantProps<typeof cardVariants> {
  reveal?: boolean;
}

function Card({ className, variant, reveal = false, ref, ...props }: CardProps) {
  return (
    <div
      ref={ref}
      data-slot="card"
      data-fluent-reveal={reveal ? '' : undefined}
      className={cn(cardVariants({ variant }), reveal && 'fluent-reveal', className)}
      {...props}
    />
  );
}

function CardHeader({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="card-header"
      className={cn('flex flex-col gap-1.5 p-5 sm:p-6', className)}
      {...props}
    />
  );
}

function CardTitle({ className, children, ref, ...props }: React.ComponentProps<'h3'>) {
  return (
    <h3
      ref={ref}
      data-slot="card-title"
      className={cn(
        'font-display text-lg font-semibold leading-snug tracking-tight text-fluent-fg-1',
        className,
      )}
      {...props}
    >
      {children}
    </h3>
  );
}

function CardDescription({ className, ref, ...props }: React.ComponentProps<'p'>) {
  return (
    <p
      ref={ref}
      data-slot="card-description"
      className={cn('text-sm leading-relaxed text-fluent-fg-3', className)}
      {...props}
    />
  );
}

function CardContent({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="card-content"
      className={cn('px-5 pb-5 sm:px-6 sm:pb-6', className)}
      {...props}
    />
  );
}

function CardFooter({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="card-footer"
      className={cn('flex items-center gap-3 px-5 pt-0 pb-5 sm:px-6 sm:pb-6', className)}
      {...props}
    />
  );
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, cardVariants };
