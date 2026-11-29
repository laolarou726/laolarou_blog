import * as React from 'react';
import { motion, type HTMLMotionProps, type Variants } from 'motion/react';
import { useFluentReducedMotion } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';
import {
  FLUENT_TRANSITIONS,
  getFluentTransition,
  type FluentCurveToken,
  type FluentDurationToken,
} from '@/theme/motion';

export interface ExpressiveRevealProps extends Omit<
  HTMLMotionProps<'div'>,
  'initial' | 'whileInView' | 'viewport' | 'transition'
> {
  children: React.ReactNode;
  delay?: number;
  yOffset?: number;
  once?: boolean;
  amount?: number | 'some' | 'all';
  duration?: FluentDurationToken;
  curve?: FluentCurveToken;
  /** @deprecated Kept for call-site compatibility; Fluent 2 uses cubic-bezier curves. */
  scheme?: 'expressive' | 'standard';
}

export function ExpressiveReveal({
  children,
  className,
  delay = 0,
  yOffset = 12,
  once = true,
  amount = 'some',
  duration = 'gentle',
  curve = 'decelerateMax',
  scheme: _scheme,
  ...props
}: ExpressiveRevealProps) {
  const reduced = useFluentReducedMotion();

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: yOffset }}
      animate={reduced ? { opacity: 1, y: 0 } : undefined}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={
        reduced ? FLUENT_TRANSITIONS.reduced : getFluentTransition(duration, curve, { delay })
      }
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
  staggerDelay = 0.04,
  delayChildren = 0.02,
  once = true,
  amount = 'some',
  ...props
}: ExpressiveStaggerProps) {
  const reduced = useFluentReducedMotion();

  const containerVariants: Variants = React.useMemo(
    () => ({
      hidden: reduced ? { opacity: 1 } : { opacity: 0 },
      visible: {
        opacity: 1,
        transition: reduced
          ? FLUENT_TRANSITIONS.reduced
          : {
              staggerChildren: staggerDelay,
              delayChildren,
            },
      },
    }),
    [delayChildren, reduced, staggerDelay],
  );

  return (
    <motion.div
      initial={reduced ? false : 'hidden'}
      animate={reduced ? 'visible' : undefined}
      whileInView={reduced ? undefined : 'visible'}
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
  duration?: FluentDurationToken;
  curve?: FluentCurveToken;
  /** @deprecated Kept for call-site compatibility; Fluent 2 uses cubic-bezier curves. */
  scheme?: 'expressive' | 'standard';
}

export function ExpressiveStaggerItem({
  children,
  className,
  yOffset = 10,
  duration = 'normal',
  curve = 'decelerateMax',
  scheme: _scheme,
  ...props
}: ExpressiveStaggerItemProps) {
  const reduced = useFluentReducedMotion();

  const itemVariants: Variants = React.useMemo(
    () => ({
      hidden: reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: yOffset },
      visible: {
        opacity: 1,
        y: 0,
        transition: reduced ? FLUENT_TRANSITIONS.reduced : getFluentTransition(duration, curve),
      },
    }),
    [curve, duration, reduced, yOffset],
  );

  return (
    <motion.div variants={itemVariants} className={cn(className)} {...props}>
      {children}
    </motion.div>
  );
}

export type FluentRevealProps = ExpressiveRevealProps;
export type FluentStaggerProps = ExpressiveStaggerProps;
export type FluentStaggerItemProps = ExpressiveStaggerItemProps;

export {
  ExpressiveReveal as FluentReveal,
  ExpressiveStagger as FluentStagger,
  ExpressiveStaggerItem as FluentStaggerItem,
};
