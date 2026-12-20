import { useSyncExternalStore } from 'react';
import {
  PAWSH_BACKDROP_MODES,
  PAWSH_THEME_IDS,
  getPawshTheme,
  type PawshBackdropMode,
  type PawshThemeId,
} from '@/data/pawsh';

export const PAWSH_THEME_STORAGE_KEY = 'pawsh-page-theme';
export const PAWSH_BACKDROP_STORAGE_KEY = 'pawsh-page-backdrop';
export const PAWSH_ASCII_PAUSED_KEY = 'pawsh-ascii-paused';

const CHANGE_EVENT = 'pawsh-theme-change';

export interface PawshThemeState {
  themeId: PawshThemeId;
  backdrop: PawshBackdropMode;
  asciiPaused: boolean;
}

const DEFAULT_STATE: PawshThemeState = {
  themeId: 'pawsh-obsidian',
  backdrop: 'acrylic',
  asciiPaused: false,
};

function isValidThemeId(value: string | null | undefined): value is PawshThemeId {
  return typeof value === 'string' && (PAWSH_THEME_IDS as readonly string[]).includes(value);
}

function isValidBackdrop(value: string | null | undefined): value is PawshBackdropMode {
  return typeof value === 'string' && (PAWSH_BACKDROP_MODES as readonly string[]).includes(value);
}

export function getStoredPawshState(): PawshThemeState {
  if (typeof document === 'undefined') return DEFAULT_STATE;
  const root = document.documentElement;
  const domTheme = root.dataset.pawshTheme;
  const domBackdrop = root.dataset.pawshBackdrop;
  const domPaused = root.dataset.pawshAsciiPaused === 'true';

  if (isValidThemeId(domTheme) && isValidBackdrop(domBackdrop)) {
    return {
      themeId: domTheme,
      backdrop: domBackdrop,
      asciiPaused: domPaused,
    };
  }

  try {
    const storedTheme = localStorage.getItem(PAWSH_THEME_STORAGE_KEY);
    const storedBackdrop = localStorage.getItem(PAWSH_BACKDROP_STORAGE_KEY);
    const storedPaused = localStorage.getItem(PAWSH_ASCII_PAUSED_KEY) === 'true';
    return {
      themeId: isValidThemeId(storedTheme) ? storedTheme : DEFAULT_STATE.themeId,
      backdrop: isValidBackdrop(storedBackdrop) ? storedBackdrop : DEFAULT_STATE.backdrop,
      asciiPaused: storedPaused,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function emitStateChange(state: PawshThemeState): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<PawshThemeState>(CHANGE_EVENT, { detail: state }));
}

export function setPawshTheme(themeId: PawshThemeId): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const theme = getPawshTheme(themeId);
  root.dataset.pawshTheme = theme.id;
  root.dataset.pawshIsLight = theme.isLight ? 'true' : 'false';
  try {
    localStorage.setItem(PAWSH_THEME_STORAGE_KEY, theme.id);
  } catch {
    // Ignore storage errors
  }
  emitStateChange(getStoredPawshState());
}

export function setPawshBackdrop(backdrop: PawshBackdropMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.pawshBackdrop = backdrop;
  try {
    localStorage.setItem(PAWSH_BACKDROP_STORAGE_KEY, backdrop);
  } catch {
    // Ignore storage errors
  }
  emitStateChange(getStoredPawshState());
}

export function setPawshAsciiPaused(paused: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (paused) {
    root.dataset.pawshAsciiPaused = 'true';
  } else {
    delete root.dataset.pawshAsciiPaused;
  }
  try {
    localStorage.setItem(PAWSH_ASCII_PAUSED_KEY, paused ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
  emitStateChange(getStoredPawshState());
}

export function cyclePawshTheme(): PawshThemeId {
  const current = getStoredPawshState().themeId;
  const idx = PAWSH_THEME_IDS.indexOf(current);
  const next = PAWSH_THEME_IDS[(idx + 1) % PAWSH_THEME_IDS.length] ?? 'pawsh-obsidian';
  setPawshTheme(next);
  return next;
}

export function cyclePawshBackdrop(): PawshBackdropMode {
  const current = getStoredPawshState().backdrop;
  const idx = PAWSH_BACKDROP_MODES.indexOf(current);
  const next = PAWSH_BACKDROP_MODES[(idx + 1) % PAWSH_BACKDROP_MODES.length] ?? 'acrylic';
  setPawshBackdrop(next);
  return next;
}

function subscribePawshThemeState(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleChange = () => {
    onStoreChange();
  };

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === PAWSH_THEME_STORAGE_KEY ||
      event.key === PAWSH_BACKDROP_STORAGE_KEY ||
      event.key === PAWSH_ASCII_PAUSED_KEY
    ) {
      onStoreChange();
    }
  };

  window.addEventListener(CHANGE_EVENT, handleChange);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handleChange);
    window.removeEventListener('storage', handleStorage);
  };
}

let cachedSnapshot: PawshThemeState = DEFAULT_STATE;

function getClientSnapshot(): PawshThemeState {
  const next = getStoredPawshState();
  if (
    next.themeId !== cachedSnapshot.themeId ||
    next.backdrop !== cachedSnapshot.backdrop ||
    next.asciiPaused !== cachedSnapshot.asciiPaused
  ) {
    cachedSnapshot = next;
  }
  return cachedSnapshot;
}

function getServerSnapshot(): PawshThemeState {
  return DEFAULT_STATE;
}

export function usePawshThemeState(): PawshThemeState {
  return useSyncExternalStore(subscribePawshThemeState, getClientSnapshot, getServerSnapshot);
}
