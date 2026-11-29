import type { Transition, Variants } from 'motion/react';

export type M3MotionScheme = 'expressive' | 'standard';

export type M3SpringToken =
  | 'fastSpatial'
  | 'defaultSpatial'
  | 'slowSpatial'
  | 'fastEffects'
  | 'defaultEffects'
  | 'slowEffects';

export interface M3SpringPhysics {
  type: 'spring';
  stiffness: number;
  damping: number;
  mass: number;
  /** Material 3 official damping ratio (zeta) for reference / playground displays */
  dampingRatio: number;
}

/**
 * Computes Motion spring damping `c = 2 * zeta * sqrt(k * m)` for `mass = 1`
 * from official Material 3 Expressive (2025/2026) dampingRatio & stiffness specs.
 */
function createSpring(stiffness: number, dampingRatio: number, mass = 1): M3SpringPhysics {
  const damping = Number((2 * dampingRatio * Math.sqrt(stiffness * mass)).toFixed(1));
  return {
    type: 'spring',
    stiffness,
    damping,
    mass,
    dampingRatio,
  };
}

/**
 * Official Material 3 Expressive & Standard spring physics specifications.
 *
 * - Spatial springs animate position, size, scale, shape, and orientation.
 *   Expressive spatial springs intentionally carry lively bounce (zeta 0.6–0.8).
 * - Effects springs animate color, opacity, elevation tint, and non-spatial states.
 *   Effects springs are critically damped (zeta 1.0) so they never overshoot.
 */
export const M3_SPRINGS: Record<M3MotionScheme, Record<M3SpringToken, M3SpringPhysics>> = {
  expressive: {
    fastSpatial: createSpring(800, 0.6),
    defaultSpatial: createSpring(380, 0.8),
    slowSpatial: createSpring(200, 0.8),
    fastEffects: createSpring(3800, 1.0),
    defaultEffects: createSpring(1600, 1.0),
    slowEffects: createSpring(800, 1.0),
  },
  standard: {
    fastSpatial: createSpring(1400, 0.9),
    defaultSpatial: createSpring(700, 0.9),
    slowSpatial: createSpring(300, 0.9),
    fastEffects: createSpring(3800, 1.0),
    defaultEffects: createSpring(1600, 1.0),
    slowEffects: createSpring(800, 1.0),
  },
};

/**
 * Returns a `motion/react`-compatible spring Transition for the given M3 token & scheme.
 */
export function getM3Spring(
  token: M3SpringToken,
  scheme: M3MotionScheme = 'expressive',
): Transition {
  const { type, stiffness, damping, mass } = M3_SPRINGS[scheme][token];
  return { type, stiffness, damping, mass };
}

/**
 * Reusable Material 3 Expressive motion variants for React islands.
 */
export const M3_VARIANTS = {
  fadeIn: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: getM3Spring('defaultEffects', 'expressive'),
    },
    exit: {
      opacity: 0,
      transition: getM3Spring('fastEffects', 'expressive'),
    },
  },
  fadeUp: {
    hidden: { opacity: 0, y: 20, scale: 0.98 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: getM3Spring('defaultSpatial', 'expressive'),
    },
    exit: {
      opacity: 0,
      y: 12,
      scale: 0.98,
      transition: getM3Spring('fastEffects', 'expressive'),
    },
  },
  scaleIn: {
    hidden: { opacity: 0, scale: 0.92 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: getM3Spring('fastSpatial', 'expressive'),
    },
    exit: {
      opacity: 0,
      scale: 0.94,
      transition: getM3Spring('fastEffects', 'expressive'),
    },
  },
  slideInRight: {
    hidden: { opacity: 0, x: 24 },
    visible: {
      opacity: 1,
      x: 0,
      transition: getM3Spring('defaultSpatial', 'expressive'),
    },
    exit: {
      opacity: 0,
      x: 16,
      transition: getM3Spring('fastEffects', 'expressive'),
    },
  },
  staggerContainer: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.055,
        delayChildren: 0.04,
      },
    },
  },
  staggerItem: {
    hidden: { opacity: 0, y: 18, scale: 0.985 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: getM3Spring('defaultSpatial', 'expressive'),
    },
  },
  cardInteractive: {
    rest: { y: 0, scale: 1 },
    hover: {
      y: -3,
      scale: 1.006,
      transition: getM3Spring('fastSpatial', 'expressive'),
    },
    tap: {
      y: 0,
      scale: 0.985,
      transition: getM3Spring('fastSpatial', 'expressive'),
    },
  },
  pillInteractive: {
    rest: { scale: 1 },
    hover: {
      scale: 1.04,
      transition: getM3Spring('fastSpatial', 'expressive'),
    },
    tap: {
      scale: 0.94,
      transition: getM3Spring('fastSpatial', 'expressive'),
    },
  },
} satisfies Record<string, Variants>;
