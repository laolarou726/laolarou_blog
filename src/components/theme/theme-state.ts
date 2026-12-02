import { useCallback, useSyncExternalStore } from 'react';
import {
  resolvePaletteId,
  themeConfig,
  type ColorMode,
  type FluentPaletteId,
} from '@/theme/theme.config';

export const MOTION_STORAGE_KEY = themeConfig.storageKeys.motion;
export const FLUENT_THEME_CHANGE_EVENT = 'fluent-theme-change';

export interface FluentThemeChangeDetail {
  mode: ColorMode;
  isDark: boolean;
  palette: FluentPaletteId;
  motionPaused: boolean;
}

export interface FluentThemeSnapshot extends FluentThemeChangeDetail {
  mounted: boolean;
}

const SERVER_SNAPSHOT: FluentThemeSnapshot = {
  mode: themeConfig.defaultMode,
  isDark: false,
  palette: themeConfig.defaultPalette,
  motionPaused: false,
  mounted: false,
};

let cachedSnapshot: FluentThemeSnapshot | null = null;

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

function readDomTheme(): FluentThemeChangeDetail {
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
  const palette = resolvePaletteId(root.dataset.palette);
  const motionPaused = root.dataset.motion === 'reduced';
  return { mode, isDark, palette, motionPaused };
}

function getClientSnapshot(): FluentThemeSnapshot {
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

function getServerSnapshot(): FluentThemeSnapshot {
  return SERVER_SNAPSHOT;
}

function dispatchThemeChange(detail: FluentThemeChangeDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<FluentThemeChangeDetail>(FLUENT_THEME_CHANGE_EVENT, { detail }),
  );
}

export function applyFluentColorMode(mode: ColorMode): FluentThemeChangeDetail {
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

export function applyFluentDarkMode(isDark: boolean): FluentThemeChangeDetail {
  return applyFluentColorMode(isDark ? 'dark' : 'light');
}

export function applyFluentPalette(palette: FluentPaletteId): FluentThemeChangeDetail {
  const root = document.documentElement;
  const resolved = resolvePaletteId(palette);
  root.dataset.palette = resolved;

  try {
    localStorage.setItem(themeConfig.storageKeys.palette, resolved);
  } catch {
    // Ignore storage access errors in restricted privacy contexts
  }

  const next = readDomTheme();
  dispatchThemeChange(next);
  return next;
}

export function applyFluentMotionPaused(paused: boolean): FluentThemeChangeDetail {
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

    if (event.key === themeConfig.storageKeys.palette) {
      document.documentElement.dataset.palette = resolvePaletteId(event.newValue);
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

  window.addEventListener(FLUENT_THEME_CHANGE_EVENT, handleThemeChange);
  window.addEventListener('storage', handleStorage);
  document.addEventListener('astro:after-swap', handleThemeChange);
  mediaQuery.addEventListener('change', handleMediaChange);

  return () => {
    window.removeEventListener(FLUENT_THEME_CHANGE_EVENT, handleThemeChange);
    window.removeEventListener('storage', handleStorage);
    document.removeEventListener('astro:after-swap', handleThemeChange);
    mediaQuery.removeEventListener('change', handleMediaChange);
  };
}

export function useFluentTheme() {
  const snapshot = useSyncExternalStore(subscribeTheme, getClientSnapshot, getServerSnapshot);

  const setColorMode = useCallback((mode: ColorMode) => {
    applyFluentColorMode(mode);
  }, []);

  const cycleColorMode = useCallback(() => {
    const current = readDomTheme();
    applyFluentColorMode(getNextColorMode(current.mode));
  }, []);

  const setDarkMode = useCallback((isDark: boolean) => {
    applyFluentDarkMode(isDark);
  }, []);

  const toggleDarkMode = useCallback(() => {
    const current = readDomTheme();
    applyFluentDarkMode(!current.isDark);
  }, []);

  const setPalette = useCallback((palette: FluentPaletteId) => {
    applyFluentPalette(palette);
  }, []);

  const setMotionPaused = useCallback((paused: boolean) => {
    applyFluentMotionPaused(paused);
  }, []);

  const toggleMotionPaused = useCallback(() => {
    const current = readDomTheme();
    applyFluentMotionPaused(!current.motionPaused);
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

function subscribeOsReducedMotion(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', onChange);
  return () => {
    mq.removeEventListener('change', onChange);
  };
}

function getOsReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getOsReducedMotionServerSnapshot(): boolean {
  return false;
}

/**
 * Combines the OS `prefers-reduced-motion` media preference with the user's
 * manual Reduced Motion preference (`data-motion="reduced"`).
 */
export function useFluentReducedMotion(): boolean {
  const osReduced = useSyncExternalStore(
    subscribeOsReducedMotion,
    getOsReducedMotionSnapshot,
    getOsReducedMotionServerSnapshot,
  );
  const { motionPaused } = useFluentTheme();
  return osReduced || motionPaused;
}
