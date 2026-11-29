import * as React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { cn } from '@/lib/utils';
import { getM3Spring, type M3MotionScheme } from '@/theme/motion';

export interface ExpressiveRevealProps extends Omit<
  HTMLMotionProps<'div'>,
  'initial' | 'whileInView' | 'viewport' | 'transition'
> {
  children: React.ReactNode;
  delay?: number;
  yOffset?: number;
  once?: boolean;
  amount?: number | 'some' | 'all';
  scheme?: M3MotionScheme;
}

export function ExpressiveReveal({
  children,
  className,
  delay = 0,
  yOffset = 22,
  once = true,
  amount = 0.15,
  scheme = 'expressive',
  ...props
}: ExpressiveRevealProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once, amount }}
        transition={{ duration: 0.2, delay }}
        className={cn(className)}
        {...props}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once, amount }}
      transition={{ ...getM3Spring('defaultSpatial', scheme), delay }}
      className={cn(className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}
