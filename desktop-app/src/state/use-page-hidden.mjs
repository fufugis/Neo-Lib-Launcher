import { useSyncExternalStore } from 'react';

// Minimize and restore affect painting independently of game, tray and idle
// state. Subscribe only while a component needs the visibility signal.
function subscribe(listener) {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
}

const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

export function usePageHidden() {
  return useSyncExternalStore(subscribe, hidden, () => false);
}
