import { lazy, Suspense, useEffect, useState } from 'react';

const LazySearchModal = lazy(() =>
  import('./SearchModal').then((mod) => ({ default: mod.SearchModal })),
);

export const OPEN_SEARCH_MODAL_EVENT = 'open-search-modal';

export interface SearchModalLauncherProps {
  indexUrl?: string;
  placeholder?: string;
}

/**
 * Lightweight launcher island that defers downloading Radix Dialog, search engine,
 * and SearchModal UI until the user presses Cmd/Ctrl+K or clicks a search trigger.
 */
export function SearchModalLauncher({ indexUrl, placeholder }: SearchModalLauncherProps) {
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (activated) return undefined;

    const activate = () => {
      setActivated(true);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        activate();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(OPEN_SEARCH_MODAL_EVENT, activate);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(OPEN_SEARCH_MODAL_EVENT, activate);
    };
  }, [activated]);

  if (!activated) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <LazySearchModal defaultOpen={true} indexUrl={indexUrl} placeholder={placeholder} />
    </Suspense>
  );
}
