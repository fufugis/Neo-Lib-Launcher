import { isLibraryTool } from './tools-category-state.mjs';

const text = (v, max) => typeof v === 'string' && v.length <= max ? v.trim() : '';
const boundedNumber = v => Number.isFinite(Number(v)) ? Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Number(v))) : 0;

// Do not let a single empty, retired, or damaged entry invalidate a watch
// request for every other game. Never send artwork or account information.
export function gameWatchRows(games) {
  return games.flatMap(game => {
    if (!game || isLibraryTool(game) || game.recordQuarantined || game.homeLocked) return [];
    const {id} = game;
    if (!(Number.isFinite(id) || text(id,500))) return [];
    const exePath = text(game.exePath,32767);
    const installDir = text(game.installDir,32767) || text(game.installdir,32767);
    if (!exePath && !installDir) return [];
    return [{id, exePath, installDir, name: text(game.name,500) || 'Game',
      launcher: text(game.launcher,100), trackingEnabled: game.trackingMethod !== 'manual',
      playtime: boundedNumber(game.playtime), playtimeResetAt: boundedNumber(game.playtimeResetAt)}];
  });
}

export function registerGameWatch(api, games, notify) {
  let cancelled = false, timer;
  const register = async (retry = false) => {
    let result;
    try { result = await api.watchExternalGames({ games }); } catch { /* Retry a transient bridge error once. */ }
    if (cancelled || result?.ok) return;
    if (!retry) timer = setTimeout(() => register(true), 3000);
    else notify('Automatic game detection could not start. Check the Library and restart NEO-LIB.');
  };
  void register();
  return () => { cancelled = true; clearTimeout(timer); };
}
