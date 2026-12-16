import { addonLibrary, addonStorage } from '../addons/addon-model.mjs';
export const OFFICIAL_LOUNGE = Object.freeze({ id: 'neolib.lounge', name: 'Lounge', owner: 'NEO-LIB', official: true, removable: false });
const GAME_FIELDS = ['id','name','appid','launcher','source','steamOwned','retroPlatform','portraitImage','coverUrl','iconUrl','headerImage','capsuleImage','background','logoImage','screenshots','description','genres','tags','developer','publisher','releaseDate','metacritic','rating','myRating','playtime','playtimeDays','lastPlayed','lastPlayedAt','journeyStatus','installSizeBytes','installSizeMeasuredAt','installedVersion','addedAt','website','features','capabilities'];
const VISUAL_FIELDS = ['theme','cinematicLaunch','effectsLevel','effectsLevelByTheme','gridIntensity','motionCadence','perGameBg','specialDecorationOpacity','cursorTheme','preferredControllerFingerprint','soundPack','soundsEnabled','fungistEnabled','mascotId','idlePowerSavingEnabled','usageReportingEnabled','usageConsentVersion','welcomeCompleted','firstRunPending'];
const MORE_GAME_FIELDS = ['shortDescription','about','developers','publishers','gogId','icon','cover','hero','logo','heroArtworkOverride','heroFocalPoint','heroMotion','genreTags','genreProfile','year','ratedAt','coverWidth','coverHeight','artworkDimensions','contentFlags','achievementSummary','installed','availability','installSizePartial','steamAppId','updateWatchUrl','launcherProductId','emulationKind','emulatorProfileName'];
const projectedGames = new WeakMap();
export function projectLoungeGames(games = [], publicGames = games) {
  const cached = projectedGames.get(games);
  if (cached?.publicGames === publicGames) return cached.result;
  // An unlocked private title may appear in Lounge. Keep it out of the send-off.
  const visible = new Set(publicGames.map(game => game.id));
  const result = games.map(game => ({
    ...Object.fromEntries([...GAME_FIELDS, ...MORE_GAME_FIELDS].filter(key => Object.hasOwn(game, key)).map(key => [key, game[key]])),
    // Pass intent and revision, never the source history or prior artwork.
    ...(game.manualOverride ? { manualOverride: true } : {}),
    ...(game.artworkLocks?.cover ? { artworkLocks: { cover: true } } : {}),
    ...(/^player selected$/i.test(game.artworkSources?.cover) ? { artworkSources: { cover: 'Player selected' } } : {}),
    coverRevision: Number(game.artworkRevisions?.at?.(-1)?.at) || Number(game.metadataFetchedAt) || 0,
    hasLaunchTarget: Boolean(game.exePath || game.launchUrl),
    ...(visible.has(game.id) ? {} : { skipLaunchScene: true }),
  }));
  projectedGames.set(games, { publicGames, result }); return result;
}
// Both audiences are derived from immutable, separately filtered game lists.
// Never share a Lounge projection (which may include unlocked private games)
// with a community module.
const projectedPublicGames = new WeakMap();
function projectPublicGames(games) {
  if (!Array.isArray(games)) return [];
  if (!projectedPublicGames.has(games)) projectedPublicGames.set(games, addonLibrary(games));
  return projectedPublicGames.get(games);
}

// Avoid serialising both libraries on a settings, Rest or idle transition.
// Compare regenerated objects by content so irrelevant edits still send nothing.
export function moduleChanges(previous, snapshot) {
  const delta = { lounge: {}, custom: {} };
  let changed = false;
  for (const section of ['lounge', 'custom']) {
    for (const [key, value] of Object.entries(snapshot[section])) {
      const prior = previous[section][key];
      if (prior && Object.is(prior.value, value)) continue;
      // Retain only the projections. Compare refreshed lists one game at a
      // time, without keeping two more full libraries as JSON strings.
      if (key === 'games' && Array.isArray(value)) {
        const old = prior?.value;
        previous[section][key] = { value };
        if (Array.isArray(old) && old.length === value.length && value.every((row, index) =>
          row === old[index] || JSON.stringify(row) === JSON.stringify(old[index]))) continue;
        delta[section][key] = value;
        changed = true;
        continue;
      }
      const encoded = JSON.stringify(value);
      previous[section][key] = { value, encoded };
      if (prior?.encoded === encoded) continue;
      delta[section][key] = value;
      changed = true;
    }
  }
  return changed ? delta : null;
}

export function moduleSnapshot({ loungeGames, publicGames, settings, restReason, resting, privateGameCount, privateGamesUnlocked, installedCustomThemes }) {
  return {
    lounge: { games: projectLoungeGames(loungeGames, publicGames), retroProfiles: (settings.retroProfiles || []).map(profile => ({ platform: profile.platform, name: profile.name, emulatorPath: Boolean(profile.emulatorPath), romFolder: Boolean(profile.romFolder) })),
      favoriteIds: settings.pinnedGameIds || [], updateLedger: settings.updateStatusLedger || {}, initialGameId: settings.lastGameId,
      initialLayout: settings.loungeLayout || 'browser', initialPreferences: settings.loungePreferences, initialResume: settings.loungeResume,
      savedPresets: settings.loungeSavedPresets || [], theme: settings.theme || 'synthwave', themeSettings: { ...Object.fromEntries(VISUAL_FIELDS.filter(key => Object.hasOwn(settings, key)).map(key => [key, settings[key]])), mascotSendoff: settings.fungistNotifications?.gameLaunch !== false },
      installedCustomThemes: installedCustomThemes || [], resting, restReason, privateGameCount, privateGamesUnlocked,
      soundsEnabled: settings.soundsEnabled !== false && (settings.soundPack || 'synthwave') !== 'none', mascotId: settings.mascotId || 'fungist', mascotEnabled: settings.fungistEnabled !== false, controllerEnabled: settings.controllerNavigationEnabled === true },
    custom: { enabled: settings.modulesEnabled === true, config: settings.moduleConfig || {}, games: projectPublicGames(publicGames), theme: settings.theme || 'synthwave' },
  };
}
export function moduleStorage(value) { return addonStorage(value); }
