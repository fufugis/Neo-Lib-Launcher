import React from 'react';
import { renderForegroundPortal } from './ui/VisualBoundary';
import { motion, AnimatePresence } from 'framer-motion';
import { X, GripHorizontal } from 'lucide-react';

/**
 * Movable modal.
 * - Backdrop click closes
 * - ESC closes
 * - Title bar acts as a drag handle (only the header pointer-downs start a drag)
 */
export default function Modal({ open, onClose, title, children, wide, testid, overlayStyle, panelClass, headerTools }) {
  const panelRef = React.useRef(null);
  const drag = React.useRef(null);
  React.useEffect(() => {
    if (!open) return undefined;
    const stop = () => { drag.current = null; };
    const resize = () => {
      stop();
      const panel = panelRef.current;
      if (panel) panel.style.translate = '';
    };
    window.addEventListener('resize', resize);
    window.addEventListener('blur', stop);
    return () => {
      stop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('blur', stop);
    };
  }, [open]);
  React.useEffect(() => {
    if (!open) return;
    const h = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [open, onClose]);

  // Read bounds only on an actual drag. CSS translate composes with the
  // existing scale and fade, without measuring the rest of the page on open.
  const start = event => {
    const panel = panelRef.current;
    if (!panel || drag.current || event.button !== 0 || !event.isPrimary) return;
    const {left,top} = panel.getBoundingClientRect();
    const bounds = panel.parentElement.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId, x: event.clientX - left, y: event.clientY - top,
      originX: bounds.left + panel.offsetLeft, originY: bounds.top + panel.offsetTop,
      minX: bounds.left, minY: bounds.top,
      maxX: bounds.right - panel.offsetWidth, maxY: bounds.bottom - panel.offsetHeight,
    };
  };
  const stopDrag = event => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };
  const move = event => {
    const active = drag.current;
    if (!active || event.pointerId !== active.id || !panelRef.current) return;
    if (!(event.buttons & 1)) return stopDrag(event);
    const x = Math.max(active.minX, Math.min(active.maxX, event.clientX - active.x));
    const y = Math.max(active.minY, Math.min(active.maxY, event.clientY - active.y));
    panelRef.current.style.translate = `${x - active.originX}px ${y - active.originY}px`;
  };
  if (typeof document === 'undefined') return null;

  return renderForegroundPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          data-testid={testid}
          data-controller-surface="modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, pointerEvents: 'auto' }}
          exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.1 } }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-[100] grid place-items-center bg-black/65 backdrop-blur-[2px]"
          onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}
          style={{ pointerEvents: 'auto', ...overlayStyle }}
        >
          <motion.div
            ref={panelRef}
            role={panelClass ? 'dialog' : undefined}
            aria-label={panelClass ? title : undefined}
            initial={{ scale: 0.96, y: 8, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.97, y: 6, opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className={
              'relative w-full max-h-[90vh] overflow-hidden rounded-2xl hairline bg-panel shadow-2xl ' +
              (panelClass || (wide === 'xl' ? 'max-w-6xl' : wide ? 'max-w-3xl' : 'max-w-md'))
            }
          >
            {/* Drag handle / title bar — only this starts a drag */}
            <div
              onPointerDown={start} onPointerMove={move} onPointerUp={stopDrag}
              onPointerCancel={stopDrag} onLostPointerCapture={stopDrag}
              style={{touchAction:'none'}}
              className="flex items-center justify-between border-b hairline px-5 py-3.5 cursor-move select-none"
              title="Drag to move"
            >
              <div className="flex items-center gap-2">
                <GripHorizontal size={13} className="text-muted/60" />
                <h2 className="font-display text-sm font-semibold tracking-wide uppercase">{title}</h2>
              </div>
              {headerTools}
              <button
                data-testid="modal-close-btn"
                onClick={onClose}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                title="Close (Esc)"
                className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink transition-colors"
              >
                <X size={14} />
              </button>
            </div>
            <div className="max-h-[calc(90vh-3.5rem)] overflow-y-auto">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
