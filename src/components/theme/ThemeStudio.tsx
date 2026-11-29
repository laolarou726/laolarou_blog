import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Code2,
  Copy,
  FileCode2,
  Layers,
  Monitor,
  Moon,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Shapes,
  Sliders,
  Sparkles,
  Sun,
  Wand2,
} from 'lucide-react';
import {
  M3_SHAPE_LIST,
  M3ShapeGlyph,
  Scallop12,
  type M3ShapeId,
} from '@/components/motion/M3Shapes';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { getM3Spring, M3_SPRINGS, type M3MotionScheme, type M3SpringToken } from '@/theme/motion';
import { getPaletteById, M3_PALETTES, type ColorMode } from '@/theme/theme.config';
import { useM3ReducedMotion, useM3Theme } from './theme-state';

const STUDIO_MODE_OPTIONS: readonly {
  value: ColorMode;
  label: string;
  labelZh?: string;
  Icon: typeof Monitor;
}[] = [
  { value: 'system', label: 'System', labelZh: '跟随系统', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

interface ColorRoleSpec {
  label: string;
  cssVar: string;
  bgClass: string;
  textClass: string;
  borderClass?: string;
}

const SURFACE_ROLES: readonly ColorRoleSpec[] = [
  {
    label: 'Surface Lowest',
    cssVar: '--md-sys-color-surface-container-lowest',
    bgClass: 'bg-surface-container-lowest',
    textClass: 'text-on-surface',
    borderClass: 'border-outline-variant/65',
  },
  {
    label: 'Surface',
    cssVar: '--md-sys-color-surface',
    bgClass: 'bg-surface',
    textClass: 'text-on-surface',
    borderClass: 'border-outline-variant/65',
  },
  {
    label: 'Container Low',
    cssVar: '--md-sys-color-surface-container-low',
    bgClass: 'bg-surface-container-low',
    textClass: 'text-on-surface',
    borderClass: 'border-outline-variant/55',
  },
  {
    label: 'Container',
    cssVar: '--md-sys-color-surface-container',
    bgClass: 'bg-surface-container',
    textClass: 'text-on-surface',
    borderClass: 'border-outline-variant/55',
  },
  {
    label: 'Container High',
    cssVar: '--md-sys-color-surface-container-high',
    bgClass: 'bg-surface-container-high',
    textClass: 'text-on-surface',
    borderClass: 'border-outline-variant/55',
  },
  {
    label: 'Container Highest',
    cssVar: '--md-sys-color-surface-container-highest',
    bgClass: 'bg-surface-container-highest',
    textClass: 'text-on-surface',
    borderClass: 'border-outline-variant/55',
  },
  {
    label: 'Surface Variant',
    cssVar: '--md-sys-color-surface-variant',
    bgClass: 'bg-surface-variant',
    textClass: 'text-on-surface-variant',
    borderClass: 'border-outline-variant/55',
  },
  {
    label: 'Inverse Surface',
    cssVar: '--md-sys-color-inverse-surface',
    bgClass: 'bg-inverse-surface',
    textClass: 'text-inverse-on-surface',
    borderClass: 'border-transparent',
  },
];

const ACCENT_ROLES: readonly ColorRoleSpec[] = [
  {
    label: 'Primary',
    cssVar: '--md-sys-color-primary',
    bgClass: 'bg-primary',
    textClass: 'text-on-primary',
  },
  {
    label: 'Primary Container',
    cssVar: '--md-sys-color-primary-container',
    bgClass: 'bg-primary-container',
    textClass: 'text-on-primary-container',
  },
  {
    label: 'Secondary',
    cssVar: '--md-sys-color-secondary',
    bgClass: 'bg-secondary-role',
    textClass: 'text-on-secondary',
  },
  {
    label: 'Secondary Container',
    cssVar: '--md-sys-color-secondary-container',
    bgClass: 'bg-secondary-container',
    textClass: 'text-on-secondary-container',
  },
  {
    label: 'Tertiary',
    cssVar: '--md-sys-color-tertiary',
    bgClass: 'bg-tertiary',
    textClass: 'text-on-tertiary',
  },
  {
    label: 'Tertiary Container',
    cssVar: '--md-sys-color-tertiary-container',
    bgClass: 'bg-tertiary-container',
    textClass: 'text-on-tertiary-container',
  },
  {
    label: 'Error',
    cssVar: '--md-sys-color-error',
    bgClass: 'bg-error',
    textClass: 'text-on-error',
  },
  {
    label: 'Error Container',
    cssVar: '--md-sys-color-error-container',
    bgClass: 'bg-error-container',
    textClass: 'text-on-error-container',
  },
  {
    label: 'Outline',
    cssVar: '--md-sys-color-outline',
    bgClass: 'bg-outline',
    textClass: 'text-on-primary',
  },
  {
    label: 'Outline Variant',
    cssVar: '--md-sys-color-outline-variant',
    bgClass: 'bg-outline-variant',
    textClass: 'text-on-surface',
  },
];

const SHAPE_ACCENT_CLASSES: Record<M3ShapeId, { fg: string; badgeBg: string }> = {
  'scallop-12': {
    fg: 'text-primary',
    badgeBg: 'bg-primary-container/60 text-on-primary-container',
  },
  'cookie-7': {
    fg: 'text-tertiary',
    badgeBg: 'bg-tertiary-container/70 text-on-tertiary-container',
  },
  'cookie-4': {
    fg: 'text-secondary-role',
    badgeBg: 'bg-secondary-container/75 text-on-secondary-container',
  },
  'clover-4': {
    fg: 'text-primary',
    badgeBg: 'bg-primary-container/60 text-on-primary-container',
  },
  'soft-burst': {
    fg: 'text-tertiary',
    badgeBg: 'bg-tertiary-container/70 text-on-tertiary-container',
  },
  arch: {
    fg: 'text-secondary-role',
    badgeBg: 'bg-secondary-container/75 text-on-secondary-container',
  },
};

const PLAYGROUND_TOKENS: readonly {
  token: M3SpringToken;
  label: string;
  usage: string;
}[] = [
  {
    token: 'fastSpatial',
    label: 'Fast Spatial',
    usage: 'Pills, chips, switches, card hover & icon morphs',
  },
  {
    token: 'defaultSpatial',
    label: 'Default Spatial',
    usage: 'Dialogs, sheets, page section reveals & layout slides',
  },
  {
    token: 'slowSpatial',
    label: 'Slow Spatial',
    usage: 'Hero transitions, large surfaces & expressive focal shifts',
  },
  {
    token: 'defaultEffects',
    label: 'Default Effects',
    usage: 'Opacity fades, color shifts & critically damped non-spatial cues',
  },
];

const CUSTOMIZATION_FILES = [
  {
    path: 'src/theme/theme.config.ts',
    title: 'Site Identity & Palette Registry',
    titleZh: '站点配置与调色板注册',
    summary:
      'Set defaultPalette, defaultMode, nav links, author metadata, and add new M3 Expressive palettes.',
  },
  {
    path: 'src/theme/motion.ts',
    title: 'M3 Spring Physics Engine',
    titleZh: '弹性物理动效规范',
    summary:
      'Tune Expressive vs Standard spring stiffness, damping ratios (ζ), and reusable Motion variants.',
  },
  {
    path: 'src/styles/theme.css',
    title: 'M3 Token & shadcn/ui Mapping',
    titleZh: 'CSS 变量与语义映射',
    summary:
      'Customize Light/Dark tonal scales, surface hierarchy, radii, elevation shadows, and callout accents.',
  },
] as const;

export function ThemeStudio() {
  const {
    mode,
    isDark,
    palette,
    motionPaused,
    mounted,
    setColorMode,
    setPalette,
    toggleMotionPaused,
  } = useM3Theme();
  const prefersReducedMotion = useM3ReducedMotion();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [computedHex, setComputedHex] = useState<Record<string, string>>({});
  const [selectedToken, setSelectedToken] = useState<M3SpringToken>('fastSpatial');
  const [motionActive, setMotionActive] = useState(false);
  const [sampleInput, setSampleInput] = useState('Material 3 Expressive · 2026');
  const [shapeSpins, setShapeSpins] = useState<Record<M3ShapeId, number>>({
    'scallop-12': 0,
    'cookie-7': 0,
    'cookie-4': 0,
    'clover-4': 0,
    'soft-burst': 0,
    arch: 0,
  });

  const activePalette = getPaletteById(palette);
  const fastSpring = getM3Spring('fastSpatial');

  const readComputedColors = useCallback((_darkMode: boolean, _paletteId: string) => {
    if (typeof window === 'undefined') return;
    const styles = getComputedStyle(document.documentElement);
    const allVars = [...SURFACE_ROLES, ...ACCENT_ROLES].map((r) => r.cssVar);
    const next: Record<string, string> = {};
    for (const cssVar of allVars) {
      next[cssVar] = styles.getPropertyValue(cssVar).trim();
    }
    setComputedHex(next);
  }, []);

  useEffect(() => {
    if (!mounted) return undefined;
    const frame = window.requestAnimationFrame(() => {
      readComputedColors(isDark, palette);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [mounted, isDark, palette, readComputedColors]);

  const copyText = useCallback(async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1700);
    } catch {
      // Clipboard API may be unavailable in non-secure contexts
    }
  }, []);

  const handleBumpShape = (id: M3ShapeId) => {
    setShapeSpins((prev) => ({
      ...prev,
      [id]: (prev[id] ?? 0) + 1,
    }));
  };

  const expressivePhysics = M3_SPRINGS.expressive[selectedToken];
  const standardPhysics = M3_SPRINGS.standard[selectedToken];

  return (
    <TooltipProvider>
      <div className="space-y-12 pb-10">
        {/* ── Full-Width Hero Banner ──────────────────────────────────────── */}
        <section className="relative overflow-hidden rounded-[28px] border border-outline-variant/65 bg-surface-container-low p-7 shadow-m3-2 sm:p-10 lg:rounded-[36px] lg:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-primary-container/55 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-tertiary-container/45 blur-3xl"
          />
          <Scallop12
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -bottom-10 hidden size-60 text-primary-container/40 dark:text-primary-container/20 lg:block"
          />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default" className="px-3.5 py-1">
                  <Sparkles className="size-3.5" />
                  2026 Material 3 Expressive
                </Badge>
                <Badge variant="tertiary" className="px-3.5 py-1">
                  主题实验室 · Live Token Engine
                </Badge>
              </div>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.75rem)] leading-[1.08] font-extrabold tracking-tight text-on-surface">
                Theme Studio
              </h1>
              <p className="text-base leading-relaxed text-on-surface-variant sm:text-lg">
                Preview and switch all four Material 3 Expressive tonal palettes, inspect live
                surface container roles, play with organic Expressive shapes, test shadcn/ui
                primitives, and feel Expressive vs Standard spring physics in real time.
              </p>
            </div>

            {/* Live Mode, Motion & Active Palette Status */}
            <div className="flex flex-wrap items-center gap-3">
              <fieldset className="m-0 border-0 p-0">
                <legend className="sr-only">Color mode</legend>
                <div className="inline-flex items-center gap-1 rounded-full border border-outline-variant/70 bg-surface-container p-1 shadow-m3-1">
                  {STUDIO_MODE_OPTIONS.map(({ value, label, labelZh, Icon }) => {
                    const selected = mounted ? mode === value : value === 'system';
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setColorMode(value)}
                        aria-pressed={selected}
                        className={cn(
                          'relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                          selected
                            ? 'text-on-secondary-container'
                            : 'text-on-surface-variant hover:text-on-surface',
                        )}
                      >
                        {selected && (
                          <motion.span
                            layoutId="studio-color-mode-pill"
                            transition={prefersReducedMotion ? { duration: 0 } : fastSpring}
                            className="absolute inset-0 rounded-full bg-secondary-container shadow-m3-1"
                          />
                        )}
                        <Icon className="relative z-10 size-4 shrink-0" />
                        <span className="relative z-10">{label}</span>
                        {labelZh && (
                          <span className="relative z-10 hidden text-xs opacity-75 sm:inline">
                            {labelZh}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/60 bg-surface px-3.5 py-2 text-xs font-semibold text-on-surface-variant">
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2 rounded-full',
                    mode === 'system' ? 'bg-primary' : 'bg-tertiary',
                  )}
                />
                <span>
                  {!mounted || mode === 'system'
                    ? `Follow System · ${isDark ? 'Dark' : 'Light'}`
                    : mode === 'dark'
                      ? 'Dark Mode'
                      : 'Light Mode'}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleMotionPaused}
                aria-pressed={mounted ? motionPaused : undefined}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer',
                  mounted && motionPaused
                    ? 'border-tertiary/50 bg-tertiary-container text-on-tertiary-container'
                    : 'border-outline-variant/65 bg-surface text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
                )}
              >
                {mounted && motionPaused ? (
                  <>
                    <Play className="size-3.5" />
                    Motion Paused
                  </>
                ) : (
                  <>
                    <Pause className="size-3.5" />
                    Motion Active
                  </>
                )}
              </button>

              <div className="inline-flex items-center gap-2 rounded-full border border-outline-variant/60 bg-surface px-4 py-2 text-xs font-medium text-on-surface-variant">
                <span
                  className="size-3 rounded-full ring-2 ring-primary/30"
                  style={{ backgroundColor: activePalette.seedHex }}
                />
                <span>
                  {activePalette.name} ({activePalette.labelZh})
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 1. Live Palette Selector ────────────────────────────────────── */}
        <section aria-labelledby="studio-palettes-heading" className="space-y-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">
                <Palette className="size-4" />
                Dynamic Color Schemes
              </div>
              <h2
                id="studio-palettes-heading"
                className="mt-1 font-display text-2xl font-bold tracking-tight text-on-surface"
              >
                Live Palette Selector
              </h2>
            </div>
            <p className="text-sm text-on-surface-variant">
              Click any card to switch the entire blog instantaneously · 点击切换全站主题配色
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {M3_PALETTES.map((item) => {
              const isSelected = item.id === palette;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPalette(item.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    'group relative flex flex-col justify-between gap-5 rounded-[28px] border p-5 text-left transition-all duration-200 cursor-pointer',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
                    isSelected
                      ? 'border-primary bg-surface-container shadow-m3-2'
                      : 'border-outline-variant/75 bg-surface-container-low hover:border-outline hover:bg-surface-container hover:shadow-m3-1',
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="studio-active-palette-ring"
                      transition={prefersReducedMotion ? { duration: 0 } : fastSpring}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[28px] ring-2 ring-primary"
                    />
                  )}

                  <div className="relative flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg font-bold text-on-surface">
                          {item.name}
                        </span>
                        <span className="rounded-full bg-surface-container-highest px-2.5 py-0.5 text-xs font-medium text-on-surface-variant">
                          {item.labelZh}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-on-surface-variant">
                        {item.description}
                      </p>
                    </div>

                    <span
                      className={cn(
                        'inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors',
                        isSelected
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-outline-variant bg-surface text-transparent group-hover:border-outline',
                      )}
                    >
                      <Check className="size-4" />
                    </span>
                  </div>

                  {/* Live Scoped Mini Preview using `[data-palette]` CSS tokens */}
                  <div
                    data-palette={item.id}
                    className="relative flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-outline-variant/60 bg-surface p-3"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex h-7 items-center rounded-full bg-primary px-2.5 text-[11px] font-semibold text-on-primary">
                        Primary
                      </span>
                      <span className="inline-flex h-7 items-center rounded-full bg-secondary-container px-2.5 text-[11px] font-medium text-on-secondary-container">
                        Tonal
                      </span>
                      <span className="inline-flex h-7 items-center rounded-full bg-tertiary-container px-2.5 text-[11px] font-medium text-on-tertiary-container">
                        Accent
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {item.seedHex}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ── 2. Material 3 Expressive Shapes Gallery ─────────────────────── */}
        <section aria-labelledby="studio-shapes-heading" className="space-y-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">
                <Shapes className="size-4" />
                Organic Geometry Library
              </div>
              <h2
                id="studio-shapes-heading"
                className="mt-1 font-display text-2xl font-bold tracking-tight text-on-surface"
              >
                Material 3 Expressive Shapes Gallery
              </h2>
            </div>
            <p className="text-sm text-on-surface-variant">
              Hover or click any shape to trigger spring morph & rotation · 悬停或点击触发弹性形变
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {M3_SHAPE_LIST.map((shape) => {
              const spins = shapeSpins[shape.id] ?? 0;
              const tone = SHAPE_ACCENT_CLASSES[shape.id];
              const isArch = shape.id === 'arch';
              return (
                <motion.button
                  key={shape.id}
                  type="button"
                  onClick={() => handleBumpShape(shape.id)}
                  whileHover={prefersReducedMotion ? undefined : { y: -4, borderRadius: '22px' }}
                  whileTap={
                    prefersReducedMotion ? undefined : { scale: 0.97, borderRadius: '18px' }
                  }
                  transition={fastSpring}
                  className="group flex flex-col items-center justify-between gap-4 rounded-[28px] border border-outline-variant/65 bg-surface-container-low p-5 text-center shadow-m3-1 transition-colors hover:border-primary/40 hover:bg-surface-container hover:shadow-m3-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="flex h-28 w-full items-center justify-center rounded-2xl bg-surface/75 p-3">
                    <motion.div
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : isArch
                            ? {
                                scaleY: spins % 2 === 1 ? 1.12 : 1,
                                scaleX: spins % 2 === 1 ? 0.92 : 1,
                                y: spins % 2 === 1 ? -4 : 0,
                              }
                            : {
                                rotate: spins * 60,
                                scale: spins % 2 === 1 ? 1.08 : 1,
                              }
                      }
                      whileHover={
                        prefersReducedMotion
                          ? undefined
                          : isArch
                            ? { scale: 1.12, y: -4 }
                            : { scale: 1.14, rotate: spins * 60 + 24 }
                      }
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.88 }}
                      transition={fastSpring}
                      className={cn('size-20 drop-shadow-sm', tone.fg)}
                    >
                      <M3ShapeGlyph shape={shape.id} className="size-full" />
                    </motion.div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <span className="font-display text-sm font-bold text-on-surface">
                        {shape.name}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          tone.badgeBg,
                        )}
                      >
                        {shape.labelZh}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-on-surface-variant">
                      {shape.description}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* ── 3. Color Role Swatch Matrix ─────────────────────────────────── */}
        <section aria-labelledby="studio-tokens-heading" className="space-y-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">
                <Layers className="size-4" />
                Tonal Surface & Accent Roles
              </div>
              <h2
                id="studio-tokens-heading"
                className="mt-1 font-display text-2xl font-bold tracking-tight text-on-surface"
              >
                Color Role Swatch Matrix
              </h2>
            </div>
            <p className="text-sm text-on-surface-variant">
              Click any swatch to copy its CSS variable · 点击色卡复制 CSS 变量名
            </p>
          </div>

          {/* Surface Container Scale */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold tracking-wide text-on-surface-variant uppercase">
              Surface Container Hierarchy
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
              {SURFACE_ROLES.map((role) => {
                const isCopied = copiedKey === role.cssVar;
                const hexValue = computedHex[role.cssVar];
                return (
                  <button
                    key={role.cssVar}
                    type="button"
                    onClick={() => void copyText(role.cssVar, `var(${role.cssVar})`)}
                    className={cn(
                      'group flex flex-col justify-between gap-5 rounded-[24px] border p-4 text-left transition-all duration-150 cursor-pointer',
                      'hover:-translate-y-0.5 hover:shadow-m3-2',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      role.bgClass,
                      role.textClass,
                      role.borderClass ?? 'border-transparent',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-sm font-semibold leading-tight">
                        {role.label}
                      </span>
                      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-black/5 opacity-75 transition-opacity group-hover:opacity-100 dark:bg-white/10">
                        {isCopied ? <Check className="size-3.5" /> : <Copy className="size-3" />}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="truncate font-mono text-[11px] opacity-80">
                        {isCopied ? 'Copied var(...)!' : role.cssVar}
                      </div>
                      {hexValue && (
                        <div className="font-mono text-[11px] font-semibold uppercase opacity-65">
                          {hexValue}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent & Semantic Roles */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold tracking-wide text-on-surface-variant uppercase">
              Accent, Container & Outline Roles
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {ACCENT_ROLES.map((role) => {
                const isCopied = copiedKey === role.cssVar;
                const hexValue = computedHex[role.cssVar];
                return (
                  <button
                    key={role.cssVar}
                    type="button"
                    onClick={() => void copyText(role.cssVar, `var(${role.cssVar})`)}
                    className={cn(
                      'group flex flex-col justify-between gap-5 rounded-[24px] p-4 text-left transition-all duration-150 cursor-pointer',
                      'hover:-translate-y-0.5 hover:shadow-m3-2',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      role.bgClass,
                      role.textClass,
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-sm font-semibold leading-tight">
                        {role.label}
                      </span>
                      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-black/10 opacity-80 transition-opacity group-hover:opacity-100">
                        {isCopied ? <Check className="size-3.5" /> : <Copy className="size-3" />}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="truncate font-mono text-[11px] opacity-85">
                        {isCopied ? 'Copied!' : role.cssVar}
                      </div>
                      {hexValue && (
                        <div className="font-mono text-[11px] font-semibold uppercase opacity-75">
                          {hexValue}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── 4. shadcn/ui Material 3 Expressive Component Gallery ────────── */}
        <section aria-labelledby="studio-components-heading" className="space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">
              <Wand2 className="size-4" />
              Accessible Radix + M3 Tokens
            </div>
            <h2
              id="studio-components-heading"
              className="mt-1 font-display text-2xl font-bold tracking-tight text-on-surface"
            >
              shadcn/ui Component Gallery
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Buttons & Badges */}
            <Card variant="elevated">
              <CardHeader>
                <CardTitle>Expressive Buttons & Chips</CardTitle>
                <CardDescription>
                  Pill geometry with tactile shape morphing on press and M3 tonal elevation.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="default">Filled</Button>
                  <Button variant="tonal">Tonal</Button>
                  <Button variant="elevated">Elevated</Button>
                  <Button variant="outline">Outlined</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="destructive">Error</Button>
                  <Button variant="link">Text Link</Button>
                </div>

                <Separator />

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button size="sm" variant="tonal">
                    Small
                  </Button>
                  <Button size="default">Default</Button>
                  <Button size="lg" variant="elevated">
                    <Sparkles />
                    Large Pill
                  </Button>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon" variant="tonal" aria-label="Theme magic action">
                        <Wand2 />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>M3 Inverse Surface Tooltip</TooltipContent>
                  </Tooltip>
                </div>

                <Separator />

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">Primary Container</Badge>
                  <Badge variant="secondary">Secondary Tonal</Badge>
                  <Badge variant="tertiary">Tertiary Accent</Badge>
                  <Badge variant="filled">Solid Primary</Badge>
                  <Badge variant="outline">Outlined Chip</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Tabs, Inputs, Tooltip & Dialog */}
            <Card variant="elevated">
              <CardHeader>
                <CardTitle>Inputs, Segmented Tabs & Dialog</CardTitle>
                <CardDescription>
                  Radix primitives wired to Material 3 Expressive surface containers and focus
                  rings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <Tabs defaultValue="filled-input">
                  <TabsList>
                    <TabsTrigger value="filled-input">Filled Input</TabsTrigger>
                    <TabsTrigger value="outlined-input">Outlined Input</TabsTrigger>
                    <TabsTrigger value="dialog-demo">Dialog & Tooltip</TabsTrigger>
                  </TabsList>

                  <TabsContent value="filled-input" className="space-y-2.5">
                    <label
                      htmlFor="studio-filled-input"
                      className="block text-xs font-medium text-on-surface-variant"
                    >
                      M3 Tonal Filled Field
                    </label>
                    <Input
                      id="studio-filled-input"
                      variant="filled"
                      value={sampleInput}
                      onChange={(event) => setSampleInput(event.target.value)}
                      placeholder="Type a note in English or 中文..."
                    />
                  </TabsContent>

                  <TabsContent value="outlined-input" className="space-y-2.5">
                    <label
                      htmlFor="studio-outlined-input"
                      className="block text-xs font-medium text-on-surface-variant"
                    >
                      M3 Outlined Field
                    </label>
                    <Input
                      id="studio-outlined-input"
                      variant="outlined"
                      value={sampleInput}
                      onChange={(event) => setSampleInput(event.target.value)}
                      placeholder="Type a note in English or 中文..."
                    />
                  </TabsContent>

                  <TabsContent
                    value="dialog-demo"
                    className="flex flex-wrap items-center gap-3 pt-1"
                  >
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="default">Open M3 Dialog</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Material 3 Expressive Dialog</DialogTitle>
                          <DialogDescription>
                            Built on Radix Dialog with 28px organic corners, surface-container-high
                            elevation, and full keyboard/screen-reader accessibility.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="rounded-m3-lg border border-outline-variant/60 bg-surface-container-low p-4 text-sm text-on-surface-variant">
                          Active Palette:{' '}
                          <strong className="text-on-surface">
                            {activePalette.name} ({activePalette.labelZh})
                          </strong>{' '}
                          · Mode:{' '}
                          <strong className="text-on-surface">
                            {mode === 'system'
                              ? `Follow System (${isDark ? 'Dark' : 'Light'})`
                              : isDark
                                ? 'Dark'
                                : 'Light'}
                          </strong>
                        </div>
                        <DialogFooter>
                          <DialogClose asChild>
                            <Button variant="ghost">Dismiss</Button>
                          </DialogClose>
                          <DialogClose asChild>
                            <Button variant="default">Looks Great</Button>
                          </DialogClose>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="outline">Hover for Tooltip</Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        Adapts automatically to Light & Dark inverse surface
                      </TooltipContent>
                    </Tooltip>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          {/* 4 Card Variants */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {
                  variant: 'filled',
                  title: 'Filled Card',
                  desc: 'Surface container fill for calm grouped content.',
                },
                {
                  variant: 'elevated',
                  title: 'Elevated Card',
                  desc: 'Container-low surface lifted with shadow-m3-2.',
                },
                {
                  variant: 'outlined',
                  title: 'Outlined Card',
                  desc: 'Crisp surface canvas framed by outline-variant.',
                },
                {
                  variant: 'tonal',
                  title: 'Tonal Card',
                  desc: 'Soft primary-container wash for featured callouts.',
                },
              ] as const
            ).map((cardItem) => (
              <Card key={cardItem.variant} variant={cardItem.variant}>
                <CardHeader className="pb-2">
                  <Badge variant="secondary" className="w-fit">
                    {cardItem.variant}
                  </Badge>
                  <CardTitle className="mt-2 text-base">{cardItem.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs leading-relaxed text-on-surface-variant">{cardItem.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* ── 5. Material 3 Expressive Motion Spring Playground ───────────── */}
        <section aria-labelledby="studio-motion-heading" className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">
                <Sliders className="size-4" />
                Motion (`motion/react`) Physics
              </div>
              <h2
                id="studio-motion-heading"
                className="mt-1 font-display text-2xl font-bold tracking-tight text-on-surface"
              >
                M3 Expressive vs Standard Spring Playground
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="default" size="sm" onClick={() => setMotionActive((prev) => !prev)}>
                <Play className="size-3.5" />
                {motionActive ? 'Morph Back' : 'Trigger Spring'}
              </Button>
              <Button
                variant="tonal"
                size="sm"
                onClick={() => setMotionActive(false)}
                aria-label="Reset spring demo"
              >
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
            </div>
          </div>

          <Card variant="elevated" className="overflow-hidden">
            <CardHeader className="pb-4">
              <div className="flex flex-wrap gap-2">
                {PLAYGROUND_TOKENS.map((item) => {
                  const isCurrent = selectedToken === item.token;
                  return (
                    <button
                      key={item.token}
                      type="button"
                      onClick={() => setSelectedToken(item.token)}
                      aria-pressed={isCurrent}
                      className={cn(
                        'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                        isCurrent
                          ? 'border-primary bg-primary text-on-primary shadow-m3-1'
                          : 'border-outline-variant bg-surface text-on-surface-variant hover:border-outline hover:text-on-surface',
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <CardDescription className="pt-2">
                {PLAYGROUND_TOKENS.find((t) => t.token === selectedToken)?.usage}
                {prefersReducedMotion &&
                  ' (Reduced motion is active via OS preference or the Navigation Rail pause toggle.)'}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {(
                [
                  {
                    scheme: 'expressive' as M3MotionScheme,
                    label: 'Expressive Scheme',
                    badgeVariant: 'default' as const,
                    note: 'Lively bounce (ζ = 0.6–0.8) for joyful spatial feedback',
                    physics: expressivePhysics,
                    orbClass: 'bg-primary text-on-primary',
                  },
                  {
                    scheme: 'standard' as M3MotionScheme,
                    label: 'Standard Scheme',
                    badgeVariant: 'secondary' as const,
                    note: 'Crisp, controlled settle (ζ = 0.9–1.0) with minimal overshoot',
                    physics: standardPhysics,
                    orbClass: 'bg-tertiary text-on-tertiary',
                  },
                ] as const
              ).map((row) => {
                const spring = getM3Spring(selectedToken, row.scheme);
                const isEffects = selectedToken.endsWith('Effects');
                return (
                  <div
                    key={row.scheme}
                    className="space-y-3 rounded-[24px] border border-outline-variant/60 bg-surface p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={row.badgeVariant}>{row.label}</Badge>
                        <span className="text-xs text-on-surface-variant">{row.note}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-on-surface-variant">
                        <span className="rounded-full bg-surface-container px-2.5 py-0.5">
                          k = <strong className="text-on-surface">{row.physics.stiffness}</strong>
                        </span>
                        <span className="rounded-full bg-surface-container px-2.5 py-0.5">
                          c = <strong className="text-on-surface">{row.physics.damping}</strong>
                        </span>
                        <span className="rounded-full bg-surface-container px-2.5 py-0.5">
                          ζ ={' '}
                          <strong className="text-on-surface">
                            {row.physics.dampingRatio.toFixed(1)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {/* Interactive Spring Track */}
                    <button
                      type="button"
                      onClick={() => setMotionActive((prev) => !prev)}
                      aria-label={`Toggle ${row.label} ${selectedToken} animation`}
                      className={cn(
                        'relative flex h-16 w-full items-center overflow-hidden rounded-full border border-outline-variant/60 bg-surface-container-low px-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        !isEffects && (motionActive ? 'justify-end' : 'justify-start'),
                        isEffects && 'justify-center',
                      )}
                    >
                      <motion.div
                        layout={!prefersReducedMotion && !isEffects}
                        animate={
                          prefersReducedMotion
                            ? { opacity: motionActive ? 1 : 0.7 }
                            : isEffects
                              ? {
                                  opacity: motionActive ? 1 : 0.35,
                                  scale: motionActive ? 1.04 : 0.96,
                                }
                              : {
                                  rotate: motionActive ? 180 : 0,
                                  borderRadius: motionActive ? '16px' : '9999px',
                                  scale: motionActive ? 1.06 : 1,
                                }
                        }
                        transition={prefersReducedMotion ? { duration: 0.15 } : spring}
                        className={cn(
                          'flex h-11 min-w-28 items-center justify-center rounded-full px-4 text-xs font-bold shadow-m3-2',
                          row.orbClass,
                        )}
                      >
                        <motion.span
                          animate={
                            !prefersReducedMotion && !isEffects
                              ? { rotate: motionActive ? -180 : 0 }
                              : { rotate: 0 }
                          }
                          transition={prefersReducedMotion ? { duration: 0.15 } : spring}
                        >
                          {isEffects
                            ? motionActive
                              ? 'Opacity 100%'
                              : 'Opacity 35%'
                            : motionActive
                              ? 'Morphed'
                              : 'Click me'}
                        </motion.span>
                      </motion.div>
                    </button>
                  </div>
                );
              })}
            </CardContent>
            <CardFooter className="border-t border-outline-variant/50 pt-4 text-xs text-on-surface-variant">
              Formula: damping c = 2 · ζ · √(k · m) where m = 1, computed in{' '}
              <code className="rounded-m3-xs bg-surface-container-high px-1.5 py-0.5 font-mono text-on-surface">
                src/theme/motion.ts
              </code>
              .
            </CardFooter>
          </Card>
        </section>

        {/* ── 6. Quick Customization Guide ────────────────────────────────── */}
        <section aria-labelledby="studio-guide-heading" className="space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary uppercase">
              <Code2 className="size-4" />
              Single-Source Theme Architecture
            </div>
            <h2
              id="studio-guide-heading"
              className="mt-1 font-display text-2xl font-bold tracking-tight text-on-surface"
            >
              Quick Customization Guide
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {CUSTOMIZATION_FILES.map((file) => {
              const isCopied = copiedKey === file.path;
              return (
                <Card key={file.path} variant="tonal" className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex size-9 items-center justify-center rounded-m3-lg bg-primary-container text-on-primary-container">
                        <FileCode2 className="size-4" />
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyText(file.path, file.path)}
                        className="inline-flex items-center gap-1 rounded-full bg-surface/80 px-2.5 py-1 font-mono text-[11px] text-on-surface-variant transition-colors hover:bg-surface hover:text-on-surface cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="size-3 text-primary" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" />
                            Copy path
                          </>
                        )}
                      </button>
                    </div>
                    <CardTitle className="mt-3 text-base">{file.title}</CardTitle>
                    <div className="text-xs font-medium text-primary">{file.titleZh}</div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm leading-relaxed text-on-surface-variant">
                      {file.summary}
                    </p>
                    <div className="rounded-m3-md border border-outline-variant/60 bg-surface/85 px-3 py-2 font-mono text-xs text-on-surface">
                      {file.path}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </div>
    </TooltipProvider>
  );
}
