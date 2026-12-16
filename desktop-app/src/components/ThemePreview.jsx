import React from 'react';
import { Check } from 'lucide-react';
import { customThemeManifest, stockThemeManifest, themePreviewUrl } from '../themes/stock-theme-registry.mjs';
import './theme-gallery.css';

/** Static, local artwork only. No ambient renderers, emitters or video players in the picker. */
export default function ThemePreview({ theme, active, lounge = false }) {
  const manifest = stockThemeManifest(theme.id) || customThemeManifest(theme.id);
  if (!manifest) return <span>{theme.label}</span>;
  const { palette: p, panels } = manifest;
  const art = themePreviewUrl(theme.id);
  return <span className="theme-landscape" data-preview={theme.id} data-lounge={lounge || undefined}
    style={{ '--sample-start': p.grad1.join(' '), '--sample-end': p.grad2.join(' ') }}>
    {art && <img src={art} alt="" draggable={false} loading="lazy" decoding="async" onError={e => { e.currentTarget.hidden = true; }} />}
    <span className="theme-caption">
      <span>{theme.label}</span>
      <span className="theme-chips" aria-hidden="true">
        {[panels.surface, p.accent, p.accent2].map((c, i) => <i key={i} style={{ backgroundColor: 'rgb(' + c.join(' ') + ')' }} />)}
      </span>
    </span>
    {active && <span className="theme-selected" aria-hidden="true"><Check size={13} strokeWidth={3.5} /></span>}
    {lounge && <span className="theme-tone">{active ? 'Active' : theme.tone === 'Your themes' ? 'Custom' : theme.tone}</span>}
  </span>;
}
