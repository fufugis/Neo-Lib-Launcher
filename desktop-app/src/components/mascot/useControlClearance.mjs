import { useEffect, useState } from 'react';

const interactive = 'button, a[href], input, textarea, select, [role="button"], [role="slider"], [role="link"], [tabindex="0"]';
const inBox = (x, y, box, gap = 0) => x >= box.left - gap && x <= box.right + gap && y >= box.top - gap && y <= box.bottom + gap;

export function clearPosition(body, target, width, height) {
  const gap = 18;
  const choices = [
    { x: 0, y: target.top - body.bottom - gap },
    { x: target.left - body.right - gap, y: 0 },
    { x: target.right - body.left + gap, y: 0 },
    { x: 0, y: target.bottom - body.top + gap },
  ].filter(({ x, y }) => body.top + y >= 42 && body.bottom + y <= height - 55
    && body.left + x >= 10 && body.right + x <= width - 10);
  return choices.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0] || null;
}

// Inspect the stack only on entry, never on every pixel across the library.
// The middle of the character is reserved for deliberate talk and drag.
export default function useControlClearance(enabled, bodyRef, drag, width, height, scale) {
  const [offset, setOffset] = useState(null);
  useEffect(() => {
    const body = bodyRef.current;
    if (!enabled || !body) return;
    let hold, timer;
    function release() {
      window.clearTimeout(timer);
      document.removeEventListener('pointermove', follow, true);
      if (hold) setOffset(null);
      hold = null;
    }
    function follow(event) {
      if (!hold || hold.keyboard) return;
      const near = inBox(event.clientX, event.clientY, hold.body, 18)
        || inBox(event.clientX, event.clientY, hold.target, 10);
      if (near || event.buttons) { window.clearTimeout(timer); timer = null; }
      else if (!timer) timer = window.setTimeout(release, 440);
    }
    function yieldTo(target, rect, keyboard) {
      if (!target || target.matches(':disabled, [aria-disabled="true"]') || drag.current) return;
      const box = target.getBoundingClientRect();
      if (box.bottom <= rect.top || box.right <= rect.left || box.top >= rect.bottom || box.left >= rect.right) return;
      const next = clearPosition(rect, box, width, height);
      if (!next) return;
      hold = { body: rect, target: box, keyboard, control: target };
      setOffset(next);
      if (!keyboard) document.addEventListener('pointermove', follow, true);
    }
    function approach(event) {
      if (hold || drag.current || event.buttons || event.pointerType === 'touch') return;
      const { clientX: x, clientY: y } = event;
      const rect = body.getBoundingClientRect();
      if (!inBox(x, y, rect)) return;
      const dx = (x - rect.left) / rect.width - .5;
      const dy = (y - rect.top) / rect.height - .5;
      if (Math.abs(dx) < .31 && Math.abs(dy) < .36) return;
      const below = document.elementsFromPoint(x, y).find(el => !el.closest('[data-testid="fungist-mascot"]'));
      yieldTo(below?.closest(interactive), rect, false);
    }
    function focus(event) {
      if (hold && !hold.keyboard && hold.control.contains(event.target)) return;
      if (hold) release();
      if (event.target.closest?.('[data-testid="fungist-mascot"]')) return;
      const control = event.target.closest?.(interactive);
      if (control?.matches(':focus-visible')) yieldTo(control, body.getBoundingClientRect(), true);
    }
    function blur() { if (hold?.keyboard) release(); }
    body.addEventListener('pointerenter', approach);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', blur);
    window.addEventListener('blur', release);
    return () => {
      body.removeEventListener('pointerenter', approach);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', blur);
      window.removeEventListener('blur', release);
      release();
    };
  }, [enabled, bodyRef, drag, width, height, scale]);
  return enabled ? offset : null;
}
