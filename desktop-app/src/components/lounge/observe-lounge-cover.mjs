// Share one observer per scrolling surface. Keep every button available to
// focus and carousel geometry, but only mount artwork near the viewport.
const observers = new WeakMap();
export function observeLoungeCover(node, browser, setVisible) {
  const root = node?.closest(browser ? '.lounge-browser-shelf' : '.lounge-main-content');
  if (!root || !window.IntersectionObserver) {
    setVisible(true);
    return;
  }
  let group = observers.get(root);
  if (!group) {
    const handlers = new Map();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) handlers.get(entry.target)?.(entry.isIntersecting);
    }, { root, rootMargin: '1000px' });
    group = { observer, handlers };
    observers.set(root, group);
  }
  group.handlers.set(node, setVisible);
  group.observer.observe(node);
  return () => {
    group.handlers.delete(node);
    group.observer.unobserve(node);
    if (!group.handlers.size) {
      group.observer.disconnect();
      observers.delete(root);
    }
  };
}
