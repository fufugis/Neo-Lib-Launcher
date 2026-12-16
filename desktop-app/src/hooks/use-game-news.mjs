import React from 'react';

const fields = ['id', 'appid', 'name', 'website', 'source', 'launcher', 'gogId'];

// Keep the last committed request when a playtime save, storage scan or artwork
// edit replaces the games array without changing any of the feed identities.
export function selectNewsGames(games, previous, pinned) {
  const favorites = pinned && new Set(pinned);
  const next = [];
  let same = true;
  for (const game of games || []) {
    if (!game || !String(game.name || '').trim()) continue;
    if (favorites && !favorites.has(game.id) && Number(game.rating) !== 5) continue;
    const old = previous[next.length];
    if (old && fields.every(key => old[key] === game[key])) next.push(old);
    else {
      same = false;
      next.push(Object.fromEntries(fields.map(key => [key, game[key]])));
    }
  }
  return same && next.length === previous.length ? previous : next;
}

export function useNewsGames(games, pinned) {
  const committed = React.useRef([]);
  const result = React.useMemo(() => selectNewsGames(games, committed.current, pinned), [games, pinned]);
  React.useLayoutEffect(() => { committed.current = result; }, [result]);
  return result;
}

const noPins = [];
export function useGameNews({ games, settings, nativeApi, resting, updateSetting }) {
  const all = useNewsGames(games);
  const watched = useNewsGames(games, settings.pinnedGameIds || noPins);
  const [dates, setDates] = React.useState([]);
  const [newsAlert, setNewsAlert] = React.useState(null);
  const lastAlert = React.useRef(settings.newsAlertLastAt);
  React.useLayoutEffect(() => { lastAlert.current = settings.newsAlertLastAt; }, [settings.newsAlertLastAt]);
  const unseenNewsCount = React.useMemo(() => {
    const seen = Number(settings.newsLastSeenAt || 0);
    return dates.reduce((count, date) => count + (date > seen ? 1 : 0), 0);
  }, [dates, settings.newsLastSeenAt]);

  React.useEffect(() => {
    if (!all.length) { setDates([]); return; }
    if (resting || !nativeApi?.fetchAllNews) return;
    return pollNews(nativeApi, all, 14, 0, 10 * 60_000, items => {
      setDates(items.map(item => Number(item?.date || 0)));
    });
  }, [resting, nativeApi, all]);

  React.useEffect(() => {
    if (resting || !watched.length || !nativeApi?.fetchAllNews) return;
    return pollNews(nativeApi, watched, 3, 30_000, 60 * 60_000, items => {
      const lastAt = Number(lastAlert.current || Date.now() - 60 * 60_000);
      const latest = items.reduce((best, item) =>
        Number(item?.date || 0) > Number(best?.date || lastAt) ? item : best, null);
      if (!latest) return;
      const game = watched.find(entry => entry.id === latest.gameId);
      setNewsAlert({
        id: `${latest.gameId}-${latest.date}`,
        gameId: latest.gameId,
        gameName: game?.name || latest.gameName || 'Watched game',
        source: latest.source || 'update',
        title: latest.title || 'New update',
        snippet: latest.snippet || latest.contents || '',
        url: latest.url,
        timeLabel: 'just now',
      });
      lastAlert.current = Date.now();
      updateSetting({ newsAlertLastAt: lastAlert.current });
    });
  }, [resting, nativeApi, watched, updateSetting]);
  return { unseenNewsCount, newsAlert, setNewsAlert };
}

export function pollNews(api, games, days, firstDelay, interval, receive, clock = globalThis) {
  let cancelled = false;
  let busy = false;
  const check = async () => {
    if (busy || cancelled) return;
    busy = true;
    try {
      const result = await api.fetchAllNews({ games, days, force: false });
      if (!cancelled && Array.isArray(result?.items)) receive(result.items);
    } catch { /* Preserve the last result until the next scheduled check. */ }
    finally { busy = false; }
  };
  const first = firstDelay ? clock.setTimeout(check, firstDelay) : null;
  if (!firstDelay) void check();
  const recurring = clock.setInterval(check, interval);
  return () => {
    cancelled = true;
    if (first !== null) clock.clearTimeout(first);
    clock.clearInterval(recurring);
  };
}
