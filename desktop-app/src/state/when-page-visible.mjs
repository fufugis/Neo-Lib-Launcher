// Run one due task. Repeated visibility changes must not replay completed work.
// The returned cleanup cancels either the pending listener or the started task.
export function whenPageVisible(start, page = document) {
  let cleanup;
  const run = () => {
    if (page.visibilityState === 'hidden') return;
    page.removeEventListener('visibilitychange', run);
    cleanup = start();
  };
  if (page.visibilityState === 'hidden') page.addEventListener('visibilitychange', run);
  else run();
  return () => {
    page.removeEventListener('visibilitychange', run);
    if (typeof cleanup === 'function') cleanup();
  };
}
