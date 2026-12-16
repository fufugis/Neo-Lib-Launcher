import React from 'react';
import { motion } from 'framer-motion';
import { Award, Building2, Calendar, Cloud, Gamepad2, Globe, ImageIcon, Radio, Trophy, UserRound, Users, Wrench } from 'lucide-react';
import { genreDisplayGroups } from '../../lib/genreTaxonomy';
import { PREVIEW_DESCRIPTION_FALLBACK, previewIdentityGroups, previewMedia, previewStoryBlocks } from './preview-information-model.mjs';
import { achievementAvailability, gameCapabilities } from '../../lib/game-capabilities-model.mjs';

/** Source-owned description and identity. Text never flows behind the identity panel. */
export function GameStory({ game, profile }) {
  const story = previewStoryBlocks(game);

  return (
    <section className="min-w-0" data-testid="game-story-panel">
      <h3 className="mb-3 text-base font-bold text-ink">About this game</h3>
      <div className="preview-story-content">
        <div className="min-w-0 space-y-3">
          {story.length ? story.map((block, index) => block.type === 'heading' ? (
            <h4 key={`${game.id}-story-${index}`} className="pt-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[rgb(var(--accent-2))]">{block.text}</h4>
          ) : (
            <p key={`${game.id}-story-${index}`} className="text-sm leading-6 text-ink/85 [text-wrap:pretty]">{block.text}</p>
          )) : <p className="text-[13px] leading-7 text-muted/80">{PREVIEW_DESCRIPTION_FALLBACK}</p>}
        </div>
        <GenreProfile profile={profile} fallbackGenres={game.genres || []} />
      </div>
    </section>
  );
}

/** Verified artwork from the selected game, with at most eight unique images. */
export function GameMediaGallery({ game }) {
  const media = previewMedia(game);
  const [active, setActive] = React.useState(0);
  React.useEffect(() => setActive(0), [media.join('|')]);
  const current = media[active] || media[0];
  if (!current) return <section className="p-4 text-center text-xs text-muted"><ImageIcon className="mx-auto mb-2 text-[rgb(var(--accent))]" size={18} /><b className="block text-ink">No game media yet</b><span className="mt-1 block">Refresh info or add screenshots in Customize.</span></section>;
  return (
    <section className="min-w-0" data-testid="game-media-gallery">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-ink">Game media</h3>
        <span className="text-xs tabular-nums text-muted">{active + 1} / {media.length}</span>
      </div>
      <div className="group relative aspect-[16/10] overflow-hidden rounded-xl bg-[rgb(var(--surface)/0.35)]">
        <motion.img key={current} initial={{ opacity: 0.72, scale: 1.012 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.28 }} src={current} alt={`${game.name} game artwork`} className="h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(var(--surface)/0.30),transparent_36%,rgb(var(--surface)/0.24))]" />
      </div>
      {media.length > 1 && <div className="mt-2 grid grid-cols-4 gap-2">{media.map((url, index) => <button key={url} type="button" onClick={() => setActive(index)} className={`aspect-[16/10] overflow-hidden rounded-md border transition ${index === active ? 'border-[rgb(var(--accent))] opacity-100 shadow-[0_0_12px_-4px_rgb(var(--accent))]' : 'border-transparent opacity-58 hover:opacity-95'}`} aria-label={`Show image ${index + 1} of ${media.length}`}><img src={url} alt="" className="h-full w-full object-cover" /></button>)}</div>}
    </section>
  );
}

/** Compact factual rows; only the official-site action reaches the native bridge. */
export function DetailList({ game }) {
  const rows = [];
  if (game.developers?.length) rows.push({ icon: <Building2 size={17} />, tone: 'text-sky-400', label: 'Developer', value: game.developers.join(', ') });
  if (game.publishers?.length && game.publishers.join() !== (game.developers || []).join()) rows.push({ icon: <Building2 size={17} />, tone: 'text-violet-400', label: 'Publisher', value: game.publishers.join(', ') });
  if (game.releaseDate) rows.push({ icon: <Calendar size={17} />, tone: 'text-teal-400', label: 'Released', value: game.releaseDate });
  if (game.metacritic) rows.push({ icon: <Award size={17} />, tone: 'text-amber-400', label: 'Metacritic', value: String(game.metacritic) });
  if (game.website) rows.push({ icon: <Globe size={17} />, tone: 'text-cyan-400', label: 'Website', value: 'Open official site', action: () => window.api?.openExternal(game.website) });
  if (!rows.length) return null;
  return (
    <section className="preview-facts" aria-label="Game details" data-testid="game-detail-list">
      <div className="grid gap-x-5 gap-y-3">
        {rows.map(row => (
          <div key={row.label} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-0.5 text-[13px]">
            <span className={'row-span-2 ' + row.tone} aria-hidden="true">{row.icon}</span>
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{row.label}</span>
            {row.action ? (
              <button onClick={row.action} className="col-start-2 min-w-0 justify-self-start truncate text-[rgb(var(--accent-2))] hover:underline">{row.value} ↗</button>
            ) : <span className="col-start-2 truncate font-semibold text-ink" title={row.value}>{row.value}</span>}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Provider-declared platform/features only. Never inferred from prose or AI copy. */
let steamKeyForThisSession = '';

export function GameCapabilities({ game, onUpdateGame }) {
  const capabilities = gameCapabilities(game);
  const achievement = achievementAvailability(game);
  const [key, setKey] = React.useState(steamKeyForThisSession);
  const [showSync, setShowSync] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [syncMessage, setSyncMessage] = React.useState('');
  const canSyncSteam = game.steamOwned === true && Boolean(game.appid) && Boolean(achievement) && Boolean(window.api?.syncSteamAchievements);
  const syncSteam = async () => {
    if (syncing) return;
    if (!/^[a-f0-9]{32}$/i.test(key.trim())) { setSyncMessage('Enter your 32-character personal Steam Web API key.'); return; }
    setSyncing(true); setSyncMessage('');
    try {
      const account = await window.api.importSteamPlaytime({ force: true });
      if (!account?.ok || account.currentAccount?.loginConfirmed !== true || !account.currentAccount?.steamid3 || !account.ownedAppids?.map(String).includes(String(game.appid))) {
        setSyncMessage('This game is not confirmed owned by the currently signed-in Steam account. Nothing was changed.'); return;
      }
      const result = await window.api.syncSteamAchievements({ apiKey: key.trim(), appid: String(game.appid), steamid3: String(account.currentAccount.steamid3) });
      if (!result?.ok || String(result.appid) !== String(game.appid)) { setSyncMessage(result?.error || 'Steam progress could not be verified.'); return; }
      steamKeyForThisSession = key.trim();
      onUpdateGame?.(game.id, { achievementSummary: { ...game.achievementSummary, source: 'steam', supported: true, appid: result.appid, total: result.total, earned: result.earned, steamid64: result.steamid64, syncedAt: result.syncedAt, syncState: 'linked' } });
      setSyncMessage(`Verified ${result.earned} of ${result.total} from Steam.`);
    } catch { setSyncMessage('Steam sync failed. Nothing was changed.'); }
    finally { setSyncing(false); }
  };
  if (!capabilities.length && !achievement) return null;
  return (
    <section className="preview-features" data-testid="game-capabilities">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-sm font-bold text-ink" title="Reported by the selected game source">Capabilities</h3>
        {achievement && <span className="inline-flex items-center gap-1 rounded-full border border-[rgb(var(--accent)/0.28)] bg-[rgb(var(--accent)/0.08)] px-2 py-1 text-[8.5px] font-bold text-[rgb(var(--accent-2))]" title={`${achievement.source} achievement source`}><Trophy size={10} />{achievement.earned == null ? (achievement.total == null ? 'Achievements' : `${achievement.total} achievements`) : `${achievement.earned} / ${achievement.total} earned`}</span>}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
        {capabilities.map((item) => {
          const Icon = CAPABILITY_ICONS[item.id] || Radio;
          return <span key={item.id} title={`${item.label} · ${item.source}${item.detail ? ` · ${item.detail}` : ''}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink"><Icon size={13} className="text-[rgb(var(--accent-2))]" />{item.label}</span>;
        })}
      </div>
      {achievement && achievement.syncState !== 'linked' && <p className="mt-2 text-[11px] leading-relaxed text-muted"><Trophy size={10} className="mr-1 inline text-[rgb(var(--accent-2))]" />{achievement.source} reports achievement support{achievement.total == null ? '' : ` (${achievement.total} available)`}. {canSyncSteam ? 'Earned progress appears only after you verify and sync your Steam account.' : 'NEO-LIB cannot verify earned progress for this game yet; check its original launcher. No progress is estimated.'}</p>}
      {achievement?.earned != null && <p className="mt-2 text-[11px] leading-relaxed text-muted">Verified from Steam account {game.achievementSummary?.steamid64 || 'unknown'}{achievement.syncedAt ? ` · ${new Date(achievement.syncedAt).toLocaleString()}` : ''}. Not live until you sync again.</p>}
      {canSyncSteam && <div className="mt-2 text-[11px] leading-relaxed text-muted">
        <button type="button" onClick={() => setShowSync((value) => !value)} className="font-bold text-[rgb(var(--accent-2))] hover:underline">{showSync ? 'Close Steam sync' : achievement?.earned == null ? 'Connect Steam achievements' : 'Sync Steam achievements'}</button>
        {achievement?.earned != null && <button type="button" onClick={() => { onUpdateGame?.(game.id, { achievementSummary: { supported: true, source: 'steam', total: null, syncState: 'not-linked' } }); setSyncMessage('Saved Steam progress removed from this game.'); }} className="ml-3 hover:text-ink">Remove saved progress</button>}
        {showSync && <div className="mt-2 flex flex-wrap items-center gap-2"><input type="password" autoComplete="off" spellCheck={false} value={key} onChange={(event) => setKey(event.target.value.trim())} placeholder="Personal Steam Web API key" aria-label="Personal Steam Web API key" className="h-8 min-w-52 flex-1 rounded border border-[rgb(var(--border))] bg-[rgb(var(--surface)/0.4)] px-2 text-ink" /><button type="button" disabled={syncing} onClick={syncSteam} className="rounded border border-[rgb(var(--accent)/0.5)] px-2 py-1.5 font-bold text-ink disabled:opacity-50">{syncing ? 'Checking Steam…' : 'Verify and sync'}</button><button type="button" onClick={() => { steamKeyForThisSession = ''; setKey(''); }} className="px-2 py-1.5 hover:text-ink">Forget key</button><p className="basis-full text-[9px]">The key stays in memory for this app session, is sent only to Steam when you press Verify, and is never saved with your library. <a href="#" onClick={(event) => { event.preventDefault(); window.api?.openExternal?.('https://steamcommunity.com/dev/apikey'); }} className="text-[rgb(var(--accent-2))] hover:underline">Get a personal key ↗</a></p></div>}
        {syncMessage && <p role="status" className="mt-1">{syncMessage}</p>}
      </div>}
    </section>
  );
}

const CAPABILITY_ICONS = Object.freeze({
  'single-player': UserRound,
  'online-multiplayer': Users,
  'local-multiplayer': Users,
  'co-op': Users,
  pvp: Users,
  'controller-full': Gamepad2,
  'controller-partial': Gamepad2,
  achievements: Trophy,
  'cloud-saves': Cloud,
  workshop: Wrench,
  'remote-play': Radio,
});

function GenreProfile({ profile, fallbackGenres = [] }) {
  const shownGroups = previewIdentityGroups(genreDisplayGroups(profile), fallbackGenres);
  if (!shownGroups.length) return null;
  return (
    <aside className="mt-5 flex flex-wrap items-start gap-x-6 gap-y-3" aria-label="Genres and playstyle" data-testid="game-genre-profile">
      {shownGroups.map(([label, entries]) => (
        <div key={label} className="min-w-0">
          <h4 className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{label}</h4>
          <p className="text-xs font-semibold leading-5 text-ink">{entries.map(entry => entry.label).join(' · ')}</p>
        </div>
      ))}
      {profile?.confidence ? <span className="self-end text-[11px] leading-5 text-muted" title={'Direct metadata confidence ' + (profile.confidence * 100).toFixed(0) + '%'}>{profile.source === 'manual' ? 'Manually added' : `Genres via ${profile.source || 'unknown source'}`}</span> : null}
    </aside>
  );
}
