export interface IconProps {
  className?: string;
}

/** Exact monochrome cat-head terminal brand glyph from assets/icons/pawsh-glyph.svg */
export function PawshGlyph({ className = 'size-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M2.5 14.5l1.7-5.7c.3-.9 1.4-1.1 2-.4l2.9 3.3c1.4.3 2.7.9 3.8 1.8l3.8-1.5c.9-.3 1.7.5 1.4 1.4l-1.9 5.3c-.2.8-.6 1.6-1.1 2.3" />
      <circle cx="6.2" cy="15.4" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="10.8" cy="17.8" r="1.2" fill="currentColor" stroke="none" />
      <polyline points="13.2 4.2 16.4 6.8 13.2 9.4" />
      <line x1="17.4" y1="9.8" x2="21.2" y2="9.8" />
    </svg>
  );
}

/** Minimal decorative cat paw mark */
export function PawPrintIcon({ className = 'size-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <circle cx="7.2" cy="8.2" r="2.1" />
      <circle cx="11.6" cy="5.8" r="2.1" />
      <circle cx="16.2" cy="6.8" r="2" />
      <circle cx="19.1" cy="10.6" r="1.8" />
      <path d="M12.6 10.6c-2.6 0-5.1 2.1-5.4 4.8-.2 2.1 1.3 3.7 3.2 3.7.9 0 1.6-.4 2.3-.4.8 0 1.5.4 2.4.4 2 0 3.3-1.6 3.1-3.8-.3-2.6-2.9-4.7-5.6-4.7z" />
    </svg>
  );
}

export function AppleIcon({ className = 'size-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M16.36 12.7c.02 2.17 1.9 2.9 1.92 2.91-.02.05-.3 1.03-.99 2.04-.6.87-1.22 1.74-2.2 1.76-.96.02-1.27-.57-2.37-.57-1.1 0-1.44.55-2.35.59-.94.04-1.66-.94-2.26-1.81-1.23-1.78-2.17-5.03-.91-7.22.63-1.09 1.75-1.78 2.97-1.8.93-.02 1.8.63 2.37.63.57 0 1.63-.77 2.74-.66.47.02 1.78.19 2.63 1.42-.07.04-1.57.92-1.55 2.71zM14.52 6.84c.5-.6.84-1.44.75-2.28-.72.03-1.6.48-2.12 1.09-.46.53-.87 1.39-.76 2.21.81.06 1.63-.41 2.13-1.02z" />
    </svg>
  );
}

export function WindowsIcon({ className = 'size-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M3 4.8L10.6 3.7v7.5H3V4.8zm8.6-1.2L21 2.2v9h-9.4V3.6zM3 12.2h7.6v7.5L3 18.6v-6.4zm8.6 0H21v9l-9.4-1.4v-7.6z" />
    </svg>
  );
}

export function LinuxIcon({ className = 'size-4' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 17l4-4-4-4" />
      <line x1="12" y1="19" x2="20" y2="19" />
      <circle cx="19" cy="6" r="1.5" fill="currentColor" stroke="none" />
      <path d="M13 6.5c.8-.9 2-.9 2.8 0" />
    </svg>
  );
}

export function GithubIcon({ className = 'size-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.48 2 2 6.58 2 12.22c0 4.51 2.87 8.33 6.84 9.68.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.88-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.42 9.42 0 015 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.22 10.22 0 0022 12.22C22 6.58 17.52 2 12 2z" />
    </svg>
  );
}
