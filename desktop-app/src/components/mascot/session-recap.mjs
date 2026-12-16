import { isLibraryTool } from '../../state/tools-category-state.mjs';
import { isEmulatorEntry } from '../../lib/emulator-profile-model.mjs';

const DAY = 86_400_000;

// Only play observed during this session can cross a milestone. Steam imports
// and the minute checkpoints of an external game can already be in playtime.
export function sessionRecap(game, { seconds, startedAt, previousVisit, baseMinutes }, preferences = {}) {
  if (!game || game.homeLocked || isLibraryTool(game) || isEmulatorEntry(game)
    || game.trackingMethod === 'manual' || !Number.isFinite(seconds) || seconds < 60) return null;
  const hours = Math.floor((Number(baseMinutes) * 60 + seconds) / 360000) * 100;
  const milestone = preferences.milestones !== false && Number.isFinite(hours)
    && hours > 0 && Number(baseMinutes) < hours * 60 && hours > (Number(game.mascotMilestoneHours) || 0)
    && hours * 60 <= Number(game.playtime) + 0.00001 ? hours : 0;
  const days = previousVisit > 0 ? Math.floor((startedAt - previousVisit) / DAY) : 0;
  const away = preferences.milestones !== false && days >= 90 ? days : 0;
  if (!milestone && !away && preferences.sessionRecaps === false) return null;
  return { milestone, away, minutes: seconds / 60 };
}
