import assert from 'node:assert/strict';
import fs from 'node:fs';
import { collectStartupPerformance } from '../src/lib/startup-performance.mjs';
const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const modals = fs.readFileSync(new URL('../src/components/app/AppModalLayer.jsx', import.meta.url), 'utf8');
assert(!modals.includes('<StartupIntro') && !modals.includes('crtboot'));
const entry = fs.readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
assert(entry.includes('moduleWindow ? undefined : beginStartupRead(getRendererApi())'));
assert(entry.indexOf('beginStartupRead(getRendererApi())') < entry.indexOf("import('./App.jsx')"));
assert(app.includes('takeStartupRead ? takeStartupRead() : readStartupDocuments(nativeApi)'));
const { beginStartupRead } = await import('../src/services/startup-documents.mjs');
assert.equal(beginStartupRead(null), undefined);
let reads = 0, settingsReads = 0, unblock;
const take = beginStartupRead({
  loadLibrary: () => ++reads === 1 ? new Promise(resolve => { unblock = resolve; }) : Promise.resolve('fresh'),
  loadSettings: async () => ++settingsReads,
});
assert.equal(reads, 1);
assert.equal(settingsReads, 1, 'settings read starts while library read is pending');
unblock('first');
assert.deepEqual(await take(), ['first', 1]);
assert.deepEqual(await take(), ['fresh', 2], 'retry reads current data');
const failedRead = beginStartupRead({ loadLibrary(){throw Error('offline');}, loadSettings:async()=>({}) });
await new Promise(resolve=>setImmediate(resolve));
await assert.rejects(failedRead(), /offline/);
assert(app.includes('if (!startupReady) return'));
const onboarding = fs.readFileSync(new URL('../src/state/use-first-run-flow.mjs', import.meta.url), 'utf8');
assert(onboarding.includes("startupReady && firstRunPhase === 'ready' && (!seen"));
const callbacks = new Map();
class Observer {
  static supportedEntryTypes = ['largest-contentful-paint', 'layout-shift', 'longtask', 'event', 'resource'];
  constructor(callback) { this.callback = callback; }
  observe({type}) { callbacks.set(type, this.callback); }
  disconnect() {}
}
const target = { PerformanceObserver: Observer };
const stop = collectStartupPerformance(target);
const emit = (type, entries) => callbacks.get(type)({ getEntries: () => entries });
emit('layout-shift', [{value: .1, startTime: 0, hadRecentInput: true}, {value: .02, startTime: 200, sources: []}]);
assert.equal(target.__NEOLIB_STARTUP_PERFORMANCE__.cls, .02);
emit('layout-shift', [{value: .01, startTime: 2000, sources: []}]);
assert.equal(target.__NEOLIB_STARTUP_PERFORMANCE__.cls, .02, 'Separate shift windows do not accumulate');
const stock = new URL('../src/themes/stock/', import.meta.url);
for (const folder of fs.readdirSync(stock)) {
  const root = new URL(`${folder}/`, stock);
  const manifest = JSON.parse(fs.readFileSync(new URL('theme.json', root), 'utf8'));
  if (manifest.layers.sidebar?.type !== 'image') continue;
  // These two themes share their original scene between the sidebar and Lounge.
  // Their dimensions and original bytes are verified in verify-theme-manifests.
  if (['moonlit-arcana','cosmic-citadel'].includes(folder) && !fs.existsSync(new URL('assets/sidebar.webp', root))) {
    assert.equal(manifest.layers.sidebar.asset, 'assets/scene.jpg');
    assert.equal(manifest.layers.atmosphere.asset, manifest.layers.sidebar.asset);
    assert(fs.existsSync(new URL(manifest.layers.sidebar.asset, root)));
    continue;
  }
  const optimized = fs.readFileSync(new URL('assets/sidebar.webp', root));
  assert.equal(optimized.subarray(8,12).toString(), 'WEBP');
  assert(optimized.length < fs.statSync(new URL(manifest.layers.sidebar.asset, root)).size);
}
emit('event', [{interactionId: 1, name: 'click', duration: 32, startTime: 10, processingStart: 14, processingEnd: 20}]);
assert.equal(target.__NEOLIB_STARTUP_PERFORMANCE__.interactions[0].inputDelay, 4);
emit('longtask', Array.from({length: 100}, () => ({startTime: 1, duration: 60})));
assert.equal(target.__NEOLIB_STARTUP_PERFORMANCE__.longTasks.length, 80);
stop();
console.log('PASS: intro removed, hydration gated/parallel, bounded local startup and interaction evidence. No live performance score asserted.');
