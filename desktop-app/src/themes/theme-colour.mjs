// Use the highest contrast foreground on an opaque accent button. A panel
// colour works for some palettes but is too close to many of the mid tones.
export function accentInk(rgb) {
  const linear = rgb.map(channel => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
  return luminance + .05 > Math.sqrt(1.05 * .05) ? '0 0 0' : '255 255 255';
}
