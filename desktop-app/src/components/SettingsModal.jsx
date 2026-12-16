import React from 'react';
import { BUILD_INFO } from '../build-info.mjs';
import { SOUND_PACKS, setSoundPack, playLaunch, playHover } from '../lib/sound';
import {
  Sparkles, Eye, EyeOff, Heart, DownloadCloud, MessageCircle, CheckCircle2, Database, Upload, Trash2, LockKeyhole,
  Settings2, Palette, Volume2, Library, Image, Gamepad2, Boxes, ShieldCheck, HardDrive, Info,
  SlidersHorizontal, PanelLeft, UserRound, Check,
} from 'lucide-react';
import SettingsShell, { SettingsPage as Page, SettingsLink } from './settings/SettingsShell';
import UsagePrivacyNotice from './UsagePrivacyNotice';
import { USAGE_PRIVACY_READY } from '../services/usage-privacy.mjs';
import { DONATE_PAYPAL_URL } from './DonateModal';
import qrUrl from '../assets/donate-qr.png';
import { SettingsSection as Section, PreferenceSwitch as Toggle } from './settings/SettingsControls';
import { hashPin } from '../lib/utils';
import AddonSettings from './addons/AddonSettings';
import RunningGameCheck from './settings/RunningGameCheck';
import RetroConnectionsPanel from './wizard/RetroConnectionsPanel';

export default function SettingsModal({
  initialPage, onOpenThemes, onOpenVisuals, onOpenSidebar, onOpenControllers, onOpenMascot, onOpenModules,
  playingGame, nativePlayingId, open, onClose, settings, setSettings, onShowChangelog, currentVersion = '1.8.13',
  library, onExportLibrary, onImportLibrary, onResetLibrary, onConfirmCategoryRemoval, onRemoveCategories,
}) {
  const setKey = (patch) => setSettings({ ...settings, ...patch });
  const [showKey, setShowKey] = React.useState(false);
  const [showArtworkKey, setShowArtworkKey] = React.useState(false);
  const [autoStart, setAutoStart] = React.useState(false);
  const [startupStatus, setStartupStatus] = React.useState('');
  const testNumber = React.useRef(0);
  const [aiTest, setAiTest] = React.useState({ state: 'idle', message: '' });
  const [categoryRemoval, setCategoryRemoval] = React.useState(null);
  const [categoryPin, setCategoryPin] = React.useState('');
  const [categoryPinError, setCategoryPinError] = React.useState('');
  const [resetBusy,setResetBusy]=React.useState(false),[resetNotice,setResetNotice]=React.useState('');
  const categories = library?.categories || [];
  const removalTarget = categoryRemoval?.queue?.[categoryRemoval.index] || null;

  const finishCategoryRemoval = async (state) => {
    const ids = [...new Set([...state.removableIds, ...state.verifiedIds])];
    if (ids.length) await onRemoveCategories?.(ids);
    setCategoryRemoval(null);
    setCategoryPin('');
    setCategoryPinError('');
  };

  const startCategoryRemoval = async () => {
    if (!categories.length || !onRemoveCategories) return;
    const confirmed = await onConfirmCategoryRemoval?.(categories.length);
    if (!confirmed) return;
    const state = {
      queue: categories.filter((category) => category.private),
      index: 0,
      removableIds: categories.filter((category) => !category.private).map((category) => category.id),
      verifiedIds: [],
    };
    if (!state.queue.length) return finishCategoryRemoval(state);
    setCategoryPin('');
    setCategoryPinError('');
    setCategoryRemoval(state);
  };

  const submitCategoryPin = async () => {
    if (!removalTarget || !/^\d{4}$/.test(categoryPin)) return;
    if (!removalTarget.pinHash || hashPin(categoryPin) !== removalTarget.pinHash) {
      setCategoryPinError('That PIN did not match. This category will stay protected unless its PIN is verified.');
      return;
    }
    const next = { ...categoryRemoval, verifiedIds: [...categoryRemoval.verifiedIds, removalTarget.id], index: categoryRemoval.index + 1 };
    setCategoryPin('');
    setCategoryPinError('');
    if (next.index >= next.queue.length) await finishCategoryRemoval(next);
    else setCategoryRemoval(next);
  };

  const skipProtectedCategory = async () => {
    if (!categoryRemoval) return;
    const next = { ...categoryRemoval, index: categoryRemoval.index + 1 };
    setCategoryPin('');
    setCategoryPinError('');
    if (next.index >= next.queue.length) await finishCategoryRemoval(next);
    else setCategoryRemoval(next);
  };

  React.useEffect(() => {
    let cancelled = false;
    if (open && typeof window !== 'undefined' && window.api?.getAutoStart) {
      setStartupStatus('pending');
      window.api.getAutoStart().then((v) => { if (!cancelled) { setAutoStart(v === true); setStartupStatus(''); } })
        .catch(() => { if (!cancelled) setStartupStatus('Could not check Windows startup.'); });
    }
    return () => { cancelled = true; };
  }, [open]);

  const toggleAutoStart = async () => {
    const next = !autoStart;
    setStartupStatus('pending');
    try {
      const result = await window.api?.setAutoStart?.(next);
      if (!result?.ok) throw new Error();
      setAutoStart(next);
      setStartupStatus('');
    } catch { setStartupStatus('Windows could not change this setting. Try again.'); }
  };
  const testAiKey = async () => {
    if (!settings.geminiKey?.trim()) {
      setAiTest({ state: 'error', message: 'Paste a Gemini API key first.' });
      return;
    }
    if (!window.api?.testGemini) {
      setAiTest({ state: 'error', message: 'AI testing is available in the installed desktop app.' });
      return;
    }
    setAiTest({ state: 'loading', message: 'Testing Gemini with a harmless game lookup…' });
    const request = ++testNumber.current;
    const result = await window.api.testGemini({ apiKey: settings.geminiKey, model: settings.aiModel || 'gemini-2.5-flash' }).catch(() => null);
    if (request !== testNumber.current) return;
    setAiTest(result?.ok
      ? { state: 'ok', message: `Connected · ${result.model} identified ${result.name || 'the test game'}.` }
      : { state: 'error', message: result?.error || 'Gemini could not be reached.' });
  };

  React.useEffect(() => {
    if (open) return;
    setShowKey(false);
    setShowArtworkKey(false);
    setCategoryRemoval(null);
    setCategoryPin('');
    setCategoryPinError('');
    setResetNotice('');
    testNumber.current++;
    setAiTest({ state: 'idle', message: '' });
  }, [open]);

  if (!open) return <SettingsShell open={false} />;
  const go = action => () => { onClose(); action?.(); };

  return (
    <SettingsShell open={open} onClose={onClose} initialPage={initialPage} version={currentVersion}
      onNavigate={() => { setShowKey(false); setShowArtworkKey(false); }}>
      <Page id="general" icon={Settings2} group="Preferences" title="General" summary="Startup, background activity and game detection.">
        <Section title="Startup &amp; closing" keywords="log in startup autostart automatic launch minimise minimize exit quit clock">
          <Toggle
            label="Start with Windows"
            disabled={startupStatus === 'pending'}
            hint="Launch NEO-LIB automatically when you log in."
            value={autoStart}
            onChange={toggleAutoStart}
            testid="opt-autostart"
          />
          {startupStatus && startupStatus !== 'pending' && <p role="alert" className="text-xs text-amber-200">{startupStatus}</p>}
          <Toggle
            label="Close to system tray"
            hint="The close button keeps NEO-LIB running beside the clock. Right-click the tray icon to quit."
            value={!!settings.minimizeToTray}
            onChange={(v) => {
              setKey({ minimizeToTray: v });
              if (window.api?.setMinimizeToTray) window.api.setMinimizeToTray(v);
            }}
            testid="opt-minimize-tray"
          />
        </Section>
        <Section title="Power &amp; gameplay" keywords="launch cinematic animation idle zzz effects game detection check running games tracking playtime launcher steam battle.net sleep performance">
          <Toggle label="Automatic idle power saver" hint="Pause effects after 15 idle minutes without a game. Mascot and news alerts stay active." value={settings.idlePowerSavingEnabled !== false} onChange={(v) => setKey({ idlePowerSavingEnabled: v })} testid="opt-idle-power-saver" />
          <Toggle
            label="Rest NEO-LIB while a game is running"
            hint="Pause effects, sounds and background checks. Playtime tracking stays active."
            value={settings.gameRestMode !== false}
            onChange={(v) => setKey({ gameRestMode: v })}
            testid="opt-game-rest-mode"
          />
          <Toggle label="Cinematic game launches" hint="Show game artwork for 1.5 seconds during launch in Library and Lounge. Skipped with reduced motion or effects off." value={settings.cinematicLaunch !== false} onChange={v => setKey({ cinematicLaunch: v })} testid="opt-cinematic-launch" />
          <RunningGameCheck playingGame={playingGame} nativeId={nativePlayingId} />
        </Section>
      </Page>
      <Page id="personalise" title="Personalise" icon={Palette} summary="Open an editor to customise your desktop experience.">
        <Section title="Appearance" keywords="theme visuals library tweaks sidebar colours colors layout motion font text cursor texture background icons frames order effects artwork lighting banner">
          <SettingsLink icon={Palette} label="Themes" hint="Choose a palette and background for NEO-LIB." onClick={go(onOpenThemes)} />
          <Toggle label="Artwork lighting" hint="Carry colours from the game banner into the Library preview." value={settings.artworkLighting !== false} onChange={v => setKey({ artworkLighting: v })} testid="opt-artwork-lighting" />
          <SettingsLink icon={SlidersHorizontal} label="Library tweaks" hint="Adjust text, spacing, textures, effects and your cursor." onClick={go(onOpenVisuals)} />
          <SettingsLink icon={PanelLeft} label="Sidebar tweaks" hint="Move buttons and adjust their size, colour and spacing." onClick={go(onOpenSidebar)} />
        </Section>
        <Section title="Companion &amp; input" keywords="mascot voice alerts chat fungist fifi controller navigation pads gamepads routes">
          <SettingsLink icon={UserRound} label="Mascot" hint="Choose your companion, voice and notifications." onClick={go(onOpenMascot)} />
          <SettingsLink icon={Gamepad2} label="Controllers" hint="Manage gamepads, navigation and launch routes." onClick={go(onOpenControllers)} />
        </Section>
      </Page>
      <Page id="sounds" title="Sounds" icon={Volume2} summary="Choose how NEO-LIB sounds as you browse and play.">
        <Section title="Interface" keywords="audio hover mute volume launch">
          <Toggle
            label="Enable UI sounds"
            hint="Play a short sound when hovering over controls and launching games."
            value={settings.soundsEnabled !== false}
            onChange={(v) => setKey({ soundsEnabled: v })}
            testid="opt-sounds"
          />
        </Section>
        <Section title="Sound pack" keywords={SOUND_PACKS.map(pack => pack.label).join(' ')}>
          <div className="prefs-packs">
            {SOUND_PACKS.map((p) => (
              <button
                key={p.id}
                data-testid={`sound-pack-${p.id}`}
                onClick={() => {
                  setKey({ soundPack: p.id });
                  setSoundPack(p.id);
                  playLaunch();
                  setTimeout(() => playHover(), 250);
                }}
                type="button" aria-pressed={(settings.soundPack || 'synthwave') === p.id}
              >
                <span>{p.label.split(' (')[0]}</span>
                <small>{p.label.match(/\((.+)\)/)?.[1]}</small>
                {(settings.soundPack || 'synthwave') === p.id && <Check size={16} aria-hidden />}
              </button>
            ))}
          </div>
        </Section>
      </Page>

      <Page id="library" group="Collection" title="Library" icon={Library} summary="Manage your shelves and decide what appears in the Library.">
        <Section title="Games &amp; categories" keywords="delete removal shelves expand collapse confirm sponsored deals ads offers">
          <Toggle
            label="Confirm before removing games"
            hint="Show a dialog when deleting a library entry."
            value={settings.confirmRemove !== false}
            onChange={(v) => setKey({ confirmRemove: v })}
            testid="opt-confirm-remove"
          />
          <Toggle
            label="Categories collapsed by default"
            hint="Turn off to start with shelves expanded."
            value={!!settings.categoriesCollapsedDefault}
            onChange={(v) => setKey({ categoriesCollapsedDefault: v })}
            testid="opt-cats-collapsed"
          />
          <Toggle
            label="Show game deals"
            hint="Show the small sponsored deals strip. Turning it off hides deals without affecting your library or game metadata."
            value={settings.dealsEnabled !== false}
            onChange={(v) => setKey({ dealsEnabled: v })}
            testid="opt-game-deals"
          />
        </Section>
      </Page>
      <Page id="artwork" title="Artwork &amp; AI" icon={Image} summary="Connect optional sources for artwork, game details and chat.">
        <Section title="SteamGridDB artwork" keywords="online art steam grid db catalogue community covers background hero logo icon metadata api key game workshop">
          <p className="mb-2 text-xs leading-relaxed text-muted">
            Search community covers, backgrounds, logos and icons in Game Workshop. You choose which images to save.
          </p>
          <p className="mb-3 text-xs leading-relaxed text-muted">
            To get a key, <a href="#" onClick={(event) => { event.preventDefault(); window.api?.openExternal('https://www.steamgriddb.com/profile/preferences/api'); }} className="font-semibold text-[rgb(var(--accent-2))] hover:underline">log in to SteamGridDB → Preferences → API ↗</a>, then choose <span className="font-semibold text-ink">Generate New API Key</span>.
          </p>
          <div className="relative">
            <input data-testid="settings-steamgriddb-key" type={showArtworkKey ? 'text' : 'password'} value={settings.steamGridDbKey || ''} onChange={(event) => setKey({ steamGridDbKey: event.target.value.trim() })} placeholder="Paste SteamGridDB API key" aria-label="SteamGridDB API key" aria-describedby="steamgriddb-key-status" autoComplete="off" spellCheck={false} className="h-9 w-full rounded-md bg-surface/60 hairline px-3 pr-9 font-mono text-sm focus:border-[rgb(var(--accent)/0.6)] focus:outline-none" />
            <button onClick={() => setShowArtworkKey((value) => !value)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label={showArtworkKey ? 'Hide SteamGridDB key' : 'Show SteamGridDB key'} title={showArtworkKey ? 'Hide' : 'Show'}>{showArtworkKey ? <EyeOff size={13} /> : <Eye size={13} />}</button>
          </div>
          <div id="steamgriddb-key-status" data-testid="settings-steamgriddb-status" role="status" className={`mt-2 rounded-md border px-2.5 py-2 text-[11px] leading-relaxed ${settings.steamGridDbKey?.trim() ? 'border-emerald-400/35 bg-emerald-400/10 text-ink' : 'border-[rgb(var(--border)/0.7)] bg-surface/30 text-muted'}`}>
            {settings.steamGridDbKey?.trim() ? <span className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-300" /><span><strong>Key entered.</strong> Open a game’s <strong>Edit game → Artwork → Online</strong> button to search and preview images. Choose an image, then save the game to use it. The key is checked when you search, so entering it alone does not verify the connection.</span></span> : 'No key entered. Online SteamGridDB artwork search is unavailable until you add one.'}
          </div>
          <p className="mt-2 text-muted">NEO-LIB stores your key locally and sends it to SteamGridDB only for online artwork searches or Search all sources in Find Metadata.</p>
        </Section>
        <Section title="Gemini AI fallback" keywords="google gemini metadata api key test connection ask ai mascot chat fungist fifi">
          <p className="mb-3 text-xs text-muted leading-relaxed">
            Use a{' '}
            <a
              href="#"
              onClick={(e) => { e.preventDefault(); window.api?.openExternal('https://aistudio.google.com/app/apikey'); }}
              className="text-[rgb(var(--accent-2))] hover:underline"
            >Gemini API key</a>{' '}
            for optional game lookups and mascot chat. NEO-LIB stores your key locally and sends it only to Google for Ask AI, Search all sources or mascot chat.
          </p>
          <div className="relative">
            <input
              data-testid="settings-gemini-key"
              type={showKey ? 'text' : 'password'}
              value={settings.geminiKey || ''}
              onChange={(e) => {
                testNumber.current++;
                setAiTest({ state: 'idle', message: '' });
                setKey({ geminiKey: e.target.value.trim() });
              }}
              placeholder="Paste Gemini API key" aria-label="Gemini API key" autoComplete="off" spellCheck={false}
              className="w-full rounded-md bg-surface/60 hairline px-3 h-9 pr-9 text-sm font-mono focus:outline-none focus:border-[rgb(var(--accent)/0.6)]"
            />
            <button
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              aria-label={showKey ? 'Hide Gemini key' : 'Show Gemini key'}
              title={showKey ? 'Hide' : 'Show'}
            >
              {showKey ? <EyeOff size={13} /> : <Eye size={13} />}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" onClick={testAiKey} disabled={aiTest.state === 'loading'} className="prefs-action">
              {aiTest.state === 'loading' ? 'Testing connection…' : 'Test AI connection'}
            </button>
            {aiTest.state !== 'idle' && <span role="status" className={`text-[10px] ${aiTest.state === 'ok' ? 'text-emerald-300' : aiTest.state === 'error' ? 'text-rose-300' : 'text-muted'}`}>{aiTest.message}</span>}
          </div>
        </Section>
      </Page>
      <Page id="retro" title="Retro sources" icon={Gamepad2} keep summary="Connect your retro library and look up artwork for ROMs.">
        <Section title="RomM &amp; ScreenScraper" keywords="screen scraper rom m emulators roms skraper server url api token account region language disconnect credentials password">
          <RetroConnectionsPanel />
        </Section>
      </Page>
      <Page id="addons" title="Addons &amp; modules" icon={Boxes} keep summary="Add community pages or open a separate module window.">
        <Section title="Addons" keywords="add-ons add ons plugins coded pages permissions access import enable install restore uninstall packages addon.json">
          <AddonSettings settings={settings} onChange={setKey} />
        </Section>
        <Section title="Modules" keywords="lounge import official built-in module windows">
          <SettingsLink icon={Boxes} label="Open Modules" hint="Manage Lounge, the official NEO-LIB module, or import your own." onClick={go(onOpenModules)} />
        </Section>
      </Page>

      <Page id="privacy" title="Privacy" icon={ShieldCheck} group="NEO-LIB" summary="Choose what you share and review your consent.">
        <Section title="Optional usage reporting" keywords="data statistics improve analytics consent deletion privacy notice tracking 16 older installation id feedback withdrawal">
          <Toggle label="Help improve NEO-LIB — I am 16 or older" hint="Optional reporting of first-open/setup milestones and meaningful active days, with a random installation ID and app version. No game names, hardware IDs or input history. Only opt in if you are 16 or older. Turning off stops reporting and requests deletion of server usage records, with offline retry." value={USAGE_PRIVACY_READY && settings.usageReportingEnabled === true && settings.usageConsentVersion === 2} disabled={!USAGE_PRIVACY_READY && settings.usageReportingEnabled !== true} onChange={v => setKey({ usageReportingEnabled: v && USAGE_PRIVACY_READY, usageConsentVersion: v && USAGE_PRIVACY_READY ? 2 : 0 })} testid="opt-usage-reporting" />
          <UsagePrivacyNotice />
        </Section>
        <Section title="Discord activity" keywords="status presence rpc social integration">
          <Toggle
            label="Show in Discord status"
            hint="Share games launched through NEO-LIB in your Discord status. Requires the Discord desktop app and a build with Discord support."
            value={settings.discordRpcEnabled !== false}
            onChange={(v) => {
              setKey({ discordRpcEnabled: v });
              if (window.api?.setDiscordRpc) window.api.setDiscordRpc(v);
            }}
            testid="opt-discord-rpc"
          />
        </Section>
      </Page>
      <Page id="backup" title="Backup &amp; reset" icon={HardDrive} summary="Back up your library or restore it from a saved file.">
        <Section title="Library backup" keywords="save all export restore import metadata files">
          <div data-testid="settings-library-management">
            <p>Includes games, metadata, artwork references, categories and Tools. Settings, Home layout and playtime history are stored separately.</p>
            <p className="mt-2">Backups include private category PIN verifiers and are unencrypted. Keep the file somewhere private.</p>
            <div className="prefs-backup">
              <button type="button" data-testid="settings-library-export" onClick={() => onExportLibrary?.()} className="flex w-full items-center gap-2 rounded-lg border border-[rgb(var(--accent)/0.35)] bg-[rgb(var(--accent)/0.07)] px-3 py-2.5 text-left text-xs font-semibold text-ink transition hover:border-[rgb(var(--accent)/0.7)] hover:bg-[rgb(var(--accent)/0.13)]"><Database size={15} className="text-[rgb(var(--accent))]" /> Export library</button>
              <button type="button" data-testid="settings-library-import" onClick={() => onImportLibrary?.()} className="flex w-full items-center gap-2 rounded-lg border border-[rgb(var(--accent-2)/0.32)] bg-[rgb(var(--accent-2)/0.06)] px-3 py-2.5 text-left text-xs font-semibold text-ink transition hover:border-[rgb(var(--accent-2)/0.65)]"><Upload size={15} className="text-[rgb(var(--accent-2))]" /> Import backup</button>
            </div>
          </div>
        </Section>
        <Section title="Remove categories" keywords="delete clear all categories protected private pin shelves">
          <p className="mt-1.5 text-[10px] leading-relaxed text-muted">Games stay in your library. Protected categories stay unless you enter their PIN.</p>
          <button type="button" data-testid="settings-library-remove-categories" disabled={!categories.length || !!categoryRemoval || resetBusy} onClick={startCategoryRemoval} className="mt-3 flex w-full items-center gap-2 rounded-lg border border-amber-300/30 bg-amber-300/[0.045] px-3 py-2.5 text-left text-xs font-semibold text-ink transition hover:border-amber-300/65 disabled:cursor-not-allowed disabled:opacity-45"><LockKeyhole size={15} className="text-amber-200" /> Remove all categories <span className="ml-auto text-[10px] text-muted">{categories.length}</span></button>
          {removalTarget && <div className="mt-2 rounded-lg border border-amber-300/35 bg-amber-300/[0.06] p-3" data-testid="settings-library-category-pin-prompt">
            <p className="text-xs font-semibold text-ink">PIN required · {removalTarget.name}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">This protected category is removed only after its PIN is verified. Skip keeps it.</p>
            <div className="mt-2 flex gap-2"><input type="password" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={categoryPin} onChange={(event) => { setCategoryPin(event.target.value.replace(/\D/g, '').slice(0, 4)); setCategoryPinError(''); }} aria-label={`PIN for ${removalTarget.name}`} data-testid="settings-library-category-pin-input" placeholder="4-digit PIN" className="h-9 min-w-0 flex-1 rounded-md bg-surface/60 px-3 text-center font-mono tracking-[0.35em] outline-none ring-1 ring-[rgb(var(--border))] focus:ring-amber-200/80" />
              <button type="button" disabled={!/^\d{4}$/.test(categoryPin)} onClick={submitCategoryPin} className="rounded-md bg-amber-200 px-3 text-[11px] font-bold text-slate-950 disabled:opacity-45">Verify</button>
            </div>
            {categoryPinError && <p role="alert" className="mt-2 text-[10px] text-rose-200">{categoryPinError}</p>}
            <div className="mt-2 flex items-center justify-between gap-3"><button type="button" onClick={skipProtectedCategory} className="text-[10px] font-semibold text-muted underline decoration-dotted underline-offset-2 hover:text-ink">Skip this category and keep it</button><button type="button" onClick={() => { setCategoryRemoval(null); setCategoryPin(''); setCategoryPinError(''); }} className="text-[10px] text-muted hover:text-ink">Cancel all</button></div>
          </div>}
        </Section>
        <Section title="Reset library" keywords="delete remove clear entire library games tools">
          <p>Remove games, Tools and categories after two typed confirmations. Installed files, Home, settings and playtime history stay in place.</p>
          <button type="button" data-testid="settings-library-reset" disabled={resetBusy || !!categoryRemoval} onClick={async () => {setResetBusy(true);setResetNotice('');try{const result=await onResetLibrary?.();if(result?.error)setResetNotice(result.error);else if(result?.ok)setResetNotice('Library cleared and saved.');}catch{setResetNotice('The reset did not finish. Check your Library before trying again.');}finally{setResetBusy(false);}}} className="mt-2 flex w-full items-center gap-2 rounded-lg border border-rose-400/35 bg-rose-400/[0.055] px-3 py-2.5 text-left text-xs font-semibold text-rose-100 transition hover:border-rose-300/75 hover:bg-rose-400/10"><Trash2 size={15} className="text-rose-300" /> Reset and clear entire library</button>
          {resetNotice&&<p role="status" className="mt-2 text-xs text-rose-100" data-testid="settings-reset-status">{resetNotice}</p>}
        </Section>
      </Page>
      <Page id="about" title="About &amp; updates" icon={Info} summary={`NEO-LIB v${currentVersion}`}>
        <Section title="Version &amp; community" keywords="check for updates latest release github patch notes changelog what’s new discord build metadata folder local data">
          <p className="text-xs text-muted leading-relaxed">
            Game data comes from Steam, GOG, itch.io, VNDB, DLsite, DuckDuckGo and Google. SteamGridDB artwork is optional.
            Library data lives in <span className="font-mono text-ink">%APPDATA%/NEO-LIB</span>.
          </p>
          <div className="mt-2 rounded-md border border-[rgb(var(--border)/0.8)] bg-[rgb(var(--panel)/0.45)] px-2.5 py-2 text-[10px] leading-relaxed text-muted" data-testid="settings-build-info">
            <div><b className="text-ink">Build {BUILD_INFO.id}</b> · {BUILD_INFO.architecture}</div>
            <div className="mt-0.5 font-mono text-[9px]" title={BUILD_INFO.fingerprint || 'Development source'}>
              {BUILD_INFO.revision}{BUILD_INFO.builtAt ? ` · ${new Date(BUILD_INFO.builtAt).toLocaleString()}` : ''}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              data-testid="settings-check-updates-btn"
              onClick={() => {
                const url = 'https://github.com/fufugis/Neo-Lib-Launcher/releases/latest';
                if (window.api?.openExternal) window.api.openExternal(url);
                else window.open(url, '_blank');
              }}
              className="inline-flex items-center gap-2 rounded-md hairline px-3 h-8 text-[12px] text-muted hover:text-ink hover:border-[rgb(var(--accent)/0.6)] hover:bg-[rgb(var(--accent)/0.08)] transition-all"
              title="Opens the latest release page on GitHub"
            >
              <DownloadCloud size={13} className="text-[rgb(var(--accent))]" />
              Check for updates
            </button>
            {onShowChangelog && (
              <button
                data-testid="settings-show-changelog-btn"
                onClick={() => { onClose(); onShowChangelog(); }}
                className="inline-flex items-center gap-2 rounded-md hairline px-3 h-8 text-[12px] text-muted hover:text-ink hover:border-[rgb(var(--accent-2)/0.6)] hover:bg-[rgb(var(--accent-2)/0.08)] transition-all"
                title="See what changed in the latest releases"
              >
                <Sparkles size={13} className="text-[rgb(var(--accent-2))]" />
                What&apos;s new
              </button>
            )}
            <button
              data-testid="settings-discord-btn"
              onClick={() => {
                const url = 'https://discord.gg/spk6QWREk8';
                if (window.api?.openExternal) window.api.openExternal(url);
                else window.open(url, '_blank');
              }}
              className="inline-flex items-center gap-2 rounded-md px-3 h-8 text-[12px] font-bold text-white transition-all hover:scale-[1.03]"
              style={{
                background: 'linear-gradient(135deg, #5865F2 0%, #7289DA 100%)',
                boxShadow: '0 0 10px -3px rgba(88,101,242,0.6)',
              }}
              title="Join the NEO-LIB Discord — submit bugs, suggest features, stay updated"
            >
              <MessageCircle size={13} />
              Join Discord
            </button>
          </div>
        </Section>
        <Section title="Tutorial" keywords="show startup replay tour onboarding guide welcome help">
          <Toggle
            label="Show tutorial on every startup"
            hint="Open the welcome tour whenever NEO-LIB launches."
            value={settings.tutorialAlwaysShow === true}
            onChange={(v) => setKey({ tutorialAlwaysShow: v })}
            testid="opt-tutorial-always"
          />
          <button
            data-testid="opt-tutorial-reopen"
            onClick={() => { setKey({ tutorialSeen: false, tutorialAlwaysShow: settings.tutorialAlwaysShow }); onClose(); }}
            className="prefs-action"
          >
            Replay tutorial now
          </button>
        </Section>
        <Section title="Support NEO-LIB" keywords="donation coffee credits developer paypal qr code">
          <div className="prefs-support">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[13px]">
                <Heart size={14} className="text-[rgb(var(--accent))]" />
                <span>Made with care by <span className="text-ink font-semibold">KenLun</span></span>
              </div>
              <p className="text-[11.5px] text-muted leading-relaxed">
                NEO-LIB is free and ad-light. If it&apos;s saved you time, consider buying me a coffee — it directly funds future updates.
              </p>
              <button
                data-testid="settings-donate-btn"
                onClick={() => { window.api?.openExternal ? window.api.openExternal(DONATE_PAYPAL_URL) : window.open(DONATE_PAYPAL_URL, '_blank'); }}
                className="font-bold text-black hover:opacity-90 transition-opacity"
                style={{
                  background: '#FFD140',
                  borderRadius: '0.25rem',
                  padding: '0 1.5rem',
                  height: '2.25rem',
                  fontFamily: '"Helvetica Neue",Arial,sans-serif',
                  fontSize: '0.875rem',
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer',
                }}
              >
                Buy me a coffee
              </button>
            </div>
            <img src={qrUrl} alt="Donate QR" className="h-28 w-28 rounded-md bg-white p-1.5" />
          </div>
        </Section>
      </Page>
    </SettingsShell>
  );
}
