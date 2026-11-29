import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { cn } from '@/lib/utils';

export interface ReadingProgressProps {
  className?: string;
}

export function ReadingProgress({ className }: ReadingProgressProps) {
  const { scrollYProgress } = useScroll();
  const prefersReducedMotion = useReducedMotion();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 320,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px]', className)}
    >
      <motion.div
        style={{ scaleX: prefersReducedMotion ? scrollYProgress : smoothProgress }}
        className="h-full w-full origin-left rounded-r-full bg-gradient-to-r from-primary via-primary to-tertiary shadow-[0_0_10px_color-mix(in_srgb,var(--md-sys-color-primary)_45%,transparent)]"
      />
    </div>
  );
}
