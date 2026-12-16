import { usePageHidden } from '../state/use-page-hidden.mjs';
import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronUp, CircleAlert, CircleCheck, Gauge, MemoryStick, RefreshCw, Rocket } from 'lucide-react';
import OptimizeCenter from './OptimizeCenter';

// A footer label does not need a live-monitor cadence. Fifteen seconds keeps
// it useful without repeatedly waking Electron and forcing a render during a
// normal desktop session. The manual refresh still remains immediate.
const POLL_INTERVAL_MS = 15_000;

function usageLevel(value) {
  if (!Number.isFinite(value)) return 'checking';
  if (value >= 85) return 'high';
  if (value >= 65) return 'medium';
  return 'low';
}

function readiness(health) {
  const cpu = health?.cpuPercent;
  const ram = health?.ramPercent;
  if (!Number.isFinite(cpu) || !Number.isFinite(ram)) return 'checking';
  if (cpu >= 85 || ram >= 85) return 'high';
  if (cpu >= 65 || ram >= 65) return 'check';
  return 'ready';
}

const STATUS = {
  checking: { title: 'CHECKING PC', color: '#93a4bd', Icon: RefreshCw },
  ready: { title: 'GAME READY', color: '#4ade80', Icon: CircleCheck },
  check: { title: 'CHECK YOUR PC', color: '#fbbf24', Icon: CircleAlert },
  high: { title: 'HIGH USAGE', color: '#fb4b5c', Icon: CircleAlert },
  resting: { title: 'NEO-LIB RESTING', color: '#60a5fa', Icon: CircleCheck },
};

// The status rail may sit over artwork, texture, or a bright Mid theme. Keep
// green/amber/red health text crisp without changing the intended state colour.
const HEALTH_TEXT_SHADOW = 'var(--health-shadow, 0 1px 2px rgba(0, 0, 0, 0.65))';

/** Full-width Library footer overlay. It intentionally sits above the game rows. */
export default function SystemHealthBar({ resting = false, runningGameName = '', restReason = '', games = [], onStatusChange, openRequest = 0 }) {
  const [open, setOpen] = React.useState(false);
  const [optimizeOpen, setOptimizeOpen] = React.useState(false);
  const [health, setHealth] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const refreshingRef = React.useRef(false);
  const lastRead = React.useRef(0);

  const refresh = React.useCallback(async ({ manual = false } = {}) => {
    if (refreshingRef.current || (!manual && Date.now() - lastRead.current < POLL_INTERVAL_MS - 100)) return;
    if (!window.api?.getSystemHealth) {
      setFailed(true);
      return;
    }
    refreshingRef.current = true;
    lastRead.current = Date.now();
    if (manual) setLoading(true);
    try {
      const result = await window.api.getSystemHealth();
      setHealth((previous) => {
        if (!result || !previous) return result || null;
        const sameCpu = Math.abs(Number(previous.cpuPercent) - Number(result.cpuPercent)) < 2;
        const sameRam = Math.abs(Number(previous.ramPercent) - Number(result.ramPercent)) < 1;
        return sameCpu && sameRam ? previous : result;
      });
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      refreshingRef.current = false;
      if (manual) setLoading(false);
    }
  }, []);

  const pageHidden = usePageHidden();
  React.useEffect(() => {
    if (resting || pageHidden) return undefined;
    refresh();
    const timer = window.setInterval(refresh, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [refresh, resting, pageHidden]);

  const state = resting ? 'resting' : (failed ? 'checking' : readiness(health));
  const config = STATUS[state];
  const StatusIcon = config.Icon;
  const cpuLevel = usageLevel(health?.cpuPercent);
  const ramLevel = usageLevel(health?.ramPercent);
  const pulseClass = state === 'check' || state === 'high' ? 'motion-safe:animate-pulse' : '';
  // Reuse this footer's existing 15-second local sample for Fungist instead
  // of introducing a second CPU/RAM polling loop just for the mascot.
  React.useEffect(() => {
    onStatusChange?.({ state, health, cpuLevel, ramLevel });
  }, [onStatusChange, state, health, cpuLevel, ramLevel]);
  React.useEffect(() => {
    if (openRequest > 0) setOpen(true);
  }, [openRequest]);
  const tips = [];
  if (resting) tips.push(restReason || `NEO-LIB is resting while ${runningGameName || 'your game'} is running.`);
  if (resting) tips.push('Theme effects, animations, sounds, system polling, launcher scans, news checks, deal rotation, and social checks are paused.');
  if (!resting) tips.push('If NEO-LIB appears in Optimize while you are browsing, that is expected. Launching a tracked game automatically enables Rest Mode and pauses its non-essential background work.');
  if (!resting && cpuLevel === 'high') tips.push('CPU is very busy. Pause downloads, updates, or heavy background apps before launching.');
  else if (!resting && cpuLevel === 'medium') tips.push('CPU use is elevated. Check browser tabs, updates, and launchers running in the background.');
  if (ramLevel === 'high') tips.push('RAM is nearly full. Close memory-heavy apps to help avoid stutter.');
  else if (ramLevel === 'medium') tips.push('RAM use is elevated. Closing a few background apps will leave more room for your game.');
  if (!tips.length && state === 'ready') tips.push('Your recent CPU and current RAM use look comfortable for launching a game.');
  if (!resting) tips.push('CPU can change between this one-second snapshot and Windows Task Manager, but both now use a comparable recent time window.');
  if (failed) tips.push('The local system check is unavailable right now. Try refresh in the desktop app.');

  return (
    <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-40" data-testid="system-health-footer">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.16, ease: 'easeOut' }}
            className="pointer-events-auto absolute bottom-full left-2 right-2 mb-2 overflow-hidden rounded-xl border border-[rgb(var(--border))] glass-strong shadow-2xl"
            data-testid="system-health-details"
          >
            <header className="flex items-center justify-between gap-3 border-b border-[rgb(var(--border)/0.75)] px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <StatusIcon size={16} style={{ color: config.color }} className={pulseClass} />
                <div className="min-w-0"><h2 className="text-xs font-black tracking-[0.12em]">{config.title}</h2><p className="text-[10px] text-muted">{resting ? 'Background work paused until NEO-LIB wakes' : 'Local, read-only 1-second snapshot · refreshes every 15 seconds'}</p></div>
              </div>
              {!resting && <button onClick={() => refresh({ manual: true })} className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted hover:bg-panel hover:text-ink" title="Refresh system check"><RefreshCw size={13} className={loading ? 'animate-spin' : ''} /></button>}
            </header>
            {!resting && <div className="grid gap-2 p-3 min-[330px]:grid-cols-2"><Metric icon={<Gauge size={14} />} label="CPU" value={health?.cpuPercent} level={cpuLevel} /><Metric icon={<MemoryStick size={14} />} label="RAM" value={health?.ramPercent} level={ramLevel} detail={health ? `${health.memoryUsedGb} / ${health.memoryTotalGb} GB used` : ''} /></div>}
            <div className="border-t border-[rgb(var(--border)/0.75)] bg-[rgb(var(--surface)/0.28)] px-3 py-2.5"><p className="text-[10.5px] leading-relaxed text-muted">{tips.map((tip) => <span key={tip} className="block">• {tip}</span>)}</p></div>
          </motion.section>
        )}
      </AnimatePresence>
      <div className="pointer-events-auto flex border-t border-[rgb(var(--border)/0.8)] backdrop-blur-xl" style={{ background: 'linear-gradient(90deg, rgb(var(--surface)/0.94) 0%, rgb(var(--panel)/0.84) 55%, rgb(var(--surface)/0.94) 100%)' }}>
        <button
          type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-left transition-colors hover:bg-[rgb(var(--surface)/0.68)]" title="Open Game Ready details"
        >
          <span className={`flex shrink-0 items-center gap-2 text-[11px] font-black tracking-[0.13em] ${pulseClass}`} style={{ color: `var(--health-${state}, ${config.color})`, textShadow: HEALTH_TEXT_SHADOW }}><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: config.color, boxShadow: `0 0 10px ${config.color}` }} />{config.title}</span>
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-muted">{resting ? <span className="truncate">{restReason || (runningGameName ? `${runningGameName} is running · background work paused` : 'Background work paused')}</span> : <><span className="whitespace-nowrap">CPU <UsageText level={cpuLevel} value={health?.cpuPercent} /></span><span className="hidden text-muted/45 min-[260px]:inline">·</span><span className="whitespace-nowrap">RAM <UsageText level={ramLevel} value={health?.ramPercent} /></span></>}</span>
          <ChevronUp size={15} className={`shrink-0 text-muted transition-transform ${open ? '' : 'rotate-180'}`} />
        </button>
        <button type="button" onClick={() => { setOpen(false); setOptimizeOpen(true); }} className="group flex shrink-0 items-center gap-1.5 border-l border-[rgb(var(--border)/0.75)] px-3 text-[10px] font-black uppercase tracking-[0.08em] text-[rgb(var(--accent))] hover:bg-[rgb(var(--accent)/0.1)]" title="Open Optimize Center for gaming performance and safe cleanup"><Rocket size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /><span className="hidden min-[285px]:inline">Optimize</span></button>
      </div>
      <OptimizeCenter open={optimizeOpen} onClose={() => setOptimizeOpen(false)} games={games} />
    </div>
  );
}

function UsageText({ level, value }) {
  const colors = { low: 'text-emerald-400', medium: 'text-amber-300', high: 'text-red-400', checking: 'text-muted' };
  const labels = { low: 'Low', medium: 'Medium', high: 'High', checking: 'Checking' };
  const tone = { low: 'ready', medium: 'check', high: 'high', checking: 'checking' }[level];
  return <span className={`font-bold ${colors[level]}`} style={{ color: `var(--health-${tone}, ${STATUS[tone].color})`, textShadow: HEALTH_TEXT_SHADOW }}>{labels[level]}{Number.isFinite(value) ? ` (${value}%)` : ''}</span>;
}

function Metric({ icon, label, value, level, detail = '' }) {
  const colors = { low: '#4ade80', medium: '#fbbf24', high: '#fb4b5c', checking: '#93a4bd' };
  return <div className="rounded-lg border border-[rgb(var(--border)/0.75)] bg-[rgb(var(--surface)/0.38)] p-2.5"><div className="flex items-center justify-between gap-2 text-[10px] font-bold text-muted"><span className="flex items-center gap-1.5">{icon}{label}</span><UsageText level={level} value={value} /></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/25"><span className="block h-full rounded-full transition-all duration-500" style={{ width: `${Number.isFinite(value) ? value : 0}%`, background: colors[level] }} /></div>{detail && <p className="mt-1.5 text-[9.5px] text-muted">{detail}</p>}</div>;
}
