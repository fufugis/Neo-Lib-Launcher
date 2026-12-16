import { selectNewsGames, pollNews } from '../src/hooks/use-game-news.mjs';
import assert from 'node:assert/strict';
import { whenPageVisible } from '../src/state/when-page-visible.mjs';
import { createControllerNavigator } from '../src/services/controller-navigation-service.mjs';
import { controllerFingerprint } from '../src/input/controller-model.mjs';
import { moduleChanges, moduleSnapshot } from '../src/components/modules/module-model.mjs';

// Work due behind a minimized window runs once or is cancelled on unmount.
const page = new EventTarget();
const setVisibility = value => {
  page.visibilityState = value;
  page.dispatchEvent(new Event('visibilitychange'));
};
const tasks = [];
setVisibility('hidden');
const cancel = whenPageVisible(() => tasks.push('stale'), page);
cancel();
const finish = whenPageVisible(() => { tasks.push('started'); return () => tasks.push('done'); }, page);
setVisibility('hidden');
assert.deepEqual(tasks, []);
setVisibility('visible');
setVisibility('hidden');
setVisibility('visible');
finish();
assert.deepEqual(tasks, ['started', 'done']);
whenPageVisible(() => tasks.push('immediate'), page)();
assert.equal(tasks.at(-1), 'immediate');

// An empty inventory sleeps. Device events interrupt a retry, and polling must
// use live button data even when the browser returns new objects every frame.
const frames = new Set();
const retries = new Set();
const win = Object.assign(new EventTarget(), {
  requestAnimationFrame: fn => { frames.add(fn); return fn; },
  cancelAnimationFrame: fn => frames.delete(fn),
  setTimeout: (fn, delay) => { assert.equal(delay, 1000); retries.add(fn); return fn; },
  clearTimeout: fn => retries.delete(fn),
});
const step = (pending = frames) => {
  assert.equal(pending.size, 1);
  const [fn] = pending;
  pending.delete(fn);
  fn();
};
const pad = { index: 1, id: 'Pad', connected: true, mapping: 'standard', buttons: [], axes: [0, -1] };
let devices = [];
const actions = [];
const service = createControllerNavigator({
  windowRef: win,
  navigatorRef: { getGamepads: () => structuredClone(devices) },
  getPreferredFingerprint: () => controllerFingerprint(pad),
  strictPreferred: true,
  onCommand: command => actions.push(command),
});
service.start();
step();
assert.equal(frames.size, 0);
devices = [{ ...pad, id: 'Other' }];
step(retries);
step();
assert.equal(frames.size, 0);
devices = [null, pad];
win.dispatchEvent(new Event('gamepadconnected'));
win.dispatchEvent(new Event('gamepadconnected'));
assert.equal(retries.size, 0);
step();
assert.equal(actions.length, 0, 'connection with held stick must wait for neutral');
pad.axes[1] = 0;
step();
pad.axes[1] = -1;
step();
assert.equal(actions.length, 1);
devices = [];
win.dispatchEvent(new Event('gamepaddisconnected'));
step();
assert.equal(frames.size, 0);
assert.equal(retries.size, 1);
service.stop();
win.dispatchEvent(new Event('gamepadconnected'));
assert.equal(retries.size + frames.size, 0, 'stop removes listeners and timers');
service.start();
step();
devices = [null, pad];
step(retries);
step();
assert.equal(actions.length, 1, 'retry must also wait for neutral');
assert.equal(frames.size, 1);
service.stop();
assert.equal(frames.size, 0);

// Rest and unrelated settings changes must skip both complete library reads.
// A new game list must still deliver updates and privacy revocations.
const game = { id:'1', name:'Public', exePath:'C:/secret.exe' };
const options = {
  loungeGames: [game, { id:'2', name:'Private' }], publicGames: [game], settings:{}, resting:false,
};
const previous = { lounge:{}, custom:{} };
const initial = moduleSnapshot(options);
const first = moduleChanges(previous, initial);
assert.equal(first.lounge.games.length, 2);
for (const section of ['lounge','custom']) assert(!('encoded' in previous[section].games),'no duplicate JSON library retained');
assert.equal(first.custom.games.length, 1);
assert(!JSON.stringify(first).includes('secret.exe'));
let encodes = 0;
for (const list of [initial.lounge.games, initial.custom.games]) {
  Object.defineProperty(list, 'toJSON', { value: () => { encodes++; return [...list]; } });
}
const asleep = { ...options, resting:true };
assert.deepEqual(moduleChanges(previous, moduleSnapshot(asleep)), { lounge:{ resting:true }, custom:{} });
assert.equal(moduleChanges(previous, moduleSnapshot(asleep)), null);
assert.equal(encodes, 0, 'neither library is re-encoded on Rest or identical settings');
assert.equal(moduleChanges(previous, moduleSnapshot({ ...asleep, publicGames:[{ ...game }] })), null);
const locked = moduleChanges(previous, moduleSnapshot({ ...asleep, loungeGames:[game], publicGames:[] }));
assert.deepEqual(locked.custom.games, []);
assert.deepEqual(locked.lounge.games.map(row => row.id), ['1']);
console.log('PASS: deferred and cancelled work, controller retry, connection, neutral, input and shutdown, unchanged library reuse and privacy revocation.');

// News identity ignores a checkpoint, but handles provider edits and unpinning.
const feed = selectNewsGames([game, null, { name:' ' }], []);
assert.equal(feed.length, 1);
assert(!Object.hasOwn(feed[0], 'exePath'));
assert.equal(selectNewsGames([{ ...game, playtime:42 }], feed), feed);
assert.notEqual(selectNewsGames([{ ...game, appid:10 }], feed), feed);
assert.equal(selectNewsGames([game], feed, ['1']), feed);
assert.deepEqual(selectNewsGames([game], feed, []), []);
assert.equal(selectNewsGames([{ ...game, rating:5 }], feed, []), feed);
let complete;
let requests = 0;
const delivered = [];
const clock = {
  setTimeout(fn, delay) { assert.equal(delay, 30000); this.first = fn; return 1; },
  setInterval(fn, delay) { assert.equal(delay, 3600000); this.hour = fn; return 2; },
  clearTimeout(id) { assert.equal(id, 1); this.first = null; },
  clearInterval(id) { assert.equal(id, 2); this.hour = null; },
};
const stop = pollNews({ fetchAllNews: async options => {
  assert.deepEqual(options, { games:feed, days:3, force:false });
  requests++;
  return new Promise(resolve => { complete = resolve; });
} }, feed, 3, 30000, 3600000, items => delivered.push(items), clock);
assert.equal(requests, 0);
const firstPoll = clock.first();
await clock.hour();
assert.equal(requests, 1, 'skip overlapping checks');
complete({items:['first']});
await firstPoll;
const nextPoll = clock.hour();
stop();
complete({items:['obsolete']});
await nextPoll;
assert.deepEqual(delivered, [['first']]);
assert.equal(clock.first, null);
assert.equal(clock.hour, null);
console.log('PASS: news request identity, privacy, watched game membership, hourly cadence, overlap and late responses.');
