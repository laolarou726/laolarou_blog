import * as React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import type { VariantProps } from 'class-variance-authority';
import { useM3ReducedMotion } from '@/components/theme/theme-state';
import { cardVariants } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { getM3Spring, type M3MotionScheme } from '@/theme/motion';

export interface ExpressiveCardProps
  extends Omit<HTMLMotionProps<'div'>, 'children'>, VariantProps<typeof cardVariants> {
  children?: React.ReactNode;
  interactive?: boolean;
  scheme?: M3MotionScheme;
}

export function ExpressiveCard({
  children,
  className,
  variant = 'elevated',
  interactive = true,
  scheme = 'expressive',
  ...props
}: ExpressiveCardProps) {
  const reduced = useM3ReducedMotion();
  const canAnimate = interactive && !reduced;
  const spring = getM3Spring('fastSpatial', scheme);

  return (
    <motion.div
      whileHover={
        canAnimate
          ? {
              y: -4,
              scale: 1.007,
              borderRadius: '22px',
            }
          : undefined
      }
      whileTap={
        canAnimate
          ? {
              y: 0,
              scale: 0.988,
              borderRadius: '18px',
            }
          : undefined
      }
      transition={spring}
      className={cn(
        cardVariants({ variant }),
        'rounded-[28px]',
        interactive && 'hover:shadow-m3-3',
        className,
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}
