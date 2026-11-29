import * as React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import type { VariantProps } from 'class-variance-authority';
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
  const prefersReducedMotion = useReducedMotion();
  const canAnimate = interactive && !prefersReducedMotion;
  const spring = getM3Spring('fastSpatial', scheme);

  return (
    <motion.div
      whileHover={
        canAnimate
          ? {
              y: -4,
              scale: 1.008,
              borderRadius: '32px',
            }
          : undefined
      }
      whileTap={
        canAnimate
          ? {
              y: 0,
              scale: 0.988,
              borderRadius: '22px',
            }
          : undefined
      }
      transition={spring}
      className={cn(cardVariants({ variant }), interactive && 'hover:shadow-m3-3', className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}
