import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { getPawshCopy, type PawshOsId } from '@/data/pawsh';
import type { Locale } from '@/i18n';
import { formatFileSize, getPrimaryAsset, type PawshArchId } from '@/lib/pawsh-release';
import { PawPrintIcon } from './PawshIcons';
import { PAWSH_SPRING } from './PawshMotion';
import { detectClientPlatform, usePawshRelease } from './pawsh-release-store';

export interface PawshHeroDownloadCtaProps {
  locale: Locale;
}

export function PawshHeroDownloadCta({ locale }: PawshHeroDownloadCtaProps) {
  const copy = getPawshCopy(locale);
  const { release } = usePawshRelease();
  const reduced = useReducedMotion();
  const [detected, setDetected] = useState<{ os: PawshOsId; arch: PawshArchId } | null>(null);

  useEffect(() => {
    let active = true;
    void detectClientPlatform().then((info) => {
      if (active) {
        setDetected({ os: info.os, arch: info.arch });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const primaryAsset =
    detected && release.status === 'published'
      ? getPrimaryAsset(release.assets, detected.os, detected.arch)
      : null;

  const primaryStyle = {
    backgroundColor: 'var(--pw-accent)',
    color: 'var(--pw-cursor-text)',
    boxShadow: '0 10px 30px -10px color-mix(in srgb, var(--pw-accent) 70%, transparent)',
  };

  if (!primaryAsset || !detected) {
    return (
      <motion.a
        href="#download"
        whileHover={reduced ? undefined : { y: -2, scale: 1.015 }}
        whileTap={reduced ? undefined : { scale: 0.98 }}
        transition={PAWSH_SPRING}
        className="inline-flex h-12 items-center gap-2 rounded-full px-6 text-[14.5px] font-semibold"
        style={primaryStyle}
      >
        <PawPrintIcon className="size-4" />
        <span>{copy.hero.primaryCta}</span>
      </motion.a>
    );
  }

  const shortArch = detected.arch === 'arm64' ? 'arm64' : 'x64';
  const formatExt = `.${primaryAsset.format === 'appimage' ? 'AppImage' : primaryAsset.format}`;
  const sizeLabel = primaryAsset.size > 0 ? ` · ${formatFileSize(primaryAsset.size)}` : '';

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <motion.a
        href={primaryAsset.url}
        rel="noopener noreferrer"
        whileHover={reduced ? undefined : { y: -2, scale: 1.015 }}
        whileTap={reduced ? undefined : { scale: 0.98 }}
        transition={PAWSH_SPRING}
        className="inline-flex h-12 items-center gap-2 rounded-full px-6 text-[14.5px] font-semibold"
        style={primaryStyle}
      >
        <Download className="size-4 shrink-0" aria-hidden="true" />
        <span>
          {copy.hero.primaryCtaFor[detected.os]} ({shortArch})
        </span>
      </motion.a>
      <a
        href="#download"
        className="font-mono text-[11px] text-[var(--pw-muted)] underline decoration-[var(--pw-border)] underline-offset-4 transition-colors hover:text-[var(--pw-text)] hover:decoration-[var(--pw-accent)]"
      >
        {release.tag} · {formatExt}
        {sizeLabel} · {copy.hero.allFormatsLink}
      </a>
    </div>
  );
}
