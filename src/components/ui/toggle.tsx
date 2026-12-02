import * as React from 'react';
import * as TogglePrimitive from '@radix-ui/react-toggle';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const toggleVariants = cva(
  [
    'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap select-none cursor-pointer',
    'transition-[background-color,color,border-color] duration-150',
    'lab-focus-ring',
    'disabled:pointer-events-none disabled:opacity-45',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'border border-transparent bg-transparent text-lab-ink-2 hover:bg-lab-surface hover:text-lab-ink data-[state=on]:bg-lab-accent-soft data-[state=on]:text-lab-accent-ink',
        outline:
          'border border-lab-rule bg-lab-canvas text-lab-ink-2 hover:border-lab-ink-3 hover:bg-lab-surface hover:text-lab-ink data-[state=on]:border-lab-accent-border data-[state=on]:bg-lab-accent-soft data-[state=on]:text-lab-accent-ink',
        segmented:
          'rounded-md border border-transparent text-lab-ink-3 hover:text-lab-ink data-[state=on]:bg-lab-ink data-[state=on]:text-lab-canvas',
        editorial:
          'rounded-none border-b-2 border-transparent px-1 py-1 text-[0.8125rem] text-lab-ink-3 hover:text-lab-ink data-[state=on]:border-lab-accent data-[state=on]:font-medium data-[state=on]:text-lab-ink forced-colors:data-[state=on]:border-[Highlight]',
      },
      size: {
        xs: 'min-h-[max(1.75rem,var(--target-size))] px-2 py-1 text-xs [&_svg]:size-3.5',
        sm: 'min-h-[max(2rem,var(--target-size))] px-2.5 py-1 text-xs [&_svg]:size-3.5',
        default: 'min-h-[max(2.25rem,var(--target-size))] px-3 py-1.5 text-xs [&_svg]:size-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ToggleProps
  extends React.ComponentProps<typeof TogglePrimitive.Root>, VariantProps<typeof toggleVariants> {}

function Toggle({ className, variant, size, ref, ...props }: ToggleProps) {
  return (
    <TogglePrimitive.Root
      ref={ref}
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
