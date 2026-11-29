import { motion, useScroll, useSpring } from 'motion/react';
import { useM3ReducedMotion } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';

export interface ReadingProgressProps {
  className?: string;
}

export function ReadingProgress({ className }: ReadingProgressProps) {
  const { scrollYProgress } = useScroll();
  const reduced = useM3ReducedMotion();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 320,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed top-0 right-0 left-0 z-50 h-[3px] lg:left-[88px]',
        className,
      )}
    >
      <motion.div
        style={{ scaleX: reduced ? scrollYProgress : smoothProgress }}
        className="h-full w-full origin-left rounded-r-full bg-linear-to-r from-primary via-primary to-tertiary shadow-[0_0_10px_color-mix(in_srgb,var(--md-sys-color-primary)_45%,transparent)]"
      />
    </div>
  );
}
