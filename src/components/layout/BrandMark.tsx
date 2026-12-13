import { cn } from '@/lib/utils';

export interface BrandMarkProps {
  className?: string;
}

/**
 * Geometric editorial press monogram combining an architectural frame,
 * nested inner plane, and warm accent focal seal.
 */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={cn('text-[var(--lab-ink)]', className)}
    >
      <rect
        x="2"
        y="2"
        width="16"
        height="16"
        rx="4"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeOpacity="0.88"
      />
      <rect
        x="5.75"
        y="5.75"
        width="8.5"
        height="8.5"
        rx="1.75"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeOpacity="0.45"
      />
      <circle cx="13" cy="7" r="1.75" fill="var(--lab-accent)" />
    </svg>
  );
}
