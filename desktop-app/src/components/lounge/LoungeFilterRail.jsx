import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Only show paging controls when the enabled filters actually overflow.
// Observe the buttons too, so changing viewing distance or a label remeasures.
export default function LoungeFilterRail({ children, motion }) {
  const rail = React.useRef(null);
  const [edges, setEdges] = React.useState(0);
  React.useLayoutEffect(() => {
    const strip = rail.current.querySelector('nav');
    const sync = () => {
      const start = strip.scrollLeft;
      const end = strip.scrollWidth - strip.clientWidth - start;
      setEdges((start > 1 ? 1 : 0) | (end > 1 ? 2 : 0));
    };
    const observer = new ResizeObserver(sync);
    const observe = () => {
      observer.disconnect();
      observer.observe(strip);
      for (const child of strip.children) observer.observe(child);
      sync();
    };
    const changes = new MutationObserver(observe);
    observe();
    changes.observe(strip, { childList: true });
    strip.addEventListener('scroll', sync, { passive: true });
    return () => {
      observer.disconnect();
      changes.disconnect();
      strip.removeEventListener('scroll', sync);
    };
  }, []);
  function page(direction) {
    const strip = rail.current.querySelector('nav');
    const instant = motion === 'off' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollBy({ left: direction * strip.clientWidth * 0.8, behavior: instant ? 'instant' : 'smooth' });
  }
  return <div className="lounge-filter-rail" ref={rail} data-edges={edges}>
    {children}
    {!!edges && <>
      <button type="button" aria-label="Previous filters" disabled={!(edges & 1)} onClick={() => page(-1)}><ChevronLeft size={20} /></button>
      <button type="button" aria-label="More filters" disabled={!(edges & 2)} onClick={() => page(1)}><ChevronRight size={20} /></button>
    </>}
  </div>;
}
