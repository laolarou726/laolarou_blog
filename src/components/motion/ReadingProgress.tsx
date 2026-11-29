import { motion, useScroll, useSpring } from 'motion/react';
import { useFluentReducedMotion } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';

export interface ReadingProgressProps {
  className?: string;
}

export function ReadingProgress({ className }: ReadingProgressProps) {
  const { scrollYProgress } = useScroll();
  const reduced = useFluentReducedMotion();
  // Critically damped linear-feel smoothing without overshoot or bounce
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 480,
    damping: 48,
    mass: 0.35,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2.5px] lg:left-[88px]',
        className,
      )}
    >
      <motion.div
        style={{ scaleX: reduced ? scrollYProgress : smoothProgress }}
        className="h-full w-full origin-left bg-linear-to-r from-fluent-brand-bg via-fluent-compound-brand to-fluent-brand-fg-1"
      />
    </div>
  );
}
