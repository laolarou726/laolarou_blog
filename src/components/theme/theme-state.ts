import { useCallback, useSyncExternalStore } from 'react';
import { isValidPaletteId, themeConfig, type M3PaletteId } from '@/theme/theme.config';

export interface M3ThemeChangeDetail {
  isDark: boolean;
  palette: M3PaletteId;
}

export interface M3ThemeSnapshot extends M3ThemeChangeDetail {
  mounted: boolean;
}

export const M3_THEME_CHANGE_EVENT = 'm3-theme-change';

const SERVER_SNAPSHOT: M3ThemeSnapshot = {
  isDark: false,
  palette: themeConfig.defaultPalette,
  mounted: false,
};

let cachedSnapshot: M3ThemeSnapshot | null = null;

function readDomTheme(): M3ThemeChangeDetail {
  if (typeof document === 'undefined') {
    return { isDark: false, palette: themeConfig.defaultPalette };
  }
  const root = document.documentElement;
  const isDark = root.classList.contains('dark');
  const rawPalette = root.dataset.palette;
  const palette = isValidPaletteId(rawPalette) ? rawPalette : themeConfig.defaultPalette;
  return { isDark, palette };
}

function getClientSnapshot(): M3ThemeSnapshot {
  const current = readDomTheme();
  if (
    cachedSnapshot &&
    cachedSnapshot.isDark === current.isDark &&
    cachedSnapshot.palette === current.palette
  ) {
    return cachedSnapshot;
  }
  cachedSnapshot = {
    isDark: current.isDark,
    palette: current.palette,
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

export function applyM3DarkMode(isDark: boolean): M3ThemeChangeDetail {
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);

  try {
    localStorage.setItem(themeConfig.storageKeys.mode, isDark ? 'dark' : 'light');
  } catch {
    // Ignore storage access errors in restricted privacy contexts
  }

  const next = readDomTheme();
  dispatchThemeChange(next);
  return next;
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
      event.key !== themeConfig.storageKeys.palette
    ) {
      return;
    }

    if (event.key === themeConfig.storageKeys.mode) {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark =
        event.newValue === 'dark' ? true : event.newValue === 'light' ? false : prefersDark;
      document.documentElement.classList.toggle('dark', isDark);
    }

    if (event.key === themeConfig.storageKeys.palette && isValidPaletteId(event.newValue)) {
      document.documentElement.dataset.palette = event.newValue;
    }

    const synced = readDomTheme();
    dispatchThemeChange(synced);
    onStoreChange();
  };

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleMediaChange = (event: MediaQueryListEvent) => {
    try {
      const storedMode = localStorage.getItem(themeConfig.storageKeys.mode);
      if (storedMode === 'light' || storedMode === 'dark') return;
    } catch {
      // Proceed with media query update
    }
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

  return {
    isDark: snapshot.isDark,
    palette: snapshot.palette,
    mounted: snapshot.mounted,
    setDarkMode,
    toggleDarkMode,
    setPalette,
  };
}
