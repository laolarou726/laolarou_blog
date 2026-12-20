import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

import { getPawshCopy, type PawshOsId } from '@/data/pawsh';
import type { Locale } from '@/i18n';
import { formatFileSize, getPrimaryAsset, type PawshArchId } from '@/lib/pawsh-release';
import { PawPrintIcon } from './PawshIcons';
import { detectClientPlatform, usePawshRelease } from './pawsh-release-store';

export interface PawshHeroDownloadCtaProps {
  locale: Locale;
}

export function PawshHeroDownloadCta({ locale }: PawshHeroDownloadCtaProps) {
  const copy = getPawshCopy(locale);
  const { release } = usePawshRelease();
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

  if (!primaryAsset || !detected) {
    return (
      <a
        href="#download"
        className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-[14px] font-semibold transition-transform hover:-translate-y-0.5"
        style={{ backgroundColor: 'var(--pw-accent)', color: 'var(--pw-cursor-text)' }}
      >
        <PawPrintIcon className="size-4" />
        <span>{copy.hero.primaryCta}</span>
      </a>
    );
  }

  const shortArch = detected.arch === 'arm64' ? 'arm64' : 'x64';
  const formatExt = `.${primaryAsset.format === 'appimage' ? 'AppImage' : primaryAsset.format}`;
  const sizeLabel = primaryAsset.size > 0 ? ` · ${formatFileSize(primaryAsset.size)}` : '';

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <a
        href={primaryAsset.url}
        rel="noopener noreferrer"
        className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-[14px] font-semibold transition-transform hover:-translate-y-0.5"
        style={{ backgroundColor: 'var(--pw-accent)', color: 'var(--pw-cursor-text)' }}
      >
        <Download className="size-4 shrink-0" aria-hidden="true" />
        <span>
          {copy.hero.primaryCtaFor[detected.os]} ({shortArch})
        </span>
        <span className="hidden font-mono text-[11px] font-medium opacity-85 sm:inline">
          {release.tag}
        </span>
      </a>
      <a
        href="#download"
        className="pl-1 font-mono text-[11px] text-[var(--pw-muted)] underline decoration-[var(--pw-border)] underline-offset-4 transition-colors hover:text-[var(--pw-text)] hover:decoration-[var(--pw-accent)]"
      >
        {formatExt}
        {sizeLabel} · {copy.hero.allFormatsLink}
      </a>
    </div>
  );
}
