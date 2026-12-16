import { useEffect, useState } from 'react';
import { glanceAt } from './attention.mjs';

const focusTarget = '[data-mascot-interest], [data-neolib-launch]';
const targetFor = node => node?.closest?.(focusTarget);

// Listen at boundaries only. Crossing a row's icon, text and menu should
// count as one visit, and scrolling past a row should never start a reaction.
export function useMascotGlance(active, body) {
  const [glance, setGlance] = useState(null);
  useEffect(() => {
    if (!active) return;
    let dwell, release;
    function settle() {
      release = undefined;
      setGlance(null);
    }
    function clear() {
      window.clearTimeout(dwell);
      dwell = undefined;
      if (release) { window.clearTimeout(release); settle(); }
    }
    function enter(event) {
      const target = targetFor(event.target);
      if (!target || target === targetFor(event.relatedTarget) || event.buttons) return;
      const selected = event.type === 'click';
      const control = event.target.closest('button, [role="button"]');
      if (selected && (!['game', 'favourite'].includes(target.dataset.mascotInterest)
        || (control && control !== target && target.contains(control)))) return;
      window.clearTimeout(dwell);
      const react = () => {
        dwell = undefined;
        if (!target.isConnected || !body.current || target.matches(':disabled, [aria-disabled="true"]')) return;
        const rect = target.getBoundingClientRect();
        if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= window.innerHeight) return;
        const kind = target.dataset.mascotInterest || 'launch';
        setGlance(glanceAt(kind, rect, body.current.getBoundingClientRect()));
        window.clearTimeout(release);
        release = window.setTimeout(settle, 2100);
      };
      if (selected) react();
      else dwell = window.setTimeout(react, event.type === 'focusin' ? 230 : 400);
    }
    function leave(event) {
      const target = targetFor(event.target);
      if (!target || target === targetFor(event.relatedTarget)) return;
      window.clearTimeout(dwell);
      if (!release) return;
      window.clearTimeout(release);
      release = window.setTimeout(settle, 240);
    }
    const handlers = { click: enter, pointerover: enter, pointerout: leave, focusin: enter, focusout: leave, scroll: clear, pointerdown: clear };
    for (const [type, fn] of Object.entries(handlers)) document.addEventListener(type, fn, true);
    window.addEventListener('blur', clear);
    return () => {
      for (const [type, fn] of Object.entries(handlers)) document.removeEventListener(type, fn, true);
      window.removeEventListener('blur', clear);
      clear();
    };
  }, [active, body]);
  return active ? glance : null;
}

// Keep one timer alive, even during rapid typing. Only a change between
// sleeping and awake needs to render anything.
export function useMascotNap(active) {
  const [asleep, setAsleep] = useState(false);
  useEffect(() => {
    if (!active) { setAsleep(false); return; }
    const quietPeriod = 150_000;
    let timer, sleeping = false, last = Date.now();
    function check() {
      const remaining = quietPeriod - (Date.now() - last);
      if (remaining > 0) timer = window.setTimeout(check, remaining);
      else { sleeping = true; setAsleep(true); }
    }
    function wake() {
      last = Date.now();
      if (!sleeping) return;
      sleeping = false;
      setAsleep(false);
      timer = window.setTimeout(check, quietPeriod);
    }
    const events = ['pointerdown', 'pointerover', 'keydown', 'focusin', 'wheel'];
    for (const type of events) document.addEventListener(type, wake, { capture: true, passive: true });
    timer = window.setTimeout(check, quietPeriod);
    return () => {
      for (const type of events) document.removeEventListener(type, wake, true);
      window.clearTimeout(timer);
    };
  }, [active]);
  return active && asleep;
}
