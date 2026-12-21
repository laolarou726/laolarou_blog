import { type ReactNode, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

export const PAWSH_EASE = [0.16, 1, 0.3, 1] as const;

export const PAWSH_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.72,
} as const;

export interface PawshHeroEntranceProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

export function PawshHeroEntrance({ children, delay = 0, className }: PawshHeroEntranceProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { duration: 0.65, delay, ease: PAWSH_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface PawshHeroStageProps {
  children: ReactNode;
  className?: string;
}

export function PawshHeroStage({ children, className }: PawshHeroStageProps) {
  const reduced = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ['start end', 'end start'],
  });

  const parallaxY = useTransform(scrollYProgress, [0, 0.5, 1], [16, 0, -28]);
  const parallaxScale = useTransform(scrollYProgress, [0, 0.45, 1], [0.985, 1, 0.968]);

  return (
    <div ref={wrapperRef} className={className}>
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 34, scale: 0.965 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.85, delay: 0.22, ease: PAWSH_EASE }}
        style={reduced ? undefined : { y: parallaxY, scale: parallaxScale }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export interface PawshSpotlightCardProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

function handleSpotlightPointerMove(event: React.PointerEvent<HTMLDivElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 100;
  const y = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 100;
  event.currentTarget.style.setProperty('--pw-mx', `${x.toFixed(1)}%`);
  event.currentTarget.style.setProperty('--pw-my', `${y.toFixed(1)}%`);
}

export function PawshSpotlightCard({
  children,
  className = '',
  delay = 0,
}: PawshSpotlightCardProps) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={reduced ? { duration: 0 } : { duration: 0.62, delay, ease: PAWSH_EASE }}
      onPointerMove={handleSpotlightPointerMove}
      className={`pw-card-interactive ${className}`}
    >
      {children}
    </motion.div>
  );
}
