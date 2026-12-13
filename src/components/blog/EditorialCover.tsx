import { useEffect, useRef } from 'react';

import { FLUENT_THEME_CHANGE_EVENT } from '@/components/theme/theme-state';
import { cn } from '@/lib/utils';

import {
  getEditorialCoverFallbackStyle,
  paintEditorialCover,
  type EditorialCoverStyle,
  type EditorialCoverVariant,
} from '../../scripts/editorial-cover-engine';

export interface EditorialCoverProps {
  slug: string;
  category?: string;
  title?: string;
  variant?: EditorialCoverVariant;
  coverStyle?: EditorialCoverStyle;
  className?: string;
}

export function EditorialCover({
  slug,
  category,
  title,
  variant = 'card',
  coverStyle,
  className,
}: EditorialCoverProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackBackground = getEditorialCoverFallbackStyle({
    slug,
    category,
    title,
    variant,
    style: coverStyle,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const paint = () => {
      paintEditorialCover(canvas, {
        slug,
        category,
        title,
        variant,
        style: coverStyle,
        isDark: document.documentElement.classList.contains('dark'),
      });
    };

    paint();

    let lastDark = document.documentElement.classList.contains('dark');
    const handleThemeChange = () => {
      const nextDark = document.documentElement.classList.contains('dark');
      if (nextDark === lastDark) return;
      lastDark = nextDark;
      paint();
    };

    window.addEventListener(FLUENT_THEME_CHANGE_EVENT, handleThemeChange);

    const observer = new MutationObserver(handleThemeChange);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      window.removeEventListener(FLUENT_THEME_CHANGE_EVENT, handleThemeChange);
      observer.disconnect();
    };
  }, [slug, category, title, variant, coverStyle]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative block overflow-hidden rounded-[12px] bg-transparent select-none [&:has(>canvas[data-cover-rendered])>div[data-cover-fallback]]:opacity-0',
        className,
      )}
    >
      <div
        data-cover-fallback=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{ background: fallbackBackground }}
      />
      <canvas
        ref={canvasRef}
        suppressHydrationWarning
        data-editorial-cover="true"
        data-cover-slug={slug}
        data-cover-category={category ?? ''}
        data-cover-title={title ?? ''}
        data-cover-variant={variant}
        data-cover-style-override={coverStyle ?? ''}
        aria-hidden="true"
        className="relative block h-full w-full scale-[1.02] object-cover transition-opacity duration-500"
      />
    </div>
  );
}

export default EditorialCover;
