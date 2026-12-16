import React from 'react';
import { renderForegroundPortal, UI_LAYERS } from './ui/VisualBoundary';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { Check, X, GripVertical, Lock, RefreshCw, ExternalLink } from 'lucide-react';
import { cn } from '../lib/utils';
import { genreDisplayGroups, normalizeGenreProfile } from '../lib/genreTaxonomy';
import { cleanDescriptionText } from '../lib/descriptionFormatting.mjs';
import { preserveExistingPortrait, protectMetadataPatch } from '../lib/metadata-identity.mjs';
import { normalizeArtworkLocks } from '../lib/artwork-revision-model.mjs';

const isElectron = typeof window !== 'undefined' && !!window.api;

/**
 * AcceptMetadataModal — preview proposed metadata BEFORE it overwrites the
 * game's existing fields. Side-by-side view: current → proposed.
 *
 * Buttons:
 *   - Accept      → apply patch, close
 *   - Try again…  → opens a name prompt + re-runs the fetcher
 *   - Cancel      → close without changes
 *
 * Props:
 *   open                 — boolean
 *   game                 — the existing game object
 *   proposed             — the result from fetchMetadata (null = nothing found)
 *   onAccept(patch)      — fires when user clicks Accept
 *   onTryAgain(newName)  — fires when user types a different name + clicks "Try again"
 *   onClose()            — fires on cancel/backdrop click
 *   busy                 — boolean, dims the modal during retries
 */
export default function AcceptMetadataModal({ open, game, proposed, onAccept, onTryAgain, onClose, busy }) {
  const [rename, setRename] = React.useState('');
  // Per-field selection — defaults to all changed fields ON. User can toggle off the ones they
  // want to keep from the existing game. Only checked fields are written on Accept.
  const [pick, setPick] = React.useState(() => metadataPickDefaults(proposed?.artworkOnly));
  const dragControls = useDragControls();
  const dragBoundsRef = React.useRef(null);
  /* eslint-disable react-hooks/set-state-in-effect */
  React.useEffect(() => {
    if (open) {
      setRename(game?.metadataQuery || game?.name || '');
      setPick(metadataPickDefaults(proposed?.artworkOnly));
    }
  }, [open, game?.id, proposed?.artworkOnly]); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!open || !game) return null;
  const p = preserveExistingPortrait(game, proposed) || {};
  const nothingFound = !proposed;
  const proposedTags = p.genreTags?.length ? p.genreTags : (p.genres || []);
  const proposedProfile = proposedTags.length ? normalizeGenreProfile({ rawTags: proposedTags, source: p.source || 'web' }) : null;
  const artworkLocks = normalizeArtworkLocks(game.artworkLocks);
  const currentIdentity = identitySummary(game.genreProfile);
  const proposedIdentity = identitySummary(proposedProfile);

  // Quick helpers — "Select all" / "Only changed" / "None"
  const setAllPick = (val) => setPick(p.artworkOnly
    ? metadataPickDefaults(true, val)
    : metadataPickDefaults(false, val));
  const pickOnlyChanged = () => setPick({
    name: !!(p.name && p.name !== game.name),
    image: !!(p.icon || p.portraitImage || p.headerImage || p.capsuleImage || p.background),
    description: !!((p.shortDescription || p.about) && (p.shortDescription || p.about) !== (game.shortDescription || game.about)),
    genres: !!(p.genres?.length),
    developer: !!(p.developers?.length),
    publisher: !!(p.publishers?.length),
    release: !!(p.releaseDate && p.releaseDate !== game.releaseDate),
    screenshots: !!(p.screenshots?.length),
    features: !!(p.capabilities?.length),
  });

  const accept = () => {
    if (!proposed || !Object.values(pick).some(Boolean)) return;
    // Build the patch from only the fields the user checked.
    const patch = { source: p.artworkOnly ? (game.source || p.source || 'web') : (p.source || 'web') };
    if (pick.name)        patch.name = p.name || game.name;
    if (!p.artworkOnly && p.appid && /^\d+$/.test(String(p.appid))) patch.appid = String(p.appid);
    if (pick.description) {
      patch.shortDescription = cleanDescriptionText(p.shortDescription || '');
      patch.about = cleanDescriptionText(p.about || (!game.about ? p.shortDescription : '') || '');
    }
    if (pick.image) {
      const artworkSources = { ...(game.artworkSources || {}) };
      if (!artworkLocks.icon && p.icon) {
        patch.icon = p.icon;
        artworkSources.icon = p.source || 'Metadata review';
      }
      if (!artworkLocks.hero && p.headerImage) {
        patch.headerImage = p.headerImage;
        artworkSources.hero = p.source || 'Metadata review';
      }
      if (!artworkLocks.cover && (p.portraitImage || p.capsuleImage)) {
        patch.capsuleImage = p.capsuleImage || game.capsuleImage || '';
        patch.portraitImage = p.portraitImage || game.portraitImage || '';
        patch.coverUrl = p.portraitImage || game.coverUrl || p.capsuleImage;
        artworkSources.cover = p.source || 'Metadata review';
      }
      if (!artworkLocks.background && (p.background || p.headerImage)) {
        patch.background = p.background || game.background || p.headerImage;
        artworkSources.background = p.source || 'Metadata review';
      }
      patch.artworkSources = artworkSources;
    }
    if (pick.screenshots) patch.screenshots = p.screenshots || [];
    if (pick.genres) {
      patch.genres = p.genres || [];
      patch.genreTags = proposedTags;
    }
    if (pick.developer)   patch.developers = p.developers || [];
    if (pick.publisher)   patch.publishers = p.publishers || [];
    if (pick.release)     patch.releaseDate = p.releaseDate || '';
    if (pick.features && p.capabilities?.length) {
      patch.capabilities = p.capabilities;
      if (p.achievementSummary?.supported) patch.achievementSummary = p.achievementSummary;
    }
    if (pick.name && p.website) patch.website = p.website;
    if (pick.name && p.metacritic != null) patch.metacritic = p.metacritic;
    onAccept(protectMetadataPatch(game,patch));
  };

  return renderForegroundPortal(
    <AnimatePresence>
      <motion.div ref={dragBoundsRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[220] grid place-items-center bg-black/60 backdrop-blur-sm"
        style={{zIndex:UI_LAYERS.modal+1}}
        onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}
        data-testid="accept-meta-overlay"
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
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          className={cn(
            'relative w-[min(880px,94vw)] max-h-[90vh] overflow-y-auto rounded-xl hairline glass shadow-2xl',
            busy && 'pointer-events-none opacity-70'
          )}
          data-testid="accept-meta-modal"
        >
          <div
            onPointerDown={(e) => dragControls.start(e)}
            className="cursor-move flex items-center justify-between px-5 py-3 border-b border-[rgb(var(--border))]/60 select-none"
          >
            <div className="flex items-center gap-2">
              <GripVertical size={14} className="text-muted" />
              <h3 className="font-display font-bold tracking-[0.18em] text-sm uppercase">
                Review metadata · {game.name}
              </h3>
              {p.source && (
                <span className="rounded-full px-2 py-0.5 text-[10px] hairline text-[rgb(var(--accent))] bg-[rgb(var(--accent)/0.08)]">
                  via {p.source}
                </span>
              )}
            </div>
            <button
              data-testid="accept-meta-close"
              onClick={onClose}
              className="grid h-7 w-7 place-items-center rounded text-muted hover:text-ink hover:bg-panel"
            >
              <X size={14} />
            </button>
          </div>

          {nothingFound ? (
            <div className="p-8 text-center">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full hairline bg-panel/60 text-muted">
                <RefreshCw size={20} />
              </div>
              <h4 className="mb-1.5 text-sm font-semibold text-ink">No match found online.</h4>
              <p className="mx-auto max-w-md text-[12px] text-muted leading-relaxed">
                NEO-LIB couldn&apos;t find a confident metadata match for <span className="text-ink">{game.name}</span>.
                Try a different name (often the title alone, without version/build/demo tags).
              </p>
            </div>
          ) : (
            <div className="grid gap-3 p-5 md:grid-cols-2">
              {p.metadataFallback && <p className="md:col-span-2 text-xs text-amber-200" role="status">Only the search preview was available. Missing fields will keep your current information.</p>}
              {/* Field-selector toolbar — pick which fields to apply on Accept */}
              <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-md hairline bg-panel/40 px-3 py-2">
                <div className="text-[10.5px] uppercase tracking-wider text-muted">
                  Pick which fields to apply
                </div>
                <div className="flex items-center gap-1">
                  <button
                    data-testid="accept-meta-pick-all"
                    onClick={() => setAllPick(true)}
                    className="rounded-md hairline px-2 py-0.5 text-[10px] text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.5)]"
                  >
                    All
                  </button>
                  <button
                    data-testid="accept-meta-pick-changed"
                    onClick={pickOnlyChanged}
                    className="rounded-md hairline px-2 py-0.5 text-[10px] text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.5)]"
                  >
                    Only changed
                  </button>
                  <button
                    data-testid="accept-meta-pick-none"
                    onClick={() => setAllPick(false)}
                    className="rounded-md hairline px-2 py-0.5 text-[10px] text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.5)]"
                  >
                    None
                  </button>
                </div>
              </div>

              {/* Artwork comparison stays review-first and honors Workshop locks. */}
              {(p.icon || p.portraitImage || p.headerImage || p.capsuleImage || p.background) && (
                <div className="md:col-span-2 rounded-md hairline bg-panel/30 p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><div><div className="text-[9px] uppercase tracking-wider text-[rgb(var(--accent-2))]">Artwork review</div><div className="mt-0.5 text-xs text-muted">Current and suggested artwork stay separate until you apply the review.</div></div><FieldCheck label="Use suggested artwork" checked={pick.image} onToggle={(v) => setPick((s) => ({ ...s, image: v }))} testid="accept-pick-image" /></div>
                  <div className={cn('grid gap-2 sm:grid-cols-2 transition-opacity', !pick.image && 'opacity-40 grayscale')}><ArtworkReviewCard label="Current" image={game.portraitImage || game.coverUrl || game.headerImage} /><ArtworkReviewCard label={`Suggested · ${p.source || 'reviewed source'}`} image={p.portraitImage || p.capsuleImage || p.headerImage || p.background || p.icon} /></div>
                  {Object.entries(artworkLocks).filter(([, locked]) => locked).length > 0 && <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] text-[rgb(var(--accent-2))]"><Lock size={11} />Protected artwork is kept: {Object.entries(artworkLocks).filter(([, locked]) => locked).map(([slot]) => slot).join(', ')}.</p>}
                </div>
              )}

              <DiffField label="Name" current={game.name} proposed={p.name}
                checked={pick.name} onToggle={(v) => setPick((s) => ({ ...s, name: v }))} testid="accept-pick-name" />
              <DiffField label="Release" current={game.releaseDate || '—'} proposed={p.releaseDate || '—'}
                checked={pick.release} onToggle={(v) => setPick((s) => ({ ...s, release: v }))} testid="accept-pick-release" />
              <DiffField
                label="Developer"
                current={(game.developers || []).join(', ') || '—'}
                proposed={(p.developers || []).join(', ') || '—'}
                checked={pick.developer} onToggle={(v) => setPick((s) => ({ ...s, developer: v }))} testid="accept-pick-developer"
              />
              <DiffField
                label="Publisher"
                current={(game.publishers || []).join(', ') || '—'}
                proposed={(p.publishers || []).join(', ') || '—'}
                checked={pick.publisher} onToggle={(v) => setPick((s) => ({ ...s, publisher: v }))} testid="accept-pick-publisher"
              />
              <DiffField
                label="Genres"
                current={(game.genres || []).join(', ') || '—'}
                proposed={(p.genres || []).join(', ') || '—'}
                full
                checked={pick.genres} onToggle={(v) => setPick((s) => ({ ...s, genres: v }))} testid="accept-pick-genres"
              />
              {p.capabilities?.length > 0 && <DiffField
                label="Capabilities"
                current={(game.capabilities || []).map((item) => item.label || item.id).join(', ') || '—'}
                proposed={p.capabilities.map((item) => item.label || item.id).join(', ')}
                full
                checked={pick.features} onToggle={(v) => setPick((s) => ({ ...s, features: v }))} testid="accept-pick-features"
              />}
              <DiffField
                label="Detected identity"
                current={currentIdentity}
                proposed={proposedIdentity}
                full
                note="Included when Genres is applied"
              />
              <DiffField
                label="Description"
                current={game.shortDescription || game.about || '—'}
                proposed={p.shortDescription || p.about || '—'}
                full
                tall
                checked={pick.description} onToggle={(v) => setPick((s) => ({ ...s, description: v }))} testid="accept-pick-description"
              />
              {p.screenshots?.length > 0 && (
                <div className="md:col-span-2">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="text-[10px] uppercase tracking-wider text-muted">
                      Proposed screenshots ({p.screenshots.length})
                    </div>
                    <FieldCheck
                      label="Apply screenshots"
                      checked={pick.screenshots}
                      onToggle={(v) => setPick((s) => ({ ...s, screenshots: v }))}
                      testid="accept-pick-screenshots"
                    />
                  </div>
                  <div className={cn('flex gap-1.5 overflow-x-auto pb-1 transition-opacity', !pick.screenshots && 'opacity-40 grayscale')}>
                    {p.screenshots.slice(0, 8).map((s, i) => (
                      <img
                        key={i}
                        src={s}
                        alt=""
                        className="h-16 w-28 shrink-0 rounded-md object-cover hairline"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* "Try a different name" pill */}
          <div className="px-5 pb-4">
            <div className="rounded-md hairline bg-panel/40 px-3 py-2">
              <div className="mb-1 text-[10px] uppercase tracking-wider text-muted">
                {nothingFound ? 'Search with a different name' : 'Wrong game? Re-search with a different name'}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  data-testid="accept-meta-rename-input"
                  value={rename}
                  onChange={(e) => setRename(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && rename.trim()) onTryAgain(rename.trim()); }}
                  placeholder={game.name}
                  className="flex-1 rounded-md bg-surface/40 hairline px-3 h-8 text-xs text-ink placeholder:text-muted/70 focus:outline-none focus:border-[rgb(var(--accent)/0.6)]"
                />
                <button
                  data-testid="accept-meta-tryagain"
                  onClick={() => rename.trim() && onTryAgain(rename.trim())}
                  className="inline-flex items-center gap-1.5 rounded-md hairline px-3 h-8 text-xs text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.6)] hover:bg-[rgb(var(--accent)/0.08)]"
                >
                  <RefreshCw size={11} />
                  Try again
                </button>
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-[rgb(var(--border))]/60 bg-panel/80 backdrop-blur px-5 py-3">
            <div className="text-[11px] text-muted">
              {nothingFound
                ? 'Skip the network and use Edit Metadata to fill fields manually.'
                : 'Only the fields you ticked above are written. Untouched fields stay as they are.'}
            </div>
            <div className="flex items-center gap-2">
              {p.website && (
                <button
                  data-testid="accept-meta-source"
                  onClick={() => {
                    if (isElectron && window.api?.openExternal) window.api.openExternal(p.website);
                    else window.open(p.website, '_blank');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md hairline px-2.5 h-8 text-[11px] text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.5)]"
                  title="Open the source page"
                >
                  <ExternalLink size={11} /> Source
                </button>
              )}
              <button
                data-testid="accept-meta-cancel"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-md hairline px-3 h-8 text-xs text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.5)]"
              >
                Cancel
              </button>
              <button
                data-testid="accept-meta-accept"
                disabled={nothingFound || !Object.values(pick).some(Boolean)}
                onClick={accept}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-4 h-8 text-xs font-bold shadow-[0_0_14px_-2px_rgb(var(--accent)/0.7)]',
                  nothingFound
                    ? 'bg-panel/60 text-muted/50 cursor-not-allowed'
                    : 'bg-[rgb(var(--accent))] text-[rgb(var(--surface))] hover:brightness-110'
                )}
              >
                <Check size={13} /> Accept
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function identitySummary(profile) {
  const groups = genreDisplayGroups(profile);
  return groups.length ? groups.map(([label, entries]) => `${label}: ${entries.map((entry) => entry.label).join(', ')}`).join(' · ') : '—';
}

function metadataPickDefaults(artworkOnly = false, selected = true) {
  return artworkOnly
    ? { name: false, image: selected, description: false, genres: false, developer: false, publisher: false, release: false, screenshots: false, features: false }
    : { name: selected, image: selected, description: selected, genres: selected, developer: selected, publisher: selected, release: selected, screenshots: selected, features: selected };
}

function ArtworkReviewCard({ label, image }) {
  return <div className="overflow-hidden rounded-md border border-[rgb(var(--border)/0.62)] bg-[rgb(var(--surface)/0.38)]"><div className="flex aspect-[16/6] items-center justify-center bg-black/20">{image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <span className="text-[10px] text-muted">No artwork</span>}</div><p className="truncate px-2 py-1.5 text-[9px] font-bold uppercase tracking-[0.11em] text-muted">{label}</p></div>;
}

function DiffField({ label, current, proposed, full, tall, checked = true, onToggle, testid, note }) {
  const same = current === proposed;
  const muted = onToggle && !checked;
  return (
    <div className={cn('rounded-md hairline bg-surface/30 p-2.5 transition-opacity', full && 'md:col-span-2', muted && 'opacity-50')}>
      <div className="mb-1 flex items-center justify-between gap-2">
          <div><div className="text-[10px] uppercase tracking-wider text-muted">{label}</div>{note && <div className="mt-0.5 text-[8.5px] text-muted/70">{note}</div>}</div>
        {onToggle && (
          <FieldCheck
            label="Apply"
            checked={checked}
            onToggle={onToggle}
            testid={testid}
            compact
          />
        )}
      </div>
      <div className="grid gap-1 sm:grid-cols-2">
        <div className={cn('rounded bg-panel/40 px-2 py-1 text-[11.5px]', tall ? 'min-h-[3rem]' : '')}>
          <div className="mb-0.5 text-[9px] uppercase tracking-wider text-muted/60">Current</div>
          <div className="text-muted whitespace-pre-wrap break-words">{current || '—'}</div>
        </div>
        <div
          className={cn(
            'rounded px-2 py-1 text-[11.5px]',
            tall ? 'min-h-[3rem]' : '',
            same ? 'bg-panel/40' : 'border border-emerald-400/45 bg-emerald-400/10 ring-1 ring-emerald-300/35'
          )}
        >
          <div className={cn('mb-0.5 text-[9px] uppercase tracking-wider', same ? 'text-[rgb(var(--accent-2))]' : 'font-black text-emerald-300')}>
            {same ? 'Proposed · same' : 'NEW'}
          </div>
          <div className="text-ink whitespace-pre-wrap break-words">{proposed || '—'}</div>
        </div>
      </div>
    </div>
  );
}

function FieldCheck({ label, checked, onToggle, testid, compact }) {
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer items-center gap-1.5 rounded-full hairline px-2 transition-colors select-none',
        compact ? 'h-5 text-[10px]' : 'h-6 text-[10.5px]',
        checked
          ? 'border-[rgb(var(--accent)/0.6)] bg-[rgb(var(--accent)/0.12)] text-ink'
          : 'text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.4)]'
      )}
    >
      <input
        type="checkbox"
        data-testid={testid}
        checked={checked}
        onChange={(e) => onToggle(e.target.checked)}
        className="accent-[rgb(var(--accent))] cursor-pointer"
      />
      {label}
    </label>
  );
}
