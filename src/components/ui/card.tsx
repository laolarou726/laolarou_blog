import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const cardVariants = cva(
  'rounded-m3-xl text-on-surface transition-[background-color,border-color,box-shadow] duration-200',
  {
    variants: {
      variant: {
        filled: 'bg-surface-container',
        elevated: 'bg-surface-container-low shadow-m3-2 border border-outline-variant/40',
        outlined: 'bg-surface border border-outline-variant',
        tonal: 'bg-primary-container/35 border border-primary/15',
      },
    },
    defaultVariants: {
      variant: 'filled',
    },
  },
);

export interface CardProps extends React.ComponentProps<'div'>, VariantProps<typeof cardVariants> {}

function Card({ className, variant, ref, ...props }: CardProps) {
  return (
    <div
      ref={ref}
      data-slot="card"
      className={cn(cardVariants({ variant }), className)}
      {...props}
    />
  );
}

function CardHeader({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="card-header"
      className={cn('flex flex-col gap-1.5 p-6', className)}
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
        'font-display text-lg font-semibold leading-snug tracking-tight text-on-surface',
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
      className={cn('text-sm leading-relaxed text-on-surface-variant', className)}
      {...props}
    />
  );
}

function CardContent({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div ref={ref} data-slot="card-content" className={cn('px-6 pb-6', className)} {...props} />
  );
}

function CardFooter({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="card-footer"
      className={cn('flex items-center gap-3 px-6 pb-6 pt-0', className)}
      {...props}
    />
  );
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, cardVariants };
