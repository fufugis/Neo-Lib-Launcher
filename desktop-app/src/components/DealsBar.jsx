import { usePageHidden } from '../state/use-page-hidden.mjs';
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Tag, ExternalLink, Grid3x3, Flame } from 'lucide-react';
import { wrapDealUrl } from '../lib/deals';
import FriendsPanel from './FriendsPanel';

// Platform metadata for the deal badge overlay on each card image.
// Colors mirror each store's brand accent so users spot the source instantly.
const PLATFORM_META = {
  steam:           { label: 'STEAM',  bg: 'linear-gradient(135deg,#1b2838 0%,#2a475e 100%)', color: '#66c0f4' },
  epic:            { label: 'EPIC',   bg: 'linear-gradient(135deg,#0e0e10 0%,#313131 100%)', color: '#ffffff' },
  gog:             { label: 'GOG',    bg: 'linear-gradient(135deg,#6a1b9a 0%,#8e24aa 100%)', color: '#e1bee7' },
  'instant-gaming':{ label: 'IG',     bg: 'linear-gradient(135deg,#d63920 0%,#f26e50 100%)', color: '#ffe1d5' },
  fanatical:       { label: 'FAN',    bg: 'linear-gradient(135deg,#0a5cff 0%,#38a1ff 100%)', color: '#dbeaff' },
  ea:              { label: 'EA',     bg: 'linear-gradient(135deg,#ff2d2d 0%,#ff6f6f 100%)', color: '#fff' },
  ubisoft:         { label: 'UBI',    bg: 'linear-gradient(135deg,#0084ff 0%,#41c1ff 100%)', color: '#fff' },
};

function PlatformBadge({ platform, size = 'md' }) {
  const meta = PLATFORM_META[platform];
  if (!meta) return null;
  const tiny = size === 'sm';
  return (
    <span
      className="absolute left-1 top-1 rounded font-bold uppercase tracking-widest shadow-lg"
      style={{
        background: meta.bg,
        color: meta.color,
        fontSize: tiny ? 8 : 9,
        padding: tiny ? '1px 4px' : '2px 5px',
        letterSpacing: '0.1em',
        border: '1px solid rgba(255,255,255,0.14)',
      }}
      data-testid={`platform-badge-${platform}`}
    >
      {meta.label}
    </span>
  );
}

/**
 * DealsBar — a deliberately small, clearly labelled sponsored rail.
 * Pulls from Epic free games + Steam specials + Instant Gaming hot deals via
 * Electron IPC `fetchDeals`. Affiliate ID is automatically wrapped into links.
 *
 * "View all" pill opens a small popover above the bar with every deal in a
 * scrollable grid — opt-in, hidden until clicked, so the bar stays subtle.
 *
 * It stays present as a small, clearly labelled sponsored rail.
 */
export default function DealsBar({ settings = {}, resting = false, launcherClientPaths = {}, onUpdateLauncherClientPaths }) {
  const pageHidden = usePageHidden();
  const [items, setItems] = React.useState([]);
  const [idx, setIdx] = React.useState(0);
  const [allOpen, setAllOpen] = React.useState(false);

  // Fetch once on mount
  React.useEffect(() => {
    if (resting || typeof window === 'undefined' || !window.api?.fetchDeals) return undefined;
    let cancelled = false;
    window.api.fetchDeals().then((arr) => {
      if (!cancelled && Array.isArray(arr)) setItems(arr);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [resting]);

  // Rotate every 8s
  React.useEffect(() => {
    if (resting || pageHidden || items.length < 2) return undefined;
    const t = setInterval(() => setIdx((i) => (i + 1) % items.length), 8000);
    return () => clearInterval(t);
  }, [items.length, resting, pageHidden]);

  // Keep the rail in the layout even while the optional deal sources are
  // offline. It owns the fixed Launchers control and should never jump away.
  const d = items[idx] || {
    id: 'sponsor-placeholder', platform: '', title: 'Sponsored discoveries load here',
    subtitle: 'Deals and free games, kept intentionally subtle.', priceText: 'SOON', url: '',
  };
  const url = d.url ? wrapDealUrl(d.url, settings.affiliate || {}) : '';

  const open = () => {
    if (!url) return;
    if (window.api?.openExternal) window.api.openExternal(url);
    else window.open(url, '_blank');
  };

  const openDealUrl = (rawUrl) => {
    const wrapped = wrapDealUrl(rawUrl, settings.affiliate || {});
    if (window.api?.openExternal) window.api.openExternal(wrapped);
    else window.open(wrapped, '_blank');
  };

  return (
    <div
      data-testid="deals-bar"
      className="relative z-20 flex h-[52px] shrink-0 items-center justify-center gap-2 border-t hairline px-4 glass-soft"
      style={{}}
    >
      {/* Sponsored label */}
      <div className="hidden min-[560px]:flex items-center gap-1.5 text-[9px] uppercase tracking-[0.22em] text-muted/80">
        <Tag size={9} /> Sponsored
      </div>

      {/* Rotating deal content */}
      <div className="relative h-8 w-[min(640px,55vw)] min-w-[180px] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.button
            key={d.id}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={open}
            className="absolute inset-0 flex w-full items-center gap-3 text-left hover:bg-[rgb(var(--accent)/0.06)] rounded transition-colors px-1"
            data-testid={`deal-${d.platform}`}
          >
            <div className="relative h-7 w-12 shrink-0 overflow-hidden rounded hairline bg-surface/60">
              {d.image && <img src={d.image} alt="" className="h-full w-full object-cover" />}
              <PlatformBadge platform={d.platform} size="sm" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[11px] font-semibold text-ink">{d.title}</div>
              <div className="hidden truncate text-[10px] text-muted min-[720px]:block">{d.subtitle}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {d.originalPrice && d.priceText !== d.originalPrice && (
                <span className="text-[10px] text-muted/60 line-through">{d.originalPrice}</span>
              )}
              <span
                className={
                  'rounded-full px-2.5 py-1 text-[10.5px] font-bold ' +
                  (d.priceText === 'FREE'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-[rgb(var(--accent)/0.18)] text-[rgb(var(--accent))]')
                }
              >
                {d.priceText}
              </span>
              <ExternalLink size={11} className="text-muted/60" />
            </div>
          </motion.button>
        </AnimatePresence>
      </div>

      {/* Indicator dots */}
      <div className="hidden gap-1 md:flex">
        {items.slice(0, Math.min(items.length, 6)).map((_, i) => (
          <span
            key={i}
            className="h-1 rounded-full transition-all"
            style={{
              width: i === idx % Math.min(items.length, 6) ? 12 : 4,
              background: i === idx % Math.min(items.length, 6) ? 'rgb(var(--accent))' : 'rgb(var(--border))',
            }}
          />
        ))}
      </div>

      {/* View all — punchier pill with a subtle pulse to nudge discovery */}
      <motion.button
        data-testid="deals-bar-view-all"
        onClick={() => setAllOpen((o) => !o)}
        title={`View all ${items.length} deals`}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.96 }}
        data-deals-pulse={!allOpen && !resting && !pageHidden || undefined}
        className="relative flex items-center gap-1.5 rounded-full px-2.5 h-6 text-[10px] font-bold uppercase tracking-wider text-white"
        style={{
          background: allOpen
            ? 'linear-gradient(135deg, rgb(var(--accent)) 0%, rgb(var(--accent-2)) 100%)'
            : 'linear-gradient(135deg, rgb(var(--accent)/0.85) 0%, rgb(var(--accent-2)/0.85) 100%)',
          boxShadow: allOpen
            ? '0 0 18px -2px rgb(var(--accent)/0.7)'
            : '0 0 10px -3px rgb(var(--accent)/0.5)',
        }}
      >
        <Flame size={11} className="drop-shadow" />
        <span>All {items.length}</span>
      </motion.button>

      {/* Launchers live at the far edge of the permanent sponsor rail, not in a
          game detail page. They remain one click away from every library view. */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2">
        <FriendsPanel
          manualPaths={launcherClientPaths}
          onUpdateManualPaths={onUpdateLauncherClientPaths}
          resting={resting || pageHidden}
          variant="footer"
        />
      </div>

      {/* All-deals popover — opens above the bar, click outside to dismiss */}
      <AnimatePresence>
        {allOpen && (
          <>
            <div
              className="fixed inset-0 z-[58]"
              onClick={() => setAllOpen(false)}
              data-testid="deals-popover-backdrop"
            />
            <motion.div
              initial={{ y: 12, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 12, opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="absolute bottom-[58px] right-4 z-[60] w-[min(420px,calc(100vw-2rem))] max-h-[60vh] overflow-hidden rounded-xl hairline shadow-2xl"
              style={{ backgroundColor: 'rgb(var(--panel) / 0.97)', backdropFilter: 'blur(14px) saturate(140%)' }}
              data-testid="deals-popover"
            >
              <div className="flex items-center justify-between border-b hairline px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <Tag size={11} className="text-[rgb(var(--accent))]" />
                  <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em]">
                    All deals · {items.length}
                  </span>
                </div>
                <button
                  data-testid="deals-popover-close"
                  onClick={() => setAllOpen(false)}
                  className="grid h-6 w-6 place-items-center rounded text-muted hover:text-ink hover:bg-surface/60"
                >
                  <X size={12} />
                </button>
              </div>
              <div className="max-h-[52vh] overflow-y-auto p-2.5 space-y-1.5">
                {items.map((it) => (
                  <button
                    key={it.id}
                    onClick={() => openDealUrl(it.url)}
                    data-testid={`deals-popover-item-${it.platform}`}
                    className="flex w-full items-center gap-2.5 rounded-lg hairline bg-surface/40 p-2 text-left transition-colors hover:border-[rgb(var(--accent)/0.5)] hover:bg-[rgb(var(--accent)/0.06)]"
                  >
                    <div className="relative h-10 w-16 shrink-0 overflow-hidden rounded hairline bg-surface/60">
                      {it.image && <img src={it.image} alt="" className="h-full w-full object-cover" />}
                      <PlatformBadge platform={it.platform} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-semibold text-ink">{it.title}</div>
                      <div className="truncate text-[10.5px] text-muted">{it.subtitle}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {it.originalPrice && it.priceText !== it.originalPrice && (
                        <span className="text-[9.5px] text-muted/60 line-through">{it.originalPrice}</span>
                      )}
                      <span
                        className={
                          'rounded-full px-2 py-0.5 text-[10px] font-bold ' +
                          (it.priceText === 'FREE'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-[rgb(var(--accent)/0.18)] text-[rgb(var(--accent))]')
                        }
                      >
                        {it.priceText}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
