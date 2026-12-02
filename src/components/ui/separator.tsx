import * as React from 'react';
import * as SeparatorPrimitive from '@radix-ui/react-separator';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const separatorVariants = cva('shrink-0', {
  variants: {
    variant: {
      default: 'bg-lab-rule',
      subtle: 'bg-lab-rule-subtle',
      editorial:
        'relative bg-lab-rule before:pointer-events-none before:absolute before:top-0 before:left-0 before:h-[2px] before:w-11 before:bg-lab-accent forced-colors:before:bg-[CanvasText]',
      dark: 'bg-white/10',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface SeparatorProps
  extends
    React.ComponentProps<typeof SeparatorPrimitive.Root>,
    VariantProps<typeof separatorVariants> {}

function Separator({
  className,
  orientation = 'horizontal',
  decorative = true,
  variant,
  ref,
  ...props
}: SeparatorProps) {
  return (
    <SeparatorPrimitive.Root
      ref={ref}
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(
        separatorVariants({ variant }),
        orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
        className,
      )}
      {...props}
    />
  );
}

export { Separator, separatorVariants };
