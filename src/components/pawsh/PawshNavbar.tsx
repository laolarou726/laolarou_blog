import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Menu, Pause, Play, X } from 'lucide-react';
import {
  PAWSH_BACKDROP_MODES,
  PAWSH_RELEASE,
  PAWSH_THEMES,
  getPawshCopy,
  getPawshTheme,
} from '@/data/pawsh';
import { localizePath, switchLocalePath, type Locale } from '@/i18n';
import { GithubIcon, PawshGlyph } from './PawshIcons';
import { usePawshRelease } from './pawsh-release-store';
import {
  setPawshAsciiPaused,
  setPawshBackdrop,
  setPawshTheme,
  usePawshThemeState,
} from './pawsh-theme-store';

export interface PawshNavbarProps {
  locale: Locale;
}

export function PawshNavbar({ locale }: PawshNavbarProps) {
  const copy = getPawshCopy(locale);
  const { release } = usePawshRelease();
  const { themeId, backdrop, asciiPaused } = usePawshThemeState();
  const activeTheme = getPawshTheme(themeId);

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const navLinks = [
    { href: '#overview', label: copy.nav.overview },
    { href: '#workflow', label: copy.nav.workflow },
    { href: '#plugins', label: copy.nav.plugins },
    { href: '#benchmarks', label: copy.nav.benchmarks },
    { href: '#download', label: copy.nav.download },
  ];

  const alternatePath = switchLocalePath('/pawsh', locale === 'en' ? 'zh' : 'en');
  const blogHomePath = localizePath('/', locale);

  useEffect(() => {
    if (!popoverOpen) return undefined;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        event.target instanceof Node &&
        !popoverRef.current.contains(event.target)
      ) {
        setPopoverOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPopoverOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [popoverOpen]);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <div className="pw-z2 mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-2 rounded-2xl px-3.5 sm:px-4">
        {/* Left: Pawsh Brand + Blog backlink */}
        <div className="flex min-w-0 items-center gap-2.5">
          <a
            href="#overview"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg px-1.5 py-1 text-[var(--pw-text)] transition-opacity hover:opacity-85"
          >
            <PawshGlyph className="size-5 text-[var(--pw-accent)]" />
            <span className="text-[15px] font-semibold tracking-tight">Pawsh</span>
            <span className="hidden rounded-md border border-[var(--pw-border)] bg-[var(--pw-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--pw-muted)] sm:inline-block">
              {release.tag}
            </span>
          </a>

          <span aria-hidden="true" className="hidden h-4 w-px bg-[var(--pw-border)] xl:block" />

          <a
            href={blogHomePath}
            className="hidden items-center gap-1 rounded-md px-1.5 py-1 font-mono text-[11px] whitespace-nowrap text-[var(--pw-muted)] transition-colors hover:text-[var(--pw-text)] xl:inline-flex"
          >
            <ArrowLeft className="size-3 shrink-0" aria-hidden="true" />
            <span>{copy.nav.backBlog}</span>
          </a>
        </div>

        {/* Center: Section Anchor Nav */}
        <nav aria-label="Pawsh" className="hidden shrink-0 items-center gap-0.5 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap text-[var(--pw-muted)] transition-colors hover:bg-[var(--pw-elevated)] hover:text-[var(--pw-text)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: Quick Theme, ASCII Pause, Locale, GitHub, Download */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* Quick Theme & Backdrop Popover */}
          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setPopoverOpen((prev) => !prev)}
              aria-expanded={popoverOpen}
              aria-label={copy.nav.themeButton}
              className="pw-z3 inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-[12px] font-medium text-[var(--pw-text)] transition-colors hover:border-[var(--pw-accent)]"
            >
              <span className="inline-flex -space-x-1" aria-hidden="true">
                <span
                  className="size-2.5 rounded-full border border-black/25"
                  style={{ backgroundColor: activeTheme.colors.termBg }}
                />
                <span
                  className="size-2.5 rounded-full border border-black/25"
                  style={{ backgroundColor: activeTheme.colors.accent }}
                />
                <span
                  className="size-2.5 rounded-full border border-black/25"
                  style={{ backgroundColor: activeTheme.colors.success }}
                />
              </span>
              <span className="hidden max-w-[104px] truncate sm:inline">{activeTheme.name}</span>
            </button>

            {popoverOpen && (
              <section
                aria-label={copy.nav.themeButton}
                className="pw-z4 absolute right-0 left-auto m-0 mt-2 w-[316px] max-w-[calc(100vw-2rem)] rounded-xl p-3 text-left"
              >
                <p className="mb-2 font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                  {copy.nav.themeButton} ({PAWSH_THEMES.length})
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {PAWSH_THEMES.map((theme) => {
                    const selected = theme.id === themeId;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setPawshTheme(theme.id)}
                        className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-left text-[11.5px] font-medium transition-colors"
                        style={{
                          backgroundColor: selected ? 'var(--pw-elevated)' : 'transparent',
                          color: selected ? 'var(--pw-text)' : 'var(--pw-muted)',
                          border: selected ? '1px solid var(--pw-accent)' : '1px solid transparent',
                        }}
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <span className="inline-flex shrink-0 -space-x-0.5" aria-hidden="true">
                            <span
                              className="size-2.5 rounded-full border border-black/20"
                              style={{ backgroundColor: theme.colors.termBg }}
                            />
                            <span
                              className="size-2.5 rounded-full border border-black/20"
                              style={{ backgroundColor: theme.colors.accent }}
                            />
                          </span>
                          <span className="truncate">{theme.name}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[9px] opacity-70">
                          {theme.isLight ? 'L' : 'D'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 border-t border-[var(--pw-border)] pt-2.5">
                  <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--pw-muted)] uppercase">
                    {copy.nav.backdropLabel}
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {PAWSH_BACKDROP_MODES.map((mode) => {
                      const active = mode === backdrop;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPawshBackdrop(mode)}
                          className="cursor-pointer rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors"
                          style={{
                            backgroundColor: active ? 'var(--pw-accent)' : 'var(--pw-elevated)',
                            color: active ? 'var(--pw-cursor-text)' : 'var(--pw-muted)',
                          }}
                        >
                          {copy.workflow.ui.backdropModes[mode]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* WCAG 2.2.2 Pause / Play ambient ASCII motion (no aria-pressed when label changes) */}
          <button
            type="button"
            onClick={() => setPawshAsciiPaused(!asciiPaused)}
            aria-label={asciiPaused ? copy.nav.playAscii : copy.nav.pauseAscii}
            title={asciiPaused ? copy.nav.playAscii : copy.nav.pauseAscii}
            className="pw-z3 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[var(--pw-muted)] transition-colors hover:text-[var(--pw-text)]"
          >
            {asciiPaused ? (
              <Play className="size-3.5" aria-hidden="true" />
            ) : (
              <Pause className="size-3.5" aria-hidden="true" />
            )}
          </button>

          {/* Language Switch */}
          <a
            href={alternatePath}
            aria-label={copy.nav.switchLangAria}
            className="pw-z3 hidden h-8 items-center justify-center rounded-lg px-2.5 text-[12px] font-medium text-[var(--pw-muted)] transition-colors hover:text-[var(--pw-text)] sm:inline-flex"
          >
            {copy.nav.switchLang}
          </a>

          {/* GitHub */}
          <a
            href={PAWSH_RELEASE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={copy.nav.github}
            className="pw-z3 hidden size-8 items-center justify-center rounded-lg text-[var(--pw-muted)] transition-colors hover:text-[var(--pw-text)] sm:inline-flex"
          >
            <GithubIcon className="size-4" />
          </a>

          {/* Primary Download CTA */}
          <a
            href="#download"
            className="hidden h-8 items-center justify-center rounded-lg px-3 text-[12px] font-semibold transition-opacity hover:opacity-90 sm:inline-flex"
            style={{
              backgroundColor: 'var(--pw-accent)',
              color: 'var(--pw-cursor-text)',
            }}
          >
            {copy.nav.download}
          </a>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? copy.nav.closeMenu : copy.nav.openMenu}
            className="pw-z3 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[var(--pw-text)] md:hidden"
          >
            {mobileOpen ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Menu className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="pw-z4 mx-auto mt-2 max-w-[1200px] rounded-xl p-3 md:hidden">
          <nav aria-label="Pawsh mobile" className="grid gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-[14px] font-medium text-[var(--pw-text)] hover:bg-[var(--pw-elevated)]"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[var(--pw-border)] pt-2.5">
              <a
                href={blogHomePath}
                className="pw-z3 inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium text-[var(--pw-muted)]"
              >
                <ArrowLeft className="size-3" aria-hidden="true" />
                <span>{copy.nav.backBlog}</span>
              </a>
              <a
                href={alternatePath}
                className="pw-z3 inline-flex items-center rounded-lg px-3 py-1.5 text-[12px] font-medium text-[var(--pw-muted)]"
              >
                {copy.nav.switchLang}
              </a>
              <a
                href={PAWSH_RELEASE.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pw-z3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium text-[var(--pw-muted)]"
              >
                <GithubIcon className="size-3.5" />
                <span>GitHub</span>
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
