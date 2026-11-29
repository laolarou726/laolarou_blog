import * as React from 'react';
import { motion, type HTMLMotionProps, type Variants } from 'motion/react';
import { useM3ReducedMotion } from '@/components/theme/theme-state';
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
  amount = 'some',
  scheme = 'expressive',
  ...props
}: ExpressiveRevealProps) {
  const reduced = useM3ReducedMotion();

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: yOffset, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once, amount }}
      transition={reduced ? { duration: 0 } : { ...getM3Spring('defaultSpatial', scheme), delay }}
      className={cn(className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface ExpressiveStaggerProps extends Omit<
  HTMLMotionProps<'div'>,
  'initial' | 'whileInView' | 'viewport' | 'variants'
> {
  children: React.ReactNode;
  staggerDelay?: number;
  delayChildren?: number;
  once?: boolean;
  amount?: number | 'some' | 'all';
}

export function ExpressiveStagger({
  children,
  className,
  staggerDelay = 0.055,
  delayChildren = 0.03,
  once = true,
  amount = 'some',
  ...props
}: ExpressiveStaggerProps) {
  const reduced = useM3ReducedMotion();

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: reduced
        ? { duration: 0 }
        : {
            staggerChildren: staggerDelay,
            delayChildren,
          },
    },
  };

  return (
    <motion.div
      initial={reduced ? false : 'hidden'}
      whileInView="visible"
      viewport={{ once, amount }}
      variants={containerVariants}
      className={cn(className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface ExpressiveStaggerItemProps extends Omit<HTMLMotionProps<'div'>, 'variants'> {
  children: React.ReactNode;
  yOffset?: number;
  scheme?: M3MotionScheme;
}

export function ExpressiveStaggerItem({
  children,
  className,
  yOffset = 20,
  scheme = 'expressive',
  ...props
}: ExpressiveStaggerItemProps) {
  const reduced = useM3ReducedMotion();

  const itemVariants: Variants = {
    hidden: reduced ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: yOffset, scale: 0.985 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: reduced ? { duration: 0 } : getM3Spring('defaultSpatial', scheme),
    },
  };

  return (
    <motion.div variants={itemVariants} className={cn(className)} {...props}>
      {children}
    </motion.div>
  );
}
