import React from 'react';

// Observe one group at a time within the actual pane. Category animations,
// multiple columns and variable row heights can all change its visible area.
const observers = new WeakMap();
function watch(node, notify) {
  const root = node.closest('[data-testid="sidebar-tree"], [data-testid="library-cover-wall"], [data-testid="storage-results-list"]');
  if (!root || typeof IntersectionObserver === 'undefined') {
    notify(true);
    return;
  }
  let pool = observers.get(root);
  if (!pool) {
    const callbacks = new Map();
    const observer = new IntersectionObserver(entries => {
      // Keep an intentional jump to the end at the end when long titles
      // above the last row turn out to need another line.
      const atEnd = root.scrollTop > 0 && root.scrollHeight - root.scrollTop - root.clientHeight < 2;
      for (const entry of entries) callbacks.get(entry.target)?.(entry.isIntersecting, atEnd ? root : null);
    }, { root, rootMargin: '480px 0px' });
    pool = { callbacks, observer };
    observers.set(root, pool);
  }
  pool.callbacks.set(node, notify);
  pool.observer.observe(node);
  return () => {
    pool.observer.unobserve(node);
    pool.callbacks.delete(node);
    if (!pool.callbacks.size) {
      pool.observer.disconnect();
      observers.delete(root);
    }
  };
}

const gridStyle = { display: 'grid', gridColumn: '1 / -1', gridTemplateColumns: 'subgrid', gap: 'inherit' };
const listStyle = { display: 'flow-root' };

function GameBlock({ games, start, end, columns, grid, estimate, children, initial }) {
  const ref = React.useRef(null);
  const [near, setNear] = React.useState(initial);
  const [focused, setFocused] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const mounted = near || focused || dragging;
  const entrance = React.useRef(initial);
  React.useLayoutEffect(() => { if (!mounted) entrance.current = false; }, [mounted]);
  const height = React.useRef(null);
  // A filter or reorder may detach a focused row without a native blur.
  React.useLayoutEffect(() => {
    if (focused && !ref.current.contains(document.activeElement) && !ref.current.querySelector('[aria-expanded="true"]')) {
      setFocused(false);
    }
  }, [games, focused]);
  const rows = Math.ceil((end - start) / columns);
  const expected = estimate(rows);
  const endAnchor = React.useRef(null);
  React.useLayoutEffect(() => watch(ref.current, (visible, root) => {
    endAnchor.current = visible && root ? { root, top: root.scrollTop } : null;
    setNear(visible);
  }), []);
  React.useLayoutEffect(() => {
    const pin = endAnchor.current;
    if (mounted && pin && pin.root.scrollTop >= pin.top - 1) pin.root.scrollTop = pin.root.scrollHeight;
    endAnchor.current = null;
  }, [mounted]);
  React.useLayoutEffect(() => {
    if (!mounted || typeof expected === 'string' || typeof ResizeObserver === 'undefined') return;
    const node = ref.current;
    const resize = new ResizeObserver(entries => {
      const box = entries[0].borderBoxSize[0];
      if (box.blockSize > 0) height.current = { expected, value: box.blockSize };
    });
    resize.observe(node);
    return () => resize.disconnect();
  }, [mounted, expected]);

  // With two-line titles the actual size can exceed the initial estimate.
  // Leave the measured extent behind to keep the scrollbar stable. Responsive
  // cover grids use a percentage spacer that follows the pane even when hidden.
  const base = grid ? gridStyle : listStyle;
  const measured = height.current;
  const spacer = typeof expected === 'string' ? { paddingBottom: expected }
    : { height: measured?.expected === expected ? measured.value : expected };
  return <div ref={ref} data-game-block={start} style={mounted ? base : { ...base, ...spacer }}
    onFocusCapture={() => setFocused(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    onDragStartCapture={() => setDragging(true)} onDragEndCapture={() => setDragging(false)}>
    {mounted && games.slice(start, end).map((game, index) => children(game, start + index, entrance.current))}
  </div>;
}

export function estimateGameRow(size, rowGap, showSubcatStrip, iconPosition) {
  const padding = 2 * Math.max(0, 6 + Math.min(0, rowGap) + (size.id === 'big' ? 2 : 0));
  const text = size.font * 1.22 + (showSubcatStrip && size.id !== 'small' ? 19.75 : 0);
  return Math.max(size.rowH, padding + Math.max(iconPosition === 'none' ? 0 : size.icon, text)) + rowGap;
}

export default function GameBlocks({ games, columns = 1, grid = false, rows = 14, estimate, eager = true, children }) {
  const step = columns * rows;
  if (!games.length || (eager && games.length <= step)) return games.map((game, i) => children(game, i, true));
  const blocks = [];
  for (let start = 0; start < games.length; start += step) {
    blocks.push(<GameBlock key={start} games={games} start={start} end={Math.min(start + step, games.length)}
      columns={columns} grid={grid} estimate={estimate} initial={eager && start === 0}>{children}</GameBlock>);
  }
  return blocks;
}
