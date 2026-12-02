import type { Transition, Variants } from 'motion/react';

export type FluentBezierTuple = [number, number, number, number];

export type FluentCurveToken =
  | 'accelerateMax'
  | 'accelerateMid'
  | 'accelerateMin'
  | 'decelerateMax'
  | 'decelerateMid'
  | 'decelerateMin'
  | 'easyEaseMax'
  | 'easyEase'
  | 'linear';

export type FluentDurationToken =
  | 'ultraFast'
  | 'faster'
  | 'fast'
  | 'normal'
  | 'gentle'
  | 'slow'
  | 'slower'
  | 'ultraSlow';

export type MaiCurveToken = 'easeOut' | 'easeOutQuint' | 'easeOutCubic';

export interface FluentCurveSpec {
  id: FluentCurveToken;
  label: string;
  css: string;
  bezier: FluentBezierTuple;
  usage: string;
}

export interface FluentDurationSpec {
  id: FluentDurationToken;
  label: string;
  ms: number;
  seconds: number;
  usage: string;
}

/**
 * MAI Humanist Editorial signature cubic-bezier curves.
 */
export const MAI_CURVES: Record<MaiCurveToken, FluentBezierTuple> = {
  easeOut: [0.43, 0.195, 0.02, 1],
  easeOutQuint: [0.23, 1, 0.32, 1],
  easeOutCubic: [0.215, 0.61, 0.355, 1],
};

export const MAI_CURVE_CSS: Record<MaiCurveToken, string> = {
  easeOut: 'cubic-bezier(0.43, 0.195, 0.02, 1)',
  easeOutQuint: 'cubic-bezier(0.23, 1, 0.32, 1)',
  easeOutCubic: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
};

export const MAI_TRANSITIONS = {
  pill: { duration: 0.2, ease: MAI_CURVES.easeOutCubic } satisfies Transition,
  pillArrow: { duration: 0.28, ease: MAI_CURVES.easeOutCubic } satisfies Transition,
  coverZoom: { duration: 0.4, ease: MAI_CURVES.easeOutCubic } satisfies Transition,
  reveal: { duration: 0.35, ease: MAI_CURVES.easeOutQuint } satisfies Transition,
  surface: { duration: 0.22, ease: MAI_CURVES.easeOut } satisfies Transition,
} as const satisfies Record<string, Transition>;

/**
 * Official Microsoft Fluent Design 2 (`@fluentui/tokens`) easing curves
 * as cubic-bezier 4-tuples for `motion/react`.
 */
export const FLUENT_CURVES: Record<FluentCurveToken, FluentBezierTuple> = {
  accelerateMax: [0.9, 0.1, 1, 0.2],
  accelerateMid: [1, 0, 1, 1],
  accelerateMin: [0.8, 0, 0.78, 1],
  decelerateMax: [0.1, 0.9, 0.2, 1],
  decelerateMid: [0, 0, 0, 1],
  decelerateMin: [0.33, 0, 0.1, 1],
  easyEaseMax: [0.8, 0, 0.2, 1],
  easyEase: [0.33, 0, 0.67, 1],
  linear: [0, 0, 1, 1],
};

export const FLUENT_CURVE_SPECS: Record<FluentCurveToken, FluentCurveSpec> = {
  decelerateMax: {
    id: 'decelerateMax',
    label: 'Decelerate Max',
    css: 'cubic-bezier(0.1, 0.9, 0.2, 1)',
    bezier: FLUENT_CURVES.decelerateMax,
    usage: 'Entrances, page reveals, dialogs, popovers, and tooltips',
  },
  decelerateMid: {
    id: 'decelerateMid',
    label: 'Decelerate Mid',
    css: 'cubic-bezier(0, 0, 0, 1)',
    bezier: FLUENT_CURVES.decelerateMid,
    usage: 'Fast-out, calm-settle drawer and panel slides',
  },
  decelerateMin: {
    id: 'decelerateMin',
    label: 'Decelerate Min',
    css: 'cubic-bezier(0.33, 0, 0.1, 1)',
    bezier: FLUENT_CURVES.decelerateMin,
    usage: 'Subtle deceleration for compact secondary elements',
  },
  easyEaseMax: {
    id: 'easyEaseMax',
    label: 'Easy Ease Max',
    css: 'cubic-bezier(0.8, 0, 0.2, 1)',
    bezier: FLUENT_CURVES.easyEaseMax,
    usage: 'Pivot underline bars, nav rail indicator glides, and toggle switches',
  },
  easyEase: {
    id: 'easyEase',
    label: 'Easy Ease',
    css: 'cubic-bezier(0.33, 0, 0.67, 1)',
    bezier: FLUENT_CURVES.easyEase,
    usage: 'Hover strokes, color shifts, and subtle micro-interactions',
  },
  accelerateMax: {
    id: 'accelerateMax',
    label: 'Accelerate Max',
    css: 'cubic-bezier(0.9, 0.1, 1, 0.2)',
    bezier: FLUENT_CURVES.accelerateMax,
    usage: 'Modal, popover, and dialog exits leaving the canvas',
  },
  accelerateMid: {
    id: 'accelerateMid',
    label: 'Accelerate Mid',
    css: 'cubic-bezier(1, 0, 1, 1)',
    bezier: FLUENT_CURVES.accelerateMid,
    usage: 'Quick dismissals, view-transition page exits, and fades out',
  },
  accelerateMin: {
    id: 'accelerateMin',
    label: 'Accelerate Min',
    css: 'cubic-bezier(0.8, 0, 0.78, 1)',
    bezier: FLUENT_CURVES.accelerateMin,
    usage: 'Gentle exits for lightweight inline notifications',
  },
  linear: {
    id: 'linear',
    label: 'Linear',
    css: 'cubic-bezier(0, 0, 1, 1)',
    bezier: FLUENT_CURVES.linear,
    usage: 'Reading progress tracks, scrubbers, and continuous indicators',
  },
};

/**
 * Official Fluent Design 2 duration scale in milliseconds (`@fluentui/tokens`).
 */
export const FLUENT_DURATIONS_MS: Record<FluentDurationToken, number> = {
  ultraFast: 50,
  faster: 100,
  fast: 150,
  normal: 200,
  gentle: 250,
  slow: 300,
  slower: 400,
  ultraSlow: 500,
};

/**
 * Fluent Design 2 duration scale in seconds for `motion/react`.
 */
export const FLUENT_DURATIONS: Record<FluentDurationToken, number> = {
  ultraFast: 0.05,
  faster: 0.1,
  fast: 0.15,
  normal: 0.2,
  gentle: 0.25,
  slow: 0.3,
  slower: 0.4,
  ultraSlow: 0.5,
};

export const FLUENT_DURATION_SPECS: Record<FluentDurationToken, FluentDurationSpec> = {
  ultraFast: {
    id: 'ultraFast',
    label: 'Ultra Fast',
    ms: 50,
    seconds: 0.05,
    usage: 'Immediate press feedback and micro-opacity changes',
  },
  faster: {
    id: 'faster',
    label: 'Faster',
    ms: 100,
    seconds: 0.1,
    usage: 'Quick hover fills, icon swaps, and fast dismissals',
  },
  fast: {
    id: 'fast',
    label: 'Fast',
    ms: 150,
    seconds: 0.15,
    usage: 'Popovers, focus underlines, buttons, and menu exits',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    ms: 200,
    seconds: 0.2,
    usage: 'Default UI entrances, indicator slides, and card lifts',
  },
  gentle: {
    id: 'gentle',
    label: 'Gentle',
    ms: 250,
    seconds: 0.25,
    usage: 'Dialogs, search modal entrances, and section reveals',
  },
  slow: {
    id: 'slow',
    label: 'Slow',
    ms: 300,
    seconds: 0.3,
    usage: 'Larger panel transitions and featured showcase reveals',
  },
  slower: {
    id: 'slower',
    label: 'Slower',
    ms: 400,
    seconds: 0.4,
    usage: 'Deliberate ambient transitions and progress settlements',
  },
  ultraSlow: {
    id: 'ultraSlow',
    label: 'Ultra Slow',
    ms: 500,
    seconds: 0.5,
    usage: 'Large narrative transitions when extra calm pacing is desired',
  },
};

/**
 * Builds a `motion/react`-compatible Fluent Design 2 transition using official
 * Fluent 2 duration and cubic-bezier tokens.
 */
export function getFluentTransition(
  duration: FluentDurationToken = 'normal',
  curve: FluentCurveToken = 'decelerateMax',
  overrides?: Partial<Transition>,
): Transition {
  return {
    duration: FLUENT_DURATIONS[duration],
    ease: FLUENT_CURVES[curve],
    ...overrides,
  };
}

/**
 * Curated semantic transitions for common component interactions.
 */
export const FLUENT_TRANSITIONS = {
  enter: getFluentTransition('normal', 'decelerateMax'),
  enterGentle: getFluentTransition('gentle', 'decelerateMax'),
  exit: getFluentTransition('fast', 'accelerateMax'),
  exitFast: getFluentTransition('faster', 'accelerateMid'),
  hover: getFluentTransition('fast', 'easyEase'),
  indicator: getFluentTransition('normal', 'easyEaseMax'),
  popover: getFluentTransition('fast', 'decelerateMax'),
  dialog: getFluentTransition('gentle', 'decelerateMax'),
  micro: getFluentTransition('faster', 'easyEase'),
  reduced: { duration: 0 } satisfies Transition,
} as const satisfies Record<string, Transition>;

/**
 * Reusable calm motion variants for React islands.
 */
export const FLUENT_VARIANTS = {
  fadeIn: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: FLUENT_TRANSITIONS.enter,
    },
    exit: {
      opacity: 0,
      transition: FLUENT_TRANSITIONS.exitFast,
    },
  },
  fadeUp: {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: FLUENT_TRANSITIONS.enterGentle,
    },
    exit: {
      opacity: 0,
      y: 6,
      transition: FLUENT_TRANSITIONS.exit,
    },
  },
  scaleIn: {
    hidden: { opacity: 0, scale: 0.97 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: FLUENT_TRANSITIONS.popover,
    },
    exit: {
      opacity: 0,
      scale: 0.98,
      transition: FLUENT_TRANSITIONS.exit,
    },
  },
  popoverSurface: {
    hidden: { opacity: 0, y: 6, scale: 0.98 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: FLUENT_TRANSITIONS.popover,
    },
    exit: {
      opacity: 0,
      y: 4,
      scale: 0.98,
      transition: FLUENT_TRANSITIONS.exitFast,
    },
  },
  slideInRight: {
    hidden: { opacity: 0, x: 16 },
    visible: {
      opacity: 1,
      x: 0,
      transition: getFluentTransition('normal', 'decelerateMid'),
    },
    exit: {
      opacity: 0,
      x: 10,
      transition: FLUENT_TRANSITIONS.exit,
    },
  },
  staggerContainer: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.035,
        delayChildren: 0.02,
      },
    },
  },
  staggerItem: {
    hidden: { opacity: 0, y: 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: FLUENT_TRANSITIONS.enter,
    },
  },
  cardInteractive: {
    rest: { y: 0 },
    hover: {
      y: -2,
      transition: FLUENT_TRANSITIONS.hover,
    },
    tap: {
      y: 0,
      transition: FLUENT_TRANSITIONS.micro,
    },
  },
} satisfies Record<string, Variants>;
