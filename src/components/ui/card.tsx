import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const cardVariants = cva(
  'editorial-card rounded-2xl text-lab-ink transition-[background-color,border-color] duration-150',
  {
    variants: {
      variant: {
        default: 'border border-lab-rule bg-lab-canvas',
        surface: 'border border-lab-rule bg-lab-surface',
        accent:
          'border border-lab-accent-border/80 bg-lab-accent-soft [--card-hover-bg:var(--lab-accent-soft-hover)]',
        carbon:
          'border border-transparent bg-lab-band-dark text-lab-band-dark-ink dark:border-lab-rule',
        ghost: 'border border-transparent bg-transparent rounded-xl',
        filled: 'border border-lab-rule bg-lab-canvas',
        elevated: 'border border-lab-rule bg-lab-surface',
        outlined: 'border border-lab-rule bg-lab-canvas',
        tonal:
          'border border-lab-accent-border bg-lab-accent-soft [--card-hover-bg:var(--lab-accent-soft-hover)]',
        acrylic: 'border border-lab-rule bg-lab-canvas',
        glass: 'border border-lab-rule bg-lab-canvas',
        mica: 'border border-lab-rule bg-lab-surface',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

type CardElement = 'div' | 'article' | 'section' | 'aside';

export interface CardProps
  extends React.HTMLAttributes<HTMLElement>, VariantProps<typeof cardVariants> {
  as?: CardElement;
  interactive?: boolean;
  container?: boolean;
  reveal?: boolean;
  ref?: React.Ref<HTMLElement>;
}

function Card({
  as = 'div',
  className,
  variant,
  interactive = false,
  container = false,
  reveal = false,
  ref,
  children,
  ...props
}: CardProps) {
  return React.createElement(
    as,
    {
      ref,
      'data-slot': 'card',
      'data-fluent-reveal': reveal ? '' : undefined,
      className: cn(
        cardVariants({ variant }),
        interactive && 'editorial-card-interactive',
        container && '@container',
        reveal && 'fluent-reveal',
        className,
      ),
      ...props,
    },
    children,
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
        'font-serif text-lg leading-snug font-normal tracking-tight text-lab-ink',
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
      className={cn('text-sm leading-relaxed text-lab-ink-2', className)}
      {...props}
    />
  );
}

function CardAction({ className, ref, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      ref={ref}
      data-slot="card-action"
      className={cn('self-start justify-self-end', className)}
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

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
  cardVariants,
};
