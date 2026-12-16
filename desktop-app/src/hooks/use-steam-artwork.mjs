import React from 'react';
import { acquireSteamArtwork, steamArtworkId } from '../lib/steam-artwork-cache.mjs';
export function useSteamArtwork(game, enabled = true, reconnect = 0) {
  const id = steamArtworkId(game);
  const [result, setResult] = React.useState(null);
  const api = typeof window !== 'undefined' ? window.api : null;
  React.useEffect(() => {
    if (!enabled || !id) return;
    let active = true;
    const { promise, release } = acquireSteamArtwork(api, id, { retryMissing: reconnect > 0 });
    promise.then(value => { if (active) setResult(value); });
    return () => { active = false; release(); };
  }, [api, id, enabled, reconnect]);
  return result && String(result.appid) === id ? { ...game, steamArtwork: result } : game;
}
