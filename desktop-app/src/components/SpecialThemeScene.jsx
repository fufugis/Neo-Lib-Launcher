import React from 'react';
import { isSpecialScene, specialScene } from '../themes/special-scenes.mjs';

function landmark(ratio, x, y, width) {
  return { left: `${x / 8}%`, top: `${y * ratio / 8}%`, width: `${width / 8}%` };
}

// All paths share a single moving surface. Gaps in the rings let the original
// illustration show through even at maximum strength.
function Orbits({ theme, ratio, level }) {
  if (theme === 'colorful') {
    return <div className="scene-orbit scene-prism" style={landmark(ratio, 622, 150, 158)}>
      <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth=".7">
        <circle r="93" strokeDasharray="88 10 2 4 2 40" />
        <circle r="84" strokeDasharray="1 10" strokeWidth="4" />
        <circle r="74" opacity=".5" />
        {[0, 90, 180, 270].map(angle => <g key={angle} transform={`rotate(${angle})`}>
          <path d="M0 -99L5 -86 0 -70 -5 -86Z M-11 -60L0 -70 11 -60" />
          <path d="M0 -91L2 -86 0 -80 -2 -86Z" fill="#fff1ca" />
          <path d="M-42 -42L0 -70 42 -42 0 -50Z" opacity=".55" />
          {level > 2 && <path d="M-39 -39L0 -19 39 -39 0 -28Z" stroke="#7cfaff" />}
        </g>)}
        <path d="M0 -23Q2 -2 13 0Q2 2 0 23Q-2 2 -13 0Q-2 -2 0 -23" fill="currentColor" />
      </svg>
    </div>;
  }
  const staff = theme === 'moonlit-arcana';
  if (!staff && theme !== 'cosmic-citadel') return null;
  return <div className={`scene-orbit ${staff ? 'scene-spell' : 'scene-galaxy'}`}
    style={staff ? landmark(ratio, 457, 150, 66) : landmark(ratio, 548, 140, 169)}>
    <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeLinecap="round">
      {[0, 133, 249].map(angle => <g key={angle} transform={`rotate(${angle})`}>
        <path d="M-13 -81Q35 -91 67 -41" strokeWidth="1.6" opacity=".65" />
        <path d="M-13 -81Q6 -85 26 -79" strokeWidth="3" />
        <circle cx="-13" cy="-81" r="3.2" fill="white" />
        <circle cx="45" cy="-59" r="1.8" fill="currentColor" />
        {level > 2 && <path d="M0 -98Q57 -95 79 -46" strokeDasharray="1 9" strokeWidth="2.5" />}
      </g>)}
    </svg>
  </div>;
}

export const SpecialThemeScene = React.memo(function SpecialThemeScene({ theme, level, cadence, pace = 1, gain = 1 }) {
  const scene = specialScene(theme, level);
  if (!scene || !(gain > 0)) return null;
  const { ratio, lights, opacity } = scene;
  return <div aria-hidden="true" className="special-scene" data-scene={theme} data-pace={cadence}
    style={{ '--scene-ratio': ratio, '--scene-pace': pace * (cadence === 'balanced' ? 1.45 : 1), opacity: opacity * gain }}>
    <div className="special-scene-sheet">
      {lights.map(([x, y, size, color, shape = 'glint'], i) =>
        <span className={`scene-light scene-${shape}`} key={i}
          style={{ ...landmark(ratio, x, y, size), '--lamp': color, '--period': `${4.3 + i % 5 * .87}s`, '--phase': `${-i * 1.73}s` }} />)}
      {level >= 2 && <Orbits theme={theme} ratio={ratio} level={level} />}
    </div>
  </div>;
});

const emblems = {
  anime: <>{[0, 72, 144, 216, 288].map(a => <path key={a} transform={`rotate(${a})`} d="M0 0C-6 -3 -4 -10 -1 -9L0 -7 1 -9C4 -10 6 -3 0 0" fill="currentColor" stroke="none"/>)}<circle r="1.7" fill="white"/></>,
  pro: <path d="M-14 5L-8 -5H-4L-10 5Z M-7 5L-1 -5H3L-3 5Z M0 5L6 -5H10L4 5Z M7 5L13 -5H17L11 5Z" fill="currentColor" stroke="none"/>,
  colorful: <path d="M0 -10L7 0 0 10 -7 0Z M0 -5L2.5 0 0 5 -2.5 0Z M-11 -3L-9 0 -11 3 -13 0Z M11 -3L9 0 11 3 13 0Z"/>,
  'moonlit-arcana': <><path d="M2 -9A9 9 0 1 0 8 4A8 8 0 0 1 2 -9" fill="currentColor" stroke="none"/><path d="M6 -7V0M3 -3.5H9"/></>,
  'cosmic-citadel': <g transform="rotate(-24)"><circle r="7"/><ellipse rx="14" ry="3"/><circle cx="-11" cy="-6" r="1" fill="currentColor"/></g>,
};

export function SpecialThemeTrim({ theme }) {
  if (!isSpecialScene(theme)) return null;
  return <div className="special-trim" aria-hidden="true" data-emblem={theme}>
    <svg viewBox="-42 -12 84 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round">
      <path d="M-42 0H-29L-26 -2.5 -23 0 -26 2.5 -29 0 M42 0H29L26 -2.5 23 0 26 2.5 29 0" />
      {emblems[theme]}
    </svg>
  </div>;
}
