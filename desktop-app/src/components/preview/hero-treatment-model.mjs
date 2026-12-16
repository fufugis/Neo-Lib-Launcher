export const DEFAULT_HERO_FILTER = 'brightness(1.08) contrast(1.07) saturate(1.22)';

/** Image-aware recovery: reveal muted art without bleaching already-vivid banners. */
export function heroImageFilter({ luminance, saturation }) {
  const light = Number(luminance);
  const colour = Number(saturation);
  if (!Number.isFinite(light) || !Number.isFinite(colour)) return DEFAULT_HERO_FILTER;
  if (light < 42) return 'brightness(1.58) contrast(1.12) saturate(1.42)';
  if (light < 72 && colour < 0.24) return 'brightness(1.38) contrast(1.12) saturate(1.58)';
  if (light < 72) return 'brightness(1.30) contrast(1.09) saturate(1.25)';
  if (colour < 0.18) return 'brightness(1.16) contrast(1.10) saturate(1.62)';
  if (colour < 0.34) return 'brightness(1.10) contrast(1.08) saturate(1.34)';
  if (light > 205) return 'brightness(0.98) contrast(1.06) saturate(1.08)';
  return 'brightness(1.04) contrast(1.06) saturate(1.14)';
}

// Reuse the filter's thumbnail once per loaded still or first video frame.
// Group by dominant channel so opposite colours don't wash each other out.
export function artworkLight(pixels, width) {
  const sides = [[], []];
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const peak = Math.max(r, g, b);
    const chroma = peak - Math.min(r, g, b);
    if (pixels[i + 3] < 128 || peak < 48 || chroma < 24) continue;
    const side = sides[(i / 4) % width < width / 2 ? 0 : 1];
    const channel = peak === r ? 0 : peak === g ? 1 : 2;
    const bucket = side[channel] ??= { weight: 0, rgb: [0, 0, 0] };
    const weight = chroma * Math.sqrt(peak);
    bucket.weight += weight;
    bucket.rgb[0] += r * weight;
    bucket.rgb[1] += g * weight;
    bucket.rgb[2] += b * weight;
  }
  const [left, right] = sides.map(side => {
    const best = side.reduce((a, b) => !a || b.weight > a.weight ? b : a, null);
    if (!best) return null;
    const max = Math.max(...best.rgb);
    return best.rgb.map(c => Math.round(240 * c / max)).join(' ');
  });
  if (!left && !right) return null;
  return { '--art-left': left || right, '--art-right': right || left };
}
