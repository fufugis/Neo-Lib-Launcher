import React from 'react';
import { motion, useDragControls, useMotionValue } from 'framer-motion';
import { GripVertical } from 'lucide-react';
import { POPUP_VIEWPORT_BOUNDS, renderForegroundPortal, UI_LAYERS } from '../ui/VisualBoundary';

// Both menus live outside the scrolling tree. Measure the actual menu, since
// optional actions, text size and the available window height all vary.
export default function LibraryActionMenu({ anchor, label, heading, testid, onClose, children }) {
  const ref = React.useRef(null);
  const controls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [bounds, setBounds] = React.useState(null);
  const close = React.useRef(onClose);
  React.useLayoutEffect(() => { close.current = onClose; });

  React.useLayoutEffect(() => {
    const node = ref.current;
    const origin = anchor.trigger || document.activeElement;
    const place = () => {
      const maxLeft = Math.max(12, window.innerWidth - node.offsetWidth - 12);
      const maxTop = Math.max(12, window.innerHeight - node.offsetHeight - 12);
      const left = Math.max(12, Math.min(anchor.x, maxLeft));
      const top = Math.max(12, Math.min(anchor.y, maxTop));
      x.set(0);
      y.set(0);
      setBounds({ left, top, drag: { left: 12 - left, top: 12 - top, right: maxLeft - left, bottom: maxTop - top } });
    };
    const outside = event => { if (!node.contains(event.target)) close.current(); };
    const escape = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close.current();
      if (origin?.isConnected) origin.focus({ preventScroll: true });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(node);
    node.querySelector('button')?.focus({ preventScroll: true });
    window.addEventListener('resize', place);
    window.addEventListener('keydown', escape, true);
    document.addEventListener('mousedown', outside, true);
    document.addEventListener('contextmenu', outside, true);
    document.addEventListener('focusin', outside, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('keydown', escape, true);
      document.removeEventListener('mousedown', outside, true);
      document.removeEventListener('contextmenu', outside, true);
      document.removeEventListener('focusin', outside, true);
    };
  }, [anchor, x, y]);

  function navigate(event) {
    event.stopPropagation();
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const items = Array.from(ref.current.querySelectorAll('button:enabled'));
    const index = items.indexOf(document.activeElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + step + items.length) % items.length;
    items[next]?.focus();
  }

  return renderForegroundPortal(
    <motion.div ref={ref} role="group" aria-label={label} data-controller-surface="popover" data-testid={testid}
      drag={Boolean(heading)} dragControls={controls} dragListener={false} dragMomentum={false}
      dragElastic={0} dragConstraints={bounds?.drag}
      initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.12 }}
      onClick={event => event.stopPropagation()} onMouseDown={event => event.stopPropagation()}
      onContextMenu={event => { event.preventDefault(); event.stopPropagation(); }} onKeyDown={navigate}
      style={{ position: 'fixed', top: bounds?.top, left: bounds?.left, x, y, width: heading ? 224 : 240, zIndex: UI_LAYERS.popup }}
      className={`${POPUP_VIEWPORT_BOUNDS} overflow-y-auto overscroll-contain rounded-lg hairline glass shadow-2xl py-1`}
    >
      {heading && <div onPointerDown={event => controls.start(event)} title="Drag to move"
        className="flex cursor-move touch-none select-none items-center gap-1 px-3 pt-1 pb-2 text-[10px] uppercase tracking-wider text-muted">
        <GripVertical size={10} /><span className="truncate">{heading}</span>
      </div>}
      {children}
    </motion.div>,
  );
}
