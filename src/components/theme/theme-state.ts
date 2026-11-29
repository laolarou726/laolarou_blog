import { useCallback, useSyncExternalStore } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  isValidPaletteId,
  themeConfig,
  type ColorMode,
  type M3PaletteId,
} from '@/theme/theme.config';

export const MOTION_STORAGE_KEY = 'laolarou-theme-motion';
export const M3_THEME_CHANGE_EVENT = 'm3-theme-change';

export interface M3ThemeChangeDetail {
  mode: ColorMode;
  isDark: boolean;
  palette: M3PaletteId;
  motionPaused: boolean;
}

export interface M3ThemeSnapshot extends M3ThemeChangeDetail {
  mounted: boolean;
}

const SERVER_SNAPSHOT: M3ThemeSnapshot = {
  mode: themeConfig.defaultMode,
  isDark: false,
  palette: themeConfig.defaultPalette,
  motionPaused: false,
  mounted: false,
};

let cachedSnapshot: M3ThemeSnapshot | null = null;

export function isValidColorMode(value: unknown): value is ColorMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function getNextColorMode(mode: ColorMode): ColorMode {
  if (mode === 'system') return 'light';
  if (mode === 'light') return 'dark';
  return 'system';
}

export function formatColorModeLabel(mode: ColorMode, isDark: boolean): string {
  if (mode === 'system') {
    return `Theme: Follow System (${isDark ? 'Dark' : 'Light'})`;
  }
  return mode === 'dark' ? 'Theme: Dark' : 'Theme: Light';
}

function resolveIsDarkForMode(mode: ColorMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function readStoredColorMode(): ColorMode {
  if (typeof document !== 'undefined') {
    const domMode = document.documentElement.dataset.colorMode;
    if (isValidColorMode(domMode)) {
      return domMode;
    }
  }
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(themeConfig.storageKeys.mode);
      if (isValidColorMode(stored)) {
        return stored;
      }
    } catch {
      // Fall back to default mode
    }
  }
  return themeConfig.defaultMode;
}

function readDomTheme(): M3ThemeChangeDetail {
  if (typeof document === 'undefined') {
    return {
      mode: themeConfig.defaultMode,
      isDark: false,
      palette: themeConfig.defaultPalette,
      motionPaused: false,
    };
  }
  const root = document.documentElement;
  const mode = readStoredColorMode();
  const isDark = root.classList.contains('dark');
  const rawPalette = root.dataset.palette;
  const palette = isValidPaletteId(rawPalette) ? rawPalette : themeConfig.defaultPalette;
  const motionPaused = root.dataset.motion === 'reduced';
  return { mode, isDark, palette, motionPaused };
}

function getClientSnapshot(): M3ThemeSnapshot {
  const current = readDomTheme();
  if (
    cachedSnapshot &&
    cachedSnapshot.mode === current.mode &&
    cachedSnapshot.isDark === current.isDark &&
    cachedSnapshot.palette === current.palette &&
    cachedSnapshot.motionPaused === current.motionPaused
  ) {
    return cachedSnapshot;
  }
  cachedSnapshot = {
    mode: current.mode,
    isDark: current.isDark,
    palette: current.palette,
    motionPaused: current.motionPaused,
    mounted: true,
  };
  return cachedSnapshot;
}

function getServerSnapshot(): M3ThemeSnapshot {
  return SERVER_SNAPSHOT;
}

function dispatchThemeChange(detail: M3ThemeChangeDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<M3ThemeChangeDetail>(M3_THEME_CHANGE_EVENT, { detail }));
}

export function applyM3ColorMode(mode: ColorMode): M3ThemeChangeDetail {
  const root = document.documentElement;
  const isDark = resolveIsDarkForMode(mode);
  root.dataset.colorMode = mode;
  root.classList.toggle('dark', isDark);

  try {
    localStorage.setItem(themeConfig.storageKeys.mode, mode);
  } catch {
    // Ignore storage access errors in restricted privacy contexts
  }

  const next = readDomTheme();
  dispatchThemeChange(next);
  return next;
}

export function applyM3DarkMode(isDark: boolean): M3ThemeChangeDetail {
  return applyM3ColorMode(isDark ? 'dark' : 'light');
}

export function applyM3Palette(palette: M3PaletteId): M3ThemeChangeDetail {
  const root = document.documentElement;
  root.dataset.palette = palette;

  try {
    localStorage.setItem(themeConfig.storageKeys.palette, palette);
  } catch {
    // Ignore storage access errors in restricted privacy contexts
  }

  const next = readDomTheme();
  dispatchThemeChange(next);
  return next;
}

export function applyM3MotionPaused(paused: boolean): M3ThemeChangeDetail {
  const root = document.documentElement;
  if (paused) {
    root.dataset.motion = 'reduced';
  } else {
    delete root.dataset.motion;
  }

  try {
    localStorage.setItem(MOTION_STORAGE_KEY, paused ? 'reduced' : 'full');
  } catch {
    // Ignore storage access errors in restricted privacy contexts
  }

  const next = readDomTheme();
  dispatchThemeChange(next);
  return next;
}

function subscribeTheme(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleThemeChange = () => {
    onStoreChange();
  };

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key !== themeConfig.storageKeys.mode &&
      event.key !== themeConfig.storageKeys.palette &&
      event.key !== MOTION_STORAGE_KEY
    ) {
      return;
    }

    if (event.key === themeConfig.storageKeys.mode) {
      const nextMode = isValidColorMode(event.newValue) ? event.newValue : themeConfig.defaultMode;
      const isDark = resolveIsDarkForMode(nextMode);
      document.documentElement.dataset.colorMode = nextMode;
      document.documentElement.classList.toggle('dark', isDark);
    }

    if (event.key === themeConfig.storageKeys.palette && isValidPaletteId(event.newValue)) {
      document.documentElement.dataset.palette = event.newValue;
    }

    if (event.key === MOTION_STORAGE_KEY) {
      if (event.newValue === 'reduced') {
        document.documentElement.dataset.motion = 'reduced';
      } else {
        delete document.documentElement.dataset.motion;
      }
    }

    const synced = readDomTheme();
    dispatchThemeChange(synced);
    onStoreChange();
  };

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleMediaChange = (event: MediaQueryListEvent) => {
    let activeMode: ColorMode = themeConfig.defaultMode;
    try {
      const storedMode = localStorage.getItem(themeConfig.storageKeys.mode);
      if (isValidColorMode(storedMode)) {
        activeMode = storedMode;
      }
    } catch {
      const domMode = document.documentElement.dataset.colorMode;
      if (isValidColorMode(domMode)) {
        activeMode = domMode;
      }
    }

    if (activeMode !== 'system') return;

    document.documentElement.dataset.colorMode = 'system';
    document.documentElement.classList.toggle('dark', event.matches);
    const synced = readDomTheme();
    dispatchThemeChange(synced);
    onStoreChange();
  };

  window.addEventListener(M3_THEME_CHANGE_EVENT, handleThemeChange);
  window.addEventListener('storage', handleStorage);
  mediaQuery.addEventListener('change', handleMediaChange);

  return () => {
    window.removeEventListener(M3_THEME_CHANGE_EVENT, handleThemeChange);
    window.removeEventListener('storage', handleStorage);
    mediaQuery.removeEventListener('change', handleMediaChange);
  };
}

export function useM3Theme() {
  const snapshot = useSyncExternalStore(subscribeTheme, getClientSnapshot, getServerSnapshot);

  const setColorMode = useCallback((mode: ColorMode) => {
    applyM3ColorMode(mode);
  }, []);

  const cycleColorMode = useCallback(() => {
    const current = readDomTheme();
    applyM3ColorMode(getNextColorMode(current.mode));
  }, []);

  const setDarkMode = useCallback((isDark: boolean) => {
    applyM3DarkMode(isDark);
  }, []);

  const toggleDarkMode = useCallback(() => {
    const current = readDomTheme();
    applyM3DarkMode(!current.isDark);
  }, []);

  const setPalette = useCallback((palette: M3PaletteId) => {
    applyM3Palette(palette);
  }, []);

  const setMotionPaused = useCallback((paused: boolean) => {
    applyM3MotionPaused(paused);
  }, []);

  const toggleMotionPaused = useCallback(() => {
    const current = readDomTheme();
    applyM3MotionPaused(!current.motionPaused);
  }, []);

  return {
    mode: snapshot.mode,
    isDark: snapshot.isDark,
    palette: snapshot.palette,
    motionPaused: snapshot.motionPaused,
    mounted: snapshot.mounted,
    setColorMode,
    cycleColorMode,
    setDarkMode,
    toggleDarkMode,
    setPalette,
    setMotionPaused,
    toggleMotionPaused,
  };
}

/**
 * Combines the OS `prefers-reduced-motion` media preference with the user's
 * Material 3 Expressive Rail Pause/Play Animations toggle (`data-motion="reduced"`).
 */
export function useM3ReducedMotion(): boolean {
  const osReduced = useReducedMotion();
  const { motionPaused } = useM3Theme();
  return Boolean(osReduced) || motionPaused;
}
