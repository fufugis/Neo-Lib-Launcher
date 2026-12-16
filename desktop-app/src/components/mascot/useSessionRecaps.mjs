import { useCallback, useEffect, useRef, useState } from 'react';
import { sessionRecap } from './session-recap.mjs';

// Only keep game IDs and timing here. Resolve the name against the current
// public library on every render, including after a lock, reset or removal.
export default function useSessionRecaps({ enabled, publicGames, preferences, setLibrary }) {
  const [pending, setPending] = useState([]);
  const beginnings = useRef(new Map());
  const rememberStart = useCallback((game, key, startedAt, baseMinutes) => {
    const starts = beginnings.current;
    if (!game || starts.has(key)) return;
    if (starts.size >= 64) starts.delete(starts.keys().next().value);
    starts.set(key, { startedAt, baseMinutes: Number(baseMinutes ?? game.playtime) || 0, previousVisit: Number(game.lastPlayedAt) || 0 });
  }, []);
  const finish = useCallback((game, key, seconds) => {
    const start = beginnings.current.get(key);
    beginnings.current.delete(key);
    if (!enabled || !start || !game || !(seconds >= 60) || !publicGames.some(g => g.id === game.id)
      || (preferences?.milestones === false && preferences?.sessionRecaps === false)) return;
    const item = { ...start, gameId: game.id, seconds, key: key + '-' + start.startedAt };
    setPending(list => [...list, item].slice(-8));
  }, [enabled, preferences, publicGames]);
  const item = pending[0];
  const game = enabled && item && publicGames.find(g => g.id === item.gameId);
  const summary = game && sessionRecap(game, item, preferences);
  const visible = game && (summary || (item.shownHours && preferences?.milestones !== false));
  const dismiss = useCallback(() => setPending(list => list.slice(1)), []);
  useEffect(() => {
    if (!enabled && item) setPending([]);
    else if (item && !visible) dismiss();
  }, [enabled, item, !!visible, dismiss]);

  const markSeen = useCallback(() => {
    if (!summary?.milestone) return;
    const hours = summary.milestone;
    // Keep the current greeting stable as the saved best changes.
    setPending(list => list.map(row => row === item ? { ...row, shownHours: hours } : row));
    setLibrary(library => ({ ...library, games: library.games.map(g => g.id === item.gameId
      ? { ...g, mascotMilestoneHours: Math.max(Number(g.mascotMilestoneHours) || 0, hours) } : g) }));
  }, [summary?.milestone, item, setLibrary]);
  const recap = visible ? { ...summary, minutes: item.seconds / 60, milestone: preferences?.milestones === false ? 0 : item.shownHours || summary?.milestone,
    name: game.name, key: item.key, showTime: preferences?.sessionRecaps !== false, dismiss, markSeen } : null;
  return { rememberStart, finishSession: finish, recap };
}
