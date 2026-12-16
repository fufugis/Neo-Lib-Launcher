import React from 'react';
import { Contrast, Eye, Import, Moon, Sparkles, Sun } from 'lucide-react';
import ThemePreview from './ThemePreview';
import { visualState } from '../state/settings-state.mjs';
import { THEMES } from '../lib/utils';
import Modal from './Modal';
import ThemeCreatorPanel from './ThemeCreatorPanel';

const THEME_GROUPS = [
  { tone: 'bright', label: 'Bright', Icon: Sun },
  { tone: 'middle', label: 'Mid', Icon: Contrast },
  { tone: 'dark', label: 'Dark', Icon: Moon },
  { tone: 'special', label: 'Special', Icon: Sparkles },
];

export default function ThemeStudioModal({ open, onClose, settings, setSettings, installedCustomThemes = [], refreshCustomThemes }) {
  const { theme: selected, effectsLevel } = visualState(settings);
  const currentName = THEMES.find(item => item.id === selected)?.label
    || installedCustomThemes.find(item => 'custom:' + item.id === selected)?.name || 'Custom';
  const setKey = (patch) => setSettings({ ...settings, ...patch });
  const [creatorExpanded, setCreatorExpanded] = React.useState(false);
  const [pending, setPending] = React.useState(null);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  async function selectTheme() {
    setError('');
    const path = await window.api?.pickThemeManifest?.();
    if (!path) return;
    const review = await window.api.inspectTheme(path);
    if (!review?.ok) { setError(review?.error || 'Could not read this theme.'); return; }
    setPending({ path, ...review });
  }
  async function installTheme() {
    if (!pending || busy) return;
    setBusy(true);
    const result = await window.api.installTheme(pending.path);
    setBusy(false);
    if (!result?.ok) { setError(result?.error || 'Could not install this theme.'); return; }
    await refreshCustomThemes?.();
    setKey({ theme: `custom:${result.id}` });
    setPending(null);
    setError('');
  }
  return <Modal open={open} onClose={onClose} title="Themes" panelClass={creatorExpanded ? 'max-w-6xl' : 'max-w-[1000px]'} testid="theme-studio-modal">
    <div className="theme-studio">
      <div className="theme-studio-bar">
        <div><span className="theme-kicker">Current theme</span><strong>{currentName}</strong></div>
        <button type="button" className="theme-peek" title="Hold the mouse button or Space to see your theme"
          onPointerDown={event => { if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId); }}>
          <Eye size={15} aria-hidden="true" /> Hold to preview
        </button>
        <div className="theme-strength" role="group" aria-label={`Effects for ${currentName}`}>
          <span title="Effects are saved per theme. Change motion and textures in Library tweaks.">Effects</span>
          {['Off', 'Low', 'Medium', 'High', 'Max'].map((name, level) =>
            <button type="button" key={name} aria-pressed={effectsLevel === level} data-testid={`theme-effects-${level}`}
              onClick={() => setKey({ effectsLevelByTheme: { ...settings.effectsLevelByTheme, [selected]: level } })}>{name}</button>)}
        </div>
      </div>
      <div className="theme-gallery" data-testid="theme-picker-columns">
        {THEME_GROUPS.map(({ tone, label, Icon }) => <section key={tone} aria-label={label}>
          <h3><Icon size={15} aria-hidden="true" />{label}</h3>
          {THEMES.filter(theme => theme.tone === tone).map(theme =>
            <button key={theme.id} data-testid={`theme-${theme.id}`} type="button" className="theme-choice"
              aria-pressed={selected === theme.id} onClick={() => setKey({ theme: theme.id })}>
              <ThemePreview theme={theme} active={selected === theme.id} />
            </button>)}
        </section>)}
      </div>
      {pending && <div className="mt-2 rounded-xl border border-[rgb(var(--accent)/0.4)] bg-[rgb(var(--panel)/0.8)] p-3" data-testid="custom-theme-review">
        <p className="text-xs font-bold text-ink">{pending.manifest.name}</p>
        {pending.previewUrl && <img src={pending.previewUrl} alt={`${pending.manifest.name} artwork preview`} className="mt-2 h-20 w-full rounded-lg object-cover" />}
        <p className="mt-1 text-xs text-muted">By {pending.manifest.license.attribution} · {pending.manifest.tone} · {pending.assetCount} image{pending.assetCount === 1 ? '' : 's'} · {Math.ceil(pending.bytes / 1024)} KB</p>
        <div className="mt-2 flex gap-1.5">{['surface', 'panel', 'accent', 'accent2'].map(key => <span key={key} title={key} className="h-5 w-8 rounded border border-white/20" style={{ backgroundColor: `rgb(${(pending.manifest.panels[key] || pending.manifest.palette[key]).join(',')})` }} />)}</div>
        <p className="mt-2 text-xs text-muted">Review this theme before installing. Existing themes are never replaced.</p>
        <div className="mt-2 flex gap-2"><button type="button" onClick={installTheme} disabled={busy} className="rounded-lg bg-[rgb(var(--accent))] px-3 py-1.5 text-xs font-bold text-[rgb(var(--surface))]">{busy ? 'Installing…' : 'Install and use'}</button><button type="button" onClick={() => setPending(null)} className="rounded-lg border border-[rgb(var(--border))] px-3 py-1.5 text-xs">Cancel</button></div>
      </div>}
      {error && <p role="alert" className="mt-2 text-xs font-semibold text-ink">{error}</p>}
      {installedCustomThemes.length > 0 && <section className="theme-personal">
        <h3 className="theme-kicker">Installed custom themes</h3>
        <div>{installedCustomThemes.map(theme => {
          const id = 'custom:' + theme.id;
          return <button type="button" key={id} title={`By ${theme.license.attribution}`} aria-pressed={selected === id}
            className="theme-choice" onClick={() => setKey({ theme: id })}>
            <ThemePreview theme={{ id, label: theme.name }} active={selected === id} />
          </button>;
        })}</div>
      </section>}
      <div className="theme-tools" data-expanded={creatorExpanded}>
        <button type="button" onClick={selectTheme} disabled={!window.api?.pickThemeManifest || busy} data-testid="custom-theme-import">
          <Import size={17} /><span><strong>Import custom theme</strong><small>Choose a theme.json and review it before installing.</small></span>
        </button>
        <ThemeCreatorPanel themes={installedCustomThemes} onExpandedChange={setCreatorExpanded} onSaved={async id => { await refreshCustomThemes?.(); setKey({ theme: `custom:${id}` }); }} />
      </div>
      <div className="theme-decoration" data-testid="special-decoration-control">
        <div className="flex items-start justify-between gap-3"><div className="flex items-start gap-2"><Sparkles size={14} className="mt-0.5 shrink-0 text-[rgb(var(--accent))]" /><div><p className="text-[12px] font-medium text-ink">Special theme decoration</p><p className="mt-0.5 text-[10px] leading-relaxed text-muted">Adjust the artwork around Home and Library controls in all five Special themes.</p></div></div><span className="shrink-0 text-[11px] font-black text-[rgb(var(--accent-2))]">{Math.round(Number(settings.specialDecorationOpacity ?? 46))}%</span></div>
        <input aria-label="Special theme decoration" type="range" min="0" max="100" step="1" value={Number(settings.specialDecorationOpacity ?? 46)} onChange={(event) => setKey({ specialDecorationOpacity: Number(event.target.value) })} className="mt-3 w-full accent-[rgb(var(--accent))]" />
      </div>
    </div>
  </Modal>;
}
