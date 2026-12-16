import React from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import {
  Search, Sparkles, X, ChevronLeft, ChevronRight, GripVertical, Check,
  Loader2, Globe, Bot,
} from 'lucide-react';
import { renderForegroundPortal, UI_LAYERS } from './ui/VisualBoundary';
import { exactMetadataRequest, usableMetadata } from '../lib/metadata-identity.mjs';
import { cn } from '../lib/utils';

const isElectron = typeof window !== 'undefined' && !!window.api;

/**
 * FetchSourcePicker — unified, multi-source metadata picker.
 *
 * Replaces the "auto cycle through sources" black-box with an explicit UI:
 *   - Editable query (auto-seeded from the game's exe/folder names)
 *   - Big "Search all sources" button (collects relevant results from every
 *     available provider)
 *   - One button per source (Steam, GOG, itch, DLsite, VNDB, Ryuugames,
 *     F95Zone, Google, Ask AI). Each loads its own candidate list.
 *   - Carousel of candidates with left/right arrows, showing 1/N counter
 *   - "Use this one" picks the highlighted candidate and returns it via
 *     `onPick(metadata)` after expanding to full details.
 *
 * Props:
 *   - open: boolean
 *   - game: the game being matched (used for query seeding + exe path)
 *   - geminiKey: optional, enables the "Ask AI" source
 *   - steamGridDbKey: optional, enables verified portrait-art suggestions
 *   - aiModel: selected, allow-listed AI model for Ask AI and all-source search
 *   - onPick: (metadata) => void
 *   - onClose: () => void
 */
export default function FetchSourcePicker({ open, game, geminiKey, steamGridDbKey, aiModel = 'gemini-2.5-flash', progress, onPick, onStopQueue, onClose }) {
  const dragControls = useDragControls();
  const dragBoundsRef = React.useRef(null);
  const searchRunRef = React.useRef(0);
  const [query, setQuery] = React.useState('');
  const [manualPageUrl, setManualPageUrl] = React.useState('');
  const [source, setSource] = React.useState('all');
  const [candidates, setCandidates] = React.useState([]);
  const [cursor, setCursor] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState('');
  const [expanding, setExpanding] = React.useState(false);
  const [hints, setHints] = React.useState([]);
  const [showMaturePreview, setShowMaturePreview] = React.useState(false);

  // Smart query seeding — when the modal opens, derive a sensible default
  // from the exe filename + parent folder. e.g. given
  // "F:/Games/Lust Room v1.5/bin/launcher.exe" pick "Lust Room".
  React.useEffect(() => {
    if (!open || !game) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(false);
    setExpanding(false);
    setQuery(game.metadataQuery || deriveBestQuery(game));
    setManualPageUrl('');
    searchRunRef.current += 1;
    setCandidates([]);
    setCursor(0);
    setShowMaturePreview(false);
    setSource('all');
    setHints([]);
    setStatusMsg('Search all sources, or choose one provider below.');
    let active = true;
    if (window.api?.deriveMetadataHints) {
      window.api.deriveMetadataHints({ exePath: game.exePath || '', currentName: game.name || '' })
        .then((result) => { if (active) setHints(result?.hints || []); })
        .catch(() => { if (active) setHints([]); });
    }
    return () => { active = false; searchRunRef.current++; };
  }, [open, game?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open || !game) return null;

  const exact = exactMetadataRequest(game);
  const changeQuery = value => {
    searchRunRef.current++;
    setLoading(false); setExpanding(false); setCandidates([]); setCursor(0);
    setStatusMsg('Search for the edited title or choose a provider.');
    setQuery(value);
  };
  const runSource = async (src, term = query) => {
    if (!isElectron || !window.api?.listCandidates) {
      setStatusMsg('Only works in the installed app (Electron-only).');
      return;
    }
    const searchRun = ++searchRunRef.current;
    const searchQuery = term.trim();
    if (!searchQuery && src !== 'installed') return;
    setExpanding(false);
    setSource(src);
    setLoading(true);
    setCandidates([]);
    setCursor(0);
    setShowMaturePreview(false);
    setStatusMsg(src === 'all' ? 'Searching all available sources…' : src === 'installed' ? 'Checking the installed game…' : `Searching ${prettyName(src)}…`);
    try {
      if (src === 'installed') {
        const record = await window.api.fetchMetadata(exact);
        if (searchRun !== searchRunRef.current) return;
        if (usableMetadata(record,exact)) onPick(record);
        else setStatusMsg('Installed game details unavailable. Try again or search by title. Your Library is unchanged.');
        return;
      }
      if (src === 'all') {
        const result = await window.api.listCandidates({ source: 'all', query: searchQuery, geminiKey, steamGridDbKey, aiModel });
        if (searchRun !== searchRunRef.current) return;
        const list = result?.candidates || [];
        const errors = result?.sourceErrors || [];
        setCandidates(list);
        if (!list.length) {
          setStatusMsg(errors.length
            ? `No matching results. ${errors.length} source${errors.length === 1 ? '' : 's'} could not be reached; try a specific source or check your connection.`
            : 'No relevant automatic results. Try a fuller title or Search Google in browser below.');
        } else {
          setStatusMsg(`Found ${list.length} relevant result${list.length === 1 ? '' : 's'} · checked ${result?.sourcesSearched || 0} sources${errors.length ? ` · ${errors.length} could not be reached` : ''}.`);
        }
      } else {
        const { candidates: list, error } = await window.api.listCandidates({
          source: src, query: searchQuery, geminiKey, steamGridDbKey, aiModel,
        });
        if (searchRun !== searchRunRef.current) return;
        setCandidates(list || []);
        if (error) setStatusMsg(`Error: ${error}`);
        else if (!list || !list.length) setStatusMsg(src === 'google' ? 'Automatic web search found no usable pages. Search Google in browser below and paste a game page.' : `${prettyName(src)} returned nothing. Try editing the query.`);
        else setStatusMsg(`${list.length} possible result${list.length === 1 ? '' : 's'} on ${prettyName(src)}.`);
      }
    } catch (e) {
      if (searchRun === searchRunRef.current) setStatusMsg(`Search failed: ${String(e)}`);
    } finally {
      if (searchRun === searchRunRef.current) setLoading(false);
    }
  };

  const addPageFromBrowser = () => {
    let parsed;
    try { parsed = new URL(manualPageUrl.trim()); } catch { setStatusMsg('Paste a full HTTPS game page address from your browser.'); return; }
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== 'https:' || !host.includes('.') || host === 'localhost' || host.endsWith('.local') || /^(?:127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(host)) {
      setStatusMsg('Use a public HTTPS game page, such as a store or official site.');
      return;
    }
    const candidate = { source: 'google', id: parsed.href, name: query.trim() || game.name, image: '', year: '', shortDescription: 'Page selected from your browser. Choose Use this one to read and review its details.', raw: { url: parsed.href, title: query.trim() || game.name }, manual: true };
    searchRunRef.current++;
    setExpanding(false); setLoading(false);
    setSource('google');
    setCandidates(previous => [candidate, ...previous.filter(item => item.id !== candidate.id)]);
    setCursor(0);
    setStatusMsg('Page added for review. Choose Use this one to load its metadata.');
  };

  const acceptCurrent = async () => {
    const c = candidates[cursor];
    if (!c || expanding) return;
    const run = ++searchRunRef.current;
    setExpanding(true);
    try {
      const full = await window.api.expandCandidate({ candidate: c });
      if (run !== searchRunRef.current) return;
      if (usableMetadata(full)) onPick(full);
      else setStatusMsg(c.manual ? 'Could not read metadata from that page. Try its public store or official game page.' : 'Could not expand this result. Try another.');
    } catch (e) {
      if (run === searchRunRef.current) setStatusMsg('Could not load details. Try another source.');
    } finally {
      if (run === searchRunRef.current) setExpanding(false);
    }
  };

  const current = candidates[cursor];
  const SOURCES = [
    { id: 'steam',     label: 'Steam',       hint: 'Mainstream PC games' },
    { id: 'steamgriddb', label: 'SteamGridDB covers', hint: 'Verified portrait community art' },
    { id: 'gog',       label: 'GOG',         hint: 'DRM-free classics + new releases' },
    { id: 'itch',      label: 'itch.io',     hint: 'Indie / Python / RPG-Maker' },
    { id: 'dlsite',    label: 'DLsite',      hint: 'JP indies + RJ-code lookup' },
    { id: 'jast',      label: 'JAST Store',  hint: 'Mature/indie store · reviewed' },
    { id: 'gamejolt',  label: 'Game Jolt',   hint: 'Indie game pages · reviewed' },
    { id: 'vndb',      label: 'VNDB',        hint: 'Visual novel database' },
    { id: 'ryuugames', label: 'Ryuugames',   hint: 'VN repackages, JP→EN' },
    { id: 'f95zone',   label: 'F95Zone',     hint: 'Adult-game threads via DDG' },
    { id: 'google',    label: 'Google / DDG', hint: 'Web search fallback' },
    { id: 'ai',        label: 'Ask AI',      hint: 'Gemini checks Google Search' },
  ];
  const sensitivePreview = ['dlsite', 'jast', 'gamejolt', 'f95zone'].includes(current?.source);

  return renderForegroundPortal(
    <AnimatePresence>
      <motion.div ref={dragBoundsRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[215] grid place-items-center bg-black/65 backdrop-blur-[2px]"
        onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}
        style={{ zIndex:UI_LAYERS.modal + 1 }}
        data-testid="fetch-picker-overlay"
      >
        <motion.div
          drag
          dragControls={dragControls}
          dragListener={false}
          dragMomentum={false}
          dragElastic={0}
          dragConstraints={dragBoundsRef}
          initial={{ y: 12, opacity: 0, scale: 0.97 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 12, opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          className="relative w-[min(900px,96vw)] max-h-[92vh] overflow-hidden rounded-xl hairline glass shadow-2xl flex flex-col"
          data-testid="fetch-picker-modal"
        >
          {/* Header (draggable handle) */}
          <div
            onPointerDown={(e) => dragControls.start(e)}
            className="cursor-move flex items-center justify-between px-5 py-3 border-b border-[rgb(var(--border))]/60 select-none"
          >
            <div className="flex items-center gap-2">
              <GripVertical size={14} className="text-muted" />
              <Search size={14} className="text-[rgb(var(--accent))]" />
              <h3 className="font-display font-bold tracking-[0.18em] text-sm uppercase">
                Find metadata · {game.name}
              </h3>
              {progress && <span className="rounded-full border border-[rgb(var(--accent)/0.35)] bg-[rgb(var(--accent)/0.10)] px-2 py-0.5 text-[9px] font-bold text-[rgb(var(--accent))]">Repair {progress.current}/{progress.total}</span>}
            </div>
            <button
              data-testid="fetch-picker-close"
              onClick={onClose}
              className="grid h-7 w-7 place-items-center rounded text-muted hover:text-ink hover:bg-panel"
            >
              <X size={14} />
            </button>
          </div>

          <div className="min-h-0 overflow-y-auto">
          {/* Editable query */}
          <div className="px-5 pt-4 pb-2">
            <label className="block text-[10px] uppercase tracking-[0.2em] text-muted/80 mb-1.5">
              Search query
            </label>
            <input
              data-testid="fetch-picker-query"
              value={query}
              onChange={(e) => changeQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') runSource('all'); }}
              className="w-full h-10 rounded-lg bg-panel/60 hairline px-3 text-[13px] focus:outline-none focus:border-[rgb(var(--accent)/0.7)]"
            />
            <div className="mt-1 text-[10.5px] text-muted/70">
              Seeded from <span className="font-mono text-muted">{shortExe(game.exePath)}</span>. Edit freely — try the full title for best results.
            </div>
            {hints.length > 1 && (
              <div className="mt-2 rounded-lg border border-[rgb(var(--border)/0.7)] bg-[rgb(var(--surface)/0.28)] p-2" data-testid="metadata-local-hints">
                <div className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-muted">Local title clues · click to search</div>
                <div className="flex flex-wrap gap-1.5">
                  {hints.map((hint) => (
                    <button key={`${hint.query}-${hint.evidence}`} onClick={() => { changeQuery(hint.query); runSource('all',hint.query); }} title={hint.evidence} className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition ${query === hint.query ? 'border-[rgb(var(--accent)/0.6)] bg-[rgb(var(--accent)/0.14)] text-ink' : 'border-[rgb(var(--border))] text-muted hover:border-[rgb(var(--accent)/0.45)] hover:text-ink'}`}>
                      {hint.query}<span className="ml-1 text-[8.5px] font-normal opacity-65">· {hint.evidence}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action grid */}
          <div className="px-5 py-3 space-y-2">
            {exact && <button type="button" data-testid="fetch-picker-installed"
              onClick={() => runSource('installed')} disabled={loading || expanding}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[rgb(var(--accent-2)/0.6)] bg-[rgb(var(--accent-2)/0.1)] px-4 py-2 text-xs font-bold text-ink disabled:opacity-60">
              <span>{loading && source === 'installed' ? 'Looking up installed game…' : 'Review installed game'}</span>
              <span className="text-[rgb(var(--accent-2))]">{exact.lockedAppid ? 'Steam · ' + exact.lockedAppid : 'Battle.net'}</span>
            </button>}
            {/* Big Auto-fetch */}
            <button
              data-testid="fetch-picker-auto"
              onClick={() => runSource('all')}
              disabled={loading || !query.trim()}
              className="group flex w-full items-center justify-center gap-2 rounded-lg px-4 h-11 text-[13px] font-bold transition-all hover:scale-[1.01] disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundImage: 'linear-gradient(135deg, rgb(var(--accent)) 0%, rgb(var(--accent-2)) 100%)',
                color: 'rgb(var(--surface))',
                boxShadow: '0 0 18px -2px rgb(var(--accent) / 0.6)',
              }}
            >
              <Sparkles size={14} className="transition-transform group-hover:rotate-12" />
              {loading && source === 'all' ? 'Searching all sources…' : 'Search all sources'}
            </button>

            {/* Per-source grid */}
            <div className="grid grid-cols-3 gap-1.5">
              {SOURCES.map((s) => (
                <button
                  key={s.id}
                  data-testid={`fetch-picker-source-${s.id}`}
                  onClick={() => runSource(s.id)}
                  disabled={loading || !query.trim()}
                  title={s.hint}
                  className={cn(
                    'group flex flex-col items-start gap-0.5 rounded-md hairline px-2.5 py-1.5 text-left text-[11.5px] transition-colors disabled:opacity-50',
                    source === s.id
                      ? 'border-[rgb(var(--accent-2)/0.7)] bg-[rgb(var(--accent-2)/0.12)] text-ink'
                      : 'text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.5)] hover:bg-[rgb(var(--accent)/0.08)]'
                  )}
                >
                  <span className="font-semibold flex items-center gap-1.5">
                    {s.id === 'ai' && <Bot size={11} />}
                    {s.id === 'google' && <Globe size={11} />}
                    {s.label}
                  </span>
                  <span className="text-[10px] text-muted/80">{s.hint}</span>
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-[rgb(var(--border)/0.7)] bg-[rgb(var(--surface)/0.26)] p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => window.api?.openExternal?.(`https://www.google.com/search?q=${encodeURIComponent(`${query.trim()} video game`)}`)} disabled={!query.trim()} className="rounded-md border border-[rgb(var(--accent-2)/0.55)] px-2.5 py-1.5 text-[10.5px] font-bold text-ink disabled:opacity-40">Search Google in browser ↗</button>
                <span className="text-[10px] text-muted">If automatic results miss it, choose a real game page and paste its address here.</span>
              </div>
              <div className="mt-2 flex gap-2">
                <input type="url" value={manualPageUrl} onChange={event => setManualPageUrl(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') addPageFromBrowser(); }} placeholder="Paste an official or store game page URL" aria-label="Game page URL from browser" className="min-w-0 flex-1 rounded-md border border-[rgb(var(--border)/0.65)] bg-[rgb(var(--panel)/0.5)] px-2.5 py-1.5 text-[11px] text-ink outline-none" />
                <button type="button" onClick={addPageFromBrowser} disabled={!manualPageUrl.trim()} className="rounded-md bg-[rgb(var(--accent-2)/0.18)] px-2.5 py-1.5 text-[10.5px] font-bold text-ink disabled:opacity-40">Review page</button>
              </div>
              <p className="mt-1 text-[9px] text-muted">Ask AI may use your Gemini API quota for Google Search grounding. Every result remains yours to review before applying.</p>
            </div>
          </div>

          {/* Status bar */}
          <div className="px-5 py-2 border-t border-[rgb(var(--border))]/40 flex items-center justify-between gap-2 text-[11.5px] bg-surface/30">
            <span className="flex items-center gap-2 text-muted truncate">
              {loading && <Loader2 size={12} className="animate-spin shrink-0" />}
              <span role="status" className="whitespace-normal">{statusMsg}</span>
            </span>
            {candidates.length > 1 && (
              <span className="shrink-0 rounded-full hairline px-2 py-0.5 font-mono text-[10px] text-[rgb(var(--accent-2))]">
                {cursor + 1} / {candidates.length}
              </span>
            )}
          </div>

          {/* Results carousel */}
          <div className="flex-1 min-h-[200px] max-h-[36vh] overflow-y-auto px-5 py-4">
            {!current && !loading && (
              <div className="grid h-full place-items-center text-center text-sm text-muted">
                <div>
                  <Search className="mx-auto mb-2 text-muted/50" size={28} />
                  Pick a source above to see results.
                </div>
              </div>
            )}
            {current && (
              <div className="relative">
                {candidates.length > 1 && (
                  <>
                    <button
                      data-testid="fetch-picker-prev" disabled={expanding}
                      onClick={() => { setShowMaturePreview(false); setCursor((c) => (c - 1 + candidates.length) % candidates.length); }}
                      className="absolute left-0 top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full hairline bg-panel/80 backdrop-blur hover:border-[rgb(var(--accent)/0.7)] hover:bg-[rgb(var(--accent)/0.12)] transition-colors"
                      title="Previous result"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      data-testid="fetch-picker-next" disabled={expanding}
                      onClick={() => { setShowMaturePreview(false); setCursor((c) => (c + 1) % candidates.length); }}
                      className="absolute right-0 top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full hairline bg-panel/80 backdrop-blur hover:border-[rgb(var(--accent)/0.7)] hover:bg-[rgb(var(--accent)/0.12)] transition-colors"
                      title="Next result"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.source + current.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18 }}
                    className="mx-12 flex gap-4 rounded-lg hairline bg-surface/40 p-4"
                    data-testid="fetch-picker-result-card"
                  >
                    {current.image && (!sensitivePreview || showMaturePreview) ? (
                      <img src={current.image} alt="" className="h-32 w-24 shrink-0 rounded-md bg-black/15 object-contain hairline" />
                    ) : (
                      <div className="h-32 w-24 shrink-0 rounded-md hairline bg-panel/60 grid place-items-center text-[10px] text-muted/60">
                        {sensitivePreview && !showMaturePreview ? 'cover hidden' : 'no cover'}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="rounded-full px-2 py-0.5 text-[9.5px] uppercase tracking-wider bg-[rgb(var(--accent-2)/0.12)] text-[rgb(var(--accent-2))]">
                          {current.source}
                        </span>
                        {current.year && <span className="text-[10.5px] text-muted">{current.year}</span>}
                      </div>
                      <div className="font-display text-base font-bold text-ink truncate" title={current.name}>
                        {current.name}
                      </div>
                      <p className="mt-1.5 text-[11.5px] text-muted/90 line-clamp-5">
                        {sensitivePreview && !showMaturePreview ? 'Mature-source preview hidden until you choose to reveal it.' : current.shortDescription || 'No preview text available. Pick this to load full details.'}
                      </p>
                      {current.grounded && <p className="mt-1.5 text-[10px] text-[rgb(var(--accent-2))]">Gemini checked current Google Search results.</p>}
                      {current.searchSuggestions && <iframe title="Google Search suggestions" sandbox="" referrerPolicy="no-referrer" srcDoc={current.searchSuggestions} className="mt-2 h-14 w-full rounded-md border border-[rgb(var(--border)/0.5)] bg-white" />}
                      {(current.sourcePages?.length > 0 || current.raw?.url || current.raw?.website) && <div className="mt-2 flex flex-wrap gap-1.5">{(current.sourcePages?.length ? current.sourcePages : [{ url: current.raw?.url || current.raw?.website, title: 'Source page' }]).slice(0, 3).map((page, index) => <button key={`${page.url}-${index}`} type="button" onClick={() => window.api?.openExternal?.(page.url)} className="max-w-full truncate rounded-md border border-[rgb(var(--border)/0.65)] px-2 py-1 text-[9px] text-muted hover:text-ink" title={page.url}>{page.title || `Source ${index + 1}`} ↗</button>)}</div>}
                      {sensitivePreview && <button type="button" onClick={() => setShowMaturePreview((value) => !value)} className="mt-2 text-[10px] font-bold text-[rgb(var(--accent-2))] hover:underline">{showMaturePreview ? 'Hide mature previews' : 'Show mature previews'}</button>}
                      {['jast', 'gamejolt', 'dlsite'].includes(current.source) && <p className="mt-1 break-all text-[9px] text-muted/70">Source page · {current.id}</p>}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </div>

          </div>
          {/* Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-[rgb(var(--border))]/60 bg-panel/80 backdrop-blur px-5 py-3">
            <div className="text-[11px] text-muted">
              {progress ? `${progress.repaired} repaired · ${progress.skipped} skipped. Close to skip this game.` : 'Review changes before saving. Cancel keeps your current information.'}
            </div>
            <div className="flex items-center gap-2">
              {progress && (
                <button onClick={onStopQueue} className="inline-flex h-8 items-center rounded-md border border-[rgb(var(--border))] px-2.5 text-[10px] font-bold text-muted hover:border-red-400/50 hover:text-red-300">
                  Stop review
                </button>
              )}
              <button
                data-testid="fetch-picker-cancel"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-md hairline px-3 h-8 text-xs text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.5)]"
              >
                {progress ? 'Skip game' : 'Cancel'}
              </button>
              <button
                data-testid="fetch-picker-accept"
                onClick={acceptCurrent}
                disabled={!current || expanding}
                className="inline-flex items-center gap-1.5 rounded-md bg-[rgb(var(--accent))] px-4 h-8 text-xs font-bold text-[rgb(var(--surface))] shadow-[0_0_14px_-2px_rgb(var(--accent)/0.7)] hover:brightness-110 disabled:opacity-50"
              >
                {expanding ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                Use this one
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ---- helpers ---- //
function deriveBestQuery(g) {
  // Priority 1 — explicit game.name (if it looks reasonable)
  if (g.name && !looksLikeExeStub(g.name)) return g.name.trim();
  // Priority 2 — parent folder of exe (often the game title)
  if (g.exePath) {
    const parts = g.exePath.replace(/\\/g, '/').split('/').filter(Boolean);
    // Walk up the path, picking the first folder that doesn't look like noise
    const noise = /^(bin|x64|x86|win64|win32|game|release|build|game_data|app|files)$/i;
    for (let i = parts.length - 2; i >= 0; i -= 1) {
      const seg = parts[i];
      if (!noise.test(seg)) return cleanFolderName(seg);
    }
  }
  return g.name || '';
}
function looksLikeExeStub(name) {
  return /^(launcher|game|main|run|start|play|setup)$/i.test(name)
    || /\.exe$/i.test(name);
}
function cleanFolderName(s) {
  return (s || '')
    .replace(/[._-]+/g, ' ')
    .replace(/\bv?\d+(\.\d+)+\b/g, '')  // strip version tags
    .replace(/\b(steam|gog|repack|portable|en|jp|english|x64|x86)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function shortExe(p) {
  if (!p) return '(no exe path)';
  const parts = p.replace(/\\/g, '/').split('/').slice(-3);
  return parts.join('/');
}
function prettyName(src) {
  return {
    auto: 'Auto-fetch',
    steam: 'Steam',
    steamgriddb: 'SteamGridDB',
    gog: 'GOG',
    itch: 'itch.io',
    dlsite: 'DLsite',
    jast: 'JAST Store',
    gamejolt: 'Game Jolt',
    vndb: 'VNDB',
    ryuugames: 'Ryuugames',
    f95zone: 'F95Zone',
    google: 'Google / DDG',
    ai: 'Gemini AI',
    web: 'web search',
  }[src] || src;
}
