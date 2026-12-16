import { gameArtworkCandidates } from '../../lib/artwork-fallbacks.mjs';
import { officialSteamPortrait } from '../../lib/game-artwork-model.mjs';
import { coverImageRecoveryUrls } from '../../lib/cover-image-recovery.mjs';
import { steamArtworkId } from '../../lib/steam-artwork-cache.mjs';
import { metadataIdentity } from '../../lib/metadata-identity.mjs';

const url = value => typeof value === 'string' && /^(?:https?:\/\/|file:|neolib-background:|data:image\/)/i.test(value.trim()) ? value.trim() : '';

// Use the same locked identity as metadata refresh. In particular, a
// Battle.net product number is never an invitation to try a Steam game.
export function loungeArtworkGame(game) {
  const { lockedAppid } = metadataIdentity(game);
  const steamArtwork = lockedAppid && String(game.steamArtwork?.appid) === String(lockedAppid) ? game.steamArtwork : undefined;
  return { ...game, steamAppId: lockedAppid, appid: lockedAppid, steamArtwork };
}

export function protectedCover(game) {
  return game.artworkLocks?.cover || game.manualOverride || /^player selected$/i.test(game.artworkSources?.cover)
    ? url(game.coverUrl) || url(game.portraitImage) : '';
}

// No title search or new remote identities. Only candidates tied to this game.
// A cached file can be a downloaded thumbnail, not necessarily a manual choice.
export function loungeCoverSources(game) {
  const pinned = protectedCover(game);
  const id = steamArtworkId(game);
  const steam = game.steamArtwork;
  const official = officialSteamPortrait(id);
  const artwork = gameArtworkCandidates(game, 'cover');
  const generated = artwork.pop();
  const alternates = Array.isArray(steam?.portraits) ? steam.portraits.slice(0, 4) : [];
  const variants = official ? coverImageRecoveryUrls(official)
    .filter(src => /_2x\.jpg$|fastly.*600x900\.(jpg|png)$/.test(src)) : [];
  const local = [game.portraitImage, game.coverUrl, game.cover].filter(src => /^(?:file:|neolib-background:|data:image\/)/i.test(src));
  const primary = [pinned, ...local, steam?.portraitImage, ...alternates, game.portraitImage, game.coverUrl,
    game.cover, game.capsuleImage, official];
  const related = [game.headerImage, game.background, game.hero, game.heroArtworkOverride];
  const urls = [...new Set([...primary, ...related, ...variants, ...artwork, game.iconUrl, steam?.icon]
    .map(url).filter(Boolean))];
  return { urls, pinned, generated, primary: new Set(primary.map(url).filter(Boolean)) };
}

// Look for a contiguous, nearly uniform matte ending at a definite boundary.
// Do not move subjects based on brightness or the position of text in the art.
function matte(pixels, width, height, horizontal, reverse) {
  const length = horizontal ? width : height;
  const across = horizontal ? height : width;
  let reference;
  for (let depth = 0; depth < length * .36; depth++) {
    const line = reverse ? length - depth - 1 : depth;
    let different = 0;
    for (let i = 0; i < across; i++) {
      const j = (horizontal ? i * width + line : line * width + i) * 4;
      const a = pixels[j + 3];
      const r = pixels[j], g = pixels[j + 1], b = pixels[j + 2];
      if (!reference) {
        // A solid sky, shadow or title panel is artwork. Only infer a matte
        // from transparency or the near-neutral black/white of a border.
        if (a >= 18 && (a < 245 || (Math.max(r, g, b) > 12 && Math.min(r, g, b) < 244))) return 0;
        reference = [r, g, b, a];
      }
      if (a < 18 && reference[3] < 18) continue;
      if (Math.abs(a - reference[3]) > 25 || Math.max(Math.abs(r - reference[0]), Math.abs(g - reference[1]), Math.abs(b - reference[2])) > 13) different++;
    }
    if (different > across * .025) {
      // Guard a sample pixel against interpolation of the actual design.
      return depth >= 2 && different >= across * .12 ? (depth - 1) / length : 0;
    }
  }
  return 0;
}

export function sampleBounds({ data, width, height }) {
  const left = matte(data, width, height, true, false);
  const right = matte(data, width, height, true, true);
  const top = matte(data, width, height, false, false);
  const bottom = matte(data, width, height, false, true);
  let opaque = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 15) opaque++;
  return { left, right, top, bottom, empty: opaque === 0 };
}

// Directional differences on native pixels distinguish a soft enlargement
// from a sharp thumbnail. Repeated edge peaks in BOTH axes suggest blocky
// nearest-neighbour enlargement. Never reject an illustration for low detail.
function periodic(energy) {
  for (let period = 3; period <= Math.min(16, energy.length / 5); period++) {
    const bins = new Float32Array(period);
    let sum = 0;
    for (let i = 0; i < energy.length; i++) {
      bins[i % period] += energy[i];
      sum += energy[i];
    }
    if (sum && Math.max(...bins) > sum * .77 && energy.filter(v => v > 30).length >= 5) return true;
  }
  return false;
}

export function detailEvidence({ data, width, height }) {
  const luma = new Float32Array(width * height);
  for (let i = 0; i < luma.length; i++) {
    const j = i * 4;
    luma[i] = (.299 * data[j] + .587 * data[j + 1] + .114 * data[j + 2]) * data[j + 3] / 255;
  }
  const columns = new Float32Array(width), rows = new Float32Array(height);
  let energy = 0, curvature = 0, edges = 0, sharp = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const dx = luma[i] - luma[i - 1], dy = luma[i] - luma[i - width];
      columns[x] += Math.abs(dx);
      rows[y] += Math.abs(dy);
      const magnitude = dx * dx + dy * dy;
      if (magnitude < 4) continue;
      edges++;
      if (magnitude > 900) sharp++;
      energy += magnitude;
      curvature += (dx + luma[i] - luma[i + 1]) ** 2 + (dy + luma[i] - luma[i + width]) ** 2;
    }
  }
  const measurable = edges > width * height * .015;
  return {
    measurable,
    soft: measurable && curvature / energy < .49 && sharp < edges * .01,
    blocky: measurable && periodic(columns) && periodic(rows),
  };
}

const full = { left: 0, top: 0, right: 0, bottom: 0 };
export function inspectCover(image) {
  const width = image.naturalWidth, height = image.naturalHeight;
  if (!(width > 1 && height > 1)) return null;
  const metrics = { width, height, bounds: full, detail: 'unknown' };
  try {
    const scale = Math.min(1, 192 / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const bounds = sampleBounds(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (bounds.empty) return null;
    metrics.bounds = bounds;
    const size = Math.min(96, width, height);
    if (size < 40) return metrics;
    canvas.width = canvas.height = size;
    const samples = [];
    for (const [x, y] of [[.5, .5], [.32, .21], [.68, .79]]) {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(image, Math.round((width - size) * x), Math.round((height - size) * y), size, size, 0, 0, size, size);
      samples.push(detailEvidence(ctx.getImageData(0, 0, size, size)));
    }
    const useful = samples.filter(sample => sample.measurable);
    metrics.detail = useful.filter(sample => sample.blocky).length >= 2 ? 'blocky'
      : useful.length >= 2 && useful.every(sample => sample.soft) ? 'soft'
        : useful.length ? 'clear' : 'unknown';
  } catch {
    // A cross-origin image may still be displayed when the host denies pixel access.
  }
  return metrics;
}

export function rateCover(metrics, frame, { scenery = false, pinned = false } = {}) {
  const { left, top, right, bottom } = metrics.bounds || full;
  const width = metrics.width * (1 - left - right), height = metrics.height * (1 - top - bottom);
  const aspect = width / height;
  const portrait = aspect <= .87 && aspect >= .43;
  const target = frame.width / frame.height;
  const close = Math.abs(Math.log(aspect / target)) < .115;
  const fill = close || (!pinned && scenery && !portrait && width >= frame.width && height >= frame.height);
  const scale = (fill ? Math.max : Math.min)(frame.width / width, frame.height / height);
  const small = scale > 1.12 || (portrait && width < 220);
  const weak = ['soft', 'blocky'].includes(metrics.detail);
  const score = (portrait ? 75 : scenery ? 28 : 24)
    + Math.min(1, 1 / scale) * 38 + Math.min(1, width / 500) * 13
    + (close ? 7 : 0) + (metrics.detail === 'clear' ? 4 : 0) - (weak ? 38 : 0) - (small ? 14 : 0)
    - (scale > 2.5 ? 23 : 0);
  // Limit enlargement of very small icons. The quiet edge layer fills the rest.
  const zoom = Math.min(scale, Math.max(1.25, frame.density || 1));
  const w = metrics.width * zoom / frame.width, h = metrics.height * zoom / frame.height;
  const style = {
    width: `${w * 100}%`, height: `${h * 100}%`,
    left: `${(1 - (1 + left - right) * w) * 50}%`, top: `${(1 - (1 + top - bottom) * h) * 50}%`,
    maxWidth: 'none', maxHeight: 'none', objectPosition: 'center',
  };
  return { style, score, portrait, weak, small, ready: pinned || (portrait && !small && !weak),
    bleed: width * zoom < frame.width - 1 || height * zoom < frame.height - 1 };
}
