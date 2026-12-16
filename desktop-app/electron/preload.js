const { contextBridge, ipcRenderer } = require('electron');
// Changes on reload, but not on every library save or playtime checkpoint.
const externalWatchClientId = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);

// A renderer timer must never be able to arm a game launch. Electron's
// window-level before-input-event timestamp is not reliable on every Windows
// compositor path, though, which could also reject a perfectly real click.
// The isolated preload sees trusted DOM input directly and only arms while a
// real pointer/key event began on the visible, explicitly marked Launch button.
let launchIntentExpiresAt = 0;
const markLaunchIntent = (event) => {
  if (!event.isTrusted || !event.target?.closest?.('[data-neolib-launch]')) return;
  launchIntentExpiresAt = Date.now() + 1800;
};
document.addEventListener('pointerdown', markLaunchIntent, true);
document.addEventListener('keydown', markLaunchIntent, true);

const armGameLaunch = () => {
  if (Date.now() > launchIntentExpiresAt) {
    return Promise.resolve({ ok: false, error: 'Press the visible Launch button to start a game.' });
  }
  // One trusted press can arm exactly one native request.
  launchIntentExpiresAt = 0;
  return ipcRenderer.invoke('game:armLaunch');
};

contextBridge.exposeInMainWorld('api', {
  readSystemIdleSeconds: () => ipcRenderer.invoke('system:idleSeconds'),
  // window
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
  enterLounge: () => ipcRenderer.invoke('window:enterLounge'),
  exitLounge: () => ipcRenderer.invoke('window:exitLounge'),
  onLoungeFullscreenChange: (cb) => {
    const listener = (_e, value) => cb(value === true);
    ipcRenderer.on('window:loungeFullscreen', listener);
    return () => ipcRenderer.removeListener('window:loungeFullscreen', listener);
  },
  close: () => ipcRenderer.invoke('window:close'),
  onMaximizeChange: (cb) => ipcRenderer.on('window:maximized', (_e, v) => cb(v)),
  onWindowVisibility: (cb) => {
    const listener = (_e, value) => cb(value || { visible: true });
    ipcRenderer.on('window:visibility', listener);
    return () => ipcRenderer.removeListener('window:visibility', listener);
  },

  // library
  loadLibrary: () => ipcRenderer.invoke('library:load'),
  saveLibrary: (data) => ipcRenderer.invoke('library:save', data),
  exportLibraryBackup: (data) => ipcRenderer.invoke('library:exportBackup', data),
  importLibraryBackup: () => ipcRenderer.invoke('library:importBackup'),
  clearLibraryArtwork: () => ipcRenderer.invoke('library:clearArtwork'),

  // settings
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  saveSettings: (data) => ipcRenderer.invoke('settings:save', data),

  // dialogs
  pickExe: () => ipcRenderer.invoke('dialog:pickExe'),
  pickDirectory: () => ipcRenderer.invoke('dialog:pickDirectory'),
  pickSaveFolder: () => ipcRenderer.invoke('dialog:pickSaveFolder'),
  pickImage: () => ipcRenderer.invoke('dialog:pickImage'),
  importLoungeBackground: () => ipcRenderer.invoke('dialog:importLoungeBackground'),
  loungeBackgroundProfile: (url, profile) => ipcRenderer.invoke('dialog:loungeBackgroundProfile', url, profile),
  importLoungeAudio: () => ipcRenderer.invoke('dialog:importLoungeAudio'),
  pickThemeVideo: () => ipcRenderer.invoke('dialog:pickThemeVideo'),
  pickWidgetManifest: () => ipcRenderer.invoke('dialog:pickWidgetManifest'),
  pickThemeManifest: () => ipcRenderer.invoke('dialog:pickThemeManifest'),
  inspectTheme: (path) => ipcRenderer.invoke('themes:inspect', path),
  installTheme: (path) => ipcRenderer.invoke('themes:install', path),
  forkTheme: (request) => ipcRenderer.invoke('themes:fork', request),
  prepareThemeAsset: (request) => ipcRenderer.invoke('themes:prepareAsset', request),
  listThemes: () => ipcRenderer.invoke('themes:list'),

  // shortcuts
  resolveLnk: (lnkPath) => ipcRenderer.invoke('shell:resolveLnk', lnkPath),

  // exe
  extractIcon: (exePath) => ipcRenderer.invoke('exe:icon', exePath),
  armGameLaunch,
  launchGame: (opts) => ipcRenderer.invoke('game:launch', opts),
  onGameExited: (cb) => { const listener = (_e, info) => cb(info); ipcRenderer.on('game:exited', listener); return () => ipcRenderer.removeListener('game:exited', listener); },
  onExternalPlaytime: (cb) => { const listener = (_e, info) => cb(info); ipcRenderer.on('playtime:externalSession', listener); return () => ipcRenderer.removeListener('playtime:externalSession', listener); },
  watchExternalGames: (payload) => ipcRenderer.invoke('game:watchExternal', { ...payload, clientId: externalWatchClientId }),
  scanExternalGamesNow: () => ipcRenderer.invoke('game:scanExternalNow'),
  onExternalGameState: (cb) => { const listener = (_e, info) => cb(info); ipcRenderer.on('game:externalState', listener); return () => ipcRenderer.removeListener('game:externalState', listener); },

  // scan
  scanDirectory: (root, excludes, options) => ipcRenderer.invoke('scan:directory', root, excludes, options),
  scanRoms: (request) => ipcRenderer.invoke('scan:roms', request),
  retroSourceStatus: () => ipcRenderer.invoke('retro-sources:status'),
  configureRetroSource: (request) => ipcRenderer.invoke('retro-sources:configure', request),
  retroSourcePlatforms: (request) => ipcRenderer.invoke('retro-sources:platforms', request),
  searchRetroSource: (request) => ipcRenderer.invoke('retro-sources:search', request),
  retroSourceDetails: (request) => ipcRenderer.invoke('retro-sources:details', request),
  identifyRetroRom: (request) => ipcRenderer.invoke('retro-sources:identify', request),
  inspectRetroGamelist: (request) => ipcRenderer.invoke('retro-sources:gamelist', request),
  prepareRetroGamelistArtwork: (request) => ipcRenderer.invoke('retro-sources:prepareGamelist', request),
  downloadRomMGame: (request) => ipcRenderer.invoke('retro-sources:download', request),
  cancelRomMDownload: (request) => ipcRenderer.invoke('retro-sources:cancelDownload', request),
  openRetroSourceMedia: (request) => ipcRenderer.invoke('retro-sources:media', request),

  // steam
  searchSteam: (q) => ipcRenderer.invoke('steam:search', q),
  steamDetails: (appid) => ipcRenderer.invoke('steam:details', appid),
  steamArtwork: (appids) => ipcRenderer.invoke('steam:artwork', appids),

  // multi-source metadata
  fetchMetadata: (opts) => ipcRenderer.invoke('metadata:auto', opts),
  deriveMetadataHints: (opts) => ipcRenderer.invoke('metadata:deriveHints', opts),
  listCandidates: (opts) => ipcRenderer.invoke('metadata:listCandidates', opts),
  expandCandidate: (opts) => ipcRenderer.invoke('metadata:expandCandidate', opts),
  steamGridDbArtwork: (opts) => ipcRenderer.invoke('artwork:steamGridDb', opts),
  webSearch: (q) => ipcRenderer.invoke('web:search', q),
  gogSearch: (q) => ipcRenderer.invoke('gog:search', q),
  testGemini: (opts) => ipcRenderer.invoke('gemini:test', opts),
  askFungist: (opts) => ipcRenderer.invoke('gemini:assistant', opts),

  // cache
  cacheImage: (url, name) => ipcRenderer.invoke('image:cache', { url, name }),

  // misc
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  openPath: (p) => ipcRenderer.invoke('app:openPath', p),
  revealInFolder: (p) => ipcRenderer.invoke('app:revealInFolder', p),
  checkLibraryRoot: (p) => ipcRenderer.invoke('app:checkLibraryRoot', p),
  openContainingDir: (p) => ipcRenderer.invoke('app:openContainingDir', p),
  getDiagnosticReport: () => ipcRenderer.invoke('diagnostics:getReport'),
  openDiagnosticFolder: () => ipcRenderer.invoke('diagnostics:openFolder'),
  setAutoStart: (v) => ipcRenderer.invoke('app:setAutoStart', v),
  setMinimizeToTray: (v) => ipcRenderer.invoke('app:setMinimizeToTray', v),
  quit: () => ipcRenderer.invoke('app:quit'),
  setDiscordRpc: (v) => ipcRenderer.invoke('app:setDiscordRpc', v),
  discordRpcStatus: () => ipcRenderer.invoke('app:discordRpcStatus'),
  getAutoStart: () => ipcRenderer.invoke('app:getAutoStart'),
  getSystemHealth: () => ipcRenderer.invoke('system:health'),
  detectGpuSetup: () => ipcRenderer.invoke('tools:detectGpuSetup'),
  fetchToolMetadata: (opts) => ipcRenderer.invoke('tools:fetchMetadata', opts),
  verifyManagedTool: (payload) => ipcRenderer.invoke('tools:verifyManagedTool', payload),
  installManagedTool: (toolId) => ipcRenderer.invoke('tools:installManagedTool', toolId),
  inspectGamingPerformance: () => ipcRenderer.invoke('optimize:inspectGaming'),
  closeOptimizableProcess: (payload) => ipcRenderer.invoke('optimize:closeProcess', payload),
  scanSafeJunk: (payload) => ipcRenderer.invoke('optimize:scanJunk', payload),
  trashSafeJunk: (payload) => ipcRenderer.invoke('optimize:trashJunk', payload),

  // local save folders — all writes stay inside NEO-LIB's app-data backup area
  inspectSaveFolder: (savePath) => ipcRenderer.invoke('saves:inspect', savePath),
  listSaveBackups: (gameId) => ipcRenderer.invoke('saves:listBackups', gameId),
  createSaveBackup: (payload) => ipcRenderer.invoke('saves:createBackup', payload),
  restoreSaveBackup: (payload) => ipcRenderer.invoke('saves:restore', payload),
  detectCommonSaveFolders: (payload) => ipcRenderer.invoke('saves:detectCommon', payload),
  findSaveCandidates: (payload) => ipcRenderer.invoke('saves:findCandidates', payload),
  scanGameStorage: (payload) => ipcRenderer.invoke('storage:scanGames', payload),
  inspectLaunchDoctor: (payload) => ipcRenderer.invoke('doctor:inspectLaunch', payload),
  auditGamePaths: (rows) => ipcRenderer.invoke('game:auditPaths', rows),

  // launcher imports
  scanSteam: () => ipcRenderer.invoke('launcher:scan-steam'),
  scanEpic: () => ipcRenderer.invoke('launcher:scan-epic'),
  scanGog: () => ipcRenderer.invoke('launcher:scan-gog'),
  scanEa: () => ipcRenderer.invoke('launcher:scan-ea'),
  scanUbisoft: () => ipcRenderer.invoke('launcher:scan-ubisoft'),
  scanBattlenet: () => ipcRenderer.invoke('launcher:scan-battlenet'),
  scanRiot: () => ipcRenderer.invoke('launcher:scan-riot'),
  scanXbox: () => ipcRenderer.invoke('launcher:scan-xbox'),
  scanRockstar: () => ipcRenderer.invoke('launcher:scan-rockstar'),
  scanItch: () => ipcRenderer.invoke('launcher:scan-itch'),

  // deals (Epic free + Steam specials)
  fetchDeals: () => ipcRenderer.invoke('deals:fetch'),

  // steam news feed (last N days, all owned Steam games)
  fetchSteamNews: (opts) => ipcRenderer.invoke('news:fetchSteam', opts),
  fetchAllNews: (opts) => ipcRenderer.invoke('news:fetchAll', opts),
  fetchWeeklyReleases: (opts) => ipcRenderer.invoke('releases:weekly', opts),
  latestNewsForGame: (game) => ipcRenderer.invoke('news:latestForGame', game),
  gameNewsHistory: (payload) => ipcRenderer.invoke('news:historyForGame', payload),
  getSteamManifest: (appid) => ipcRenderer.invoke('steam:manifest', appid),
  scanGameUpdates: (opts) => ipcRenderer.invoke('updates:scan', opts),
  fetchUpdateHistory: (opts) => ipcRenderer.invoke('updates:history', opts),
  importSteamPlaytime: (opts) => ipcRenderer.invoke('steam:importPlaytime', opts),
  syncSteamAchievements: (request) => ipcRenderer.invoke('steam:achievements', request),
  playtimeHistory: (opts) => ipcRenderer.invoke('playtime:history', opts),

  // launcher process detection
  detectLaunchers: () => ipcRenderer.invoke('launcher:detect'),
  inspectSocialClients: (manualPaths) => ipcRenderer.invoke('launcher:inspectSocialClients', manualPaths),
  pickSocialClient: (platform) => ipcRenderer.invoke('launcher:pickSocialClient', platform),
  openLauncherSocial: (platform, manualPath) => ipcRenderer.invoke('launcher:openSocial', platform, manualPath),
  openSteamController: () => ipcRenderer.invoke('launcher:openSteamController'),
  scanWindowsControllers: () => ipcRenderer.invoke('controller:scanWindows'),
  openLauncherDownloads: (platform) => ipcRenderer.invoke('launcher:openDownloads', platform),

  // Community widget files remain behind bounded native services. Only the
  // isolated iframe host may execute a reviewed HTML entry.
  importWidget: (manifestPath) => ipcRenderer.invoke('widgets:import', manifestPath),
  importAddon: (manifestPath) => ipcRenderer.invoke('addons:import', manifestPath),
  importModule: (manifestPath) => ipcRenderer.invoke('modules:import', manifestPath),
  updateModule: (manifestPath) => ipcRenderer.invoke('modules:update', manifestPath),
  listModules: () => ipcRenderer.invoke('modules:list'),
  removeModule: (id) => ipcRenderer.invoke('modules:remove', id),
  restoreModule: (id) => ipcRenderer.invoke('modules:restore', id),
  pickModuleManifest: () => ipcRenderer.invoke('dialog:pickModuleManifest'),
  openModule: (id) => ipcRenderer.invoke('modules:open', id),
  publishModuleContext: (snapshot) => ipcRenderer.invoke('modules:publish', snapshot),
  completeModuleRequest: (value) => ipcRenderer.invoke('modules:complete', value),
  onModuleRequest: (callback) => { const listener = (_event, value) => callback(value); ipcRenderer.on('modules:request', listener); return () => ipcRenderer.removeListener('modules:request', listener); },
  onModuleWindowsChange: (callback) => { const listener = (_event, value) => callback(value); ipcRenderer.on('modules:windows', listener); return () => ipcRenderer.removeListener('modules:windows', listener); },
  updateAddon: (manifestPath) => ipcRenderer.invoke('addons:update', manifestPath),
  listAddons: () => ipcRenderer.invoke('addons:list'),
  loadAddonRuntime: (id) => ipcRenderer.invoke('addons:runtime', id),
  removeAddon: (id) => ipcRenderer.invoke('addons:remove', id),
  restoreAddon: (id) => ipcRenderer.invoke('addons:restore', id),
  pickAddonManifest: () => ipcRenderer.invoke('dialog:pickAddonManifest'),
  updateWidget: (manifestPath) => ipcRenderer.invoke('widgets:update', manifestPath),
  listWidgets: () => ipcRenderer.invoke('widgets:list'),
  loadWidgetRuntime: (id) => ipcRenderer.invoke('widgets:runtime', id),
  removeWidget: (id) => ipcRenderer.invoke('widgets:remove', id),
  restoreWidget: (id) => ipcRenderer.invoke('widgets:restore', id),
});
