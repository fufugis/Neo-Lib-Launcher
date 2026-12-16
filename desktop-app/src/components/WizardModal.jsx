import React from 'react';
import { renderForegroundPortal } from './ui/VisualBoundary';
import { exactMetadataRequest, metadataIdentity, usableMetadata } from '../lib/metadata-identity.mjs';
import { launcherEntry, boundedLauncherScan } from '../lib/launcherImport.mjs';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderSearch, Loader2, Check, X as XIcon, ChevronRight, Sparkles,
  Search, ArrowRight, ArrowLeft, PlusCircle, FolderOpen, Gamepad2,
  HardDrive, RefreshCw, RotateCw, ListChecks, LayoutGrid, Disc3,
  Zap, Orbit, Swords, Crosshair, MonitorPlay, Star, Heart, FolderCog,
} from 'lucide-react';
import Modal from './Modal';
import { guessNameFromPath } from '../lib/utils';
import { genreDisplayGroups, normalizeGenreProfile } from '../lib/genreTaxonomy';
import { createBoundedOperation } from '../services/bounded-operation.mjs';
import { OPERATION_STATUS } from '../state/operation-state.mjs';
import RetroProfilesPanel from './wizard/RetroProfilesPanel';
import ExternalLibraryRootsPanel from './wizard/ExternalLibraryRootsPanel';
import MissingGamesPanel from './wizard/MissingGamesPanel';

const WIZARD_TABS = [['launchers', 'Launchers'], ['folder', 'Folder scan'], ['manual', 'Manual add'], ['retro', 'Retro'], ['external', 'External libraries'], ['care', 'Library care']];
function WizardTaskTabs({ active, onChange, disabled }) {
  const choose = (event, id) => {
    onChange(id);
    event.currentTarget.parentElement.querySelector(`[data-wizard-tab="${id}"]`)?.focus();
  };
  return <nav role="tablist" aria-label="Wizard tasks" className="sticky top-0 z-10 grid grid-cols-3 gap-1 border-b hairline bg-panel px-4 py-3 sm:grid-cols-6">
    {WIZARD_TABS.map(([id, label], index) => <button key={id} type="button" role="tab" id={`wizard-tab-${id}`} data-wizard-tab={id} aria-controls={`wizard-${id}-section`} aria-selected={active === id} tabIndex={active === id ? 0 : -1} disabled={disabled} onClick={event => choose(event, id)} onKeyDown={event => {
      if (disabled || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault(); event.stopPropagation();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? WIZARD_TABS.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + WIZARD_TABS.length) % WIZARD_TABS.length;
      choose(event, WIZARD_TABS[next][0]);
    }} className={`min-h-10 rounded-lg border px-2 py-2 text-xs font-bold disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--accent))] ${active === id ? 'border-[rgb(var(--accent))] bg-[rgb(var(--accent)/0.15)] text-ink' : 'border-transparent text-muted hover:bg-surface hover:text-ink'}`}>{label}</button>)}
  </nav>;
}

/**
 * Auto-import Wizard
 *  1. Pick folder/drive
 *  2. Scan
 *  3. Review each detected game (multi-source: Steam → GOG → AI → Web)
 *     - Accept / Skip / Re-search (with custom query, skips current source)
 *  4. Done → option to add more manually
 */
function normalizedPath(value) {
  return String(value || '').trim().replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
}

function launcherImportKeys(item, kind = '') {
  const launcher = String(kind || item?.launcher || '').trim().toLowerCase();
  if (!launcher) return [];
  const product = item?.launcherProductId || item?.appid || item?.steamAppId || item?.gogId;
  const exePath = normalizedPath(item?.exe || item?.launchExe || item?.exePath || item?.installdir || item?.launchUrl);
  return [
    product ? `${launcher}:product:${String(product).toLowerCase()}` : '',
    exePath ? `${launcher}:path:${exePath}` : '',
  ].filter(Boolean);
}

function operationFailureMessage(operation, label) {
  if (operation?.status === OPERATION_STATUS.TIMED_OUT) return `${label} timed out. Nothing else will be added.`;
  if (operation?.status === OPERATION_STATUS.CANCELLED) return `${label} cancelled. Late results will be ignored.`;
  return operation?.message || `${label} failed.`;
}

export default function WizardModal({ open, suspended = false, onClose, onImport, onAccept, onAddManual, onRefreshLibrary, onTidyLibrary, onRetroProfilesChange, onImportRoms, onRetroMetadataApply, retroVisibleGames = [], retroProfiles = [], onExternalLibraryRootsChange, externalLibraryRoots = [], geminiKey, aiModel = 'gemini-2.5-flash', existingExePaths = [], existingGames = [], maintenanceGames = [], onRemoveMissingGames, onRelocateMissingGame, prefilledRoot = '', autoScan = false }) {
  const [step, setStep] = React.useState(1);
  const [activeTab, setActiveTab] = React.useState('launchers');
  const [root, setRoot] = React.useState('');
  const [candidates, setCandidates] = React.useState([]);
  const [skippedExisting, setSkippedExisting] = React.useState(0);
  const [cursor, setCursor] = React.useState(0);
  const [current, setCurrent] = React.useState(null);
  const [result, setResult] = React.useState(null);
  const [icon, setIcon] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [accepted, setAccepted] = React.useState([]);
  const [queryOverride, setQueryOverride] = React.useState('');
  const [skipSources, setSkipSources] = React.useState([]);
  const [launcherStatus, setLauncherStatus] = React.useState('');
  const [launcherConfirm, setLauncherConfirm] = React.useState(null);
  const [launcherImportBusy, setLauncherImportBusy] = React.useState(false);
  const [scanDepth, setScanDepth] = React.useState('fast'); // 'fast' | 'deep'
  const knownLauncherImportKeys = React.useRef(new Set());
  const launcherOperation = React.useRef(false);
  const launcherRun = React.useRef(0);
  const launcherBoundedOperation = React.useRef(null);
  // Folder scans and per-game metadata are intentionally separate from the
  // launcher route, but must have the same escape hatch. Native work cannot
  // always be force-stopped, so the renderer owns the timeout/cancel boundary
  // and permanently ignores any late result.
  const folderScanRun = React.useRef(0);
  const metadataRun = React.useRef(0);
  const acceptRun = React.useRef(0);
  const folderBoundedOperation = React.useRef(null);
  const metadataBoundedOperation = React.useRef(null);
  const imageBoundedOperation = React.useRef(null);
  const [wizardStatus, setWizardStatus] = React.useState('');
  const [retroProfilesOpen, setRetroProfilesOpen] = React.useState(false);
  const [externalRootsOpen, setExternalRootsOpen] = React.useState(false);

  // Exclude paths during scan — common launcher folders + custom
  const [skipLaunchers, setSkipLaunchers] = React.useState({
    steam: true, epic: true, ea: true, gog: true, ubisoft: true,
    battlenet: true, riot: true, xbox: true, rockstar: true, itch: true,
  });
  const [customExcludes, setCustomExcludes] = React.useState([]);
  const addExclude = async () => {
    const p = await window.api?.pickFolder?.();
    if (p) setCustomExcludes((cs) => Array.from(new Set([...cs, p])));
  };

  const notifyTodo = (name) =>
    setLauncherStatus(`${name} integration is on the roadmap — use the Folder scan tab and choose your ${name} install directory.`);

  React.useEffect(() => {
    if (!open || launcherImportBusy) return;
    knownLauncherImportKeys.current = new Set((existingGames || []).flatMap((game) => launcherImportKeys(game)));
  }, [open, existingGames, launcherImportBusy]);

  const isKnownLauncherItem = (item, kind) => launcherImportKeys(item, kind).some((key) => knownLauncherImportKeys.current.has(key));
  const rememberLauncherItem = (item, kind) => launcherImportKeys(item, kind).forEach((key) => knownLauncherImportKeys.current.add(key));
  const launcherLabelFor = (kind) => ({ steam: 'Steam', epic: 'Epic Games', gog: 'GOG Galaxy', ea: 'EA app', ubisoft: 'Ubisoft Connect', battlenet: 'Battle.net', riot: 'Riot Client', xbox: 'Xbox / Game Pass', rockstar: 'Rockstar Games', itch: 'itch.io' }[kind] || kind);
  const launcherApiFor = (kind) => ({ steam: window.api?.scanSteam, epic: window.api?.scanEpic, gog: window.api?.scanGog, ea: window.api?.scanEa, ubisoft: window.api?.scanUbisoft, battlenet: window.api?.scanBattlenet, riot: window.api?.scanRiot, xbox: window.api?.scanXbox, rockstar: window.api?.scanRockstar, itch: window.api?.scanItch }[kind]);

  const requestLauncherImport = (kind) => {
    if (busy || launcherImportBusy || launcherConfirm) return;
    knownLauncherImportKeys.current = new Set((existingGames || []).flatMap((game) => launcherImportKeys(game)));
    const existingCount = (existingGames || []).filter((game) => String(game?.launcher || '').toLowerCase() === kind).length;
    setLauncherConfirm({ stage: 'start', kind, existingCount });
  };

  const importLauncherItems = async (kind, sourceItems) => {
    if (launcherOperation.current) return;
    launcherOperation.current = true;
    const launcherLabel = launcherLabelFor(kind);
    const items = (sourceItems || []).filter((item) => !isKnownLauncherItem(item, kind));
    if (!items.length) {
      launcherOperation.current = false;
      setLauncherStatus(`${launcherLabel} is already imported — no new games were added.`);
      setLauncherConfirm(null);
      return;
    }
    setLauncherConfirm(null);
    setLauncherImportBusy(true);
    setLauncherStatus(`Importing ${items.length} new ${launcherLabel} game${items.length === 1 ? '' : 's'}…`);
    launcherBoundedOperation.current?.cancel('Replaced by a newer launcher import.');
    const operation = createBoundedOperation({ domain: 'launcher-import', total: items.length, timeoutMs: 30_000, task: async ({ isCurrent }) => {
      let imported = 0;
      let failure = '';
      try {
        for (const it of items) {
          if (!isCurrent()) break;
          const entry = launcherEntry(it, kind);
          if (!isKnownLauncherItem(it, kind)) {
            if (!entry.exePath) continue;
            if (!onAccept) throw new Error('Library import handler is unavailable.');
            onAccept(entry);
            rememberLauncherItem(it, kind);
            rememberLauncherItem(entry, kind);
            imported += 1;
          }
          setLauncherStatus(`Imported ${imported}/${items.length} new ${launcherLabel} game${items.length === 1 ? '' : 's'}…`);
        }
      } catch (error) { failure = error?.message || 'Unknown import error'; }
      return { imported, failure, operationCompleted: imported, operationFailed: failure ? Math.max(1, items.length - imported) : 0 };
    } });
    launcherBoundedOperation.current = operation;
    const outcome = await operation.promise;
    const imported = Number(outcome.value?.imported || 0);
    if (outcome.state.status === OPERATION_STATUS.SUCCEEDED) setLauncherStatus(`Done — added ${imported} new ${launcherLabel} games and their category. Use Refresh info to choose artwork and descriptions. Existing entries were left untouched.`);
    else if (outcome.state.status === OPERATION_STATUS.PARTIAL) setLauncherStatus(`Added ${imported} games before import stopped: ${outcome.value?.failure || 'One or more entries could not be added.'}`);
    else setLauncherStatus(operationFailureMessage(outcome.state, 'Launcher import'));
    launcherOperation.current = false;
    setLauncherImportBusy(false);
  };

  const scanLauncherForImport = async (kind) => {
    if (launcherOperation.current) return;
    const run = ++launcherRun.current;
    launcherOperation.current = true;
    const launcherLabel = { steam: 'Steam', epic: 'Epic', gog: 'GOG', itch: 'itch.io' }[kind] || kind;
    setLauncherConfirm(null);
    setLauncherImportBusy(true);
    setLauncherStatus(`Scanning ${launcherLabel}…`);
    const api = launcherApiFor(kind);
    if (!api) { setLauncherStatus('Not available in browser preview.'); launcherOperation.current = false; setLauncherImportBusy(false); return; }
    launcherBoundedOperation.current?.cancel('Replaced by a newer launcher scan.');
    const operation = createBoundedOperation({
      domain: 'launcher-scan', timeoutMs: 32_000,
      task: async () => {
        const result = await boundedLauncherScan(api, 30_000);
        if (!result?.ok) throw Object.assign(new Error(result?.error || `${launcherLabel} is unavailable.`), { code: 'UNAVAILABLE' });
        return result;
      },
    });
    launcherBoundedOperation.current = operation;
    const outcome = await operation.promise;
    if (run !== launcherRun.current) return;
    if (outcome.state.status !== OPERATION_STATUS.SUCCEEDED) {
      const message = outcome.state.status === OPERATION_STATUS.TIMED_OUT
        ? `${launcherLabel} scan timed out. Nothing was added. Try again or choose the install folder.`
        : outcome.state.status === OPERATION_STATUS.CANCELLED
          ? 'Scan cancelled. Late results will not add games.'
          : `Could not scan ${launcherLabel}: ${outcome.state.message || 'Launcher unavailable'}`;
      setLauncherStatus(message);
      launcherOperation.current = false;
      setLauncherImportBusy(false);
      return;
    }
    const r = outcome.value;
    launcherOperation.current = false;
    if (!r?.ok || !r.items?.length) {
      setLauncherStatus(r?.error || `No installed ${kind} games found.`);
      setLauncherImportBusy(false);
      return;
    }
    const existing = r.items.filter((item) => isKnownLauncherItem(item, kind));
    const newItems = r.items.filter((item) => !isKnownLauncherItem(item, kind));
    setLauncherImportBusy(false);
    if (existing.length) {
      setLauncherConfirm({ stage: 'repeat', kind, total: r.items.length, existing: existing.length, newItems });
      return;
    }
    importLauncherItems(kind, newItems);
  };

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/immutability */
  React.useEffect(() => {
    if (!open) {
      launcherRun.current++;
      folderScanRun.current++;
      metadataRun.current++;
      acceptRun.current++;
      launcherBoundedOperation.current?.cancel('Wizard closed.');
      folderBoundedOperation.current?.cancel('Wizard closed.');
      metadataBoundedOperation.current?.cancel('Wizard closed.');
      imageBoundedOperation.current?.cancel('Wizard closed.');
      launcherOperation.current = false;
      setStep(1); setActiveTab('launchers'); setRoot(''); setCandidates([]); setCursor(0);
      setCurrent(null); setResult(null); setIcon(null); setBusy(false);
      setAccepted([]); setQueryOverride(''); setSkipSources([]); setLauncherStatus(''); setLauncherConfirm(null); setLauncherImportBusy(false);
      setWizardStatus('');
      setSkippedExisting(0);
    } else if (prefilledRoot) {
      // Drag-drop opened the Wizard with a specific folder — skip the picker step
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRoot(prefilledRoot);
      setActiveTab('folder');
    }
  }, [open, prefilledRoot]);

  // Auto-scan when the wizard was triggered by a folder drop with autoScan=true
  const autoScanTriggered = React.useRef(false);
  React.useEffect(() => {
    if (!open) { autoScanTriggered.current = false; return; }
    if (autoScan && root && step === 1 && !autoScanTriggered.current) {
      autoScanTriggered.current = true;
      // Small delay so the user sees what's happening before the modal switches to "Scanning…"
      const t = setTimeout(() => { startScan(); }, 250);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, autoScan, root, step]);

  React.useEffect(() => {
    if (step !== 3) return;
    if (candidates.length === 0 || cursor >= candidates.length) return;
    prepCandidate(candidates[cursor]);
  }, [step, cursor, candidates]);
  /* eslint-enable react-hooks/set-state-in-effect, react-hooks/immutability */

  const pickRoot = async () => {
    const p = await window.api?.pickDirectory();
    if (p) setRoot(p);
  };

  const startScan = async () => {
    if (!root) return;
    setActiveTab('folder');
    const run = ++folderScanRun.current;
    folderBoundedOperation.current?.cancel('Replaced by a newer folder scan.');
    setStep(2);
    setBusy(true);
    setWizardStatus(`Scanning ${root}…`);
    const excludes = [
      ...customExcludes,
      // Common launcher directory name fragments — main process filters paths containing any of these
      ...(skipLaunchers.steam   ? ['steamapps', 'Steam\\steamapps', '/Steam/steamapps'] : []),
      ...(skipLaunchers.epic    ? ['Epic Games', 'EpicGamesLauncher'] : []),
      ...(skipLaunchers.ea      ? ['EA Games', 'Origin Games', 'EA Desktop'] : []),
      ...(skipLaunchers.gog     ? ['GOG Galaxy', 'GOG.com'] : []),
      ...(skipLaunchers.ubisoft ? ['Ubisoft', 'Ubisoft Game Launcher'] : []),
      ...(skipLaunchers.battlenet ? ['Battle.net', 'Blizzard Entertainment'] : []),
      ...(skipLaunchers.riot    ? ['Riot Games'] : []),
      ...(skipLaunchers.xbox    ? ['XboxGames'] : []),
      ...(skipLaunchers.rockstar ? ['Rockstar Games'] : []),
      ...(skipLaunchers.itch    ? ['itch\\apps', 'itch apps'] : []),
    ];
    const operation = createBoundedOperation({
      domain: 'wizard-folder-scan',
      timeoutMs: scanDepth === 'deep' ? 55_000 : 32_000,
      task: async () => {
        if (!window.api?.scanDirectory) throw Object.assign(new Error('Folder scanning is available only in the installed NEO-LIB app.'), { code: 'UNAVAILABLE' });
        const found = await window.api.scanDirectory(root, excludes, { deep: scanDepth === 'deep' });
        if (!Array.isArray(found)) throw new Error('Folder scan returned an unreadable result.');
        return { found, operationCompleted: found.length };
      },
    });
    folderBoundedOperation.current = operation;
    const outcome = await operation.promise;
    if (run !== folderScanRun.current) return;
    if (outcome.state.status !== OPERATION_STATUS.SUCCEEDED) {
      setBusy(false);
      setStep(1);
      setWizardStatus(operationFailureMessage(outcome.state, 'Folder scan'));
      return;
    }
    const found = outcome.value?.found || [];
    // De-dupe: filter out games already in the library (by exePath, case-insensitive)
    const known = new Set((existingExePaths || []).map((p) => (p || '').toLowerCase()));
    const fresh = found.filter((cand) => !known.has((cand.exe || '').toLowerCase()));
    const skippedCount = found.length - fresh.length;
    setSkippedExisting(skippedCount);
    setCandidates(fresh);
    setBusy(false);
    setWizardStatus(fresh.length ? `Found ${fresh.length} new item${fresh.length === 1 ? '' : 's'} to review.` : 'No new programs were found in that folder.');
    if (fresh.length === 0) setStep(4);
    else setStep(3);
  };

  const runMetadataLookup = async (cand, query, sources = [], { includeIcon = false } = {}) => {
    if (!cand) return;
    const run = ++metadataRun.current;
    metadataBoundedOperation.current?.cancel('Replaced by a newer metadata lookup.');
    setBusy(true);
    setWizardStatus('Looking up a reviewable match…');
    const operation = createBoundedOperation({
      domain: 'wizard-metadata',
      timeoutMs: 28_000,
      task: async () => {
        if (!window.api?.fetchMetadata) throw Object.assign(new Error('Metadata lookup is available only in the installed NEO-LIB app.'), { code: 'UNAVAILABLE' });
        // Only the initial lookup uses a local product ID. Deliberate re-search
        // and Skip source must still be able to show alternatives for review.
        const exact = includeIcon ? exactMetadataRequest({...cand,name:query}) : null;
        const tasks = [window.api.fetchMetadata(exact || { query, skipSources: sources, geminiKey, aiModel })];
        if (includeIcon) tasks.push(window.api?.extractIcon?.(cand.exe));
        const settled = await Promise.allSettled(tasks);
        const metadata = settled[0];
        if (metadata.status === 'rejected') throw metadata.reason || new Error('Metadata lookup failed.');
        return { metadata: usableMetadata(metadata.value,exact || {}) ? metadata.value : null, icon: includeIcon && settled[1]?.status === 'fulfilled' ? settled[1].value : undefined };
      },
    });
    metadataBoundedOperation.current = operation;
    const outcome = await operation.promise;
    if (run !== metadataRun.current) return;
    setBusy(false);
    if (outcome.state.status !== OPERATION_STATUS.SUCCEEDED) {
      setResult(null);
      setWizardStatus(`${operationFailureMessage(outcome.state, 'Metadata lookup')} You can re-search, skip this entry, or try again.`);
      return;
    }
    if (includeIcon) setIcon(outcome.value?.icon || null);
    setResult(outcome.value?.metadata || null);
    setWizardStatus(outcome.value?.metadata ? '' : 'No match found. You can re-search or accept the local entry without metadata.');
  };

  const prepCandidate = async (cand) => {
    setResult(null);
    setSkipSources([]);
    const guess = cand.folderName || guessNameFromPath(cand.exe);
    // Pre-fill the "Re-search" input with the exe-derived name so users with itch.io / indie
    // games that don't match can immediately tweak the name instead of staring at a blank box.
    setQueryOverride(guess);
    setCurrent(cand);
    setIcon(null);
    await runMetadataLookup(cand, guess, [], { includeIcon: true });
  };

  const reSearch = async () => {
    const q = queryOverride || current?.folderName || '';
    await runMetadataLookup(current, q, skipSources);
  };

  const trySkipCurrentSource = async () => {
    if (!result?.source) return;
    const newSkips = [...new Set([...skipSources, result.source])];
    setSkipSources(newSkips);
    await runMetadataLookup(current, queryOverride || current?.folderName || '', newSkips);
  };

  const acceptCurrent = async () => {
    const run = ++acceptRun.current;
    setBusy(true);
    let coverUrl = result?.portraitImage || result?.capsuleImage || result?.headerImage || null;
    if (coverUrl && coverUrl.startsWith('http')) {
      imageBoundedOperation.current?.cancel('Replaced by a newer image cache request.');
      const operation = createBoundedOperation({
        domain: 'wizard-image-cache', timeoutMs: 12_000,
        task: async () => ({ cached: await window.api?.cacheImage?.(coverUrl, result.name) || '' }),
      });
      imageBoundedOperation.current = operation;
      const outcome = await operation.promise;
      // Artwork caching is an optional convenience: a slow cache may never
      // block accepting the reviewed local game and its remote artwork.
      if (outcome.state.status === OPERATION_STATUS.SUCCEEDED) coverUrl = outcome.value?.cached || coverUrl;
    }
    if (run !== acceptRun.current) return;
    const identity = metadataIdentity(current || {});
    const entry = {
      name: result?.name || current?.folderName,
      exePath: current?.exe,
      // Keep local launcher evidence even after reviewed metadata is applied.
      // External-game Rest Mode needs this bounded install root because clients
      // such as Battle.net can start a child game EXE instead of the bootstrapper.
      installDir: current?.installdir || current?.installDir || '',
      launcher: current?.launcher || result?.source || '',
      launcherProductId: current?.launcherProductId || '',
      icon: result?.icon || icon,
      source: result?.source,
      appid: identity.launcher === 'battlenet' ? undefined : identity.lockedAppid || result?.appid,
      steamAppId: identity.launcher === 'steam' ? identity.lockedAppid : undefined,
      coverUrl: coverUrl || result?.headerImage,
      portraitImage: result?.portraitImage || '',
      headerImage: result?.headerImage,
      background: result?.background,
      shortDescription: result?.shortDescription,
      about: result?.about,
      genres: result?.genres || [],
      genreTags: result?.genreTags || [],
      developers: result?.developers || [],
      publishers: result?.publishers || [],
      releaseDate: result?.releaseDate || '',
      metacritic: result?.metacritic,
      screenshots: result?.screenshots || [],
      website: result?.website || '',
      capabilities: result?.capabilities || [],
      achievementSummary: result?.achievementSummary || null,
    };
    // CRITICAL: persist immediately so games are saved even if the wizard is closed mid-flow.
    if (onAccept) onAccept(entry);
    setAccepted((a) => [...a, entry]);
    advance();
  };

  const cancelFolderScan = () => {
    folderScanRun.current++;
    folderBoundedOperation.current?.cancel('Cancelled by the player.');
    setBusy(false);
    setStep(1);
    setWizardStatus('Folder scan cancelled. Nothing was added.');
  };

  const cancelMetadataLookup = () => {
    metadataRun.current++;
    metadataBoundedOperation.current?.cancel('Cancelled by the player.');
    setBusy(false);
    setWizardStatus('Metadata lookup cancelled. You can re-search or skip this entry.');
  };

  const skipCurrent = () => advance();

  const goBack = () => {
    if (cursor > 0) {
      setCursor(cursor - 1);
      // remove the most recently accepted/skipped entry from accepted if it matches
      setAccepted((a) => a.slice(0, -1));
    }
  };

  const advance = () => {
    const next = cursor + 1;
    if (next >= candidates.length) {
      setStep(4);
      setBusy(false);
    } else {
      setCursor(next);
    }
  };

  const finish = () => {
    onClose();
  };

  // Build the exact-tag-only profile that will be saved on acceptance. The
  // Wizard never infers a genre from a description or folder name.
  const detectedGenreTags = result?.genreTags?.length ? result.genreTags : (result?.genres || []);
  const detectedGenreProfile = detectedGenreTags.length
    ? normalizeGenreProfile({ rawTags: detectedGenreTags, source: result?.source || 'web' })
    : null;
  const detectedGenreGroups = genreDisplayGroups(detectedGenreProfile);

  return (
    <>
    <Modal open={open && !suspended && !launcherConfirm} onClose={onClose} title="Add Games · Wizard" wide testid="wizard-modal">
      <WizardTaskTabs active={activeTab} onChange={setActiveTab} disabled={step !== 1 || busy || launcherImportBusy} />
      {step === 1 && (
        <div className="space-y-4 p-6">
          <div className="flex items-start gap-3 rounded-xl border border-[rgb(var(--accent)/0.3)] bg-[rgb(var(--accent)/0.08)] p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[rgb(var(--accent)/0.16)] text-[rgb(var(--accent))]"><Sparkles size={19} /></span>
            <p className="text-sm leading-relaxed text-ink"><strong className="block font-bold">How would you like to add games?</strong><span className="text-xs text-muted">Pick a route below. NEO-LIB lets you review matches before adding them.</span></p>
          </div>

          <div id="wizard-manual-section" role="tabpanel" aria-labelledby="wizard-tab-manual" hidden={activeTab !== 'manual'} className="rounded-xl border border-[rgb(var(--accent)/0.38)] bg-[rgb(var(--accent)/0.08)] p-4" data-testid="wizard-manual-add-section">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[rgb(var(--accent)/0.2)] text-[rgb(var(--accent))]"><PlusCircle size={23} /></span>
                <div><div className="text-sm font-black text-ink">One game</div><p className="mt-0.5 text-xs text-muted">Pick an EXE or shortcut, then review its details.</p></div>
              </div>
              <button
                data-testid="wizard-add-manual-start-btn"
                onClick={() => { onClose(); onAddManual?.(); }}
                className="inline-flex shrink-0 items-center gap-2 rounded-full hairline px-4 py-2 text-xs font-semibold text-ink hover:border-[rgb(var(--accent)/0.6)] hover:bg-[rgb(var(--accent)/0.10)]"
              >
                <PlusCircle size={13} className="text-[rgb(var(--accent))]" /> Add game manually
              </button>
            </div>
          </div>

          <div id="wizard-retro-section" role="tabpanel" aria-labelledby="wizard-tab-retro" hidden={activeTab !== 'retro'} className="rounded-xl hairline bg-surface/50 p-4" data-testid="wizard-retro-profiles-section">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[rgb(var(--accent-2)/0.15)] text-[rgb(var(--accent-2))]"><Gamepad2 size={24} /></span><div><div className="text-sm font-black text-ink">Retro Library</div><p className="mt-0.5 text-xs text-muted">Choose an emulator and ROM folder for each platform.</p></div></div>
              <button type="button" data-testid="wizard-retro-profiles-toggle" onClick={() => setRetroProfilesOpen((value) => !value)} className="inline-flex shrink-0 items-center gap-2 rounded-full hairline px-4 py-2 text-xs font-semibold text-ink hover:border-[rgb(var(--accent)/0.6)] hover:bg-[rgb(var(--accent)/0.10)]"><Gamepad2 size={13} className="text-[rgb(var(--accent))]" />{retroProfilesOpen ? 'Close profiles' : 'Manage profiles'}</button>
            </div>
            {retroProfilesOpen && <RetroProfilesPanel profiles={retroProfiles} onChange={onRetroProfilesChange} onImportRoms={onImportRoms} onApplyMetadata={onRetroMetadataApply} existingGames={existingGames} sourceVisibleGames={retroVisibleGames} />}
          </div>

          <div id="wizard-external-section" role="tabpanel" aria-labelledby="wizard-tab-external" hidden={activeTab !== 'external'} className="rounded-xl hairline bg-surface/50 p-4" data-testid="wizard-external-roots-section">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[rgb(var(--accent-2)/0.15)] text-[rgb(var(--accent-2))]"><HardDrive size={23} /></span><div><div className="text-sm font-black text-ink">External libraries</div><p className="mt-0.5 text-xs text-muted">Link a drive, NAS or cloud catalogue without copying files.</p></div></div>
              <button type="button" onClick={() => setExternalRootsOpen((value) => !value)} className="inline-flex items-center gap-2 rounded-full hairline px-4 py-2 text-xs font-semibold text-ink hover:border-[rgb(var(--accent)/0.6)]"><FolderCog size={13} />{externalRootsOpen ? 'Close roots' : 'Manage roots'}</button>
            </div>
            {externalRootsOpen && <ExternalLibraryRootsPanel roots={externalLibraryRoots} onChange={onExternalLibraryRootsChange} />}
          </div>

          <div id="wizard-care-section" role="tabpanel" aria-labelledby="wizard-tab-care" hidden={activeTab !== 'care'} className="rounded-lg hairline bg-surface/50 p-4" data-testid="wizard-library-care-section">
            {activeTab==='care'&&<MissingGamesPanel games={maintenanceGames} onRemove={onRemoveMissingGames} onRelocate={onRelocateMissingGame}/>}
            <div className="mb-3 flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[rgb(var(--accent)/0.14)] text-[rgb(var(--accent))]"><RefreshCw size={17} /></span><div><div className="text-sm font-bold text-ink">Care for your library</div><p className="text-[11px] text-muted">Improve games already added.</p></div></div>
            <div className="grid gap-2 sm:grid-cols-3">
              <button
                data-testid="wizard-refresh-missing-btn"
                onClick={() => { onClose(); onRefreshLibrary?.('missing'); }}
                className="flex flex-col items-start rounded-md hairline px-3 py-2 text-left hover:border-[rgb(var(--accent)/0.55)] hover:bg-[rgb(var(--accent)/0.07)]"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink"><Sparkles size={15} className="text-[rgb(var(--accent))]" />Refresh missing info</span>
                <span className="mt-0.5 text-[10.5px] leading-snug text-muted">Updates incomplete or older metadata first.</span>
              </button>
              <button
                data-testid="wizard-refresh-full-btn"
                onClick={() => { onClose(); onRefreshLibrary?.('full'); }}
                className="flex flex-col items-start rounded-md hairline px-3 py-2 text-left hover:border-[rgb(var(--accent-2)/0.55)] hover:bg-[rgb(var(--accent-2)/0.07)]"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink"><RotateCw size={15} className="text-[rgb(var(--accent-2))]" />Full metadata refresh</span>
                <span className="mt-0.5 text-[10.5px] leading-snug text-muted">Opens one scrollable list. Refresh only the games you choose.</span>
              </button>
              <button
                data-testid="wizard-tidy-library-btn"
                onClick={() => onTidyLibrary?.()}
                className="flex flex-col items-start rounded-md hairline px-3 py-2 text-left hover:border-[rgb(var(--accent-2)/0.55)] hover:bg-[rgb(var(--accent-2)/0.07)]"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink"><ListChecks size={15} className="text-[rgb(var(--accent-2))]" />Scan covers & metadata</span>
                <span className="mt-0.5 text-[10.5px] leading-snug text-muted">Audit all games, inspect covers, fix art and review metadata.</span>
              </button>
            </div>
          </div>

          {/* Launcher imports */}
          <div id="wizard-launchers-section" role="tabpanel" aria-labelledby="wizard-tab-launchers" hidden={activeTab !== 'launchers'} className="rounded-lg hairline bg-surface/50 p-4">
            <div className="mb-3 flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[rgb(var(--accent)/0.14)] text-[rgb(var(--accent))]"><LayoutGrid size={17} /></span><div><div className="text-sm font-bold text-ink">Import from a launcher</div><p className="text-[11px] text-muted">Installed games only · confirm before adding</p></div></div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <LauncherBtn kind="steam" label="Steam"       onClick={() => requestLauncherImport('steam')}     disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-steam" />
              <LauncherBtn kind="epic" label="Epic Games"  onClick={() => requestLauncherImport('epic')}      disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-epic" />
              <LauncherBtn kind="gog" label="GOG Galaxy"  onClick={() => requestLauncherImport('gog')}       disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-gog" />
              <LauncherBtn kind="ea" label="EA App"      onClick={() => requestLauncherImport('ea')}        disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-ea" />
              <LauncherBtn kind="ubisoft" label="Ubisoft"     onClick={() => requestLauncherImport('ubisoft')}   disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-ubi" />
              <LauncherBtn kind="battlenet" label="Battle.net"  onClick={() => requestLauncherImport('battlenet')} disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-bnet" />
              <LauncherBtn kind="riot" label="Riot Client" onClick={() => requestLauncherImport('riot')}      disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-riot" />
              <LauncherBtn kind="xbox" label="Xbox / GP"   onClick={() => requestLauncherImport('xbox')}      disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-xbox" />
              <LauncherBtn kind="rockstar" label="Rockstar"    onClick={() => requestLauncherImport('rockstar')}  disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-rockstar" />
              <LauncherBtn kind="itch" label="itch.io"     onClick={() => requestLauncherImport('itch')}      disabled={launcherImportBusy || !!launcherConfirm} testid="launcher-itch" />
            </div>
            {launcherStatus && <div role="status" className="mt-3 text-sm text-ink">{launcherStatus}</div>}
            {launcherImportBusy && <button type="button" className="mt-2 rounded-md hairline px-3 py-2 text-xs" onClick={() => {
              launcherRun.current++;
              launcherBoundedOperation.current?.cancel('Cancelled by the player.');
              launcherOperation.current = false;
              setLauncherImportBusy(false);
              setLauncherStatus('Scan cancelled. Late results will not add games.');
            }}>Cancel scan</button>}
          </div>

          {/* Manual folder pick */}
          <div id="wizard-folder-section" role="tabpanel" aria-labelledby="wizard-tab-folder" hidden={activeTab !== 'folder'} className="rounded-lg hairline bg-surface/50 p-4">
            <div className="mb-3 flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[rgb(var(--accent)/0.14)] text-[rgb(var(--accent))]"><FolderSearch size={17} /></span><div><div className="text-sm font-bold text-ink">Scan a folder or drive</div><p className="text-[11px] text-muted">Find local games, then review each match.</p></div></div>

            {/* Exclude paths */}
            <div className="mb-3 rounded-md hairline bg-panel/40 px-3 py-2">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="text-[10.5px] uppercase tracking-wider text-muted">Skip these paths during scan</div>
                <button
                  data-testid="wizard-add-exclude"
                  onClick={addExclude}
                  type="button"
                  title="Add a folder to skip during scans"
                  aria-label="Add a folder to skip during scans"
                  className="grid h-7 w-7 place-items-center rounded-md border border-[rgb(var(--border))] text-[rgb(var(--accent))] hover:border-[rgb(var(--accent)/0.6)] hover:bg-[rgb(var(--accent)/0.12)]"
                >
                  <PlusCircle size={15} />
                </button>
              </div>
              <div className="space-y-1">
                {[
                  { key: 'steam', label: 'Steam library folders (use launcher import instead)' },
                  { key: 'epic',  label: 'Epic Games install folder' },
                  { key: 'ea',    label: 'EA App / Origin Games folder' },
                  { key: 'gog',   label: 'GOG Galaxy install folder' },
                  { key: 'ubisoft', label: 'Ubisoft Game Launcher folder' },
                  { key: 'battlenet', label: 'Battle.net / Blizzard folders' },
                  { key: 'riot', label: 'Riot Games folder' },
                  { key: 'xbox', label: 'XboxGames folders' },
                  { key: 'rockstar', label: 'Rockstar Games folders' },
                  { key: 'itch', label: 'itch.io install folders' },
                ].map((opt) => (
                  <label key={opt.key} className="flex items-center gap-2 text-[11px] text-muted cursor-pointer hover:text-ink">
                    <input
                      type="checkbox"
                      data-testid={`wizard-skip-${opt.key}`}
                      checked={!!skipLaunchers[opt.key]}
                      onChange={(e) => setSkipLaunchers((s) => ({ ...s, [opt.key]: e.target.checked }))}
                      className="accent-[rgb(var(--accent))]"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
              {customExcludes.length > 0 && (
                <div className="mt-2 space-y-1 border-t hairline pt-2">
                  {customExcludes.map((p, i) => (
                    <div key={i} className="flex items-center gap-2 text-[10.5px] font-mono text-muted">
                      <span className="flex-1 truncate">{p}</span>
                      <button
                        data-testid={`wizard-remove-exclude-${i}`}
                        onClick={() => setCustomExcludes((cs) => cs.filter((_, j) => j !== i))}
                        type="button"
                        title={`Stop skipping ${p}`}
                        aria-label={`Stop skipping ${p}`}
                        className="grid h-6 w-6 shrink-0 place-items-center rounded text-muted/60 hover:bg-red-400/10 hover:text-red-400"
                      >
                        <XIcon size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1 truncate text-sm">
                {root || <span className="text-muted">No folder selected</span>}
              </div>
              <button
                data-testid="wizard-pick-root-btn"
                onClick={pickRoot}
                className="inline-flex items-center gap-2 rounded-full hairline px-3 py-1.5 text-xs hover:border-[rgb(var(--accent)/0.5)] hover:bg-[rgb(var(--accent)/0.08)]"
              >
                <FolderSearch size={13} /> Choose…
              </button>
            </div>

            {/* Scan depth — Fast (default) vs Deep */}
            <div className="mt-3 rounded-md hairline bg-panel/40 px-3 py-2">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="text-[10.5px] uppercase tracking-wider text-muted">Scan depth</div>
                <span className="text-[10px] text-muted/70">
                  {scanDepth === 'fast' ? 'Fast · 5 levels · up to 1500 files' : 'Deep · 10 levels · up to 5000 files'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  data-testid="wizard-scan-fast"
                  onClick={() => setScanDepth('fast')}
                  className={
                    'rounded-md hairline px-2 py-1.5 text-left text-[11.5px] transition-colors ' +
                    (scanDepth === 'fast'
                      ? 'border-[rgb(var(--accent)/0.7)] bg-[rgb(var(--accent)/0.12)] text-ink'
                      : 'text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.4)]')
                  }
                >
                  <div className="font-semibold">Fast scan</div>
                  <div className="text-[10px] text-muted">Good for most game folders. Recommended.</div>
                </button>
                <button
                  data-testid="wizard-scan-deep"
                  onClick={() => setScanDepth('deep')}
                  className={
                    'rounded-md hairline px-2 py-1.5 text-left text-[11.5px] transition-colors ' +
                    (scanDepth === 'deep'
                      ? 'border-[rgb(var(--accent-2)/0.7)] bg-[rgb(var(--accent-2)/0.12)] text-ink'
                      : 'text-muted hover:text-ink hover:border-[rgb(var(--accent-2)/0.4)]')
                  }
                >
                  <div className="font-semibold">Deep scan</div>
                  <div className="text-[10px] text-muted">For nested or modded folder structures. Slower.</div>
                </button>
              </div>
            </div>
          </div>
          <div hidden={activeTab !== 'folder'} className={activeTab === 'folder' ? 'flex justify-end' : 'hidden'}>
            <button
              data-testid="wizard-start-btn"
              disabled={!root}
              onClick={startScan}
              className="neon inline-flex items-center gap-2 rounded-full bg-[rgb(var(--accent))] px-5 py-2 text-xs font-bold text-[rgb(var(--surface))] disabled:opacity-50"
            >
              Start scan <ChevronRight size={13} />
            </button>
          </div>
          {wizardStatus && <div role="status" className="rounded-md border border-[rgb(var(--accent)/0.24)] bg-[rgb(var(--accent)/0.06)] px-3 py-2 text-[11px] leading-relaxed text-muted">{wizardStatus}</div>}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3 p-10 text-center">
          <Loader2 size={28} className="mx-auto animate-spin text-[rgb(var(--accent))]" />
          <div className="font-display text-base">Scanning {root}…</div>
          <div className="text-xs text-muted">{scanDepth === 'deep' ? 'Deep scan can take up to 55 seconds.' : 'Fast scan can take up to 32 seconds.'} You can cancel safely at any time.</div>
          <button type="button" onClick={cancelFolderScan} className="mx-auto rounded-md hairline px-3 py-2 text-xs text-muted hover:text-ink">Cancel scan</button>
        </div>
      )}

      {step === 3 && current && (
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between text-[11px] text-muted">
            <span className="flex items-center gap-2">
              <span>Reviewing <span className="text-ink">{cursor + 1}</span> of {candidates.length}</span>
              {skippedExisting > 0 && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] hairline bg-panel/60"
                  title="These games were already in your library — silently skipped"
                  data-testid="wizard-skipped-existing"
                >
                  {skippedExisting} already imported · skipped
                </span>
              )}
            </span>
            <span>Accepted: {accepted.length}</span>
          </div>

          <div className="grid gap-4 md:grid-cols-[200px_1fr]">
            <div className="space-y-2">
              <div className="aspect-[3/4] overflow-hidden rounded-lg hairline bg-panel">
                <AnimatePresence mode="wait">
                  {result?.capsuleImage || result?.headerImage ? (
                    <motion.img
                      key={result.capsuleImage || result.headerImage}
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      src={result.capsuleImage || result.headerImage}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="skeleton h-full w-full" />
                  )}
                </AnimatePresence>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-muted">
                {icon && <img src={icon} alt="" className="h-5 w-5 rounded" />}
                <span className="truncate" title={current.exe}>{current.folderName}</span>
              </div>
              {/* Folder path + open-folder for quick inspection */}
              <div className="rounded-md hairline bg-panel/40 p-2 space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider text-muted">Detected folder</div>
                <div className="break-all font-mono text-[10.5px] leading-snug text-ink">
                  {shortenPath(current.exe)}
                </div>
                <button
                  data-testid="wizard-open-folder-btn"
                  onClick={() => window.api?.openContainingDir(current.exe)}
                  className="inline-flex items-center gap-1.5 rounded-md hairline px-2 h-6 text-[10.5px] text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.4)]"
                >
                  <FolderOpen size={11} /> Open this folder
                </button>
              </div>
            </div>

            <div className="min-w-0 space-y-3">
              <div>
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted">
                  Detected match
                  {result?.source && (
                    <span className="rounded-full bg-[rgb(var(--accent-2)/0.12)] text-[rgb(var(--accent-2))] hairline border-[rgb(var(--accent-2)/0.35)] px-2 py-0.5 text-[10px]">
                      via {result.source}
                    </span>
                  )}
                </div>
                <div className="font-display text-xl font-semibold">
                  {busy && !result ? '…' : (result?.name || 'No match found')}
                </div>
              </div>
              <p className="text-[12.5px] leading-relaxed text-muted line-clamp-5 min-h-[60px]">
                {result?.shortDescription || result?.about || (busy ? 'Searching…' : 'No description found.')}
              </p>
              {wizardStatus && <div role="status" className="rounded-md border border-[rgb(var(--accent)/0.22)] bg-[rgb(var(--accent)/0.05)] px-3 py-2 text-[10.5px] leading-relaxed text-muted">{wizardStatus}</div>}
              {result?.releaseDate && (
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full hairline px-2 py-0.5 text-[10px] text-muted">Released {result.releaseDate}</span>
                </div>
              )}

              {(detectedGenreGroups.length > 0 || detectedGenreTags.length > 0) && (
                <div className="rounded-lg border border-emerald-400/30 bg-emerald-400/[0.055] p-3 space-y-2.5" data-testid="wizard-genre-profile">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">Detected game identity</div>
                      <div className="mt-0.5 text-[10.5px] text-muted">Saved with this game when accepted. Library categories stay untouched.</div>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-bold tracking-wide text-emerald-300">NEW</span>
                  </div>
                  {detectedGenreGroups.length > 0 ? (
                    <div className="space-y-2">
                      {detectedGenreGroups.map(([label, entries]) => (
                        <div key={label}>
                          <div className="mb-1 text-[9px] uppercase tracking-wider text-muted/80">{label}</div>
                          <div className="flex flex-wrap gap-1">
                            {entries.map((entry) => (
                              <span key={entry.id} className="rounded-full border border-emerald-400/25 bg-emerald-400/[0.09] px-2 py-0.5 text-[10px] text-emerald-200">{entry.label}</span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {detectedGenreTags.slice(0, 10).map((tag) => (
                        <span key={tag} className="rounded-full border border-emerald-400/25 bg-emerald-400/[0.09] px-2 py-0.5 text-[10px] text-emerald-200">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-lg hairline bg-surface/40 p-3 space-y-2">
                <div className="text-[10px] uppercase tracking-wider text-muted">Wrong game? Re-search</div>
                <div className="flex items-center gap-2">
                  <input
                    data-testid="wizard-query-input"
                    value={queryOverride}
                    onChange={(e) => setQueryOverride(e.target.value)}
                    placeholder={current.folderName}
                    className="flex-1 rounded-md bg-panel/60 hairline px-3 h-8 text-xs focus:outline-none focus:border-[rgb(var(--accent)/0.6)]"
                  />
                  <button
                    data-testid="wizard-research-btn"
                    onClick={reSearch}
                    disabled={busy || !current}
                    className="inline-flex items-center gap-1.5 rounded-md hairline px-3 h-8 text-xs hover:border-[rgb(var(--accent)/0.5)] hover:bg-[rgb(var(--accent)/0.08)]"
                  >
                    <Search size={12} /> Re-search
                  </button>
                </div>
                {result?.source && (
                  <button
                    data-testid="wizard-try-other-btn"
                    onClick={trySkipCurrentSource}
                    disabled={busy}
                    className="text-[11px] text-[rgb(var(--accent-2))] hover:underline"
                  >
                    Try a different source (skip {result.source})
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                data-testid="wizard-back-btn"
                disabled={cursor === 0 || busy}
                onClick={goBack}
                className="inline-flex items-center gap-2 rounded-full hairline px-4 py-2 text-xs text-muted hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed"
                title="Go back to the previous candidate"
              >
                <ArrowLeft size={13} /> Back
              </button>
              <button
                data-testid="wizard-skip-btn"
                disabled={busy}
                onClick={skipCurrent}
                className="inline-flex items-center gap-2 rounded-full hairline px-4 py-2 text-xs text-muted hover:text-ink"
              >
                <XIcon size={13} /> Skip
              </button>
              {busy && <button type="button" onClick={cancelMetadataLookup} className="rounded-full hairline px-3 py-2 text-xs text-muted hover:text-ink">Cancel lookup</button>}
            </div>
            <div className="text-[10px] text-muted/70">
              {cursor + 1} / {candidates.length}
            </div>
            <button
              data-testid="wizard-accept-btn"
              onClick={acceptCurrent}
              disabled={busy || !current}
              className="neon inline-flex items-center gap-2 rounded-full bg-[rgb(var(--accent))] px-5 py-2 text-xs font-bold text-[rgb(var(--surface))] disabled:opacity-50"
            >
              <Check size={13} /> Accept &amp; next
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4 p-8 text-center">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring' }}
            className="mx-auto grid h-14 w-14 place-items-center rounded-full hairline neon"
          >
            <Check size={20} className="text-[rgb(var(--accent))]" />
          </motion.div>
          <div className="font-display text-xl">Wizard complete</div>
          <div className="text-sm text-muted">
            Imported <span className="text-ink font-medium">{accepted.length}</span> game{accepted.length !== 1 && 's'}.
            {candidates.length > accepted.length && (
              <> Some weren&apos;t identified — you can add the rest manually below.</>
            )}
            {skippedExisting > 0 && (
              <div className="mt-2 text-[11px] text-muted/80">
                Skipped <span className="text-ink">{skippedExisting}</span> already in your library.
              </div>
            )}
          </div>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              data-testid="wizard-add-manual-btn"
              onClick={() => { onClose(); onAddManual && onAddManual(); }}
              className="inline-flex items-center gap-2 rounded-full hairline px-4 py-2 text-xs text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.5)] hover:bg-[rgb(var(--accent)/0.08)]"
            >
              <PlusCircle size={13} /> Add another manually
            </button>
            <button
              data-testid="wizard-finish-btn"
              onClick={finish}
              className="neon inline-flex items-center gap-2 rounded-full bg-[rgb(var(--accent))] px-5 py-2 text-xs font-bold text-[rgb(var(--surface))]"
            >
              Done <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
    </Modal>
    {typeof document !== 'undefined' && renderForegroundPortal(<AnimatePresence>
      {launcherConfirm && <motion.div className="fixed inset-0 z-[140] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={() => setLauncherConfirm(null)} data-testid="launcher-import-confirm">
        <motion.div className="w-full max-w-md rounded-2xl border border-[rgb(var(--accent)/0.42)] bg-[rgb(var(--panel))] p-5 shadow-2xl" initial={{ scale: 0.96, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.97, y: 4 }} onMouseDown={(event) => event.stopPropagation()}>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[rgb(var(--accent-2))]">Launcher import check</p>
          <h3 className="mt-2 text-lg font-black text-ink">{launcherConfirm.stage === 'start' ? `Import from ${launcherLabelFor(launcherConfirm.kind)}?` : `${launcherLabelFor(launcherConfirm.kind)} was imported before`}</h3>
          {launcherConfirm.stage === 'start' ? <p className="mt-2 text-sm leading-relaxed text-muted">NEO-LIB will scan this launcher&apos;s installed games first, then import only new entries. Nothing starts until you confirm.</p> : <p className="mt-2 text-sm leading-relaxed text-muted">{launcherConfirm.existing} of {launcherConfirm.total} detected game{launcherConfirm.total === 1 ? '' : 's'} are already in NEO-LIB. They will stay untouched.</p>}
          {launcherConfirm.stage === 'start' && launcherConfirm.existingCount > 0 && <p className="mt-3 rounded-lg border border-amber-300/30 bg-amber-300/[0.06] p-2.5 text-[11px] leading-relaxed text-amber-100">This launcher already has {launcherConfirm.existingCount} game{launcherConfirm.existingCount === 1 ? '' : 's'} in your library. You will get a second confirmation after the scan before any new games are added.</p>}
          {launcherConfirm.stage === 'repeat' && launcherConfirm.newItems.length === 0 && <p className="mt-3 rounded-lg border border-[rgb(var(--accent)/0.28)] bg-[rgb(var(--accent)/0.08)] p-2.5 text-[11px] text-ink">Everything found is already imported. There is nothing new to add.</p>}
          <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setLauncherConfirm(null)} className="rounded-lg border border-[rgb(var(--border))] px-3 py-2 text-xs font-bold text-muted hover:text-ink">{launcherConfirm.stage === 'repeat' && launcherConfirm.newItems.length === 0 ? 'Done' : 'Cancel'}</button>{(launcherConfirm.stage === 'start' || launcherConfirm.newItems.length > 0) && <button type="button" onClick={() => launcherConfirm.stage === 'start' ? scanLauncherForImport(launcherConfirm.kind) : importLauncherItems(launcherConfirm.kind, launcherConfirm.newItems)} className="rounded-lg bg-[rgb(var(--accent))] px-3 py-2 text-xs font-black text-[rgb(var(--surface))]">{launcherConfirm.stage === 'start' ? 'Scan launcher' : `Import ${launcherConfirm.newItems.length} new`}</button>}</div>
        </motion.div>
      </motion.div>}
    </AnimatePresence>)}
    </>
  );
}

const LAUNCHER_MARKS = {
  steam: [Gamepad2, '#79b8eb'], epic: [Zap, '#e7e7e7'], gog: [Disc3, '#ba8add'],
  ea: [Sparkles, '#ef8e78'], ubisoft: [Orbit, '#7fc6ee'], battlenet: [Swords, '#7bb8ed'],
  riot: [Crosshair, '#ee787b'], xbox: [XIcon, '#86d096'], rockstar: [Star, '#f0c76d'], itch: [Heart, '#ef8f98'],
};

function LauncherBtn({ kind, label, onClick, disabled = false, testid }) {
  const [Icon, color] = LAUNCHER_MARKS[kind] || [MonitorPlay, '#a4afbf'];
  return (
    <button
      data-testid={testid}
      onClick={onClick}
      disabled={disabled}
      title={`Import installed games from ${label}`}
      aria-label={`Import installed games from ${label}`}
      className="group inline-flex items-center gap-2.5 rounded-lg hairline px-2.5 py-2 text-left text-[11.5px] font-semibold text-ink transition-colors hover:border-[rgb(var(--accent)/0.5)] hover:bg-[rgb(var(--accent)/0.08)] disabled:cursor-wait disabled:opacity-45"
    >
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-transform group-hover:scale-110" style={{ color, backgroundColor: `${color}20` }}><Icon size={17} strokeWidth={2.2} /></span>
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

function shortenPath(p) {
  if (!p) return '';
  // Replace drive letter with simple form, keep last 3 segments
  const parts = p.replace(/\\/g, '/').split('/').filter(Boolean);
  if (parts.length <= 4) return p;
  const tail = parts.slice(-4);
  return tail.join(' / ');
}
