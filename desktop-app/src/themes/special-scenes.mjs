// Landmarks are measured on 800px-wide references of the bundled artwork.
// [x, y, diameter, colour (RGB), shape]. Keep the most prominent lights first.
const gold = '255 185 83';
const rose = '255 123 183';
const ice = '109 241 255';
const lilac = '187 148 255';
const white = '255 238 206';
const landscape = 1672 / 941;
const fantasy = 5504 / 3072;
const scenes = {
  anime: {
    ratio: landscape,
    lights: [
      [736, 162, 80, rose, 'lantern'], [126, 42, 136, lilac, 'halo'],
      [86, 348, 65, gold, 'lantern'], [728, 400, 87, gold, 'lantern'],
      [606, 337, 41, rose, 'lantern'], [781, 276, 46, rose, 'lantern'],
      [690, 329, 102, rose, 'halo'], [794, 195, 53, rose, 'lantern'],
    ],
  },
  pro: {
    ratio: landscape,
    lights: [
      [714, 85, 86, gold, 'strip'], [72, 105, 80, gold, 'strip'],
      [667, 387, 100, gold, 'weld'], [101, 391, 69, gold, 'strip-angle'],
      [6, 197, 132, gold, 'strip'], [184, 72, 66, gold, 'weld'],
    ],
  },
  colorful: {
    ratio: landscape,
    lights: [
      [72, 82, 88, rose], [708, 63, 70, lilac], [139, 400, 67, ice],
      [740, 391, 64, rose], [765, 84, 55, ice], [167, 15, 47, rose],
      [578, 22, 38, lilac], [22, 433, 74, ice], [676, 440, 44, rose], [18, 34, 56, rose],
    ],
  },
  'moonlit-arcana': {
    ratio: fantasy,
    lights: [
      [457, 150, 80, ice], [335, 106, 225, ice, 'halo'],
      [263, 269, 52, ice, 'lantern'], [731, 209, 43, rose, 'lantern'],
      [433, 34, 30, ice], [705, 45, 50, ice],
      [172, 45, 28, lilac], [246, 213, 53, lilac, 'halo'], [79, 389, 59, ice, 'halo'],
    ],
  },
  'cosmic-citadel': {
    ratio: fantasy,
    lights: [
      [316, 151, 167, gold, 'sun'], [548, 140, 117, white, 'halo'],
      [456, 193, 59, ice], [456, 318, 41, ice], [72, 35, 31, gold],
      [317, 72, 21, white], [708, 27, 31, ice], [510, 296, 22, lilac],
    ],
  },
};

export function isSpecialScene(theme) {
  return Object.hasOwn(scenes, theme);
}

export function specialScene(theme, level) {
  if (!isSpecialScene(theme) || !(level >= 1)) return null;
  const { ratio, lights } = scenes[theme];
  const strength = Math.min(4, Math.floor(level));
  return {
    ratio,
    opacity: [0, .46, .72, .88, 1][strength],
    lights: lights.slice(0, Math.ceil(lights.length * [0, .33, .63, .83, 1][strength])),
  };
}
