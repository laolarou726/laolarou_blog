import { cn } from '@/lib/utils';

export interface BrandMarkProps {
  className?: string;
}

/**
 * Editorial press monogram matching `public/favicon.svg`:
 * rounded ink tile, optically weighted serif 'L', and colophon accent dot.
 */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <rect x="2" y="2" width="60" height="60" rx="15" fill="var(--lab-ink)" />
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="14.5"
        stroke="var(--lab-paper)"
        strokeOpacity="0.14"
        strokeWidth="1"
      />
      <path
        fill="var(--lab-paper)"
        d="M15 15.5 H29 V18.5 H26 C24.6 18.5 24 19.2 24 20.8 V44.2 H36.5 C40.5 44.2 42.6 42 43.8 36.8 H46.8 L45.8 48.2 H15 V45.2 H17.5 C18.9 45.2 19.5 44.5 19.5 42.9 V20.8 C19.5 19.2 18.9 18.5 17.5 18.5 H15 Z"
      />
      <circle cx="44" cy="21" r="4.6" className="brand-mark-dot" />
    </svg>
  );
}
