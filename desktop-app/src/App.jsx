import React from 'react';
import { normalizeCursorTheme } from './lib/cursor-presets.mjs';
import { AnimatePresence, motion } from 'framer-motion';
import TitleBar from './components/TitleBar';
import Sidebar, { SideNavigationRail } from './components/Sidebar';
import AddonPage from './components/addons/AddonPage';
import { enabledAddons } from './components/addons/addon-model.mjs';
import GlobalVisualsPanel from './components/library/GlobalVisualsPanel';
import GameDetail from './components/GameDetail';
import StorageSafetyNotice from './components/StorageSafetyNotice';
import { safeGameRecord } from './state/record-safety.mjs';
import DealsBar from './components/DealsBar';
import ToolDetail from './components/ToolDetail';
import HoverTips from './components/HoverTips';
import FungistMascot from './components/FungistMascot';
import MajorMascotNotice from './components/MajorMascotNotice';
import HomeHub from './components/HomeHub';
import { firstRunState } from './state/first-run-model.mjs';
import { useFirstRunFlow } from './state/use-first-run-flow.mjs';
import CoverWall from './components/CoverWall';
import { BgAmbience, WorkspaceEmpty } from './components/ThemeVisuals';
import { checkForUpdates } from './lib/updateChecker';
import AppUpdatePrompt from './components/AppUpdatePrompt';
import CalendarReminderAlarm from './components/home/CalendarReminderAlarm';
import UpdateReminder from './components/UpdateReminder';
import { useAppUpdateChecks } from './hooks/use-app-update-checks.mjs';
import { hydrateLibrary, selectWorkspace, filterByLauncher } from './state/library-state.mjs';
import { toolsLibraryView, applyToolsLibraryView, isLibraryTool, canonicalTool } from './state/tools-category-state.mjs';
import { applyStorageMeasurements } from './state/install-size-state.mjs';
import { gameLockedCategoryMap, loungeVisibleGames, redactLockedHomeGames, visibleUnlockedGames } from './state/privacy-state.mjs';
import { hydrateNavigation, preferredLibraryGame, preferredTool } from './state/navigation-state.mjs';
import { hydrateSettings, visualState } from './state/settings-state.mjs';
import { EMPTY_REFRESH_QUEUE } from './state/metadata-refresh-state.mjs';
import { applyPlaytimeImport } from './state/playtime-state.mjs';
import { metadataIdentity, usableMetadata } from './lib/metadata-identity.mjs';
import { gameWatchRows, registerGameWatch } from './state/game-watch-model.mjs';
import { useGameNews } from './hooks/use-game-news.mjs';
import { useLaunchSequence } from './components/LaunchSequence';
import useSessionRecaps from './components/mascot/useSessionRecaps.mjs';
import useGameSessionEvents from './hooks/use-game-session-events.mjs';
import { isRomGame, gameLaunchContext, statisticsGames } from './lib/emulator-profile-model.mjs';
import { getRendererApi } from './services/renderer-api.mjs';
import { readStartupDocuments } from './services/startup-documents.mjs';
import { useRendererStore } from './state/use-renderer-store.mjs';
import { usePageHidden } from './state/use-page-hidden.mjs';
import { useIdlePowerSaver } from './state/use-idle-power-saver.mjs';
import { useUsageReporting } from './state/use-usage-reporting.mjs';
import { withGpuSetupTools, withRecommendedGraphicsTools } from './state/tool-bootstrap-state.mjs';
import { mascotLibraryContext } from './services/mascot-library-context.mjs';
import { LAUNCHER_LABELS, assignLauncherCategory, ensureLauncherCategory } from './state/launcher-category-state.mjs';
import { mergeUpdateStatusLedger } from './state/update-ledger-state.mjs';
import { appendMascotNotice } from './components/mascot/fungist-model.mjs';
import AppModalLayer from './components/app/AppModalLayer';
import ControllerNavigationBridge from './components/controller/ControllerNavigationBridge';
import ModuleManagerModal from './components/modules/ModuleManagerModal';
import { useModuleCoreBridge } from './components/modules/useModuleCoreBridge.mjs';
import { useExternalFileDrop } from './components/library/useExternalFileDrop';
import { useNeoLounge } from './components/lounge/useNeoLounge';
import { createDemoLibrary } from './state/demo-library.mjs';
import { createMetadataWorkflow } from './services/metadata-workflow.mjs';
import { createCategoryPrivacyWorkflow } from './services/category-privacy-workflow.mjs';
import { createLibraryManagementWorkflow } from './services/library-management-workflow.mjs';
import { pickDetectedLauncher } from './services/launcher-detection-workflow.mjs';
import { createAutoSortWorkflow } from './services/auto-sort-workflow.mjs';
import { collectionCategoryAssignment, collectionFavoriteIds, collectionJourneyStatus, createCollectionReviewWorkflow } from './services/collection-mode.mjs';
import { mergeRetroImport } from './state/retro-import-state.mjs';
import { journeyStatusAfterFirstLaunch } from './lib/game-journey-model.mjs';
import { externalRootForGame, normalizeExternalLibraryRoots } from './lib/externalLibraryRoots.mjs';
import { applyStockThemePalette, stockThemeAssetUrl, customThemeCanvas, preloadSidebarArtwork } from './themes/stock-theme-registry.mjs';
import { useCustomThemes } from './themes/use-custom-themes';
const APP_VERSION = '1.8.13';
import { uid, guessNameFromPath, hashPin, formatPlaytime } from './lib/utils';
import { normalizeGenreProfile, GENRE_TAXONOMY_VERSION } from './lib/genreTaxonomy';
import { setSoundPack } from './lib/sound';
import { playMascotVoice } from './lib/mascotVoice';
const nativeApi = getRendererApi();
const isElectron = Boolean(nativeApi);
const {
  games: DEMO_GAMES,
  categories: DEMO_CATEGORIES,
  tools: DEMO_TOOLS,
  toolCategories: DEMO_TOOL_CATEGORIES,
} = isElectron ? {} : createDemoLibrary(hashPin);
export default function App({ takeStartupRead } = {}) {
  const [startupReady, setStartupReady] = React.useState(false);
  const {
    library, setLibrary, settings, setSettings,
    selectedId, setSelectedId, selectedToolId, setSelectedToolId,
    unlockedCategories, setUnlockedCategories,
    persistSettings, updateSetting, saveStatus, retrySaves, saveSettingsWithFeedback, saveLibraryWithFeedback,
  } = useRendererStore(nativeApi, { ready: startupReady });
  // A game launched by NEO-LIB stays tracked; Rest Mode pauses background work.
  const [runningGame, setRunningGame] = React.useState(null);
  // External game detection enters Rest Mode on a confident library match.
  const [externalRunningGame, setExternalRunningGame] = React.useState(null);
  const [externalRestOverride, setExternalRestOverride] = React.useState(false);
  // Rest Mode can also be a deliberate player choice. Keep manual and tray
  // reasons separate from game tracking so waking NEO-LIB never mutates a
  // play session or pretends a game is running.
  const [manualRestActive, setManualRestActive] = React.useState(false);
  const [moduleWindowCount, setModuleWindowCount] = React.useState(0);
  const [moduleManagerOpen, setModuleManagerOpen] = React.useState(false);
  React.useEffect(() => nativeApi?.onModuleWindowsChange?.(value => setModuleWindowCount(Math.max(0, Number(value?.count) || 0))), []);
  const [trayRestActive, setTrayRestActive] = React.useState(false);
  const [wakeTransitionActive, setWakeTransitionActive] = React.useState(false);
  const wakeTransitionTimer = React.useRef(null);
  const [majorMascotNotice, setMajorMascotNotice] = React.useState(null);
  const majorMascotNoticeTimer = React.useRef(null);
  const showMajorMascotNotice = React.useCallback((notice) => {
    if (!notice?.title || !notice?.body) return;
    window.clearTimeout(majorMascotNoticeTimer.current);
    setMajorMascotNotice({ ...notice, key: notice.key || `major-${Date.now()}` });
    majorMascotNoticeTimer.current = window.setTimeout(() => setMajorMascotNotice(null), 7_500);
  }, []);
  const [ratingPromptGame, setRatingPromptGame] = React.useState(null);
  const [managedToolInstallId, setManagedToolInstallId] = React.useState('');
  const automaticGameRestActive = Boolean(((runningGame || externalRunningGame) && settings.gameRestMode !== false) || (externalRunningGame && externalRestOverride));
  const currentPlayingGame = React.useMemo(() => {
    const active = runningGame || externalRunningGame;
    return active ? visibleUnlockedGames(library.games, library.categories, unlockedCategories)
      .find(game => !isLibraryTool(game) && game.id === active.id) || null : null;
  }, [runningGame,externalRunningGame,library.games,library.categories,unlockedCategories]);
  // Everything that is non-essential already observes this one flag: effects,
  // sounds, mascot activity, launcher discovery, news, deals and health
  // polling all sleep together.
  const moduleRestActive = automaticGameRestActive || manualRestActive || trayRestActive;
  const gameRestActive = moduleRestActive || moduleWindowCount > 0;
  const idlePowerSaving = useIdlePowerSaver({ nativeApi, enabled: settings.idlePowerSavingEnabled !== false,
    gameRunning: Boolean(runningGame || externalRunningGame), blocked: gameRestActive });
  // Soft idle pauses expensive visuals/work, NOT notifications, voice or input.
  const pageHidden = usePageHidden();
  const visualRestActive = gameRestActive || idlePowerSaving;
  const lounge = useNeoLounge(nativeApi, Boolean(runningGame || externalRunningGame));
  const restReason = trayRestActive
    ? 'NEO-LIB is resting in the background until you reopen it.'
    : manualRestActive
      ? 'Manual Rest Mode is active until you choose Wake up.'
      : currentPlayingGame?.name
        ? `${currentPlayingGame.name} is running · background work paused.`
        : 'A tracked game is running · background work paused.';
  const [search, setSearch] = React.useState('');
  const [showAdd, setShowAdd] = React.useState(false);
  const [toolMetadataTarget, setToolMetadataTarget] = React.useState(null);
  const [showWizard, setShowWizard] = React.useState(false);
  const [showSettings, setShowSettings] = React.useState(false);
  const [sidebarTweaksOpen, setSidebarTweaksOpen] = React.useState(false);
  const [themeStudioOpen, setThemeStudioOpen] = React.useState(false);
  const { installedCustomThemes, refreshCustomThemes } = useCustomThemes(nativeApi);
  const [mascotCenterOpen, setMascotCenterOpen] = React.useState(false);
  const [controllerCenterOpen, setControllerCenterOpen] = React.useState(false);
  const [catModal, setCatModal] = React.useState({ open: false, initial: null });
  const [categoryManagerOpen, setCategoryManagerOpen] = React.useState(false);
  const [catCtx, setCatCtx] = React.useState({ open: false, category: null, anchor: null });
  const [pinModal, setPinModal] = React.useState({ open: false, mode: 'unlock', category: null, error: '' });
  const [pinThen, setPinThen] = React.useState(null);
  const [fetching, setFetching] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const toastTimer = React.useRef(null);
  const notify = React.useCallback(msg => {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }, []);
  React.useEffect(() => () => clearTimeout(toastTimer.current), []);

  // Generic prompt modal (replaces window.prompt which Electron disables by default)
  const [promptCfg, setPromptCfg] = React.useState({ open: false });
  const askPrompt = ({ title, label, defaultValue = '', placeholder = '', multiline = false, confirmLabel = 'Save' }) =>
    new Promise((resolve) => {
      setPromptCfg({
        open: true, title, label, defaultValue, placeholder, multiline, confirmLabel,
        onSubmit: (v) => resolve(v),
        onCancel: () => resolve(null),
      });
    });
  const closePrompt = (cancelled) => {
    setPromptCfg((p) => {
      if (cancelled && p.onCancel) p.onCancel();
      return { open: false };
    });
  };

  /* --- Sidebar resize --- */
  const sidebarWidth = settings.sidebarWidth || 320;

  /* --- Sound pack: apply when settings change --- */
  React.useEffect(() => {
    setSoundPack(gameRestActive || settings.soundsEnabled === false ? 'none' : (settings.soundPack || 'synthwave'));
  }, [gameRestActive, settings.soundsEnabled, settings.soundPack]);

  const [startupAttempt, setStartupAttempt] = React.useState(0);
  const [startupError, setStartupError] = React.useState('');

  /* --- Tutorial state (first-time popup) --- */
  const [tutorialOpen, setTutorialOpen] = React.useState(false);
  const [tutorialVisualsOpen, setTutorialVisualsOpen] = React.useState(false);
  const [visualsOpen, setVisualsOpen] = React.useState(false);
  const { fungistWelcomeKey, setFirstRunFlow, firstRunPhase, improveNeolib, setImproveNeolib, welcomeBusy, welcomeError, chooseFirstRun, closeStartupNotes, closeStartupTutorial, startFirstRunTutorial, changelogOpen, setChangelogOpen } = useFirstRunFlow({ nativeApi, settings, updateSetting, startupReady, setShowWizard, showWizard, setTutorialOpen, setTutorialVisualsOpen, setVisualsOpen, setShowSettings, tutorialOpen, version: APP_VERSION });
  useUsageReporting({ ready: isElectron && startupReady, enabled: isElectron && startupReady && settings.usageReportingEnabled === true && settings.usageConsentVersion === 2,
    endpoint: import.meta.env.VITE_USAGE_ENDPOINT || '', version: APP_VERSION, setupComplete: settings.welcomeCompleted === true && firstRunPhase === 'ready', blocked: gameRestActive });
  React.useEffect(() => { if (tutorialOpen) setVisualsOpen(tutorialVisualsOpen); }, [tutorialOpen, tutorialVisualsOpen]);

  /* --- Troubleshoot state (smart refetch) --- */
  const [troubleshoot, setTroubleshoot] = React.useState({ open: false, game: null });
  const [refreshReview, setRefreshReview] = React.useState(null);

  /* --- Auto-sort state --- */
  const [autoSortOpen, setAutoSortOpen] = React.useState(false);
  const [autoSortUndo, setAutoSortUndo] = React.useState(null);

  /* --- Donate modal --- */
  const [donateOpen, setDonateOpen] = React.useState(false);

  /* --- Confetti & sparkle bursts (theme-aware) --- */
  const [confetti, setConfetti] = React.useState({ key: 0, label: '', origin: null });
  const [fungistCompletion, setFungistCompletion] = React.useState({ key: 0, label: '' });
  const [mascotActivity, setMascotActivity] = React.useState(null);
  const [fungistLaunchCelebration, setFungistLaunchCelebration] = React.useState(null);
  const fungistLaunchTimer = React.useRef(null);
  const launchOriginRef = React.useRef(null);
  const fireConfetti = React.useCallback((label = '', origin = null) => {
    setConfetti({ key: Date.now(), label, origin });
    setFungistCompletion({ key: Date.now(), label: String(label || 'Action completed') });
  }, []);

  /* --- Edit metadata modal (manual override for itch.io / indie games) --- */
  const [editMetaGame, setEditMetaGame] = React.useState(null);

  /* --- Auto-update checker (GitHub releases API) --- */
  const [updateInfo, setUpdateInfo] = React.useState(null);
  const [mascotHealth, setMascotHealth] = React.useState({ state: 'checking', health: null });
  const [mascotHealthOpenRequest, setMascotHealthOpenRequest] = React.useState(0);


  /* --- Unified multi-source metadata picker (v1.2.0). Opened from:
        • GameDetail "Re-fetch info" button
        • AcceptMetadataModal "Try again"
        • Wizard's refetch flow */
  const [fetchPickerGame, setFetchPickerGame] = React.useState(null);
  const [tidyOpen, setTidyOpen] = React.useState(false);
  const [tidyReviewMode, setTidyReviewMode] = React.useState('issues');
  const [saveManagerGame, setSaveManagerGame] = React.useState(null);
  const [launchDoctorGame, setLaunchDoctorGame] = React.useState(null);

  /* --- Accept-before-add modal (preview proposed metadata before applying) --- */
  const [acceptPreview, setAcceptPreview] = React.useState({ open: false, game: null, proposed: null, busy: false });
  const [metadataRepairQueue, setMetadataRepairQueue] = React.useState(() => ({ ...EMPTY_REFRESH_QUEUE }));

  /* --- Drag-drop overlay state --- */
  const [dragOver, setDragOver] = React.useState(false);
  const [wizardPrefillRoot, setWizardPrefillRoot] = React.useState('');
  const [wizardAutoScan, setWizardAutoScan] = React.useState(false);

  /* --- Launcher detector --- */
  const [detectedLauncher, setDetectedLauncher] = React.useState(null);
  // UI-side companion to the native launch safety lock. It makes a double
  // click harmless while the main process remains the final authority.
  const launchRequestInFlight = React.useRef(false);
  // Live ref to the latest library so the launcher detection effect can check
  // "do we already have games for this launcher?" without re-running on every
  // library mutation (which would flicker the popup).
  const libraryRef = React.useRef(library);
  React.useEffect(() => { libraryRef.current = library; }, [library]);
  // Existing Tools collections deserve the same first-class identity as a
  // newly added program. On the first Library visit, fill only missing fields
  // for a small bounded batch. Custom names, descriptions, images, categories
  // and paths always win; this never launches, installs, or uploads a tool.
  const toolMetadataBackfillRef = React.useRef(new Set());
  React.useEffect(() => {
    if (!isElectron || settings.mode !== 'library' || !nativeApi?.fetchToolMetadata) return undefined;
    const view = toolsLibraryView(library);
    const visibleToolIds = new Set(visibleUnlockedGames(view.games, view.categories, unlockedCategories).filter(isLibraryTool).map(item => item.libraryToolId));
    const candidates = (library.tools || [])
      .filter(tool => visibleToolIds.has(tool.id))
      .filter((tool) => tool?.exePath && (!tool.icon || !tool.shortDescription || !tool.about || !tool.publisher))
      .filter((tool) => !toolMetadataBackfillRef.current.has(tool.id))
      .slice(0, 8);
    if (!candidates.length) return undefined;
    let cancelled = false;
    (async () => {
      for (const tool of candidates) {
        toolMetadataBackfillRef.current.add(tool.id);
        try {
          const [localIcon, details] = await Promise.all([
            tool.icon ? Promise.resolve(tool.icon) : nativeApi.extractIcon?.(tool.exePath),
            nativeApi.fetchToolMetadata({ exePath: tool.exePath, query: tool.name }),
          ]);
          if (cancelled) return;
          setLibrary((current) => ({
            ...current,
            tools: (current.tools || []).map((item) => item.id !== tool.id ? item : {
              ...item,
              icon: item.icon || localIcon || '',
              coverUrl: item.coverUrl || localIcon || '',
              shortDescription: item.shortDescription || details?.shortDescription || '',
              about: item.about || details?.about || '',
              publisher: item.publisher || details?.publisher || '',
              developers: item.developers?.length ? item.developers : (details?.developers || []),
              version: item.version || details?.version || '',
              toolCategory: item.toolCategory || details?.category || '',
              genres: item.genres?.length ? item.genres : (details?.genres || []),
              website: item.website || details?.website || '',
              metadataSource: item.metadataSource || details?.source || 'Windows executable',
              metadataEvidence: item.metadataEvidence?.length ? item.metadataEvidence : (details?.evidence || []),
              metadataFetchedAt: item.metadataFetchedAt || details?.metadataFetchedAt || Date.now(),
              toolKind: 'software',
            }),
          }));
        } catch { /* a missing/unreadable tool remains usable and can be refreshed manually */ }
      }
    })();
    return () => { cancelled = true; };
  }, [library.tools, library.categories, library.toolCategories, settings.mode, unlockedCategories]);
  React.useEffect(() => {
    if (!isElectron || !nativeApi?.detectLaunchers) return undefined;
    if (settings.launcherDetectEnabled === false || visualRestActive || firstRunPhase !== 'ready') return undefined;
    let cancelled = false;
    const dismissed = settings.launcherDetectDismissed || {};
    const askLater = settings.launcherAskLater || {};
    const tick = async () => {
      try {
        if (document.visibilityState === 'hidden') return;
        const status = await nativeApi.detectLaunchers();
        if (cancelled) return;
        // Detection only offers the confirmation-first Wizard. It never scans,
        // imports or refreshes metadata merely because a launcher is running.
        const key = pickDetectedLauncher(status, {
          dismissed,
          askLater,
          games: libraryRef.current?.games || [],
        });
        if (key) setDetectedLauncher(key);
      } catch { /* offline or non-Windows — ignore */ }
    };
    tick();
    const t = setInterval(tick, 5 * 60 * 1000); // every 5 minutes
    return () => { cancelled = true; clearInterval(t); };
  }, [visualRestActive, firstRunPhase, settings.launcherDetectEnabled, settings.launcherDetectDismissed, settings.launcherAskLater]);

  const importDetectedLauncher = () => {
    const key = detectedLauncher;
    setDetectedLauncher(null);
    if (!key) return;
    // Detection opens the same confirmation-first Wizard route as every other
    // launcher. It never begins a bulk import on its own.
    updateSetting({
      launcherDetectDismissed: { ...(settings.launcherDetectDismissed || {}), [key]: true },
    });
    setShowWizard(true);
    notify(`${LAUNCHER_LABELS[key] || key} detected — choose it in the Wizard to review the import first.`);
  };

  /* --- Confirm dialog state --- */
  const [confirmCfg, setConfirmCfg] = React.useState({ open: false });
  const askConfirm = ({ title, message, confirmLabel = 'Yes', cancelLabel = 'No', destructive = false, typedConfirm = undefined }) =>
    new Promise((resolve) => {
      setConfirmCfg({
        open: true, title, message, confirmLabel, cancelLabel, destructive, typedConfirm,
        onConfirm: () => resolve(true),
        onCancel: () => resolve(false),
      });
    });

  React.useEffect(() => {
    let cancelled = false, warmup;
    (async () => {
      if (isElectron) {
        const [lib, s] = await (takeStartupRead ? takeStartupRead() : readStartupDocuments(nativeApi));
        if (cancelled) return;
        preloadSidebarArtwork(s?.theme);
        // Failed native reads must never trigger a first-run migration or save.
        if (!lib || !s || Array.isArray(lib) || Array.isArray(s) || typeof lib !== 'object' || typeof s !== 'object') throw new Error('Saved data unavailable');
        const resetRatings = Number(s.ratingSystemVersion || 0) < 2;
        const loadedLibrary = hydrateLibrary(lib, {
          now: Date.now(), resetRatings, normalizeGenres: normalizeGenreProfile,
          taxonomyVersion: GENRE_TAXONOMY_VERSION,
        });
        const addGraphicsSuggestions = Number(s.graphicsSuggestionsVersion || 0) < 1;
        const initialLibrary = addGraphicsSuggestions ? withRecommendedGraphicsTools(loadedLibrary) : loadedLibrary;
        const cleanSettings = hydrateSettings(s, { resetRatings });
        if (addGraphicsSuggestions) cleanSettings.graphicsSuggestionsVersion = 1;
        const restoredNavigation = hydrateNavigation(cleanSettings, initialLibrary);
        // Finish one-time writes before a GPU callback or game checkpoint can race them.
        if (resetRatings || addGraphicsSuggestions) {
          await Promise.all([saveLibraryWithFeedback(initialLibrary), saveSettingsWithFeedback(cleanSettings)]);
          if (cancelled) return;
        }
        setLibrary(initialLibrary);
        setFirstRunFlow(firstRunState(cleanSettings, loadedLibrary, APP_VERSION));
        setSettings(cleanSettings);
        setSelectedId(restoredNavigation.selectedGameId);
        setSelectedToolId(restoredNavigation.selectedToolId);
        setStartupReady(true);

        if (!s.gpuSetupVersion) {
          nativeApi.detectGpuSetup?.().then((setup) => {
            if (cancelled || !setup?.ok) return;
            setLibrary(current => withGpuSetupTools(current, setup));
            const gpuSettings = {
              gpuSetupVersion: 1,
              detectedGpu: {
                name: setup.primary?.name || 'Unknown GPU', vendor: setup.primary?.vendor || 'generic',
                driverVersion: setup.primary?.driverVersion || '', detectedAt: Date.now(),
              },
            };
            setSettings((current) => ({ ...current, ...gpuSettings }));
          }).catch(() => {});
        }

        // Warm read-only evidence after the intro, once per successful boot.
        warmup = window.setTimeout(() => {
          nativeApi.scanGameUpdates?.({ games: loadedLibrary.games.map(({ id, name, appid, launcher, source, steamOwned, installedVersion, updateWatchUrl, website, exePath }) => ({ id, name, appid, launcher, source, steamOwned, installedVersion, updateWatchUrl, website, exePath })) }).then(result => { if (!cancelled) recordUpdateLedger(result); }).catch(() => {});
        }, 35_000);

      } else {
        setLibrary({
          games: DEMO_GAMES,
          categories: DEMO_CATEGORIES,
          gameOrderByCategory: {
            'cat-fav': ['demo-1', 'demo-2'],
            'cat-rpg': ['demo-2', 'demo-3'],
          },
          tools: DEMO_TOOLS,
          toolCategories: DEMO_TOOL_CATEGORIES,
          toolOrderByCategory: { 'tcat-hw': ['tool-1', 'tool-2'] },
        });
        setSelectedId(null);
        setSelectedToolId(DEMO_TOOLS[0].id);
        let firstRunSettings = {};
        try { firstRunSettings = JSON.parse(localStorage.getItem('neolib:first-run') || '{}'); } catch { /* Demo fallback. */ }
        setSettings(current => ({ ...current, ...firstRunSettings }));
        setFirstRunFlow(firstRunState(firstRunSettings, {}, APP_VERSION));
        setStartupReady(true);
      }
    })().catch(error => {
      if (cancelled) return;
      console.error('NEO-LIB startup hydration failed', error);
      setStartupError('Could not load your Library and settings. Check that the drive is available, then try again.');
    });
    return () => { cancelled = true; clearTimeout(warmup); };
  }, [startupAttempt, takeStartupRead]);

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme?.startsWith('custom:') ? 'custom' : settings.theme || 'synthwave');
    applyStockThemePalette(document.documentElement, settings.theme || 'synthwave');
  }, [settings.theme, installedCustomThemes]);
  React.useEffect(() => {
    const cursor = normalizeCursorTheme(settings.cursorTheme);
    document.documentElement.setAttribute('data-neolib-cursor', cursor);
  }, [settings.cursorTheme]);
  React.useEffect(() => {
    const cadence = ['full', 'balanced', 'calm'].includes(settings.motionCadence)
      ? settings.motionCadence
      : 'full';
    document.documentElement.setAttribute('data-motion-cadence', cadence);
  }, [settings.motionCadence]);

  /* ----- Auto-update checker (GitHub releases API) ----- */
  useAppUpdateChecks(APP_VERSION, setUpdateInfo);
  const openReleasesPage = () => {
    const url = updateInfo?.releaseUrl || 'https://github.com/fufugis/Neo-Lib-Launcher/releases/latest';
    if (nativeApi?.openExternal) nativeApi.openExternal(url);
    else window.open(url, '_blank');
  };

  // Subscribe before the first watch request. A renderer reload also receives
  // the last confirmed running game without starting another native session.
  React.useEffect(() => {
    if (!isElectron || !startupReady || !nativeApi?.onExternalGameState) return;
    return nativeApi.onExternalGameState(({ active, gameId, name }) => {
      if (active) {
        const game = { id: gameId, name: name || 'External game', source: 'external' };
        setExternalRunningGame(game);
        setExternalRestOverride(false);
        if (settings.gameRestMode === false) return;
        showMajorMascotNotice({
          key: 'external-rest-' + game.id + '-' + Date.now(), kind: 'external-rest',
          title: 'Game detected',
          body: 'NEO-LIB is resting while you play. Automatic tracking stays on for games that use it. Background effects resume when you finish.',
        });
      } else {
        setExternalRunningGame(null);
        setExternalRestOverride(false);
        setRunningGame(current => current?.source === 'external' ? null : current);
      }
    });
  }, [startupReady, showMajorMascotNotice, settings.gameRestMode]);

  React.useEffect(() => {
    if (!isElectron || !startupReady || !nativeApi?.watchExternalGames) return;
    const safeNames = new Set(visibleUnlockedGames(library.games, library.categories, unlockedCategories).map(game => game.id));
    const games = gameWatchRows(statisticsGames(library.games || [], false, settings.retroProfiles || []).filter(game => !isRomGame(game)))
      .map(game => safeNames.has(game.id) ? game : { ...game, name: 'Private game' });
    return registerGameWatch(nativeApi, games, notify);
  }, [startupReady, library.games, library.categories, unlockedCategories, settings.retroProfiles, notify]);

  const toggleManualRest = React.useCallback(() => {
    setManualRestActive((active) => {
      const next = !active;
      notify(next
        ? 'NEO-LIB is resting — effects and background checks are paused to free resources.'
        : 'NEO-LIB is awake — normal background activity has resumed.');
      return next;
    });
  }, []);

  React.useEffect(() => () => window.clearTimeout(majorMascotNoticeTimer.current), []);

  // Close-to-tray is intentionally low-usage. The native shell reports the
  // actual hidden/shown transition so this remains correct for the X button,
  // the tray icon and Windows restore—not just for a browser visibility hint.
  React.useEffect(() => {
    if (!nativeApi?.onWindowVisibility) return undefined;
    return nativeApi.onWindowVisibility(({ visible }) => {
      if (!visible) {
        window.clearTimeout(wakeTransitionTimer.current);
        setWakeTransitionActive(false);
        setTrayRestActive(true);
        return;
      }
      // Manual rest remains deliberate. Tray rest gets a visible wake sequence
      // so background work only resumes after the app is fully back on screen.
      if (manualRestActive) {
        setTrayRestActive(false);
        return;
      }
      setWakeTransitionActive(true);
      window.clearTimeout(wakeTransitionTimer.current);
      wakeTransitionTimer.current = window.setTimeout(() => {
        setTrayRestActive(false);
        setWakeTransitionActive(false);
        notify('NEO-LIB is awake again.');
      }, 1500);
    });
  }, [manualRestActive]);
  React.useEffect(() => () => window.clearTimeout(wakeTransitionTimer.current), []);

  /* --- Mode-aware slice keys (library vs tools) --- */
  const isTools = settings.mode === 'tools';
  const libraryView = React.useMemo(() => toolsLibraryView(library), [library]);
  const setWorkspaceLibrary = React.useCallback(change => setLibrary(previous => applyToolsLibraryView(previous, change)), [setLibrary]);
  const workspace = selectWorkspace(libraryView, 'library');
  const sliceK = workspace.keys;
  const currentItems = workspace.items;
  const currentCats = workspace.categories;
  const currentOrder = workspace.order;
  const currentSelectedId = selectedId;
  const setCurrentSelectedId = id => { setSelectedId(id); const tool = currentItems.find(item => item.id === id && isLibraryTool(item)); if(tool)setSelectedToolId(tool.libraryToolId); };

  const setMode = (m) => updateSetting({ mode: m === 'tools' ? 'library' : m });

  // The onboarding tour changes the actual visible workspace as it explains
  // it. It never mutates a game, category, or tool; it only selects a safe
  // existing item where one is available so the Preview can be demonstrated.
  const navigateTutorial = React.useCallback((view) => {
    setShowSettings(view === 'settings');
    // The Visuals popover is controlled directly during the tutorial. Clicking
    // its toggle from a timer was a race: it could repeatedly open/close and
    // flicker after the Visuals step. This flag makes the transition one-way.
    setTutorialVisualsOpen(view === 'visuals');
    if (view === 'preview') {
      const firstGame = visibleUnlockedGames(library.games || [], library.categories || [], unlockedCategories)[0];
      updateSetting({ mode: 'library', libraryViewMode: 'preview' });
      setSelectedId(firstGame?.id || null);
      return;
    }
    if (view === 'tools') {
      const firstTool = (library.tools || [])[0];
      updateSetting({ mode: 'library', libraryViewMode: 'preview', launcherFilter: 'all', showLibraryCategories: true });
      setSelectedId(toolsLibraryView(library).games.find(item => item.libraryToolId === firstTool?.id)?.id || null);
      return;
    }
    if (view === 'visuals') {
      updateSetting({ mode: 'library' });
      setSelectedId(null);
      return;
    }
    if (view === 'library') {
      updateSetting({ mode: 'library' });
      setSelectedId(null);
      return;
    }
    if (view === 'wall') { updateSetting({ mode: 'library', libraryViewMode: 'wall' }); setSelectedId(null); return; }
    updateSetting({ mode: 'home' });
    setSelectedId(null);
  }, [library.games, library.categories, library.tools, unlockedCategories, updateSetting]);

  const { unseenNewsCount, newsAlert, setNewsAlert } = useGameNews({
    games: library.games, settings, nativeApi, resting: gameRestActive, updateSetting,
  });
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  const [feedbackInitialMode, setFeedbackInitialMode] = React.useState('feedback');
  const openFeedback = React.useCallback((m = 'feedback') => {
    setFeedbackInitialMode(m);
    setFeedbackOpen(true);
  }, []);

  // v1.6.0 — Playtime Import preview modal state.
  // Populated when the user opens the Stats panel OR clicks "Refresh hours"
  // from the Visuals menu / right-click. Empty payload = closed.
  const [importPreview, setImportPreview] = React.useState({ open: false, data: {}, ownedAppids: [], currentAccount: null });
  const openPlaytimeImport = React.useCallback(async ({ force = false } = {}) => {
    if (!isElectron || !nativeApi?.importSteamPlaytime) {
      notify('Steam import only available in the desktop build.');
      return;
    }
    try {
      const res = await nativeApi.importSteamPlaytime({ force });
      if (!res?.ok) { notify(res?.error || 'Steam import failed.'); return; }
      setImportPreview({
        open: true,
        data: res.data || {},
        ownedAppids: res.ownedAppids || [],
        currentAccount: res.currentAccount || null,
        debug: res.debug || null,
      });
    } catch (e) {
      notify('Steam import error: ' + (e?.message || 'unknown'));
    }
  }, []);
  const applyImportPatches = React.useCallback((patches) => {
    if (!Array.isArray(patches) || patches.length === 0) {
      setImportPreview((p) => ({ ...p, open: false }));
      return;
    }
    setLibrary((curr) => ({ ...curr, games: applyPlaytimeImport(curr.games, patches, Date.now()) }));
    setImportPreview((p) => ({ ...p, open: false }));
    notify(`Applied ${patches.filter((p) => p.playtime !== undefined).length} playtime change(s).`);
  }, []);

  /* --- Helpers --- */
  // Fungist receives the existing Game Ready sample rather than creating a
  // second system monitor. Ignore equivalent state snapshots to keep the
  // app quiet between the footer's deliberately slow 15-second checks.
  const onMascotHealthChange = React.useCallback((next) => {
    setMascotHealth((previous) => (
      previous.state === next?.state
      && previous.health?.cpuPercent === next?.health?.cpuPercent
      && previous.health?.ramPercent === next?.health?.ramPercent
        ? previous : (next || { state: 'checking', health: null })
    ));
  }, []);
  const openMascotHealth = React.useCallback(() => setMascotHealthOpenRequest((value) => value + 1), []);
  const scanForExternalRunningGame = React.useCallback(async () => {
    if (!isElectron || !nativeApi?.scanExternalGamesNow) {
      return { ok: false, message: 'Running-game checks are available in the installed Windows app.' };
    }
    const result = await nativeApi.scanExternalGamesNow().catch(() => null);
    if (result?.noTargets) return { ok:false, message:'No local game paths to check. Locate your game in Library first.' };
    if (result?.unavailable) return { ok: false, message: 'Windows could not provide game paths. NEO-LIB will retry automatically.' };
    if (!result?.ok) return { ok: false, message: result?.busy ? 'The game scan is already running. Try again in a moment.' : 'I could not check running games right now.' };
    if (!result.active) return { ok: true, active: false, message: 'I could not match a running game to a NEO-LIB library entry.' };
    const game = { id: result.gameId, name: result.name || 'A library game', source: 'external' };
    setExternalRunningGame(game);
    return { ok: true, active: true, game };
  }, []);
  const enableExternalRestMode = React.useCallback((game) => {
    const active = game || externalRunningGame;
    if (!active?.id) return { ok: false, message: 'I need to identify the running game first.' };
    // Retained as a safe idempotent fallback for any older/manual caller. The
    // normal watcher now enters this state automatically after a confident match.
    setExternalRestOverride(true);
    setRunningGame(current => current?.source === 'neolib' ? current : { ...active, source: 'external' });
    notify(`${active.name} is running from another launcher. NEO-LIB is now resting.`);
    return { ok: true, active: true, game: active };
  }, [externalRunningGame,notify]);
  const askFungist = React.useCallback(async (message, history = [], visibleLibraryGames = []) => {
    if (!nativeApi?.askFungist) return { ok: false, error: 'Fungist chat is available in the NEO-LIB desktop app.' };
    return nativeApi.askFungist({ mascotId: settings.mascotId || 'fungist', apiKey: settings.geminiKey || '', message, history, libraryContext: mascotLibraryContext(visibleLibraryGames), model: settings.aiModel || 'gemini-2.5-flash' });
  }, [settings.aiModel, settings.geminiKey, settings.mascotId]);
  const recordFungistNotice = React.useCallback((entry) => {
    if (!entry?.key) return;
    updateSetting({ fungistInbox: appendMascotNotice(settings.fungistInbox, entry, Date.now()) });
  }, [settings.fungistInbox]);
  const clearFungistInbox = React.useCallback(() => updateSetting({ fungistInbox: [] }), []);
  // Persist a compact, read-only update checklist. It records evidence from
  // the scan rather than guessing, so callers can actively filter known-current
  // games instead of treating an empty alert list as an unknown result.
  const recordUpdateLedger = React.useCallback((result) => {
    setSettings((prev) => {
      const next = mergeUpdateStatusLedger(prev, result);
      if (next === prev) return prev;
      return next;
    });
  }, []);
  const withGenreProfile = (data) => {
    data = safeGameRecord(data);
    if (data?.genreProfile || !(data?.genreTags?.length || data?.genres?.length)) return data;
    const source = data.source || data.launcher || 'web';
    return {
      ...data,
      genreProfile: normalizeGenreProfile({ rawTags: data.genreTags?.length ? data.genreTags : data.genres, source }),
    };
  };
  const checkForAppUpdateNow = async () => {
    const info = await checkForUpdates(APP_VERSION, { force: true });
    if (!info.error) setUpdateInfo(info);
    if (info?.error) notify('Could not reach GitHub to check for an update. Try again shortly.');
    else if (info?.available) window.dispatchEvent(new Event('neolib:show-app-update'));
    else notify('NEO-LIB is up to date.');
  };

  const saveStorageMeasurements = React.useCallback(scan => {
    setLibrary(previous => applyStorageMeasurements(previous, scan));
  }, [setLibrary]);

  /* --- Items (Games / Tools) --- */
  const addGame = (data) => {
    const g = { id: uid(), categoryIds: [], addedAt: Date.now(), librarySeenAt: null, ...withGenreProfile(data) };
    setLibrary((prev) => ({ ...prev, [sliceK.items]: [g, ...(prev[sliceK.items] || [])] }));
    setCurrentSelectedId(g.id);
    setShowAdd(false);
    notify(`Added ${g.name}`);
    fireConfetti('Added · ' + g.name);
  };
  // Always adds to library.games regardless of current tab — used by wizard + launcher imports.
  // Auto-creates a launcher category if the game came from a launcher import.
  const addToGames = (data) => {
    // FALLBACK: when the local .exe icon couldn't be extracted (common for sub-folder
    // launchers like Cyberpunk's REDLauncher), use the fetched online artwork instead.
    const onlineFallback = data.portraitImage || data.capsuleImage || data.headerImage || data.coverUrl || data.background || null;
    const icon = data.icon || onlineFallback;
    const g = { id: uid(), categoryIds: [], addedAt: Date.now(), librarySeenAt: null, ...withGenreProfile(data), icon };
    g.categoryIds = assignLauncherCategory(g.categoryIds, data.launcher);
    setLibrary((prev) => {
      const cats = ensureLauncherCategory(prev.categories || [], data.launcher);
      return { ...prev, categories: cats, games: [g, ...prev.games] };
    });
    notify(`Added ${g.name}`);
    fireConfetti('Added · ' + g.name);
    return g;
  };
  const updateGame = (id, patch) => {
    const timelinePatch = Object.prototype.hasOwnProperty.call(patch || {}, 'rating')
      ? { ...patch, ratedAt: Date.now() }
      : patch;
    setWorkspaceLibrary((prev) => ({
      ...prev,
      [sliceK.items]: (prev[sliceK.items] || []).map((g) => {
        if (g.id !== id) return g;
        if (patch?.installSizeScan && (patch.installSizeScan.exePath !== g.exePath || Number(g.installSizeMeasuredAt || 0) > Number(patch.installSizeMeasuredAt))) return g;
        // Whenever direct source genre evidence changes, refresh the separate
        // canonical profile as well. The raw provider genres remain intact;
        // this profile is the safe input for filters and future Auto-sort.
        const next = { ...g, ...timelinePatch };
        if (Object.prototype.hasOwnProperty.call(timelinePatch || {}, 'genres') || Object.prototype.hasOwnProperty.call(timelinePatch || {}, 'genreTags')) {
          next.genreProfile = normalizeGenreProfile({
            rawTags: next.genreTags?.length ? next.genreTags : (next.genres || []),
            source: timelinePatch.source || next.source || 'web',
            existing: g.genreProfile,
          });
        }
        return next;
      }),
    }));
  };
  useExternalFileDrop({ enabled: isElectron && firstRunPhase === 'ready', nativeApi, addToGames, setDragOver, setWizardPrefillRoot, setWizardAutoScan, setShowWizard, notify });
  const updateBulkFavorite = (ids, favorite) => { const picked = Array.isArray(ids) ? ids : []; if (!picked.length) return; updateSetting({ pinnedGameIds: collectionFavoriteIds(settings.pinnedGameIds || [], picked, favorite) }); notify(`${favorite ? 'Favorited' : 'Unfavorited'} ${picked.length} game${picked.length === 1 ? '' : 's'}.`); };
  const updateBulkJourneyStatus = (ids, journeyStatus) => { const picked = Array.isArray(ids) ? ids : []; if (!picked.length || !journeyStatus) return; setWorkspaceLibrary((previous) => ({ ...previous, [sliceK.items]: collectionJourneyStatus(previous[sliceK.items] || [], picked, journeyStatus) })); notify(`Updated Journey Status for ${picked.length} game${picked.length === 1 ? '' : 's'}.`); };
  const addBulkCategory = (ids, categoryId) => { const picked = Array.isArray(ids) ? ids : []; const category = (library.categories || []).find((item) => item.id === categoryId && !item.private); if (!picked.length || !category) return; setWorkspaceLibrary((previous) => ({ ...previous, [sliceK.items]: collectionCategoryAssignment(previous[sliceK.items] || [], picked, categoryId) })); notify(`Added ${picked.length} game${picked.length === 1 ? '' : 's'} to ${category.name}.`); };
  const collectionReview = createCollectionReviewWorkflow({ games: currentItems.filter(item => !isLibraryTool(item)), categories: library.categories || [], unlockedCategoryIds: unlockedCategories, setConfirmCfg, setRefreshReview, setLibrary: setWorkspaceLibrary, sliceKey: sliceK.items, notify });
  const importRetroGames = (entries) => {
    const requested = Array.isArray(entries) ? entries : [];
    if (!requested.length) return 0;
    const result = mergeRetroImport(libraryRef.current, requested, uid);
    if (!result.imported.length) { notify('These ROMs are already in your library.'); return 0; }
    libraryRef.current = result.library;
    setLibrary(result.library);
    setShowWizard(false);
    setWizardPrefillRoot('');
    setWizardAutoScan(false);
    const unreviewed = result.imported.filter(game => !game.retroMetadataReviewed);
    if (unreviewed.length) setRefreshReview({ games: unreviewed, index: 0, field: 'all-locked' });
    notify(`Imported ${result.imported.length} retro game${result.imported.length === 1 ? '' : 's'}.${unreviewed.length ? ' Review suggested metadata one game at a time; Skip or Stop leaves your ROMs intact.' : ' Your reviewed metadata was kept.'}`);
    return result.imported.length;
  };
  const addTool = (data) => {
    const tool = {
      id: uid(),
      categoryIds: [],
      addedAt: Date.now(),
      availability: data?.exePath ? 'installed' : 'missing',
      toolKind: 'software',
      ...data,
    };
    setLibrary((prev) => ({ ...prev, tools: [tool, ...(prev.tools || [])] }));
    setSelectedToolId(tool.id);
    setSelectedId(toolsLibraryView({...library, tools:[tool,...(library.tools||[])]}).games.find(item=>item.libraryToolId===tool.id)?.id || null);
    updateSetting({ mode:'library',libraryViewMode:'preview',launcherFilter:'all' });
    setShowAdd(false);
    setToolMetadataTarget(null);
    notify(`Added tool · ${tool.name}`);
  };
  // NEW means the player has not deliberately opened this title from the
  // Library yet. It is intentionally separate from automatic selections made
  // by imports, repair flows, Home, or startup defaults.
  const markGameSeenInLibrary = React.useCallback((id) => {
    if (!id) return;
    setLibrary((prev) => {
      const target = (prev.games || []).find((game) => game.id === id);
      if (!target || target.librarySeenAt != null) return prev;
      return { ...prev, games: prev.games.map((game) => game.id === id ? { ...game, librarySeenAt: Date.now() } : game) };
    });
  }, []);
  const updateTool = (id, patch) => {
    setLibrary((prev) => ({ ...prev, tools: (prev.tools || []).map((tool) => tool.id === id ? { ...tool, ...patch } : tool) }));
  };
  const locateManagedTool = async (tool) => {
    if (!isElectron || (!tool?.managedTool && !tool?.recommendedTool)) return;
    if (tool.referenceOnly) {
      const installFolderPath = await nativeApi.pickDirectory();
      if (!installFolderPath) return;
      updateTool(tool.id, { installFolderPath, availability: 'installed' }); notify(`${tool.name} files located. Game setup is still manual.`);
      return;
    }
    const exePath = await nativeApi.pickExe();
    if (!exePath) return;
    const exeName = String(exePath).split(/[\\/]/).pop() || '';
    const expectedName = tool.name === 'DLSS Swapper' ? /dlss[\s_-]*swapper/i : /reshade/i;
    const result = tool.recommendedTool ? { ok: /\.exe$/i.test(exeName) && expectedName.test(exeName), exePath, error: `Choose the ${tool.name} executable (.exe), not another program.` } : await nativeApi.verifyManagedTool({ toolId: tool.managedTool, exePath });
    if (!result?.ok) { notify(result?.error || 'That executable could not be used.'); return; }
    updateTool(tool.id, { exePath: result.exePath, availability: 'installed', managedInstalledAt: Date.now(), managedInstallMode: 'located' });
    notify(`${tool.name} located and ready.`);
  };
  const installManagedTool = async (tool) => {
    if (!isElectron || !tool?.managedTool || managedToolInstallId) return;
    setManagedToolInstallId(tool.id);
    try {
      const result = await nativeApi.installManagedTool(tool.managedTool);
      if (!result?.ok) { notify(result?.error || `${tool.name} could not be downloaded.`); return; }
      if (result.exePath) {
        updateTool(tool.id, { exePath: result.exePath, availability: 'installed', managedInstalledAt: Date.now(), managedInstallMode: result.mode || 'official' });
        notify(`${tool.name} is ready in Tools.`);
      } else {
        updateTool(tool.id, { availability: 'missing', officialInstallerOpenedAt: Date.now() });
        notify(result.error || `${tool.name} installer finished. Use Locate if it chose a custom folder.`);
      }
    } catch (error) { notify(`${tool.name} install failed: ${error?.message || 'unknown error'}`); }
    finally { setManagedToolInstallId(''); }
  };
  const recordLaunchProblem = (gameId, reason) => {
    const current = (libraryRef.current?.games || []).find((game) => game.id === gameId);
    if (!current) return;
    const cutoff = Date.now() - 10 * 60 * 1000;
    const launchProblems = [...(current.launchProblems || []), { at: Date.now(), reason }].filter((entry) => Number(entry.at || 0) >= cutoff).slice(-4);
    const patch = { launchProblems, launchDoctorSuggested: launchProblems.length >= 2 };
    updateGame(gameId, patch);
    if (launchProblems.length >= 2) {
      setLaunchDoctorGame({ ...current, ...patch });
      notify(`Launch Doctor · ${current.name} closed immediately more than once.`);
    }
  };
  const publicGames = React.useMemo(() => visibleUnlockedGames(library.games || [], library.categories || [], []), [library.games, library.categories]);
  const launchSequence = useLaunchSequence(settings, publicGames,
    manualRestActive || trayRestActive || moduleWindowCount > 0 || lounge.active || firstRunPhase !== 'ready');
  React.useEffect(() => () => window.clearTimeout(fungistLaunchTimer.current), []);
  const { rememberStart, finishSession, recap } = useSessionRecaps({
    enabled: settings.fungistEnabled !== false, publicGames, preferences: settings.fungistNotifications, setLibrary,
  });
  useGameSessionEvents({ enabled: isElectron, nativeApi, libraryRef, rememberStart, finishSession, setLibrary, setRunningGame, setRatingPromptGame, recordLaunchProblem });
  const removeGame = (id) => {
    setWorkspaceLibrary((prev) => {
      const order = { ...(prev[sliceK.order] || {}) };
      for (const k of Object.keys(order)) order[k] = order[k].filter((x) => x !== id);
      return {
        ...prev,
        [sliceK.items]: (prev[sliceK.items] || []).filter((g) => g.id !== id),
        [sliceK.order]: order,
      };
    });
    // Clean up the pinned-games list if this game was pinned
    if ((settings.pinnedGameIds || []).includes(id)) {
      updateSetting({
        pinnedGameIds: (settings.pinnedGameIds || []).filter((x) => x !== id),
      });
    }
    if (currentSelectedId === id) setCurrentSelectedId(null);
    notify(currentItems.some(item => item.id === id && isLibraryTool(item)) ? 'Tool removed' : 'Game removed');
  };
  const launchGame = async (g, launchToken = '', forceTool = false) => {
    const toolEntry = forceTool || isLibraryTool(g);
    g = canonicalTool(g);
    const { game, error, toolLaunch, trackPlaytime } = gameLaunchContext(g, settings.retroProfiles, [], toolEntry);
    if (error) { notify(error); return false; }
    g = game;
    if (launchRequestInFlight.current) {
      notify('A launch request is already being handled.');
      return false;
    }
    launchRequestInFlight.current = true;
    try {
      if (!isElectron) { notify(`Would launch: ${g.exePath}`); return false; }
      const res = await nativeApi.launchGame({
        exePath: g.exePath, launchArgs: g.launchArgs || '', workingDirectory: g.workingDirectory || '', gameId: g.id, name: g.name, launchToken,
        trackPlaytime,
        launcher: g.launcher || '', source: g.source || '', appid: String(g.steamAppId || g.appid || ''), steamOwned: g.steamOwned, launchRouteId: g.launchRouteId || '',
        libraryRootPath: externalRootForGame(g, settings.externalLibraryRoots)?.location || '',
      });
      if (!res.ok) {
        if (!toolLaunch) recordLaunchProblem(g.id, res.error || 'could not start');
        notify('Launch failed: ' + (res.error || ''));
        return false;
      }
      else {
        const cinematic = !toolLaunch && launchSequence.start(g, res.target === 'steam' ? 'Opening through Steam'
          : res.target === 'launcher' || g.launchTargetType === 'uri' ? 'Opening launcher' : 'Launching');
        if (res.target === 'launcher' && !toolLaunch) {
          notify('Launcher opened. Waiting for ' + g.name + ' to start…');
          return true;
        }
        if (toolLaunch || g.launchTargetType === 'uri' || res.target === 'steam') {
          if (toolLaunch) updateSetting({ lastToolId: g.id });
          if (res.target === 'steam' && !toolLaunch) {
            // Opening a Steam URI is only a request. Wait for confirmed play.
            notify(`Opening ${g.name} through Steam…`);
          } else notify(`${g.name} opened.`);
          return true;
        }
        if (settings.fungistEnabled !== false && settings.soundsEnabled !== false && (settings.soundPack || 'synthwave') !== 'none' && settings.fungistVoiceEnabled !== false && settings.fungistNotifications?.gameLaunch !== false) {
          playMascotVoice('play-time', { mascotId: settings.mascotId || 'fungist', volume: settings.fungistVoiceVolume ?? 72, cooldownMs: 12_000 });
        }
        const launchOrigin = launchOriginRef.current;
        if (trackPlaytime) rememberStart(g, 'native-' + g.id, Date.now());
        updateGame(g.id, {
          lastPlayedAt: Date.now(),
          journeyStatus: journeyStatusAfterFirstLaunch(g.journeyStatus, g.playtime),
        });
        window.clearTimeout(fungistLaunchTimer.current);
        if (!cinematic && settings.fungistNotifications?.gameLaunch !== false) {
          setFungistLaunchCelebration({ key: Date.now(), origin: launchOrigin, gameName: g.name });
          fungistLaunchTimer.current = window.setTimeout(() => setFungistLaunchCelebration(null), 1_750);
        } else setFungistLaunchCelebration(null);
        setRunningGame({ id: g.id, name: g.name, source: 'neolib' });
        if (!cinematic) notify(`Launching ${g.name}…`);
        // A new play session is also a useful time to refresh version evidence.
        // It runs out of view, is bounded in the main process, and only reads
        // local game files/public update pages.
        window.setTimeout(() => {
          nativeApi.scanGameUpdates?.({ games: library.games.map(({ id, name, appid, launcher, source, steamOwned, installedVersion, updateWatchUrl, website, exePath }) => ({ id, name, appid, launcher, source, steamOwned, installedVersion, updateWatchUrl, website, exePath })) }).then(recordUpdateLedger).catch(() => {});
        }, 1250);
        return true;
      }
    } finally {
      launchOriginRef.current = null;
      window.setTimeout(() => { launchRequestInFlight.current = false; }, 750);
    }
  };
  /* --- Metadata --- */
  // Ref keeps metadata callbacks current for review and repair workflows
  // without retriggering their owners on every render.
  const metadataRequests = React.useRef(new Map());
  const {
    refetchGame,
    applyAcceptedMetadata,
    beginMetadataRepairQueue,
    advanceMetadataRepairQueue,
    stopMetadataRepairQueue,
    requestMetadataRefresh,
  } = createMetadataWorkflow({
    requestState: metadataRequests,
    isElectron,
    notify,
    setRefreshReview,
    setFetching,
    nativeApi,
    settings,
    setAcceptPreview,
    setTroubleshoot,
    updateGame,
    libraryRef,
    setMetadataRepairQueue,
    setTidyOpen,
    setTidyReviewMode,
    setSelectedId,
    setMode,
    setFetchPickerGame,
    metadataRepairQueue,
    currentItems,
    setConfirmCfg,
    guessNameFromPath,
  });



  /* --- Categories --- */
  const {
    createCategory,
    updateCategory,
    requestDeleteCategory,
    clearRegularCategories,
    reorderCategory,
    moveGameToCategory,
    reorderGameInCategory,
    toggleGameInCategory,
    requestUnlock,
    handleCategoryAction,
    panicLockPrivateLibrary,
  } = createCategoryPrivacyWorkflow({
    setLibrary: setWorkspaceLibrary,
    sliceK,
    setCatModal,
    notify,
    settings,
    unlockedCategories,
    setPinThen,
    setPinModal,
    askPrompt,
    library: libraryView,
    askConfirm,
    updateGame,
    catCtx,
    setCatCtx,
    setUnlockedCategories,
    setSelectedToolId,
    setSelectedId,
    updateSetting,
    uid,
    hashPin,
    onMascotActivity: setMascotActivity,
  });

  const libraryResetPending=React.useRef(false);
  const { exportLibraryBackup, importLibraryBackup, confirmCategoryRemoval, removeCategoriesById, resetLibraryGames, removeMissingGames, relocateMissingGame } = createLibraryManagementWorkflow({
    library,
    setLibrary,
    setUnlockedCategories,
    setSelectedId,
    setSelectedToolId,
    nativeApi,
    getLibrary: () => libraryRef.current,
    saveLibrary: nativeApi?.saveLibrary ? value => nativeApi.saveLibrary(value) : async () => true,
    resetPending: libraryResetPending,
    askConfirm,
    notify,
  });


  /* --- Auto-sort: create missing reviewed categories, assign, and support one exact undo --- */
  const { applyAutoSort: handleAutoSortApply, undoAutoSort } = createAutoSortWorkflow({
    currentCats,
    currentItems,
    setLibrary: setWorkspaceLibrary,
    sliceK,
    setAutoSortUndo,
    notify,
    fireConfetti,
    autoSortUndo,
    uid,
  });

  const refetchMissingGenres = async (g) => {
    if (!isElectron) return;
    const identity = metadataIdentity(g);
    const exactOnly = Boolean(identity.lockedAppid || identity.launcher === 'battlenet');
    const result = await nativeApi.fetchMetadata({
      query: g.name,
      skipSources: [],
      geminiKey: settings.geminiKey || '',
      aiModel: settings.aiModel || 'gemini-2.5-flash',
      ...identity, exactOnly,
      force: true,
    }).catch(() => null);
    if (result?.genres?.length && usableMetadata(result,{...identity,exactOnly})) updateGame(g.id, { genres: result.genres, genreTags: result.genreTags?.length ? result.genreTags : result.genres });
  };

  /* --- Game right-click actions --- */
  const handleGameContext = async (action, g) => {
    if(action==='add-tool'){setToolMetadataTarget({});setShowAdd(true);return;}
    if (isLibraryTool(g) && ['refetch','research','details'].includes(action)) { setToolMetadataTarget(canonicalTool(g)); setShowAdd(true); return; }
    if (action === 'pin' || action === 'unpin') {
      const current = settings.pinnedGameIds || [];
      if (action === 'pin') {
        if (current.includes(g.id)) return;
        if (current.length >= 5) {
          notify('Max 5 pinned — unpin one first.');
          return;
        }
        updateSetting({ pinnedGameIds: [...current, g.id] });
        notify(`📌 Pinned ${g.name}`);
      } else {
        updateSetting({ pinnedGameIds: current.filter((id) => id !== g.id) });
        notify(`Unpinned ${g.name}`);
      }
      return;
    }
    if (action === 'remove') {
      const ok = await askConfirm({
        title: 'Remove game from library?',
        message: `"${g.name}" will be removed from your library. The game files on disk are NOT touched — only this library entry is removed.`,
        confirmLabel: 'Remove',
        cancelLabel: 'Cancel',
        destructive: true,
      });
      if (ok) removeGame(g.id);
      return;
    }
    if (action === 'reveal') {
      if (isElectron) {
        const result = await nativeApi.revealInFolder(g.exePath);
        if (!result?.ok) notify(result?.error || 'Could not open this game folder.');
        else if (result?.missingTarget) notify('The configured game file is missing, so NEO-LIB opened its containing folder instead.');
      }
      else notify('Open: ' + g.exePath);
      return;
    }
    if (action === 'save-games') {
      setSaveManagerGame(g);
      return;
    }
    if (action === 'launch-doctor') {
      setLaunchDoctorGame(g);
      return;
    }
    // v1.5.0 — Reset a single game's playtime to 0. Useful when Steam import
    // (or the old buggy game-exit tracker) inflated numbers.
    // v1.6.0 — Confirmation copy made painfully explicit + requires
    // typed-confirmation for values > 100h. Only resets NEO-LIB's local
    // playtime record; Steam's own records are never touched.
    if (action === 'reset-playtime') {
      const currentMins = Number(g.playtime) || 0;
      const currentH = Math.floor(currentMins / 60);
      const requireTyping = currentH > 100;
      const ok = await askConfirm({
        title: 'Reset LOCAL playtime?',
        message:
          `"${g.name}" — currently ${formatPlaytime(currentMins)}.\n\n` +
          `This wipes NEO-LIB's local playtime record only. Steam's own records are NEVER touched. ` +
          `If this game is Steam-owned and signed-in on your machine, the next import will re-add Steam's hours (unless you also uncheck it in the import preview).\n\n` +
          (requireTyping ? `Type RESET to confirm — this is a large value.` : ''),
        confirmLabel: requireTyping ? 'Yes, RESET' : 'Reset to 0',
        cancelLabel: 'Keep it',
        destructive: true,
        typedConfirm: requireTyping ? 'RESET' : undefined,
      });
      if (!ok) return;
      updateGame(g.id, { playtime: 0, lastPlayedAt: 0, playtimeManual: false, playtimeResetAt: Date.now(), externalPlaytimeSessions: {} });
      notify(`Local playtime reset for ${g.name}`);
      return;
    }
    // v1.5.0 / v1.6.0 — Re-import Steam playtime — now opens the preview modal
    // instead of silently writing, so user sees exactly what will change.
    if (action === 'reimport-steam') {
      if (!isElectron || !nativeApi?.importSteamPlaytime) {
        notify('Steam import only available in the desktop build.');
        return;
      }
      openPlaytimeImport({ force: true });
      return;
    }
    if (action === 'refetch') {
      // Open the Troubleshoot modal instead of immediately refetching
      setTroubleshoot({ open: true, game: g });
      return;
    }
    if (action === 'research') {
      const name = await askPrompt({
        title: 'Re-search by name',
        label: 'Search for a title to review',
        defaultValue: g.name || '',
        placeholder: 'e.g. The Witcher 3',
        confirmLabel: 'Search',
      });
      if (name && name.trim()) {
        await refetchGame(g, { query: name.trim(), forceSearch: true, skipCurrentSource: false });
      }
      return;
    }
    if (action === 'rename') {
      const name = await askPrompt({
        title: 'Rename game',
        label: 'Display name',
        defaultValue: g.name || '',
        placeholder: 'Game title',
        confirmLabel: 'Rename',
      });
      if (name && name.trim()) updateGame(g.id, { name: name.trim() });
      return;
    }
    if (action === 'args') {
      const args = await askPrompt({
        title: 'Launch arguments',
        label: 'Arguments passed to the executable',
        defaultValue: g.launchArgs || '',
        placeholder: '-fullscreen -dx11',
        confirmLabel: 'Save',
      });
      if (args !== null) updateGame(g.id, { launchArgs: args });
      return;
    }
    if (action === 'details') {
      setEditMetaGame(g);
      return;
    }
    if (action === 'manage-categories') {
      setCatModal({ open: true, initial: null });
      return;
    }
  };

  /* --- Troubleshoot actions (smart per-field refetch) --- */
  const handleTroubleshoot = async ({ type }) => {
    const g = troubleshoot.game;
    if (!g) return;
    if (type === 'research') {
      setTroubleshoot({ open: false, game: null });
      const name = await askPrompt({
        title: 'Re-search by name',
        label: 'Search for a different game to review',
        defaultValue: g.name,
        confirmLabel: 'Search',
      });
      if (name && name.trim()) {
        await refetchGame(g, { query: name.trim(), forceSearch: true });
      }
      return;
    }
    if (!isElectron) { notify('Re-fetch only works in the installed app.'); return; }
    setTroubleshoot({ open: false, game: null });
    setRefreshReview({ games: [g], index: 0, field: type });
  };

  /* --- Collapsed state --- */
  const toggleCollapsed = (id) =>
    updateSetting({ collapsed: { ...settings.collapsed, [id]: !settings.collapsed[id] } });

  // Launcher filter — only used on Library tab.
  // Uses g.launcher exclusively. g.source (Steam API, GOG API) is metadata-origin
  // and intentionally NOT considered here — a manually-added game whose metadata
  // was fetched from Steam is NOT a Steam-launcher game.
  const launcherFilter = settings.launcherFilter || 'all';
  const visibleGames = React.useMemo(() => filterByLauncher(currentItems, launcherFilter, isTools), [currentItems, isTools, launcherFilter]);
  const unlockedItems = React.useMemo(() => visibleUnlockedGames(currentItems, currentCats, unlockedCategories), [currentItems, currentCats, unlockedCategories]);
  const selected = React.useMemo(() => unlockedItems.find(g => g.id === currentSelectedId) || null, [unlockedItems, currentSelectedId]);
  const unlockedLibraryGames = React.useMemo(() => visibleUnlockedGames(library.games, library.categories, unlockedCategories), [library.games, library.categories, unlockedCategories]);
  const libraryViewMode = settings.libraryViewMode || 'preview';
  const wallActive = settings.mode === 'library' && libraryViewMode === 'wall';
  const preferredLibraryEntry = React.useMemo(() => preferredLibraryGame(library.games || [], settings.lastGameId), [library.games, settings.lastGameId]);
  const preferredToolEntry = React.useMemo(() => preferredTool(library.tools || [], settings.lastToolId), [library.tools, settings.lastToolId]);
  const openLibraryDefault = React.useCallback(() => {
    updateSetting({ mode: 'library', libraryViewMode: 'preview', launcherFilter: 'all' });
    setSelectedId(preferredLibraryEntry?.id || null);
  }, [preferredLibraryEntry, updateSetting]);
  const openToolsDefault = React.useCallback(() => {
    updateSetting({ mode: 'library', libraryViewMode:'preview', launcherFilter:'all', showLibraryCategories:true });
    setSelectedId(currentItems.find(item=>item.libraryToolId===preferredToolEntry?.id)?.id||null);
  }, [currentItems, preferredToolEntry, updateSetting]);
  React.useEffect(() => {
    if ((settings.mode || 'library') === 'library' && libraryViewMode === 'preview' && !selectedId && preferredLibraryEntry) setSelectedId(preferredLibraryEntry.id);
  }, [settings.mode, libraryViewMode, selectedId, preferredLibraryEntry]);
  React.useEffect(() => {
    if (selectedId && selectedId !== settings.lastGameId) updateSetting({ lastGameId: selectedId });
  }, [selectedId, settings.lastGameId, updateSetting]);
  React.useEffect(() => {
    if (selectedToolId && selectedToolId !== settings.lastToolId) updateSetting({ lastToolId: selectedToolId });
  }, [selectedToolId, settings.lastToolId, updateSetting]);
  const coverWallGames = React.useMemo(() => visibleUnlockedGames(visibleGames, currentCats, unlockedCategories), [visibleGames, currentCats, unlockedCategories]);
  // Home must remain useful without accidentally exposing a protected game.
  // Keep time/rating/activity numbers so dashboard totals still make sense,
  // but replace every identifying field (name, art, platform, metadata, path,
  // and online lookup key) with one category-aware protected placeholder.
  const lockedHomeCategoryByGameId = React.useMemo(() => gameLockedCategoryMap(library.games || [], library.categories || [], unlockedCategories), [library.categories, library.games, unlockedCategories]);
  const homeGames = React.useMemo(() => redactLockedHomeGames(library.games || [], library.categories || [], unlockedCategories), [library.games, library.categories, unlockedCategories]);
  const [addonPackages, setAddonPackages] = React.useState([]);
  const [activeAddonId, setActiveAddonId] = React.useState('');
  React.useEffect(() => {
    let live = true;
    const refresh = () => {
      if (settings.addonsEnabled !== true) { setAddonPackages([]); return; }
      Promise.resolve(nativeApi?.listAddons?.()).then(result => { if (live) setAddonPackages(result?.widgets || []); }).catch(() => { if (live) setAddonPackages([]); });
    };
    refresh(); window.addEventListener('neolib:addons-changed', refresh);
    return () => { live = false; window.removeEventListener('neolib:addons-changed', refresh); };
  }, [settings.addonsEnabled]);
  const availableAddons = enabledAddons(addonPackages, settings);
  const activeAddon = settings.mode === 'addon' ? availableAddons.find(addon => addon.id === activeAddonId) : null;
  const addonGames = publicGames;
  const openAddon = id => { setActiveAddonId(id); updateSetting({ mode: 'addon' }); };
  const saveAddonStorage = React.useCallback(storage => {
    const config = settings.addonConfig || {};
    updateSetting({ addonConfig: { ...config, [activeAddonId]: { ...config[activeAddonId], storage } } });
  }, [activeAddonId, settings.addonConfig, updateSetting]);
  React.useEffect(() => { if (settings.mode === 'addon' && !activeAddon) updateSetting({ mode: 'library' }); }, [activeAddon, settings.mode, updateSetting]);
  const lockedWallCategories = React.useMemo(
    () => currentCats.filter((category) => category.private && !unlockedCategories.includes(category.id)),
    [currentCats, unlockedCategories],
  );
  const loungePrivateCategories = React.useMemo(() => (library.categories || []).filter(category => category.private), [library.categories]);
  const loungeLockedPrivateCategories = React.useMemo(() => loungePrivateCategories.filter(category => !unlockedCategories.includes(category.id)), [loungePrivateCategories, unlockedCategories]);
  const loungePrivateGamesUnlocked = loungePrivateCategories.length > 0 && loungeLockedPrivateCategories.length === 0;
  const loungeGames = React.useMemo(() => loungeVisibleGames(library.games || [], library.categories || [], unlockedCategories, settings.loungePreferences?.showPrivateGamesInLounge === true), [library.games, library.categories, unlockedCategories, settings.loungePreferences?.showPrivateGamesInLounge]);
  const { openLoungeModule } = useModuleCoreBridge({ nativeApi, saveStorageMeasurements, settings, lounge, updateSetting, launchGame, loungeGames, publicGames: addonGames, restReason, resting: moduleRestActive, privateGameCount: loungePrivateCategories.length, privateGamesUnlocked: loungePrivateGamesUnlocked, installedCustomThemes,
    onUnlock: () => { const category = loungeLockedPrivateCategories[0]; if (category) requestUnlock(category); } });
  const favouriteUpdate = React.useMemo(() => {
    const ledger = settings.updateStatusLedger || {};
    const pinned = new Set(settings.pinnedGameIds || []);
    return (library.games || []).find((game) => pinned.has(game.id) && ['available', 'pending'].includes(ledger[game.id]?.status));
  }, [library.games, settings.pinnedGameIds, settings.updateStatusLedger]);
  const launchKey = fungistLaunchCelebration?.key;
  const ambientPulse = React.useMemo(() => launchKey > confetti.key
    ? { kind: 'launch', key: launchKey } : { kind: 'celebrate', key: confetti.key }, [launchKey, confetti.key]);
  const activeVisuals = visualState(settings, visualRestActive);
  const specialUiTheme = activeVisuals.specialTheme;
  const activeEffectsLevel = activeVisuals.effectsLevel;
  const specialUiOpacity = activeVisuals.decorationOpacity;
  // Button borders are static, tiny artwork—not a particle system. They keep
  // following the Special-decoration slider and Rest Mode, but must not
  // disappear merely because the player lowers global FX for performance.
  const specialNavDecorationOpacity = activeVisuals.navigationDecorationOpacity;

  if (!startupReady) return <main role="status" className="flex h-screen flex-col items-center justify-center gap-4 bg-[#111018] px-6 text-center text-white">
    <p>{startupError || 'Loading your library…'}</p>
    {startupError && <button className="rounded-lg border border-cyan-300 px-4 py-2 hover:bg-cyan-900" data-testid="retry-startup"
      onClick={() => { setStartupError(''); setStartupAttempt(n => n + 1); }}>Retry loading</button>}
  </main>;
  return (
    <div className="neolib-app-shell relative flex h-screen w-screen flex-col bg-surface text-ink" data-neolib-hidden={pageHidden || undefined} data-neolib-idle={idlePowerSaving ? 'true' : undefined} data-neolib-resting={gameRestActive ? 'true' : 'false'} data-interface-mode={settings.interfaceMode === 'minimalistic' ? 'minimalistic' : 'default'} data-special-theme={specialUiTheme || undefined} style={{
      backgroundImage: customThemeCanvas(settings.theme),
      backgroundSize: settings.theme?.startsWith('custom:') ? 'cover' : undefined, backgroundPosition: settings.theme?.startsWith('custom:') ? 'center' : undefined,
      '--special-ui-decoration-opacity': specialUiOpacity,
      '--special-nav-decoration-opacity': specialNavDecorationOpacity,
      '--special-anime-art': `url("${stockThemeAssetUrl('anime', 'decoration')}")`,
      '--special-industrial-art': `url("${stockThemeAssetUrl('pro', 'decoration')}")`,
      '--special-magical-art': `url("${stockThemeAssetUrl('colorful', 'decoration')}")`,
      '--special-anime-button-frame': `url("${stockThemeAssetUrl('anime', 'controlFrame')}")`,
      '--special-industrial-button-frame': `url("${stockThemeAssetUrl('pro', 'controlFrame')}")`,
      '--special-magical-button-frame': `url("${stockThemeAssetUrl('colorful', 'controlFrame')}")`,
    }}>
      {launchSequence.scene}
      <HoverTips />
      <StorageSafetyNotice status={saveStatus} library={library} settings={settings} onRetry={retrySaves} onExport={exportLibraryBackup} />
      <ControllerNavigationBridge enabled={settings.controllerNavigationEnabled === true} preferredFingerprint={settings.preferredControllerFingerprint || ''} resting={gameRestActive} privacyEpoch={unlockedCategories.join('|')} onBlockedLaunch={() => notify('Controller launch needs its own safety confirmation. Use mouse or keyboard for now.')} />
      {/* Window edge glow — soft inner halo around the frameless window (Riot/Discord style) */}
      <div className="window-edge-glow" aria-hidden="true" />
      {idlePowerSaving && <span role="status" className="pointer-events-none fixed bottom-3 left-3 z-[90] rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--panel)/0.92)] px-3 py-2 text-[11px] text-muted">Idle power saver · mascot and announcements stay on</span>}
      {!lounge.active && !pageHidden && <BgAmbience theme={settings.theme} settings={settings} game={selected} resting={visualRestActive} eventPulse={ambientPulse} />}
      {/* Sidebar owns its texture via bgTextureStyle; no full-viewport texture overlay. */}
      <div className="neolib-ui-foreground relative z-20" inert={lounge.active ? '' : undefined}>
        <TitleBar
          newsPaused={firstRunPhase !== 'ready'}
          newsMascotResting={gameRestActive}
          newsSettings={settings}
          search={search}
          playingGame={currentPlayingGame}
          setSearch={setSearch}
          currentVersion={APP_VERSION}
          updateAvailable={updateInfo?.available || false}
          latestVersion={updateInfo?.latestVersion || ''}
          onClickUpdate={openReleasesPage}
          onOpenFeedback={openFeedback}
          onDonate={() => { if (settings.fungistEnabled !== false && settings.soundsEnabled !== false && (settings.soundPack || 'synthwave') !== 'none' && settings.fungistVoiceEnabled !== false) playMascotVoice('donate', { mascotId: settings.mascotId || 'fungist', volume: settings.fungistVoiceVolume ?? 72, cooldownMs: 18_000 }); setDonateOpen(true); }}
        />
      </div>

      <div className="neolib-ui-foreground relative z-20 flex min-h-0 flex-1" inert={lounge.active ? '' : undefined}>
        <SideNavigationRail
          tweaksOpen={sidebarTweaksOpen} setTweaksOpen={setSidebarTweaksOpen}
          sidebarTweaks={settings.sidebarTweaks} onSidebarTweaksChange={sidebarTweaks => updateSetting({ sidebarTweaks })} onOpenModules={() => setModuleManagerOpen(true)}
          addonsEnabled={settings.addonsEnabled === true} addons={availableAddons} activeAddonId={activeAddon?.id} onOpenAddon={openAddon} onManageAddons={() => setShowSettings('addons')}
          mode={settings.mode || 'library'}
          libraryViewMode={libraryViewMode}
          onOpenHome={() => { setSelectedId(null); setMode('home'); }}
          onOpenLibrary={openLibraryDefault}
          onOpenWall={() => { setSelectedId(null); updateSetting({ mode: 'library', libraryViewMode: 'wall' }); }}
          onOpenTools={openToolsDefault} onOpenWizard={() => setShowWizard(true)} manualResting={manualRestActive} onToggleManualRest={toggleManualRest}
          onOpenThemes={() => setThemeStudioOpen(true)}
          onOpenMascot={() => setMascotCenterOpen(true)}
          onOpenVisuals={() => setVisualsOpen(true)}
          onOpenControllers={() => setControllerCenterOpen(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenChangelog={() => setChangelogOpen(true)}
          onEnterLounge={() => void openLoungeModule().then((ok) => { if (!ok) notify('Fullscreen is unavailable right now.'); })}
          onCheckForUpdates={checkForAppUpdateNow}
          onOpenFeedback={() => openFeedback('feedback')}
          onQuit={() => nativeApi?.quit?.()}
          minimalisticEnabled={settings.interfaceMode === 'minimalistic'}
          onToggleMinimalistic={(enabled) => updateSetting({ interfaceMode: enabled ? 'minimalistic' : 'default' })}
        />
        {!wallActive && <Sidebar
          onOpenModules={() => setModuleManagerOpen(true)}
          addonsEnabled={settings.addonsEnabled === true} addons={availableAddons} onOpenAddon={openAddon} onManageAddons={() => setShowSettings('addons')}
          games={visibleGames}
          categories={currentCats}
          gameOrderByCategory={currentOrder}
          collapsed={settings.collapsed || {}}
          unlockedCategories={unlockedCategories}
          search={search}
          selectedId={currentSelectedId}
          rowSize={settings.rowSize ?? 44}
          catTextSize={settings.catTextSize ?? 11}
          catGlow={settings.catGlow ?? 40}
          rowGap={settings.rowGap ?? 2}
          catGap={settings.catGap ?? 8}
          catTopGap={settings.catTopGap ?? 4}
          iconPosition={settings.iconPosition || 'left'}
          categoryMarkerMode={settings.categoryMarkerMode || (settings.showCategoryDot === false ? 'background' : 'dot')}
          showCategoryDot={(settings.categoryMarkerMode || (settings.showCategoryDot === false ? 'background' : 'dot')) === 'dot'}
          pinnedIds={settings.pinnedGameIds}
          collectionCategories={currentCats.filter((category) => !category.private)} privateCollectionCategories={currentCats.filter((category) => category.private && unlockedCategories.includes(category.id))}
          onBulkFavorite={updateBulkFavorite} onBulkJourneyStatus={updateBulkJourneyStatus} onBulkAddCategory={addBulkCategory}
          onBulkReviewMetadata={collectionReview.reviewMetadata} onBulkReviewArtwork={collectionReview.reviewArtwork} onBulkProtect={collectionReview.protect}
          onChangeRowSize={(v) => updateSetting({ rowSize: v })}
          onChangeCatTextSize={(v) => updateSetting({ catTextSize: v })}
          onChangeCatGlow={(v) => updateSetting({ catGlow: v })}
          onChangeRowGap={(v) => updateSetting({ rowGap: v })}
          onChangeCatGap={(v) => updateSetting({ catGap: v })}
          onChangeCatTopGap={(v) => updateSetting({ catTopGap: v })}
          onChangeIconPosition={(v) => updateSetting({ iconPosition: v })}
          onChangeCategoryMarkerMode={(v) => updateSetting({ categoryMarkerMode: v, showCategoryDot: v === 'dot' })}
          showSubcatStrip={settings.showSubcatStrip !== false}
          onToggleSubcatStrip={(v) => updateSetting({ showSubcatStrip: v })}
          nameTextSize={Number.isFinite(settings.nameTextSize) ? settings.nameTextSize : null}
          onChangeNameTextSize={(v) => updateSetting({ nameTextSize: v })}
          libraryFont={settings.libraryFont || 'system'}
          libraryFontWeight={settings.libraryFontWeight || 'regular'}
          libraryFontCursive={settings.libraryFontCursive === true}
          onChangeLibraryFont={(v) => updateSetting({ libraryFont: v })}
          onChangeLibraryFontWeight={(v) => updateSetting({ libraryFontWeight: v })}
          onChangeLibraryFontCursive={(v) => updateSetting({ libraryFontCursive: v })}
          interfaceMode={settings.interfaceMode || 'default'} onChangeInterfaceMode={(interfaceMode) => updateSetting({ interfaceMode })}
          unseenNewsCount={unseenNewsCount}
          effectsLevel={activeEffectsLevel}
          currentTheme={settings.theme || 'synthwave'}
          navDecorationOpacity={specialNavDecorationOpacity}
          onChangeEffectsLevel={(v) => {
            const map = { ...(settings.effectsLevelByTheme || {}) };
            map[settings.theme || 'synthwave'] = v;
            updateSetting({ effectsLevelByTheme: map });
          }}
          motionCadence={settings.motionCadence || 'full'}
          onChangeMotionCadence={(v) => updateSetting({ motionCadence: v })}
          bgTextureId={settings.bgTextureId || 'none'}
          bgTextureOpacity={Number.isFinite(settings.bgTextureOpacity) ? settings.bgTextureOpacity : 40}
          onChangeBgTextureId={(v) => updateSetting({ bgTextureId: v })}
          onChangeBgTextureOpacity={(v) => updateSetting({ bgTextureOpacity: v })}
          cursorTheme={settings.cursorTheme || 'windows'}
          onChangeCursorTheme={(cursorTheme) => updateSetting({ cursorTheme })}
          mode={settings.mode || 'library'}
          onSetMode={(nextMode) => {
            if (nextMode === 'library') openLibraryDefault();
            else if (nextMode === 'tools') openToolsDefault();
            else setMode(nextMode);
          }}
          showCategories={settings.showLibraryCategories !== false}
          onToggleCategories={(showLibraryCategories) => updateSetting({ showLibraryCategories })}
          onManageCategories={() => setCategoryManagerOpen(true)}
          librarySortMode={settings.librarySortMode || 'manual'}
          onChangeLibrarySort={(librarySortMode) => updateSetting({ librarySortMode })}
          libraryViewMode={libraryViewMode}
          onChangeLibraryViewMode={(nextMode) => { updateSetting({ libraryViewMode: nextMode }); if (nextMode === 'wall') { setSelectedId(null); setMode('library'); } else if (nextMode === 'preview') openLibraryDefault(); }}
          onOpenVisuals={() => setVisualsOpen(true)}
          launcherFilter={launcherFilter}
          onSetLauncherFilter={(v) => updateSetting({ launcherFilter: v })}
          onAutoSort={() => setAutoSortOpen(true)}
          twoRow={!!settings.twoRow}
          onToggleTwoRow={(v) => updateSetting({ twoRow: v })}
          libraryIconMode={settings.libraryIconMode === true}
          libraryIconSize={settings.libraryIconSize ?? 48}
          libraryIconSpacing={settings.libraryIconSpacing ?? 8}
          libraryIconRows={settings.libraryIconRows ?? 3}
          onToggleLibraryIconMode={(libraryIconMode) => updateSetting({ libraryIconMode })}
          onChangeLibraryIconSize={(libraryIconSize) => updateSetting({ libraryIconSize })}
          onChangeLibraryIconSpacing={(libraryIconSpacing) => updateSetting({ libraryIconSpacing })}
          onChangeLibraryIconRows={(libraryIconRows) => updateSetting({ libraryIconRows })}
          sidebarWidth={sidebarWidth}
          onResizeSidebar={(sidebarWidth) => updateSetting({ sidebarWidth })}
          onGameViewed={markGameSeenInLibrary}
          onSelect={(id) => { setCurrentSelectedId(id); if (id && settings.mode === 'home') updateSetting({ mode: 'library', libraryViewMode: 'preview' }); }}
          onAddManual={() => { setToolMetadataTarget(null); setShowAdd(true); }}
          onAddTool={() => { setToolMetadataTarget({}); setShowAdd(true); }}
          onOpenWizard={() => setShowWizard(true)}
          manualResting={manualRestActive}
          onToggleManualRest={toggleManualRest}
          onOpenFeedback={openFeedback}
          onCreateCategory={() => setCatModal({ open: true, initial: null })}
          onCategoryContext={(category, anchor) => setCatCtx({ open: true, category, anchor })}
          onGameContext={handleGameContext}
          onMoveGameToCategory={moveGameToCategory}
          onReorderGameInCategory={reorderGameInCategory}
          onReorderCategory={reorderCategory}
          onToggleCollapsed={toggleCollapsed}
          onUnlockCategory={requestUnlock}
          gameResting={visualRestActive}
          restReason={idlePowerSaving ? 'Idle power saver · mascot and announcements stay available.' : restReason}
          runningGameName={currentPlayingGame?.name || ''}
          allGames={library.games || []}
          onOpenSettings={() => setShowSettings(true)}
          onOpenThemes={() => setThemeStudioOpen(true)}
          onOpenMascot={() => setMascotCenterOpen(true)}
          onOpenControllerCenter={() => setControllerCenterOpen(true)}
          onOpenChangelog={() => setChangelogOpen(true)}
          onEnterLounge={() => void openLoungeModule().then((ok) => { if (!ok) notify('Fullscreen is unavailable right now.'); })}
          onCheckForUpdates={checkForAppUpdateNow}
          onQuit={() => nativeApi?.quit?.()}
          onSystemHealthChange={onMascotHealthChange}
          systemHealthOpenRequest={mascotHealthOpenRequest}
        />}
        <main className="relative flex min-w-0 flex-1 flex-col">
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeAddon ? <AddonPage key={`${activeAddon.id}:${activeAddon.version}`} addon={activeAddon} config={settings.addonConfig[activeAddon.id]} games={addonGames} theme={settings.theme} onStorageChange={saveAddonStorage} onClose={openLibraryDefault} /> : !isTools && settings.mode === 'home' ? (
              <HomeHub favoriteIds={settings.pinnedGameIds || []} specialTheme={specialUiOpacity ? specialUiTheme : ''} onStorageMeasured={saveStorageMeasurements} games={homeGames} lockedGameCategories={lockedHomeCategoryByGameId} hasPrivateCategories={(library.categories || []).some((category) => category.private)} hasLockedPrivateCategories={(library.categories || []).some((category) => category.private && !unlockedCategories.includes(category.id))} onPanicLock={panicLockPrivateLibrary} resting={visualRestActive} minimalistic={settings.interfaceMode === 'minimalistic'} homeLayout={settings.homeLayout || {}} onUpdateHomeLayout={(homeLayout) => updateSetting({ homeLayout })} onUpdateUpdatesCache={(homeGameUpdatesCache) => updateSetting({ homeGameUpdatesCache })} onSelect={(id) => { if (lockedHomeCategoryByGameId[id]) { notify(`Unlock ${lockedHomeCategoryByGameId[id]} in Library to reveal this game.`); return; } setSelectedId(id); updateSetting({ mode: 'library', libraryViewMode: 'preview' }); }} onOpenPlaytimeImport={() => openPlaytimeImport({ force: true })} onOpenTidyUp={() => { setTidyReviewMode('issues'); setTidyOpen(true); }} />
            ) : !isTools && wallActive ? (
              <CoverWall
                games={coverWallGames}
                favoriteIds={settings.pinnedGameIds || []}
                collectionCategories={currentCats.filter((category) => !category.private)} privateCollectionCategories={currentCats.filter((category) => category.private && unlockedCategories.includes(category.id))}
                density={settings.coverWallDensity || 5}
                onDensityChange={(coverWallDensity) => updateSetting({ coverWallDensity })}
                coverShape={settings.coverWallShape === 'square' ? 'square' : 'portrait'}
                onCoverShapeChange={(coverWallShape) => updateSetting({ coverWallShape })}
                view={settings.wallView || 'covers'}
                minimalistic={settings.interfaceMode === 'minimalistic'}
                sideNavigation
                onChangeView={(wallView) => updateSetting({ wallView })}
                wallColumns={settings.wallColumns}
                onWallColumnsChange={(wallColumns) => updateSetting({ wallColumns })}
                bigDetailIcons={settings.wallBigDetailIcons === true}
                onBigDetailIconsChange={(wallBigDetailIcons) => updateSetting({ wallBigDetailIcons })}
                onOpenPreview={(id) => { setSelectedId(id); updateSetting({ mode: 'library', libraryViewMode: 'preview' }); }}
                onLaunch={(game) => launchGame(game)}
                onBulkFavorite={updateBulkFavorite} onBulkJourneyStatus={updateBulkJourneyStatus} onBulkAddCategory={addBulkCategory}
                onBulkReviewMetadata={collectionReview.reviewMetadata} onBulkReviewArtwork={collectionReview.reviewArtwork} onBulkProtect={collectionReview.protect}
                onOpenHome={() => { setSelectedId(null); updateSetting({ mode: 'home', libraryViewMode: 'preview' }); }}
                onOpenLibrary={openLibraryDefault}
                search={search}
                lockedCategories={lockedWallCategories}
                onUnlockCategory={requestUnlock}
              />
            ) : !selected ? (
              <WorkspaceEmpty kind={isTools ? 'tools' : 'library'} />
            ) : (
<AnimatePresence mode="wait">{isLibraryTool(selected) ? <ToolDetail key={selected?.id || 'empty'} tool={canonicalTool(selected)} minimalistic={settings.interfaceMode === 'minimalistic'} onLaunch={(tool, token) => launchGame(tool, token, true)} onRefetch={(tool) => { setToolMetadataTarget(tool); setShowAdd(true); }} onRevealFolder={async (tool) => { if (!isElectron) return notify('Open: ' + tool.exePath); const result = await nativeApi.revealInFolder(tool.exePath); if (!result?.ok) notify(result?.error || 'Could not open this tool folder.'); }} onLocateManagedTool={locateManagedTool} onInstallManagedTool={installManagedTool} installing={managedToolInstallId === selected?.libraryToolId} /> : <GameDetail key={selected?.id || 'empty'} game={selected} categories={currentCats.filter((c) => !c.private || unlockedCategories.includes(c.id))} fetching={fetching} settings={settings} onPreviewLayoutChange={previewLayout => updateSetting({ previewLayout })} onLaunch={(game, token, origin) => { launchOriginRef.current = origin || null; return launchGame(game, token); }} onLaunchError={(error) => notify(`Launch blocked: ${error}`)} onRefetch={(g) => setFetchPickerGame(g)} onRevealFolder={async (g) => { if (!isElectron) return notify('Open: ' + g.exePath); const result = await nativeApi.revealInFolder(g.exePath); if (!result?.ok) notify(result?.error || 'Could not open this game folder.'); else if (result?.missingTarget) notify('The configured game file is missing, so NEO-LIB opened its containing folder instead.'); }} onToggleCategory={toggleGameInCategory} onCustomize={(g) => setEditMetaGame(g)} onOpenSaveManager={(g) => setSaveManagerGame(g)} onUpdateGame={updateGame} onLocateManagedTool={locateManagedTool} onInstallManagedTool={installManagedTool} managedToolInstalling={managedToolInstallId === selected?.id} />}</AnimatePresence>
            )}
          </div>
        </main>
      </div>
      <AnimatePresence>{visualsOpen && <GlobalVisualsPanel settings={settings} sidebarWidth={sidebarWidth} wallActive={wallActive} onUpdateSetting={updateSetting} onOpenFeedback={openFeedback} onClose={() => setVisualsOpen(false)} />}</AnimatePresence>
      {/* One subtle sponsored rail — all deals remain available from its popover. */}
      <div className="neolib-ui-foreground relative z-20">
        <DealsBar
          settings={settings}
          resting={visualRestActive}
          launcherClientPaths={settings.launcherClientPaths || settings.friendsClientPaths || {}}
          onUpdateLauncherClientPaths={(launcherClientPaths) => updateSetting({ launcherClientPaths })}
        />
      </div>
      <AppUpdatePrompt info={updateInfo} paused={gameRestActive || lounge.active || firstRunPhase !== 'ready'} onReleaseNotes={openReleasesPage} onDownload={url => nativeApi?.openExternal ? nativeApi.openExternal(url) : window.open(url, '_blank', 'noopener,noreferrer')} />
      <UpdateReminder info={updateInfo} paused={firstRunPhase !== 'ready'} settings={settings} onDownload={url => nativeApi?.openExternal ? nativeApi.openExternal(url) : window.open(url, '_blank', 'noopener,noreferrer')} />
      <CalendarReminderAlarm paused={firstRunPhase !== 'ready'} mascotResting={gameRestActive} settings={settings} />
      <FungistMascot
        startupBlocked={firstRunPhase !== 'ready'}
        mascotId={settings.mascotId || 'fungist'}
        effectsLevel={activeEffectsLevel}
        enabled={settings.fungistEnabled !== false}
        resting={gameRestActive}
        notificationSettings={settings.fungistNotifications || {}}
        healthState={mascotHealth.state}
        newsAlert={newsAlert}
        favouriteUpdate={favouriteUpdate}
        appUpdate={updateInfo?.available ? updateInfo : null}
        activity={mascotActivity}
        sessionRecap={!majorMascotNotice && !ratingPromptGame && !runningGame && !externalRunningGame ? recap : null}
        onMajorNotice={(notice) => showMajorMascotNotice({ ...notice, status: notice.status || 'Needs attention' })}
        onOpenHealth={openMascotHealth}
        externalRunningGame={externalRunningGame && { ...externalRunningGame, name: currentPlayingGame?.id === externalRunningGame.id ? currentPlayingGame.name : 'Game' }}
        onScanRunningGame={scanForExternalRunningGame}
        onEnableExternalRest={enableExternalRestMode}
        onOpenNews={(alert) => {
          if (!alert?.url) return;
          if (isElectron && nativeApi?.openExternal) nativeApi.openExternal(alert.url);
          else window.open(alert.url, '_blank');
        }}
        onOpenGame={(id) => { if (id) { setSelectedId(id); updateSetting({ mode: 'library', libraryViewMode: 'preview' }); } }}
        onOpenAppUpdate={openReleasesPage}
        onDismissNews={() => setNewsAlert(null)}
        onAskAi={askFungist}
        onOpenSettings={() => setShowSettings('artwork')}
        onOpenMascot={() => setMascotCenterOpen(true)}
        inbox={settings.fungistInbox || []}
        chatHistory={settings.fungistChatHistory || []}
        onSaveChatHistory={(fungistChatHistory) => updateSetting({ fungistChatHistory: Array.isArray(fungistChatHistory) ? fungistChatHistory.slice(-80) : [] })}
        onClearChatHistory={() => updateSetting({ fungistChatHistory: [] })}
        onRecordNotice={recordFungistNotice}
        onClearInbox={clearFungistInbox}
        onUpdatePreferences={updateSetting}
        aiReady={Boolean(settings.geminiKey?.trim())}
        aiModel={settings.aiModel === 'gemini-2.5-flash' ? 'Gemini 2.5 Flash' : 'Configured AI model'}
        soundsEnabled={settings.fungistEnabled !== false && settings.soundsEnabled !== false && (settings.soundPack || 'synthwave') !== 'none'}
        voiceEnabled={settings.fungistEnabled !== false && settings.fungistVoiceEnabled !== false}
        voiceVolume={settings.fungistVoiceVolume ?? 72}
        mascotSize={settings.fungistSize ?? 100}
        completion={fungistCompletion}
        launchCelebration={fungistLaunchCelebration}
        welcomeKey={fungistWelcomeKey}
        dockPosition={settings.fungistDockPosition || null}
        contextPosition={settings.fungistContextPosition || null}
        onOpenHome={() => { setCurrentSelectedId(null); setMode('home'); }}
        libraryGames={coverWallGames}
        onLaunchRequested={(game, token, origin) => { launchOriginRef.current = origin || null; return launchGame(game, token); }}
        onReportBug={() => openFeedback('bug')}
      />
      <MajorMascotNotice notice={majorMascotNotice} mascotId={settings.mascotId || 'fungist'} onClose={() => setMajorMascotNotice(null)} />

      <AnimatePresence>
        {wakeTransitionActive && (
          <motion.div
            key="wake-transition"
            initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            animate={{ opacity: 1, backdropFilter: 'blur(12px)' }}
            exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="fixed inset-0 z-[9998] grid place-items-center bg-[rgb(var(--surface)/0.48)]"
            data-testid="rest-wake-overlay"
            aria-live="polite"
          >
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              className="rounded-2xl border border-[rgb(var(--accent)/0.72)] bg-[rgb(var(--panel)/0.92)] px-7 py-5 text-center shadow-[0_0_46px_-8px_rgb(var(--accent)/0.8)]"
            >
              <div className="mx-auto mb-2 h-2 w-2 rounded-full bg-[rgb(var(--accent))] shadow-[0_0_18px_rgb(var(--accent))]" />
              <p className="text-[11px] font-black uppercase tracking-[0.24em] text-ink">Waking up</p>
              <p className="mt-1 text-[10px] text-muted">Rest Mode is ending…</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AppModalLayer
        context={{
          showAdd,
          isTools: toolMetadataTarget !== null,
          setShowAdd,
          addGame,
          toolMetadataTarget,
          setToolMetadataTarget,
          addTool,
          updateTool,
          notify,
          showWizard,
          setShowWizard,
          setWizardPrefillRoot,
          setWizardAutoScan,
          requestMetadataRefresh,
          openTidyUp: (mode = 'issues') => { setTidyReviewMode(mode); setTidyOpen(true); },
          onRetroProfilesChange: (retroProfiles) => updateSetting({ retroProfiles }),
          onExternalLibraryRootsChange: (externalLibraryRoots) => updateSetting({ externalLibraryRoots: normalizeExternalLibraryRoots(externalLibraryRoots) }),
          importRetroGames,
          setMascotActivity,
          addToGames,
          library,
          wizardPrefillRoot,
          wizardAutoScan,
          settings,
          showSettings: Boolean(showSettings),
          settingsLinks: {
            initialPage: typeof showSettings === 'string' ? showSettings : 'general',
            onOpenThemes: () => setThemeStudioOpen(true),
            onOpenVisuals: () => setVisualsOpen(true),
            onOpenSidebar: () => setSidebarTweaksOpen(true),
            onOpenMascot: () => setMascotCenterOpen(true),
            onOpenControllers: () => setControllerCenterOpen(true),
            onOpenModules: () => setModuleManagerOpen(true),
          },
          currentPlayingGame,
          nativePlayingId: runningGame?.source === 'neolib' ? runningGame.id : null,
          setShowSettings,
          exportLibraryBackup,
          importLibraryBackup,
          confirmCategoryRemoval,
          removeCategoriesById,
          resetLibraryGames,
          removeMissingGames,
          relocateMissingGame,
          maintenanceGames: unlockedLibraryGames,
          themeStudioOpen,
          installedCustomThemes,
          refreshCustomThemes,
          setThemeStudioOpen,
          mascotCenterOpen,
          setMascotCenterOpen,
          openFeedback,
          persistSettings,
          setChangelogOpen,
          controllerCenterOpen,
          setControllerCenterOpen,
          nativeApi,
          saveManagerGame,
          setSaveManagerGame,
          updateGame,
          launchDoctorGame,
          setLaunchDoctorGame,
          changelogOpen,
          firstRunPhase,
          improveNeolib,
          setImproveNeolib,
          welcomeBusy,
          welcomeError,
          chooseFirstRun,
          startFirstRunTutorial,
          closeStartupNotes,
          closeStartupTutorial,
          updateSetting,
          catModal,
          setCatModal,
          updateCategory,
          createCategory,
          categoryManagerOpen,
          setCategoryManagerOpen,
          requestDeleteCategory,
          clearRegularCategories,
          pinModal,
          setPinModal,
          pinThen,
          catCtx,
          setCatCtx,
          handleCategoryAction,
          promptCfg,
          setPromptCfg,
          closePrompt,
          confirmCfg,
          setConfirmCfg,
          editMetaGame,
          setEditMetaGame,
          acceptPreview,
          setAcceptPreview,
          metadataRepairQueue,
          advanceMetadataRepairQueue,
          applyAcceptedMetadata,
          setFetchPickerGame,
          fetchPickerGame,
          stopMetadataRepairQueue,
          tidyOpen,
          tidyReviewMode,
          setTidyOpen,
          removeGame,
          setSelectedId,
          setMode,
          beginMetadataRepairQueue,
          ratingPromptGame,
          setRatingPromptGame,
          confetti,
          feedbackOpen,
          feedbackInitialMode,
          setFeedbackOpen,
          importPreview,
          setImportPreview,
          applyImportPatches,
          dragOver,
          refreshReview,
          setRefreshReview,
          troubleshoot,
          setTroubleshoot,
          fetching,
          handleTroubleshoot,
          tutorialOpen,
          navigateTutorial,
          setTutorialVisualsOpen,
          setTutorialOpen,
          isElectron,
          autoSortOpen,
          setAutoSortOpen,
          visibleGames,
          retroVisibleGames: unlockedLibraryGames,
          currentCats,
          handleAutoSortApply,
          undoAutoSort,
          autoSortUndo,
          refetchMissingGenres,
          donateOpen,
          setDonateOpen,
          detectedLauncher,
          importDetectedLauncher,
          setDetectedLauncher,
          toast,
          appVersion: APP_VERSION,
        }}
      />
      <ModuleManagerModal open={moduleManagerOpen} onClose={() => setModuleManagerOpen(false)} settings={settings} onChange={updateSetting} onOpenLounge={openLoungeModule} />
    </div>
  );
}
