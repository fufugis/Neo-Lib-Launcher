import { accentInk } from './theme-colour.mjs';
import { validateThemeManifest } from './theme-manifest.mjs';

const modules = import.meta.glob('./stock/*/theme.json', { eager: true, import: 'default' });
const assets = import.meta.glob(['./stock/*/assets/*', './previews/*.webp'], { eager: true, query: '?url', import: 'default' });
const manifests = new Map();
const customThemes = new Map();
for (const [file, manifest] of Object.entries(modules).sort(([a], [b]) => a.localeCompare(b))) {
  const folder = file.split('/')[2];
  const result = validateThemeManifest(manifest, { assetExists: asset => Object.hasOwn(assets, `./stock/${folder}/${asset}`) });
  if (folder !== manifest.id || !result.ok) throw new Error(`Invalid built-in theme ${folder}: ${result.errors.join(' ')}`);
  manifests.set(manifest.id, Object.freeze(manifest));
}

export const STOCK_THEME_IDS = Object.freeze([...manifests.keys()]);
export function themePreviewUrl(id) {
  if (manifests.has(id)) return assets[`./previews/${id}.webp`];
  const layer = customThemeManifest(id)?.layers?.atmosphere;
  return customThemeAssetUrl(id, layer?.type === 'image' ? layer.asset : layer?.reducedMotionAsset);
}
export function stockThemeManifest(id) { return manifests.get(id) || null; }
export function setCustomThemes(items) {
  customThemes.clear();
  for (const item of items || []) {
    const manifest = item?.manifest;
    if (!manifest || manifests.has(manifest.id) || !validateThemeManifest(manifest, { assetExists: asset => Boolean(item.assetUrls?.[asset]) }).ok) continue;
    customThemes.set(`custom:${manifest.id}`, item);
  }
}
export function customThemeManifest(id) { return customThemes.get(id)?.manifest || null; }
export function customThemeAssetUrl(id, asset) { return customThemes.get(id)?.assetUrls?.[asset] || ''; }
export function stockThemeFileUrl(id, asset) {
  const manifest = manifests.get(id);
  if (!manifest || !Object.values(manifest.layers).some(layer => layer.asset === asset || layer.reducedMotionAsset === asset)
    && !manifest.effects?.particles?.some(particle => particle.asset === asset)) return '';
  return assets[`./stock/${id}/${asset}`] || '';
}
export function customThemeList() { return [...customThemes.values()].map(item => item.manifest); }
export function customThemePackages() { return [...customThemes.values()].map(item => ({ manifest: item.manifest, assetUrls: item.assetUrls })); }
export function customThemeCanvas(id) {
  const manifest = customThemeManifest(id);
  const layer = manifest?.layers?.canvas;
  if (layer?.type === 'gradient') return `linear-gradient(135deg, rgb(${manifest.palette[layer.from].join(' ')}), rgb(${manifest.palette[layer.to].join(' ')}))`;
  if (!['image', 'gif', 'video'].includes(layer?.type)) return undefined;
  const asset = customThemeAssetUrl(id, layer.type === 'image' ? layer.asset : layer.reducedMotionAsset);
  if (!asset) return undefined;
  const wash = 1 - (layer.opacity ?? 1);
  return `linear-gradient(135deg, rgb(${manifest.palette.grad1.join(' ')} / ${wash}), rgb(${manifest.palette.grad2.join(' ')} / ${wash})), url("${asset}")`;
}
export function stockThemeAssetUrl(id, layerName) {
  const custom = customThemes.get(id);
  const asset = (custom?.manifest || manifests.get(id))?.layers?.[layerName]?.asset;
  if (custom) return asset ? custom.assetUrls?.[asset] || '' : '';
  if (layerName === 'sidebar' && assets[`./stock/${id}/assets/sidebar.webp`]) return assets[`./stock/${id}/assets/sidebar.webp`];
  return asset ? assets[`./stock/${id}/${asset}`] || '' : '';
}

// Start the active artwork request while settings hydrate, before Sidebar mounts.
export function preloadSidebarArtwork(id) {
  const href = stockThemeAssetUrl(id || 'synthwave', 'sidebar');
  if (!href || [...document.querySelectorAll('link[rel="preload"]')].some(link => link.href === new URL(href, document.baseURI).href)) return;
  const link = document.createElement('link');
  link.rel = 'preload'; link.as = 'image'; link.href = href;
  document.head.appendChild(link);
}

const CSS_TOKEN_KEYS = {
  ink: '--ink', muted: '--muted', accent: '--accent', accent2: '--accent-2',
  accentSoft: '--accent-soft', hairlineGlow: '--hairline-glow', grad1: '--grad-1', grad2: '--grad-2',
  accentText: '--accent-text', accent2Text: '--accent-2-text',
  surface: '--surface', panel: '--panel', border: '--border',
};
export function applyStockThemePalette(element, id) {
  if (!element) return;
  for (const [cssName, value] of Object.entries(themePaletteStyle(id))) element.style.setProperty(cssName, value);
}

export function themePaletteStyle(id) {
  const manifest = customThemeManifest(id) || stockThemeManifest(id) || stockThemeManifest('synthwave');
  if (!manifest) return {};
  const tokens = Object.fromEntries(Object.entries(CSS_TOKEN_KEYS).map(([key, cssName]) => [cssName, (manifest.palette[key] || manifest.panels[key]).join(' ')]));
  tokens['--on-accent'] = accentInk(manifest.palette.accent);
  tokens['--on-accent-2'] = accentInk(manifest.palette.accent2);
  return tokens;
}
