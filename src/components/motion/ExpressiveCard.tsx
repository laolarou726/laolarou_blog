import * as React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import type { VariantProps } from 'class-variance-authority';
import { useFluentReducedMotion } from '@/components/theme/theme-state';
import { cardVariants } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { FLUENT_TRANSITIONS } from '@/theme/motion';

export interface ExpressiveCardProps
  extends Omit<HTMLMotionProps<'div'>, 'children'>, VariantProps<typeof cardVariants> {
  children?: React.ReactNode;
  interactive?: boolean;
  /** Enables Fluent Design 2 pointer-tracking Reveal hover lighting. Defaults to `interactive`. */
  reveal?: boolean;
  /** @deprecated Kept for call-site compatibility; Fluent 2 uses calm cubic-bezier lifts. */
  scheme?: 'expressive' | 'standard';
}

export function ExpressiveCard({
  children,
  className,
  variant = 'filled',
  interactive = true,
  reveal,
  scheme: _scheme,
  ...props
}: ExpressiveCardProps) {
  const reduced = useFluentReducedMotion();
  const canAnimate = interactive && !reduced;
  const enableReveal = reveal ?? interactive;

  return (
    <motion.div
      data-fluent-reveal={enableReveal ? '' : undefined}
      whileHover={canAnimate ? { y: -2.5 } : undefined}
      whileTap={canAnimate ? { y: 0 } : undefined}
      transition={reduced ? FLUENT_TRANSITIONS.reduced : FLUENT_TRANSITIONS.hover}
      className={cn(
        cardVariants({ variant }),
        enableReveal && 'fluent-reveal relative overflow-hidden',
        interactive &&
          'transition-[border-color,box-shadow,background-color] duration-200 ease-fluent-decelerate-max hover:border-fluent-stroke-1 hover:shadow-fluent-8 active:shadow-fluent-2',
        className,
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export type FluentCardProps = ExpressiveCardProps;
export { ExpressiveCard as FluentCard };
