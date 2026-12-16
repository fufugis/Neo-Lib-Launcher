import assert from 'node:assert/strict';
import path from 'node:path';
import { moduleSnapshot, moduleChanges } from '../src/components/modules/module-model.mjs';
import { createBoundedCache } from '../electron/bounded-cache.cjs';
import { createPublicNewsProviderService } from '../electron/providers/public-news-provider-service.cjs';
import { createExternalGameWatchService } from '../electron/game/external-game-watch-service.cjs';
import { requestSteamArtwork, acquireSteamArtwork } from '../src/lib/steam-artwork-cache.mjs';

let time = 1;
const now = () => time;
const cache = createBoundedCache({maxEntries:2,maxBytes:32,ttlMs:60,now});
cache.set('a',1);
cache.set('b',2);
assert.equal(cache.get('a'),1);
cache.set('c',3);
assert.equal(cache.get('b'),undefined);
assert.equal(cache.get('a'),1);
cache.set('c','🌍'.repeat(5));
assert.equal(cache.get('a'),undefined,'byte budget accounts for UTF-8 and keys');
cache.set('c','🌍'.repeat(9));
assert.equal(cache.get('c'),undefined,'oversize replacement leaves no stale record');
cache.set('a',1);
time += 50;
cache.set('b',2);
assert.equal(cache.get('a'),1);
time += 10;
assert.equal(cache.get('a'),undefined,'reads do not prolong freshness');
assert.equal(cache.get('b'),2);

const feed = createPublicNewsProviderService({now,searchDuckDuckGo:async()=>[],searchGoogle:async()=>[],normalization:{siteHost:()=>null}});
const games = Array.from({length:5000},(_,i)=>({id:i,name:'demo'+i}));
for (const game of games) await feed.fetch(game);
const retained = () => games.filter(game=>feed.inspectCache(game).entry).length;
assert.equal(retained(),320);
time += 86400000;
await feed.fetch({name:'new game'});
assert.equal(retained(),0);

const large = games.slice(0,1200).map((game,id)=>({...game,id:String(id),about:'x'.repeat(1024),description:'y'.repeat(1024)}));
const data = {loungeGames:large,publicGames:large,settings:{}};
const previous = {lounge:{},custom:{}};
const initial = moduleChanges(previous,moduleSnapshot(data));
assert(JSON.stringify(initial.lounge.games).length>2_000_000);
for (const section of ['lounge','custom']) assert.deepEqual(Object.keys(previous[section].games),['value']);
const refreshed = large.map(game=>({...game}));
assert.equal(moduleChanges(previous,moduleSnapshot({...data,loungeGames:refreshed})),null);
const edited = refreshed.with(-1,{...refreshed.at(-1),name:'Edited'});
const delta = moduleChanges(previous,moduleSnapshot({...data,loungeGames:edited}));
assert.equal(delta.lounge.games.at(-1).name,'Edited');
assert.deepEqual(delta.custom,{});

// A deterministic clock exercises both concurrent batches, timeouts, late
// completions and consumer churn without waiting on any external provider.
const native = {setTimeout,clearTimeout};
const timers = new Map();
globalThis.setTimeout = (callback, delay) => { timers.set(callback,delay); return callback; };
globalThis.clearTimeout = handle => timers.delete(handle);
async function tick(delay) {
  const timer = [...timers.keys()].find(fn=>timers.get(fn)===delay);
  assert(timer,'expected timer for '+delay);
  timers.delete(timer);
  timer();
  await new Promise(resolve=>setImmediate(resolve));
}
try {
  const calls = [], late = [];
  const api = { steamArtwork(ids) {
    calls.push(ids);
    if (calls.length<=2) return new Promise(resolve=>late.push(resolve));
    return ids.map(appid=>({appid,icon:'icon-'+appid}));
  }};
  const keep = acquireSteamArtwork(api,'42'), second = acquireSteamArtwork(api,'42');
  assert.equal(keep.promise,second.promise);
  keep.release();keep.release();
  for (let i=1000;i<6000;i++) acquireSteamArtwork(api,i).release();
  assert.equal(timers.size,1);
  await tick(25);
  assert.deepEqual(calls[0],['42']);
  const other = requestSteamArtwork(api,'43');
  await tick(25);
  const backlog = Array.from({length:5000},(_,i)=>requestSteamArtwork(api,i+100));
  assert.equal(await backlog[0],null);
  await tick(12000);
  assert.equal(await second.promise,null);
  await tick(12000);
  assert.equal(await other,null);
  const retry = requestSteamArtwork(api,'42');
  while (timers.size) await tick(25);
  assert.equal((await retry).icon,'icon-42');
  late[0]([{appid:'42',icon:'stale'}]);
  late[1]([]);
  const resolved = await Promise.all(backlog);
  assert.equal(resolved.filter(Boolean).length,511);
  assert.equal(resolved.at(-1).appid,'5099');
  assert.equal((await requestSteamArtwork(api,'42')).icon,'icon-42');
  assert(calls.every(batch=>batch.length<=40));
  const old = acquireSteamArtwork(api,'50000');
  old.release();
  const replacement = acquireSteamArtwork(api,'50000');
  old.release();
  await tick(25);
  assert.equal((await replacement.promise).icon,'icon-50000');
  assert.equal(timers.size,0);
} finally { Object.assign(globalThis,native); }

const targets = [{id:'test',name:'Game',exePath:'C:\\Game\\demo.exe'}];
for (const stop of ['suspend','clear','shutdown']) {
  const scheduled = new Set();
  const scans = [];
  const watcher = createExternalGameWatchService({
    path:path.win32,platform:'win32',normalWinPath:value=>String(value||'').toLowerCase(),
    isLikelyGameExe:()=>true,getRunningGameKeys:()=>[],
    sendExternalState(){assert.fail('late query reported a running game');},
    sendSession(){assert.fail('late query changed playtime');},
    setTimer(callback){scheduled.add(callback);return callback;},clearTimer(callback){scheduled.delete(callback);},
    execFile(file,args,{signal},done){assert.equal(file,'powershell.exe');scans.push({signal,done});},
  });
  await watcher.watch({games:targets});
  const running = watcher.scanNow();
  if (stop==='clear') await watcher.watch({games:[]});
  else watcher[stop]();
  assert.equal(scans[0].signal.aborted,true);
  scans[0].done(null,JSON.stringify([{ExecutablePath:targets[0].exePath}]));
  assert.equal((await running).ok,false);
  assert.equal(scheduled.size,0);
  if (stop==='suspend') {
    watcher.resume();
    assert.equal(scans.length,2);
    assert.equal(scans[1].signal.aborted,false);
    scans[1].done(null,'[]');
    await watcher.scanNow();
  }
  watcher.shutdown();
  assert.equal(scheduled.size,0);
  assert.equal(watcher.activeState(),null);
}
console.log('PASS: bounded caches, 5,000 expired records removed, queued art cancellation, two stalled batches, recovery, scanner shutdown and wake.');
