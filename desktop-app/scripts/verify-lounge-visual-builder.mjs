import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.resolve('vite'));
const postcss = require('postcss');
const source = fs.readFileSync('src/components/lounge/LoungeVisualBuilder.jsx', 'utf8');
const css = postcss.parse(fs.readFileSync('src/styles.css', 'utf8'));
assert(source.includes('max-w-[1880px]') && source.includes('h-[96dvh] max-h-[calc(100dvh-3rem)]'));
assert(source.includes('ref={draggable.panelRef}') && source.includes('<header {...draggable.dragHandleProps}'));
const surfaces = source.indexOf('data-testid="lounge-visual-row-surfaces"');
const scenery = source.indexOf('data-testid="lounge-visual-row-scenery"');
const layout = source.indexOf('data-testid="lounge-visual-row-layout"');
const effects = source.indexOf('data-testid="lounge-visual-row-effects"');
assert(surfaces >= 0 && surfaces < scenery && scenery < layout && layout < effects, 'four ordered categories retained');
for (const group of ['atmosphere', 'postprocessing', 'effects']) {
  const selector = `EffectChecklist group="${group}"`;
  assert.equal(source.split(selector).length - 1, 1, 'effect controls are never duplicated');
  assert(source.indexOf(selector) > effects, 'all effect controls sit in the Effects category');
}
const gameLayout = source.slice(layout, effects);
for (const text of ['Game presentation', 'lounge-preview-box-builder', 'Preview appearance & contents', '<CoverFramePicker value=']) {
  assert(gameLayout.includes(text), 'layout includes ' + text);
}
assert(source.slice(scenery, layout).includes('<ParticlePicker'), 'particles belong with artwork');
assert(source.includes('lounge-visual-slider-box') && source.includes('lounge-visual-slider-label'));
const compactRules = [];
css.walkRules(rule => { if (rule.selector.includes('comfortable') && rule.selector.includes('.lounge-visual-')) compactRules.push(rule); });
assert.equal(compactRules.length, 3);
for (const rule of compactRules) {
  assert(rule.selector.includes("data-lounge-control-size='compact'") && !rule.selector.includes("data-lounge-control-size='large'"));
  assert(!rule.selector.includes('input') && !rule.selector.includes('button'), 'actual sliders/buttons remain unchanged');
  for (const declaration of rule.nodes) assert(['margin-top', 'margin-bottom', 'padding-block'].includes(declaration.prop), 'only box spacing becomes slimmer');
}
assert(source.includes('shrink-0 border-b') && source.includes('lounge-visual-controls grid min-h-0 flex-1'), 'preview remains pinned above scrollable controls');
console.log('PASS: wider viewport-bounded draggable builder, four ordered categories, unique effect groups, unchanged slider targets and near/medium-only compact boxes.');
