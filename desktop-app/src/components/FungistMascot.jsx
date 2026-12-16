import { usePageHidden } from '../state/use-page-hidden.mjs';
import React from 'react';
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'framer-motion';
import { Activity, Archive, BellRing, Bot, ChevronRight, GripVertical, Send, Settings2, X } from 'lucide-react';
import { playFungistCue } from '../lib/sound';
import { fungistChatVoiceFor, playMascotVoice, stopMascotVoice } from '../lib/mascotVoice';
import { isLikelyGameProcess, libraryCommandFor, messageFor, noticeCooldownMs, notificationEnabled, shortMemory, shortTime, voiceForNotice, whyFor } from './mascot/fungist-model.mjs';
import FifiAvatar from './FifiAvatar';
import { chatGreeting, companionLook, companionStyle, fitCompanionDock, mascotReaction } from './mascot/attention.mjs';
import { useMascotGlance, useMascotNap } from './mascot/useMascotAttention.mjs';
import useControlClearance from './mascot/useControlClearance.mjs';
import SessionGreeting from './mascot/SessionGreeting';
import MascotCue from './mascot/MascotCue';
import { launchButtonOrigin, launchMascotOffset } from './mascot/launch-placement.mjs';

// Vite's production base is relative (`./`) so these work in both the browser
// and Electron's file:// renderer. Root paths such as `/mascot/...` resolve to
// the wrong place in a packaged EXE and show only an image's fallback text.
const mascotAsset = (filename) => `${import.meta.env.BASE_URL}mascot/${filename}`;
const ASSETS = {
  // The normal dock uses the new 3D render pair. A small separate blink
  // sprite gives the idle loop a real eye-close moment without video/GIF
  // decoding, a canvas, or a continuously-running render surface.
  stand: mascotAsset('fungist-3d-idle.png'),
  blink: mascotAsset('fungist-3d-blink.png'),
  fly: mascotAsset('fungist-3d-fly.png'),
  complete: mascotAsset('fungist-3d-complete.png'),
  sleep: mascotAsset('fungist-3d-sleep.png'),
};

function QuickSetting({ label, value, onChange }) {
  return <div className="flex items-center gap-2 rounded-xl border border-[rgb(var(--border)/0.68)] bg-[rgb(var(--surface)/0.42)] px-2.5 py-2"><span className="min-w-0 flex-1 text-[10px] font-bold text-ink">{label}</span><button type="button" role="switch" aria-label={label} aria-checked={value} data-testid="mascot-quick-toggle" onClick={() => onChange?.(!value)} className={`relative h-6 w-11 shrink-0 overflow-hidden rounded-full border border-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-2))] ${value ? 'bg-[rgb(var(--accent))]' : 'bg-[rgb(var(--border)/0.8)]'}`}><span className={`absolute left-0 top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,.42)] transition-transform ${value ? 'translate-x-5' : 'translate-x-[3px]'}`} /></button></div>;
}

/**
 * Fungist uses compact transparent pose assets rather than video/GIF playback.
 * His docked motion is a deliberately slow transform and sparse pose swaps;
 * all of it stops because the whole companion is removed in Rest Mode.
 */
export default function FungistMascot({
  mascotId = 'fungist',
  effectsLevel = 2,
  enabled = true,
  resting = false,
  startupBlocked = false,
  healthState = 'checking',
  newsAlert = null,
  favouriteUpdate = null,
  appUpdate = null,
  activity = null,
  sessionRecap = null,
  onMajorNotice,
  notificationSettings = {},
  onOpenHealth,
  externalRunningGame = null,
  onScanRunningGame,
  onEnableExternalRest,
  onOpenNews,
  onOpenGame,
  onOpenAppUpdate,
  onDismissNews,
  onAskAi,
  onOpenSettings,
  onOpenMascot,
  inbox = [],
  chatHistory = [],
  onSaveChatHistory,
  onClearChatHistory,
  onRecordNotice,
  onClearInbox,
  onUpdatePreferences,
  aiReady = false,
  aiModel = 'Gemini 2.5 Flash',
  soundsEnabled = true,
  voiceEnabled = true,
  voiceVolume = 72,
  mascotSize = 100,
  completion = null,
  launchCelebration = null,
  welcomeKey = 0,
  dockPosition = null,
  contextPosition = null,
  onOpenHome,
  libraryGames = [],
  onLaunchRequested,
  onReportBug,
}) {
  const pageHidden = usePageHidden();
  resting = resting || startupBlocked;
  const selectedMascot = mascotId === 'fifi' ? 'fifi' : 'fungist';
  const mascotScale = Math.max(0.7, Math.min(1.45, Number(mascotSize || 100) / 100));
  const mascotName = selectedMascot === 'fifi' ? 'FiFi' : 'Fungist';
  const mascotPortrait = selectedMascot === 'fifi' ? `${import.meta.env.BASE_URL}mascot/fifi/poses/fifi-idle-v1.png` : ASSETS.stand;
  const playVoice = React.useCallback((id, options = {}) => playMascotVoice(id, { ...options, mascotId: selectedMascot }), [selectedMascot]);
  const [notice, setNotice] = React.useState(null);
  const [chatOpen, setChatOpen] = React.useState(false);
  const [question, setQuestion] = React.useState('');
  const [asking, setAsking] = React.useState(false);
  const [blinking, setBlinking] = React.useState(false);
  const [arrived, setArrived] = React.useState(false);
  const [completing, setCompleting] = React.useState(false);
  const [smiling, setSmiling] = React.useState(false);
  const [reply, setReply] = React.useState(null);
  const [chatHeight, setChatHeight] = React.useState(390);
  const chatRef = React.useRef(null);
  const bodyRef = React.useRef(null);
  const prefersStill = useReducedMotion();
  const still = effectsLevel <= 0 || prefersStill;
  const active = enabled && !resting && !pageHidden;
  const [spokenLine, setSpokenLine] = React.useState(null);
  const [teamNewsReaction, setTeamNewsReaction] = React.useState(false);
  React.useEffect(() => {
    if (!active) { setTeamNewsReaction(false); return undefined; }
    let timer;
    const react = () => {
      setTeamNewsReaction(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTeamNewsReaction(false), 3600);
    };
    window.addEventListener('neolib:team-news', react);
    window.addEventListener('neolib:calendar-reminder', react);
    return () => { window.removeEventListener('neolib:team-news', react); window.removeEventListener('neolib:calendar-reminder', react); window.clearTimeout(timer); };
  }, [active]);
  const [hovering, setHovering] = React.useState(false);
  const shownGreeting = React.useRef(null);
  const [showWhy, setShowWhy] = React.useState(false);
  const [contextOpen, setContextOpen] = React.useState(false);
  const [contextTab, setContextTab] = React.useState('inbox');
  const [completionMessage, setCompletionMessage] = React.useState('');
  const [runningGameScan, setRunningGameScan] = React.useState({ state: 'idle', message: '' });
  const [backgroundCheck, setBackgroundCheck] = React.useState({ state: 'idle', message: '', cpu: [], memory: [], likelyGame: null });
  const [viewport, setViewport] = React.useState(() => ({ width: typeof window === 'undefined' ? 1280 : window.innerWidth, height: typeof window === 'undefined' ? 800 : window.innerHeight }));
  // Fungist has one user-owned "home perch" within the lower-right dock. All
  // dramatic flight targets are temporary offsets from this saved position.
  const clampDockPosition = React.useCallback((value) => fitCompanionDock(value, viewport, mascotScale), [viewport, mascotScale]);
  const [dock, setDock] = React.useState(() => clampDockPosition(dockPosition));
  const clampContextPosition = React.useCallback((value) => {
    const maxLeft = Math.max(0, viewport.width - 378);
    const maxUp = Math.max(0, viewport.height - 250);
    return {
      x: Math.max(-maxLeft, Math.min(0, Math.round(Number(value?.x) || 0))),
      y: Math.max(-maxUp, Math.min(0, Math.round(Number(value?.y) || 0))),
    };
  }, [viewport.height, viewport.width]);
  const [contextDock, setContextDock] = React.useState(() => clampContextPosition(contextPosition));
  const contextDragControls = useDragControls();
  const lastNoticeAt = React.useRef(new Map());
  const smileTimer = React.useRef(null);
  const chatScrollRef = React.useRef(null);
  const chatThinkingTimer = React.useRef(null);
  const spokenLineTimer = React.useRef(null);
  const startupWelcomePlayed = React.useRef(false);
  const dockDrag = React.useRef(null);
  const dockDragCleanup = React.useRef(null);
  const suppressDockClick = React.useRef(false);

  React.useEffect(() => {
    if (!dockDrag.current) setDock(clampDockPosition(dockPosition));
  }, [dockPosition?.x, dockPosition?.y, clampDockPosition]);
  React.useEffect(() => {
    setContextDock(clampContextPosition(contextPosition));
  }, [contextPosition?.x, contextPosition?.y, clampContextPosition]);

  React.useEffect(() => {
    if (!active) {
      setHovering(false);
      dockDrag.current = null;
      dockDragCleanup.current?.();
    }
    return () => dockDragCleanup.current?.();
  }, [active]);

  const beginDockDrag = React.useCallback((event) => {
    // Dragging is a quiet docking adjustment, not an alternative interaction
    // while Fungist is deliberately flying to an alert/chat/launch target.
    if (event.button !== 0 || launchCelebration?.key || chatOpen || notice?.level === 'major') return;
    suppressDockClick.current = false;
    dockDragCleanup.current?.();
    dockDrag.current = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, start: dock, moved: false };
    const move = (moveEvent) => {
      const drag = dockDrag.current;
      if (!drag || moveEvent.pointerId !== drag.pointerId) return;
      const next = clampDockPosition({ x: drag.start.x + moveEvent.clientX - drag.clientX, y: drag.start.y + moveEvent.clientY - drag.clientY });
      if (Math.abs(next.x - drag.start.x) > 4 || Math.abs(next.y - drag.start.y) > 4) drag.moved = true;
      setDock(next);
    };
    let cleanup = () => {};
    const finish = (upEvent) => {
      const drag = dockDrag.current;
      if (!drag || upEvent.pointerId !== drag.pointerId) return;
      dockDrag.current = null;
      cleanup();
      if (drag.moved) {
        suppressDockClick.current = true;
        setDock((current) => {
          const saved = clampDockPosition(current);
          onUpdatePreferences?.({ fungistDockPosition: saved });
          return saved;
        });
      }
    };
    cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (dockDragCleanup.current === cleanup) dockDragCleanup.current = null;
    };
    dockDragCleanup.current = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }, [chatOpen, clampDockPosition, dock, launchCelebration?.key, notice?.level, onUpdatePreferences]);

  React.useEffect(() => {
    const resize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const candidate = messageFor({ healthState, newsAlert, favouriteUpdate, appUpdate, activity, notificationSettings });
  React.useEffect(() => {
    if (resting || !enabled) { setNotice(null); setChatOpen(false); setContextOpen(false); return; }
    if (!candidate) { setNotice(null); return; }
    const now = Date.now();
    const lastShown = lastNoticeAt.current.get(candidate.key) || 0;
    if (now - lastShown < noticeCooldownMs(candidate)) return;
    lastNoticeAt.current.set(candidate.key, now);
    setShowWhy(false);
    if (candidate.level === 'major' && onMajorNotice) {
      setNotice(null);
      onRecordNotice?.({ ...candidate, createdAt: now });
      onMajorNotice(candidate);
      return;
    }
    setNotice(candidate);
    onRecordNotice?.({ ...candidate, createdAt: now });
  }, [candidate?.key, enabled, resting]);

  // The greeting is deliberately renderer-only. It runs after the intro has
  // finished and never calls launch, scan, external-link, or launcher APIs.
  // A real health/news alert still takes priority over a friendly hello.
  React.useEffect(() => {
    if (!welcomeKey || shownGreeting.current === welcomeKey) return;
    shownGreeting.current = welcomeKey;
    if (!enabled || resting || candidate) return;
    setNotice({ key: `welcome-${welcomeKey}`, level: 'minor', kind: 'welcome', title: 'Welcome back to NEO-LIB', body: 'Your library is ready whenever you are. I will keep an eye on the small things.', action: 'Open Home' });
    const timer = window.setTimeout(() => {
      setNotice((current) => current?.key === `welcome-${welcomeKey}` ? null : current);
    }, 6_000);
    return () => window.clearTimeout(timer);
  }, [welcomeKey, enabled, resting, candidate?.key]);

  // The actual greeting has a stricter lifetime than a normal notice: once
  // per application window. sessionStorage survives a renderer repaint or
  // hot reload but is cleared when the desktop window is closed.
  React.useEffect(() => {
    if (!welcomeKey || !enabled || resting || startupWelcomePlayed.current || !soundsEnabled || !voiceEnabled) return;
    const storageKey = `neolib-${selectedMascot}-startup-welcome-played`;
    try {
      if (window.sessionStorage.getItem(storageKey) === '1') {
        startupWelcomePlayed.current = true;
        return;
      }
      window.sessionStorage.setItem(storageKey, '1');
    } catch {
      // The in-memory guard still protects environments where session storage
      // is unavailable.
    }
    startupWelcomePlayed.current = true;
    playVoice('welcome', { volume: voiceVolume, cooldownMs: 0, priority: true });
  }, [welcomeKey, enabled, resting, soundsEnabled, voiceEnabled, voiceVolume, playVoice, selectedMascot]);

  React.useEffect(() => {
    if (!contextOpen) return undefined;
    const closeIfOutside = (event) => {
      if (event.target.closest?.('[data-testid="fungist-context"]') || event.target.closest?.('[data-testid="fungist-mascot"]')) return;
      setContextOpen(false);
    };
    document.addEventListener('pointerdown', closeIfOutside);
    return () => document.removeEventListener('pointerdown', closeIfOutside);
  }, [contextOpen]);

  const launching = Boolean(launchCelebration?.key);
  const aside = useControlClearance(active && !launching && !chatOpen && !contextOpen && !notice
    && !spokenLine && !completing && !sessionRecap && notificationEnabled(notificationSettings, 'clearControls'),
    bodyRef, dockDrag, viewport.width, viewport.height, mascotScale);
  const free = !aside && active && !launching && !chatOpen && !contextOpen && !notice
    && !spokenLine && !teamNewsReaction && !completing && !smiling;
  const greeting = free && sessionRecap;
  const restingDock = greeting ? fitCompanionDock(dock, viewport, mascotScale, true) : dock;
  const glance = useMascotGlance(free && !hovering && !greeting && notificationEnabled(notificationSettings, 'glances'), bodyRef);
  const sleeping = useMascotNap(free && !hovering && !greeting && notificationEnabled(notificationSettings, 'idleNap'));

  // The companion settles just above the actual conversation, even as
  // messages, the API hint or a larger text setting change its height.
  React.useLayoutEffect(() => {
    if (!active || !chatOpen || !chatRef.current) return;
    const panel = chatRef.current;
    const measure = () => setChatHeight(panel.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [active, chatOpen]);

  React.useEffect(() => {
    if (!chatOpen || !active || asking) { setReply(null); return; }
    if (!reply) return;
    const timer = window.setTimeout(() => setReply(null), 2100);
    return () => window.clearTimeout(timer);
  }, [reply, chatOpen, active, asking]);

  // FiFi's rig already handles its own eyelids.
  React.useEffect(() => {
    if (!active || selectedMascot === 'fifi' || still || sleeping) { setBlinking(false); return; }
    let blinkTimer;
    let reopenTimer;
    const blink = () => {
      setBlinking(true);
      reopenTimer = window.setTimeout(() => { setBlinking(false); blinkTimer = window.setTimeout(blink, 4_200 + Math.round(Math.random() * 3_300)); }, 150);
    };
    blinkTimer = window.setTimeout(blink, 2_700 + Math.round(Math.random() * 2_800));
    return () => { window.clearTimeout(blinkTimer); window.clearTimeout(reopenTimer); };
  }, [active, selectedMascot, still, sleeping]);

  // Voice clips may be started by the companion itself, the launch flow, the
  // support action, Settings previews, or the tutorial. They all publish the
  // same small event, so Fungist always shows the exact line he is delivering
  // instead of becoming a disembodied background voice.
  const canSpeak = enabled && !pageHidden && (!resting || launching);
  React.useEffect(() => {
    setSpokenLine(null);
    if (!canSpeak) return;
    const showSpeech = (event) => {
      const line = event.detail;
      if (!line?.speech || line.mascotId !== selectedMascot) return;
      window.clearTimeout(spokenLineTimer.current);
      setSpokenLine(line);
      spokenLineTimer.current = window.setTimeout(() => setSpokenLine(null), Number(line.durationMs) || 3_800);
    };
    window.addEventListener('neolib-mascot-speaking', showSpeech);
    return () => {
      window.removeEventListener('neolib-mascot-speaking', showSpeech);
      window.clearTimeout(spokenLineTimer.current);
    };
  }, [canSpeak, selectedMascot]);

  React.useEffect(() => {
    if (notice?.level !== 'major') { setArrived(false); return undefined; }
    const timer = window.setTimeout(() => setArrived(true), 620);
    return () => window.clearTimeout(timer);
  }, [notice?.key, notice?.level]);

  React.useEffect(() => {
    const completionKey = completion?.key || 0;
    const isLibraryAddition = /^added\s*·/i.test(String(completion?.label || ''));
    const preferenceKey = isLibraryAddition ? 'libraryAdditions' : 'completion';
    if (!completionKey || resting || !enabled || !notificationEnabled(notificationSettings, preferenceKey)) { setCompleting(false); return undefined; }
    setCompleting(true);
    setCompletionMessage(String(completion?.label || 'Action completed'));
    if (soundsEnabled && voiceEnabled) {
      const label = String(completion?.label || '').toLowerCase();
      playVoice(/all|every|library-wide|bulk/.test(label) ? 'all-finished' : /easy|quick|simple/.test(label) ? 'easy' : 'nice-good-job', { volume: voiceVolume, cooldownMs: 10_000 });
    } else if (soundsEnabled) playFungistCue('completed-ding');
    const timer = window.setTimeout(() => { setCompleting(false); setCompletionMessage(''); }, 1_850);
    return () => window.clearTimeout(timer);
  }, [completion?.key, completion?.label, enabled, resting, soundsEnabled, voiceEnabled, voiceVolume, notificationSettings?.completion]);

  React.useEffect(() => () => {
    window.clearTimeout(smileTimer.current);
    window.clearTimeout(chatThinkingTimer.current);
    window.clearTimeout(spokenLineTimer.current);
    stopMascotVoice();
  }, []);

  React.useEffect(() => {
    if (!chatOpen || !active) {
      window.clearTimeout(chatThinkingTimer.current);
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      if (chatScrollRef.current) chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [chatOpen, active, chatHistory.at(-1)?.id, asking]);

  const soundedNotice = React.useRef('');
  React.useEffect(() => {
    if (!notice || !soundsEnabled || soundedNotice.current === notice.key) return;
    soundedNotice.current = notice.key;
    // The post-intro greeting above owns welcome audio. Do not replace it
    // with another voice or a generic cue through the alert pipeline.
    if (notice.kind === 'welcome') return;
    const voice = voiceForNotice(notice);
    if (voice && voiceEnabled) playVoice(voice, { volume: voiceVolume, priority: notice.level === 'major' || notice.kind === 'app-update' });
    else playFungistCue(notice.level === 'major' ? 'warning' : notice.kind === 'health' ? 'attention' : 'hey');
  }, [notice?.key, notice?.kind, notice?.level, soundsEnabled, voiceEnabled, voiceVolume]);

  // A launch gets its short send-off even if the game has entered Rest Mode.
  if (pageHidden) return null;
  if (!enabled || (resting && !launchCelebration?.key)) return null;
  const major = notice?.level === 'major';
  // The dock is 18px from the right and 116px from the bottom. Moving by this
  // exact viewport-relative delta gives a genuine fly-to-centre / fly-home
  // motion without a video, timer, or continuously running animation.
  const flyX = Math.round(71 - viewport.width / 2 - dock.x);
  const flyY = Math.round(44 - viewport.height / 2 - dock.y);
  // Centre the companion over the 380px chat at right 20px, with a 12px gap.
  const chatFlyX = Math.round(18 - 210 + 80 * mascotScale - dock.x);
  const chatFlyY = Math.max(116 + 172 * mascotScale + 8 - viewport.height, 116 - chatHeight - 32) - dock.y;
  const launchOrigin = launchCelebration?.origin;
  const launchOffset = launchMascotOffset(launchOrigin, viewport, mascotScale);
  const launchFlyX = launchOffset.x - dock.x;
  const launchFlyY = launchOffset.y - dock.y;
  // The thinking voice clip can outlast the request.
  const speech = !asking && spokenLine?.id === 'thinking' ? null : spokenLine;
  const speaking = Boolean(speech);
  const checking = notice?.kind === 'health' && (runningGameScan.state === 'checking' || backgroundCheck.state === 'checking');
  const reaction = aside ? 'listening' : greeting ? (greeting.milestone ? 'celebrate' : 'greeting') : mascotReaction({
    major, arrived, launching, checking, asking, reply, chatOpen, drafting: !!question.trim(),
    notice, teamNewsReaction, completing, spokenLine: speech, hovering, contextOpen, smiling, sleeping, glance,
  });
  const style = companionStyle(selectedMascot, reaction, notificationEnabled(notificationSettings, 'personalities'));
  const { mood, pose, x, y } = companionLook(reaction, glance, blinking);
  const portraitMood = mood === 'greeting' ? 'wave' : ['thinking', 'concern', 'alert', 'celebrate'].includes(mood) ? mood : 'listening';
  const chatPortrait = selectedMascot === 'fifi' ? mascotAsset(`fifi/poses/fifi-${portraitMood}-v1.png`)
    : ASSETS[pose === 'blink' ? 'stand' : pose];
  const displayNotice = notice && (!chatOpen || major) && !launching;
  const chatStatus = asking ? 'Thinking…' : reply === 'answered' ? 'Reply ready'
    : reply === 'failed' ? 'Couldn’t complete that' : question.trim() ? 'Ready to send'
    : aiReady ? aiModel : 'Local commands';

  const act = () => {
    if (!notice) {
      setChatOpen(true);
      if (soundsEnabled && voiceEnabled && !chatHistory.length) playVoice('chat-open', { volume: voiceVolume, cooldownMs: 12_000 });
      return;
    }
    if (notice.kind === 'health') onOpenHealth?.();
    if (notice.kind === 'news') { onOpenNews?.(newsAlert); onDismissNews?.(); }
    if (notice.kind === 'game-update') onOpenGame?.(favouriteUpdate?.id);
    if (notice.kind === 'app-update') onOpenAppUpdate?.();
    if (notice.kind === 'welcome') onOpenHome?.();
    if (soundsEnabled && voiceEnabled) playVoice('lets-do-this', { volume: voiceVolume, cooldownMs: 9_000 });
    else if (soundsEnabled) playFungistCue('good-ding');
    setSmiling(true);
    window.clearTimeout(smileTimer.current);
    smileTimer.current = window.setTimeout(() => setSmiling(false), 1_350);
    setNotice(null);
  };

  const dismiss = () => {
    if (notice?.kind === 'news') onDismissNews?.();
    setShowWhy(false);
    setNotice(null);
  };
  const toggleWhy = () => {
    setShowWhy((value) => {
      const next = !value;
      if (next && soundsEnabled && voiceEnabled) playVoice('what-is-this', { volume: voiceVolume, cooldownMs: 10_000 });
      return next;
    });
  };
  const updateQuickNotifications = (patch) => onUpdatePreferences?.({ fungistNotifications: { ...notificationSettings, ...patch } });
  const scanRunningGame = async () => {
    if (!onScanRunningGame || runningGameScan.state === 'checking') return;
    setRunningGameScan({ state: 'checking', message: 'Checking your local library games…' });
    const result = await onScanRunningGame();
    if (result?.active && result?.game) {
      setRunningGameScan({ state: 'found', message: `${result.game.name} is running from another launcher. I can put NEO-LIB into low-usage Rest Mode until it closes.`, game: result.game });
      return;
    }
    setRunningGameScan({ state: result?.ok ? 'empty' : 'error', message: result?.message || 'I could not check running games right now.' });
  };
  const enableLowUsage = () => {
    const game = runningGameScan.game || externalRunningGame;
    const result = onEnableExternalRest?.(game);
    if (!result?.ok) setRunningGameScan({ state: 'error', message: result?.message || 'I could not enable Rest Mode for that game.' });
  };
  const inspectBackgroundApps = async () => {
    if (backgroundCheck.state === 'checking') return;
    if (!window.api?.inspectGamingPerformance) {
      setBackgroundCheck({ state: 'error', message: 'This Windows performance check is only available in the NEO-LIB desktop app.', cpu: [], memory: [], likelyGame: null });
      return;
    }
    setBackgroundCheck({ state: 'checking', message: 'Reading the heaviest Windows apps…', cpu: [], memory: [], likelyGame: null });
    try {
      const result = await window.api.inspectGamingPerformance();
      if (!result?.ok) throw new Error(result?.error || 'Windows performance details are unavailable.');
      const usable = (Array.isArray(result.processes) ? result.processes : []).filter((item) => !item?.protected && String(item?.name || '').toLowerCase() !== 'neolib');
      const cpu = [...usable].sort((a, b) => Number(b.cpuPercent || 0) - Number(a.cpuPercent || 0)).slice(0, 3);
      const memory = [...usable].sort((a, b) => Number(b.memoryBytes || 0) - Number(a.memoryBytes || 0)).slice(0, 3);
      const likelyGame = [...usable].filter(isLikelyGameProcess).sort((a, b) => (Number(b.memoryBytes || 0) + Number(b.cpuPercent || 0) * 1024 ** 3) - (Number(a.memoryBytes || 0) + Number(a.cpuPercent || 0) * 1024 ** 3))[0] || null;
      setBackgroundCheck({
        state: 'done', cpu, memory, likelyGame,
        message: likelyGame ? `${likelyGame.name} looks like the active game or game client.` : 'Here are the heaviest apps Windows can see right now.',
      });
    } catch (error) {
      setBackgroundCheck({ state: 'error', message: error?.message || 'I could not read Windows performance details right now.', cpu: [], memory: [], likelyGame: null });
    }
  };
  const submit = async (event) => {
    event.preventDefault();
    const text = question.trim();
    if (!text || asking) return;
    const sentAt = Date.now();
    const userMessage = { id: `user-${sentAt}`, role: 'user', text, createdAt: sentAt };
    const nextHistory = [...chatHistory, userMessage].slice(-80);
    onSaveChatHistory?.(nextHistory);
    setQuestion('');
    setReply(null);
    const command = libraryCommandFor(text, libraryGames);
    if (command) {
      setReply(command.game ? 'answered' : 'failed');
      const commandReply = { id: `fungist-${Date.now()}`, role: 'assistant', text: command.text, action: command.game ? { type: 'launch', gameId: command.game.id, label: command.actionLabel } : null, createdAt: Date.now() };
      onSaveChatHistory?.([...nextHistory, commandReply].slice(-80));
      if (soundsEnabled && voiceEnabled) playVoice(command.game ? 'sure-yeah' : 'ouff', { volume: voiceVolume, cooldownMs: 8_000 });
      return;
    }
    setAsking(true);
    if (soundsEnabled && voiceEnabled) playVoice(fungistChatVoiceFor(text), { volume: voiceVolume, cooldownMs: 8_000 });
    chatThinkingTimer.current = window.setTimeout(() => {
      if (soundsEnabled && voiceEnabled) playVoice('thinking', { volume: voiceVolume, cooldownMs: 10_000 });
    }, 850);
    try {
      const result = await onAskAi?.(text, chatHistory, libraryGames);
      const failed = !result?.ok || !result.text;
      setReply(failed ? 'failed' : 'answered');
      const replyText = result?.ok
        ? (result.text || 'The oracle heard you, but no answer arrived.')
        : `${result?.error || 'My signal is cloudy right now.'} If this keeps happening, please use the Feedback button at the top of NEO-LIB to send a bug report.`;
      onSaveChatHistory?.([...nextHistory, {
        id: `fungist-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        action: failed ? { type: 'feedback', label: 'Report a bug' } : null,
        createdAt: Date.now(),
      }].slice(-80));
    } catch {
      setReply('failed');
      if (soundsEnabled && voiceEnabled) playVoice('more-drama', { volume: voiceVolume, priority: true, cooldownMs: 8_000 });
      onSaveChatHistory?.([...nextHistory, {
        id: `fungist-${Date.now()}`,
        role: 'assistant',
        text: 'The signal is cloudy right now. If it keeps happening, please send a bug report with the Feedback button at the top of NEO-LIB.',
        action: { type: 'feedback', label: 'Report a bug' },
        createdAt: Date.now(),
      }].slice(-80));
    }
    finally { window.clearTimeout(chatThinkingTimer.current); setAsking(false); }
  };

  const launchFromChat = async (message, event) => {
    const game = (libraryGames || []).find((item) => item.id === message?.action?.gameId);
    if (!game || !onLaunchRequested) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const origin = launchButtonOrigin(rect);
    if (!window.api?.armGameLaunch) { onLaunchRequested(game, '', origin); return; }
    const armed = await window.api.armGameLaunch();
    if (!armed?.ok) {
      setReply('failed');
      onSaveChatHistory?.([...chatHistory, { id: `fungist-${Date.now()}`, role: 'assistant', text: armed?.error || 'I could not confirm that launch. Please press the button again.', createdAt: Date.now() }].slice(-80));
      return;
    }
    onLaunchRequested(game, armed.token, origin);
  };

  return (
    <>
      <motion.div
        className={`pointer-events-none fixed ${chatOpen || launching ? 'z-[88]' : 'z-[85]'}`}
        initial={false}
        animate={major ? { x: dock.x + flyX, y: dock.y + flyY } : launching ? { x: dock.x + launchFlyX, y: dock.y + launchFlyY } : chatOpen ? { x: dock.x + chatFlyX, y: dock.y + chatFlyY } : { x: restingDock.x + (aside?.x || 0), y: restingDock.y + (aside?.y || 0) }}
        transition={still ? { duration: 0 } : { type: 'spring', stiffness: 210, damping: 24, mass: 0.72 }}
        data-testid="fungist-mascot"
        data-clearing-control={aside ? 'true' : undefined}
        // Keep the companion clear of the permanent Friends / sponsored rail.
        style={{ right: 18, bottom: 116 }}
      >
        <div className="pointer-events-auto relative flex flex-col items-end" style={{pointerEvents:launching || aside ? 'none' : undefined}}>
          <AnimatePresence>
            {displayNotice && (
              <motion.section
                initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className={`mb-2 w-[min(390px,calc(100vw-32px))] overflow-hidden rounded-2xl border shadow-2xl ${major ? 'bg-[rgb(var(--panel)/0.98)]' : 'bg-[rgb(var(--panel)/0.95)] backdrop-blur-xl'}`}
                style={{ borderColor: major ? 'rgb(251 75 92 / 0.85)' : 'rgb(var(--accent) / 0.62)', boxShadow: major ? '0 25px 90px -18px rgba(0,0,0,.9), 0 0 48px -14px rgba(251,75,92,.85)' : '0 18px 55px -20px rgba(0,0,0,.85), 0 0 26px -10px rgb(var(--accent)/.8)' }}
              >
                <div className="flex items-start gap-3 px-4 pb-3 pt-4">
                  <div className="min-w-0 flex-1"><p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[rgb(var(--accent-2))]">{major ? `${mascotName} needs you` : `A note from ${mascotName}`}</p><h2 className="mt-1.5 text-[16px] font-black leading-snug text-ink">{notice.title}</h2><p className="mt-1.5 text-[13px] leading-relaxed text-muted">{notice.body}</p>{showWhy && <p className="mt-2.5 rounded-lg border border-[rgb(var(--accent)/0.2)] bg-[rgb(var(--accent)/0.06)] px-3 py-2 text-[11.5px] leading-relaxed text-muted">{whyFor(notice)}</p>}</div>
                  <button type="button" onClick={dismiss} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted hover:bg-white/10 hover:text-ink" aria-label={`Dismiss ${mascotName}`}><X size={16} /></button>
                </div>
                {notice.kind === 'health' && (
                  <div className="border-t border-[rgb(var(--border)/0.56)] px-3.5 py-2.5">
                    {runningGameScan.state === 'found' || externalRunningGame ? (
                      <div className="rounded-xl border border-emerald-300/35 bg-emerald-300/[0.08] px-2.5 py-2">
                        <p className="text-[10px] font-bold leading-relaxed text-ink">{runningGameScan.state === 'found' ? runningGameScan.message : `${externalRunningGame.name} is running from another launcher.`}</p>
                        <button type="button" onClick={enableLowUsage} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-2.5 py-1.5 text-[9.5px] font-black text-emerald-950 shadow-lg">Enable low usage until it closes <ChevronRight size={12} /></button>
                      </div>
                    ) : (
                      <button type="button" onClick={scanRunningGame} disabled={runningGameScan.state === 'checking'} className="inline-flex items-center gap-1.5 rounded-lg border border-[rgb(var(--accent)/0.42)] bg-[rgb(var(--accent)/0.09)] px-2.5 py-1.5 text-[9.5px] font-black text-[rgb(var(--accent-2))] disabled:opacity-55"><Bot size={12} className={runningGameScan.state === 'checking' ? 'animate-pulse' : ''} />{runningGameScan.state === 'checking' ? 'Scanning local games…' : 'Is a game running?'}</button>
                    )}
                    {(runningGameScan.state === 'empty' || runningGameScan.state === 'error') && <p className="mt-1.5 text-[9px] leading-relaxed text-muted">{runningGameScan.message}</p>}
                    <div className="mt-2 border-t border-[rgb(var(--border)/0.45)] pt-2">
                      <button type="button" onClick={inspectBackgroundApps} disabled={backgroundCheck.state === 'checking'} className="inline-flex items-center gap-1.5 rounded-lg border border-[rgb(var(--accent)/0.42)] bg-[rgb(var(--accent)/0.09)] px-2.5 py-1.5 text-[9.5px] font-black text-[rgb(var(--accent-2))] disabled:opacity-55"><Activity size={12} className={backgroundCheck.state === 'checking' ? 'animate-pulse' : ''} />{backgroundCheck.state === 'checking' ? 'Checking background apps…' : 'Check background apps'}</button>
                      {backgroundCheck.state === 'done' && (
                        <div className="mt-2 rounded-xl border border-[rgb(var(--border)/0.66)] bg-[rgb(var(--surface)/0.42)] px-2.5 py-2">
                          <p className="text-[9.5px] font-bold leading-relaxed text-ink">{backgroundCheck.message}</p>
                          {backgroundCheck.likelyGame && <p className="mt-1 text-[9px] text-emerald-300"><span className="font-black">Likely game/client:</span> {backgroundCheck.likelyGame.name} · {shortMemory(backgroundCheck.likelyGame.memoryBytes)} RAM · {Math.round(Number(backgroundCheck.likelyGame.cpuPercent || 0))}% CPU</p>}
                          <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-[8.5px] leading-relaxed text-muted">
                            <div><span className="font-black uppercase tracking-wide text-[rgb(var(--accent-2))]">CPU</span><p className="truncate" title={backgroundCheck.cpu[0]?.name}>{backgroundCheck.cpu[0] ? `${backgroundCheck.cpu[0].name} · ${Math.round(Number(backgroundCheck.cpu[0].cpuPercent || 0))}%` : 'Nothing notable'}</p></div>
                            <div><span className="font-black uppercase tracking-wide text-[rgb(var(--accent-2))]">RAM</span><p className="truncate" title={backgroundCheck.memory[0]?.name}>{backgroundCheck.memory[0] ? `${backgroundCheck.memory[0].name} · ${shortMemory(backgroundCheck.memory[0].memoryBytes)}` : 'Nothing notable'}</p></div>
                          </div>
                          <p className="mt-1.5 text-[8.5px] leading-relaxed text-muted/85">Read-only Windows process snapshot. It works even when a game was never added to NEO-LIB.</p>
                        </div>
                      )}
                      {backgroundCheck.state === 'error' && <p className="mt-1.5 text-[9px] leading-relaxed text-rose-300">{backgroundCheck.message}</p>}
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-[rgb(var(--border)/0.7)] px-4 py-3"><button type="button" onClick={toggleWhy} className="text-[11px] font-bold text-[rgb(var(--accent-2))] hover:underline">{showWhy ? 'Hide explanation' : 'Why this appeared'}</button><button type="button" onClick={act} className="inline-flex min-h-9 items-center gap-2 rounded-xl bg-[rgb(var(--accent))] px-4 py-2 text-[12px] font-black text-[rgb(var(--surface))] shadow-lg"><span>{notice.action}</span><ChevronRight size={14} /></button></div>
              </motion.section>
            )}
          </AnimatePresence>

          {greeting && <SessionGreeting key={greeting.key} recap={greeting} personality={style.personality} />}
          <AnimatePresence>
            {hovering && !greeting && !aside && !notice && !spokenLine && !chatOpen && !launching && !completing && !contextOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 3, scale: 0.98 }}
                transition={{ duration: 0.14, ease: 'easeOut' }}
                className="relative mb-1 max-w-[min(190px,calc(100vw-28px))] rounded-lg border border-[rgb(var(--accent)/0.35)] bg-[rgb(var(--panel)/0.92)] px-2.5 py-1.5 text-right text-[10px] font-medium text-ink shadow-md backdrop-blur-md"
                data-testid="fungist-hover-tip"
              >
                Talk to {mascotName}
                <span aria-hidden="true" className="absolute -bottom-1 right-6 h-2 w-2 rotate-45 border-b border-r border-[rgb(var(--accent)/0.35)] bg-[rgb(var(--panel))]" />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {speech && !chatOpen && !displayNotice && !launching && !completing && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="relative mb-2 w-fit max-w-[310px] rounded-2xl border border-[rgb(var(--accent)/0.42)] bg-[rgb(var(--panel)/0.95)] px-4 py-2.5 text-left shadow-lg backdrop-blur-md"
                style={{ boxShadow: '0 8px 20px -14px rgba(0,0,0,.82)' }}
                data-testid="fungist-speech"
              >
                <p className="text-[13px] font-medium leading-relaxed text-ink">{speech.speech}</p>
                <span aria-hidden="true" className="absolute -bottom-1 right-6 h-2 w-2 rotate-45 border-b border-r border-[rgb(var(--accent)/0.42)] bg-[rgb(var(--panel))]" />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {completing && !notice && !chatOpen && !launching && <motion.div initial={{ opacity: 0, y: 6, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: 0.97 }} className="mb-1 max-w-[260px] rounded-xl border border-emerald-300/35 bg-[rgb(var(--panel)/0.92)] px-3 py-2 text-right shadow-xl backdrop-blur-lg"><p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-300">{speech?.speech || 'Nice work'}</p><p className="mt-0.5 text-[10.5px] font-bold text-ink">{completionMessage}</p></motion.div>}
          </AnimatePresence>

          <AnimatePresence>
            {launching && <motion.div initial={{ opacity: 0, y: 8, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: 0.9 }} className="mb-1 max-w-[220px] rounded-xl border border-emerald-300/40 bg-[rgb(var(--panel)/0.94)] px-3 py-2 text-right shadow-xl backdrop-blur-lg"><p className="text-[9px] font-black uppercase tracking-[0.16em] text-emerald-300">{speech?.speech || 'Time to play!'}</p><p className="mt-0.5 text-[10px] font-bold text-ink">{launchCelebration?.gameName || 'Your game'} is launching</p></motion.div>}
          </AnimatePresence>

          <div
            className="relative shrink-0"
            style={{ width: `${160 * mascotScale}px`, height: `${172 * mascotScale}px` }}
            ref={bodyRef}
            data-testid="mascot-scaled-body"
          >
          <div className="absolute bottom-0 right-0" style={{ transform: `scale(${mascotScale})`, transformOrigin: 'right bottom' }}>
          <button
            type="button"
            onPointerDown={beginDockDrag}
            onClick={(event) => {
              if (suppressDockClick.current) { suppressDockClick.current = false; event.preventDefault(); return; }
              setHovering(false);
              setChatOpen((open) => !open);
            }}
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
            onContextMenu={(event) => { event.preventDefault(); setChatOpen(false); setContextTab('inbox'); setContextOpen(true); }}
            aria-label={`Talk to ${mascotName}`}
            data-news-reaction={teamNewsReaction || undefined}
            data-mascot-reaction={reaction}
            data-personality={style.personality}
            data-still={still ? 'true' : undefined}
            data-speaking={speaking || undefined}
            aria-expanded={chatOpen}
            className="mascot-perch relative grid h-[172px] w-[160px] cursor-grab place-items-end bg-transparent p-0 focus:outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-2))]"
            style={{ '--look-x': x, '--look-y': y }}
          >
            <span aria-hidden="true" className="mascot-floor" />
            <span className="mascot-actor" data-character={selectedMascot} aria-hidden="true">
              {selectedMascot === 'fifi' ? <FifiAvatar
                mood={mood}
                motion={still ? 'reduced' : effectsLevel >= 3 ? 'full' : 'balanced'}
                rest={sleeping}
                fx={Math.max(0, Math.min(1, Number(effectsLevel || 0) / 4))}
                energy={major || launching || completing ? 1 : speaking || chatOpen ? 0.72 : 0.38}
                particles={speech ? speech.particles : style.particles}
                speaking={speaking}
                gesture={speech ? speech.gesture : style.gesture || (reaction === 'answered' ? 'nod' : undefined)}
                lookX={x}
                lookY={y}
                size={160}
                className="relative"
              /> : <span className="mascot-fungist">
                <img data-mascot-pose={pose} src={ASSETS[pose]} alt="" draggable="false" />
                {pose === 'stand' && <span className="mascot-eyes" style={{ '--iris-art': `url("${ASSETS.stand}")` }}><i /><i /></span>}
              </span>}
            </span>
            <MascotCue reaction={reaction} />
          </button>
          </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {contextOpen && (
          <motion.aside drag dragListener={false} dragControls={contextDragControls} dragMomentum={false} dragElastic={0} dragConstraints={{ left: Math.min(0, -Math.max(0, viewport.width - 378) - contextDock.x), right: Math.max(0, -contextDock.x), top: Math.min(0, -Math.max(0, viewport.height - 250) - contextDock.y), bottom: Math.max(0, -contextDock.y) }} onDragEnd={(_event, info) => setContextDock((current) => { const saved = clampContextPosition({ x: current.x + info.offset.x, y: current.y + info.offset.y }); onUpdatePreferences?.({ fungistContextPosition: saved }); return saved; })} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.17 }} className="fixed bottom-5 right-5 z-[87] w-[min(350px,calc(100vw-28px))] overflow-hidden rounded-2xl border border-[rgb(var(--accent)/0.58)] bg-[rgb(var(--panel)/0.97)] shadow-2xl backdrop-blur-xl" style={{ x: contextDock.x, y: contextDock.y, boxShadow: '0 25px 85px -25px rgba(0,0,0,.95), 0 0 38px -16px rgb(var(--accent)/.75)' }} data-testid="fungist-context">
            <header onPointerDown={(event) => contextDragControls.start(event)} className="flex cursor-move items-center gap-2 border-b border-[rgb(var(--border)/0.72)] bg-[rgb(var(--accent)/0.08)] px-3.5 py-2.5"><GripVertical size={14} className="shrink-0 text-[rgb(var(--accent-2))]" /><img src={mascotPortrait} alt="" className="h-8 w-8 object-contain" /><div className="min-w-0 flex-1"><h2 className="text-[12px] font-black">{mascotName}</h2><p className="text-[9.5px] text-muted">Inbox and quick settings · drag to move</p></div><button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => setContextOpen(false)} className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-white/10 hover:text-ink" aria-label={`Close ${mascotName} menu`}><X size={14} /></button></header>
            <div className="flex gap-1 border-b border-[rgb(var(--border)/0.72)] px-2.5 py-2"><button type="button" onClick={() => setContextTab('inbox')} className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] font-bold ${contextTab === 'inbox' ? 'bg-[rgb(var(--accent)/0.14)] text-ink' : 'text-muted hover:text-ink'}`}><Archive size={12} />Inbox {inbox.length ? `(${inbox.length})` : ''}</button><button type="button" onClick={() => setContextTab('quick')} className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] font-bold ${contextTab === 'quick' ? 'bg-[rgb(var(--accent)/0.14)] text-ink' : 'text-muted hover:text-ink'}`}><Settings2 size={12} />Quick settings</button></div>
            {contextTab === 'inbox' ? <div className="max-h-[330px] overflow-y-auto p-2.5">{inbox.length ? <><div className="mb-2 flex items-center justify-between gap-2"><p className="text-[9.5px] text-muted">Recent {mascotName} notices. Newer events stay at the top.</p><button type="button" onClick={onClearInbox} className="shrink-0 text-[9px] font-bold text-[rgb(var(--accent-2))] hover:underline">Clear</button></div><div className="space-y-1.5">{inbox.slice(0, 30).map((item, index) => <article key={`${item.key}-${item.createdAt}-${index}`} className="rounded-xl border border-[rgb(var(--border)/0.68)] bg-[rgb(var(--surface)/0.42)] px-2.5 py-2"><div className="flex items-start gap-2"><BellRing size={12} className="mt-0.5 shrink-0 text-[rgb(var(--accent-2))]" /><div className="min-w-0 flex-1"><p className="text-[10px] font-bold text-ink">{item.title}</p><p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">{item.body}</p><p className="mt-1 text-[8.5px] font-medium uppercase tracking-wide text-muted/75">{shortTime(item.createdAt)}</p></div></div></article>)}</div></> : <div className="grid min-h-36 place-items-center rounded-xl border border-dashed border-[rgb(var(--border)/0.75)] px-5 text-center"><div><Archive size={18} className="mx-auto text-[rgb(var(--accent-2))]" /><p className="mt-2 text-[11px] font-bold text-ink">Nothing missed</p><p className="mt-1 text-[9.5px] leading-relaxed text-muted">{mascotName} will keep a short history of the notices shown to you.</p></div></div>}</div> : <div className="space-y-2.5 p-2.5"><QuickSetting label={`Show ${mascotName}`} value={enabled} onChange={(value) => onUpdatePreferences?.({ fungistEnabled: value })} /><QuickSetting label="PC alerts" value={notificationEnabled(notificationSettings, 'pcHigh') || notificationEnabled(notificationSettings, 'pcCheck')} onChange={(value) => updateQuickNotifications({ pcHigh: value, pcCheck: value })} /><QuickSetting label="News and updates" value={notificationEnabled(notificationSettings, 'favouriteNews') || notificationEnabled(notificationSettings, 'favouriteUpdates') || notificationEnabled(notificationSettings, 'appUpdates')} onChange={(value) => updateQuickNotifications({ favouriteNews: value, favouriteUpdates: value, appUpdates: value })} /><QuickSetting label="Completion celebrations" value={notificationEnabled(notificationSettings, 'completion')} onChange={(value) => updateQuickNotifications({ completion: value })} /><button type="button" onClick={() => { onUpdatePreferences?.({ fungistEnabled: true }); setContextOpen(false); (onOpenMascot || onOpenSettings)?.(); }} className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[rgb(var(--accent)/0.42)] bg-[rgb(var(--accent)/0.08)] px-3 py-2 text-[10px] font-black text-[rgb(var(--accent))] hover:bg-[rgb(var(--accent)/0.15)]"><Settings2 size={12} />Open full NEO-LIB Mascot settings</button></div>}
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {chatOpen && (
          <motion.aside ref={chatRef} initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.18 }} className="fixed bottom-5 right-5 z-[86] w-[min(380px,calc(100vw-28px))] overflow-hidden rounded-2xl border border-[rgb(var(--accent)/0.62)] bg-[rgb(var(--panel)/0.96)] shadow-2xl backdrop-blur-xl" style={{ boxShadow: '0 25px 85px -25px rgba(0,0,0,.95), 0 0 38px -16px rgb(var(--accent)/.75)' }} data-testid="fungist-chat">
            <header className="flex items-center gap-2.5 border-b border-[rgb(var(--border)/0.72)] bg-[rgb(var(--accent)/0.06)] px-3.5 py-3">
              <img src={chatPortrait} alt="" className="h-10 w-10 object-contain" />
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-bold leading-tight">{mascotName}</h2>
                <p className="mt-1 truncate text-[11px] text-muted">
                  <span role="status" className="font-semibold text-[rgb(var(--accent-2))]">{chatStatus}</span> · {libraryGames.length} visible {libraryGames.length === 1 ? 'game' : 'games'}
                </p>
              </div>
              {chatHistory.length > 0 && <button type="button" onClick={onClearChatHistory} className="rounded-md px-1.5 py-1 text-[11px] font-semibold text-muted hover:bg-white/10 hover:text-ink" title={`Clear local ${mascotName} chat history`}>Clear</button>}
              <button type="button" onClick={() => setChatOpen(false)} className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-white/10 hover:text-ink" aria-label={`Close ${mascotName} chat`}><X size={16} /></button>
            </header>
            <div ref={chatScrollRef} style={{ maxHeight: `clamp(100px, calc(100dvh - ${270 + 172 * mascotScale}px), 340px)` }} className="min-h-[min(12rem,16vh)] space-y-2.5 overflow-y-auto px-3.5 py-3" data-testid="fungist-chat-history">
              {!chatHistory.length && <div className="py-2 text-[12px] leading-relaxed text-muted">
                <p className="font-semibold text-ink">{chatGreeting(style.personality, aiReady)}</p>
                <p className="mt-1">Try “Launch a random game” or type “Launch” followed by a title. I’ll wait for your confirmation.</p>
              </div>}
              {chatHistory.map((message) => <div key={message.id || `${message.role}-${message.createdAt}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[88%] break-words rounded-2xl border px-3 py-2 text-[12px] leading-relaxed whitespace-pre-wrap ${message.role === 'user' ? 'border-[rgb(var(--accent)/0.42)] bg-[rgb(var(--accent)/0.14)] text-ink' : 'border-[rgb(var(--border)/0.72)] bg-[rgb(var(--surface)/0.48)] text-muted'}`}><p className={`mb-0.5 text-[8px] font-black uppercase tracking-[0.16em] ${message.role === 'user' ? 'text-[rgb(var(--accent-2))]' : 'text-[rgb(var(--accent))]'}`}>{message.role === 'user' ? 'You' : mascotName}</p>{message.text}{message.action?.type === 'launch' && <button type="button" data-neolib-launch="true" onClick={(event) => launchFromChat(message, event)} className="mt-2 flex w-fit max-w-full items-center rounded-lg bg-[rgb(var(--accent))] px-2.5 py-1.5 text-[10px] font-black text-[rgb(var(--surface))] shadow-lg">{message.action.label || 'Launch game'}</button>}{message.action?.type === 'feedback' && <button type="button" onClick={() => { setChatOpen(false); onReportBug?.(); }} className="mt-2 inline-flex items-center rounded-lg border border-[rgb(var(--accent)/0.55)] bg-[rgb(var(--accent)/0.13)] px-2.5 py-1.5 text-[10px] font-black text-[rgb(var(--accent))] shadow-lg hover:bg-[rgb(var(--accent)/0.22)]">{message.action.label || 'Report a bug'}</button>}</div></div>)}
              {!aiReady && !chatHistory.length && <button type="button" onClick={onOpenSettings} className="text-left text-[11px] font-semibold text-[rgb(var(--accent-2))] hover:underline">Connect Gemini for questions and recommendations</button>}
            </div>
            <form onSubmit={submit} className="border-t border-[rgb(var(--border)/0.72)] p-2.5">
              {speech && <p className="mb-2 line-clamp-2 text-[11px] font-medium text-ink" title={speech.speech}>{speech.speech}</p>}
              <div className="flex items-end gap-2"><textarea aria-label={`Message ${mascotName}`} value={question} onChange={(e) => { setQuestion(e.target.value); setReply(null); }} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder={aiReady ? `Ask ${mascotName} about your library…` : 'Try “Launch a random game”'} maxLength={1800} rows={2} disabled={asking} className="min-h-[42px] min-w-0 flex-1 resize-none rounded-lg border border-[rgb(var(--border)/0.85)] bg-[rgb(var(--surface)/0.68)] px-3 py-2 text-[11px] text-ink outline-none placeholder:text-muted focus:border-[rgb(var(--accent)/0.72)] disabled:cursor-not-allowed disabled:opacity-55" /><button type="submit" disabled={!question.trim() || asking} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[rgb(var(--accent))] text-[rgb(var(--surface))] disabled:opacity-45" title={`Send to ${mascotName}`}>{asking ? <Bot size={14} /> : <Send size={14} />}</button></div><div className="mt-2 flex items-center justify-between gap-2"><span className="text-[9px] text-muted">Local launch commands work without AI. AI questions share visible game names/tags/ratings/playtime only after you press Send.</span><button type="button" onClick={onOpenSettings} className="inline-flex shrink-0 items-center gap-1 text-[9px] font-bold text-[rgb(var(--accent-2))] hover:underline"><Settings2 size={10} />AI settings</button></div></form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
