import assert from 'node:assert/strict';
import { createMetadataWorkflow } from '../src/services/metadata-workflow.mjs';
import { EMPTY_REFRESH_QUEUE } from '../src/state/metadata-refresh-state.mjs';

function harness(overrides = {}) {
  const events = {
    notices: [], reviews: [], fetching: [], updates: [], accepts: [], troubleshoot: [],
    queue: [], picker: [], selected: [], modes: [], confirms: [], tidy: [], reviewModes: [],
  };
  const games = overrides.games || [{ id: 'game-1', name: 'Test Game', exePath: 'C:\\Games\\Test\\game.exe' }];
  const nativeApi = overrides.nativeApi || {
    fetchMetadata: async () => ({ name: 'Test Game', source: 'gog', headerImage: 'https://images.test/header.jpg' }),
    cacheImage: async (url) => `cached:${url}`,
  };
  const workflow = createMetadataWorkflow({
    isElectron: overrides.isElectron ?? true,
    notify: (message) => events.notices.push(message),
    setRefreshReview: (value) => events.reviews.push(value),
    setFetching: (value) => events.fetching.push(value),
    nativeApi,
    settings: { geminiKey: '', aiModel: 'gemini-2.5-flash', ...(overrides.settings || {}) },
    setAcceptPreview: (value) => events.accepts.push(value),
    setTroubleshoot: (value) => events.troubleshoot.push(value),
    updateGame: (id, patch) => events.updates.push({ id, patch }),
    libraryRef: { current: { games } },
    setMetadataRepairQueue: (value) => events.queue.push(value),
    setTidyOpen: (value) => events.tidy.push(value),
    setTidyReviewMode: (value) => events.reviewModes.push(value),
    setSelectedId: (value) => events.selected.push(value),
    setMode: (value) => events.modes.push(value),
    setFetchPickerGame: (value) => events.picker.push(value),
    metadataRepairQueue: overrides.metadataRepairQueue || { ...EMPTY_REFRESH_QUEUE },
    currentItems: games,
    setConfirmCfg: (value) => events.confirms.push(value),
    guessNameFromPath: () => 'Derived Game',
    now: () => Date.UTC(2026, 8, 17),
  });
  return { workflow, events, nativeApi, games };
}

{
  const { workflow, events } = harness({ isElectron: false });
  assert.equal(await workflow.refetchGame({ id: 'game-1', name: 'Test Game' }, { silent: true }), null);
  assert.deepEqual(events.notices, ['Re-fetch only works in the installed app.']);
}

{
  let calls = 0;
  const { workflow, events } = harness({ nativeApi: { fetchMetadata: async () => { calls += 1; return null; } } });
  await workflow.refetchGame({ id: 'game-1', name: 'Test Game' });
  assert.equal(calls, 0, 'Normal refresh must open reviewed candidates instead of replacing metadata');
  assert.equal(events.reviews[0]?.field, 'all-locked');
}

{
  const requests = [];
  const cachedImages = [];
  const { workflow, events, games } = harness({
    games: [{ id: 'steam', name: 'Steam Game', appid: 42, launcher: 'steam', exePath: 'C:\\Games\\Steam\\game.exe', coverUrl: 'https://images.test/existing-cover.jpg' }],
    nativeApi: {
      deriveMetadataHints: async () => ({ hints: [{ query: 'Wrong extra title' }] }),
      fetchMetadata: async (request) => { requests.push(request); return { name: 'Steam Result', source: 'steam', appid:42, portraitFallback:true, portraitImage:'https://images.test/guessed', headerImage: 'https://images.test/steam.jpg' }; },
      cacheImage: async (url) => { cachedImages.push(url); return `cached:${url}`; },
    },
  });
  await workflow.refetchGame({ id: 'steam', name: 'Steam Game', appid: 42, launcher: 'steam', exePath: 'C:\\Games\\Steam\\game.exe', coverUrl: 'https://images.test/existing-cover.jpg' }, { silent: true });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].lockedAppid, 42, 'Known Steam identity must remain locked during automatic refresh');
  assert.equal(({ ...games[0], ...events.updates[0].patch }).coverUrl, 'https://images.test/existing-cover.jpg', 'wide Steam headers must not replace an existing portrait cover');
  assert.equal(events.updates[0].patch.headerImage, 'https://images.test/steam.jpg', 'wide Steam art remains available in the hero slot');
  assert.deepEqual(cachedImages, [], 'wide headers are not cached as cover art');
  assert.deepEqual(events.fetching, [true, false]);
}

{
  const requests = [];
  const { workflow, events } = harness({
    nativeApi: {
      deriveMetadataHints: async () => ({ hints: [] }),
      fetchMetadata: async (request) => { requests.push(request); return { name: 'World of Warcraft', source: 'battlenet' }; },
      cacheImage: async (url) => url,
    },
  });
  await workflow.refetchGame({ id: 'wow', name: 'World of Warcraft', appid: 999, launcher: 'battlenet', launcherProductId: 'wow' }, { autoApply: true });
  assert.equal(requests[0].lockedAppid, null, 'Battle.net must use its own product identity rather than a stale store app id');
  assert.equal(events.updates[0].patch.source, 'battlenet');
  assert.equal(events.accepts.length, 0);
}

{
  const { workflow, events, games } = harness();
  workflow.beginMetadataRepairQueue(games);
  assert.equal(events.queue[0]?.active, true);
  assert.equal(events.selected[0], 'game-1');
  assert.equal(events.modes[0], 'library');
  assert.equal(events.picker[0]?.id, 'game-1');
}

{
  const games = [{ id: 'game-1', name: 'Test Game', manualOverride: false }];
  const { workflow, events } = harness({ games });
  workflow.requestMetadataRefresh('full');
  assert.equal(events.confirms[0]?.confirmLabel, 'Refresh all 1');
  events.confirms[0].onConfirm();
  assert.deepEqual(events.reviewModes, ['all']);
  assert.deepEqual(events.tidy, [true], 'full metadata refresh opens one scrollable review list instead of a popup per game');
  assert.match(events.notices.at(-1), /scrollable review list/);
}

{
  const game={id:'s',name:'Portal 2',launcher:'steam',steamAppId:'620',appid:12,source:'steam-import',
    artworkLocks:{cover:true,icon:true},coverUrl:'mine',icon:'mine',about:'Long description',screenshots:['mine']};
  const {workflow,events}=harness({games:[game],nativeApi:{fetchMetadata:async request=>{
    assert.equal(request.lockedAppid,'620');
    return {source:'steam',name:'Wrong game',appid:21};
  }}});
  assert.equal(await workflow.refetchGame(game,{silent:true}),null);
  assert.equal(events.updates.length,0);
  await workflow.applyAcceptedMetadata(game,{name:'Portal',source:'steam',appid:21,exePath:'bad',playtime:12,
    portraitImage:'new',coverUrl:'new',icon:'new',screenshots:[],about:'',headerImage:'hero'});
  const patch=events.updates[0].patch;
  for(const key of ['source','appid','exePath','playtime','portraitImage','coverUrl','icon','screenshots','about'])assert(!Object.hasOwn(patch,key),key+' protected');
  assert.equal(patch.headerImage,'hero');
}
{
  const {workflow,events,games}=harness({nativeApi:{fetchMetadata:async()=>{throw Error('offline')},cacheImage:async()=>{throw Error('cache unavailable')}}});
  await workflow.refetchGame(games[0],{autoApply:true});
  assert.deepEqual(events.fetching,[true,false]);
  assert.equal(events.updates.length,0);
  await workflow.applyAcceptedMetadata(games[0],{source:'gog',portraitImage:'https://images.test/cover'});
  assert.equal(events.updates[0].patch.coverUrl,'https://images.test/cover');
}
{
  const promises=[];
  const {workflow,events,games}=harness({nativeApi:{fetchMetadata:()=>new Promise(resolve=>promises.push(resolve))}});
  const a=workflow.refetchGame(games[0],{silent:true}),b=workflow.refetchGame(games[0],{silent:true});
  promises[1]({source:'gog',name:'Latest'});await b;
  promises[0]({source:'gog',name:'Stale'});await a;
  assert.deepEqual(events.updates.map(v=>v.patch.name),['Latest']);
}
{
  let finish;
  const {workflow,events,games}=harness({nativeApi:{cacheImage:()=>new Promise(resolve=>{finish=resolve;})}});
  const old=workflow.applyAcceptedMetadata(games[0],{name:'Stale',portraitImage:'https://images.test/slow'});
  await workflow.applyAcceptedMetadata(games[0],{name:'Newer'});
  finish('cached:old');await old;
  assert.deepEqual(events.updates.map(v=>v.patch.name),['Newer']);
}
console.log('PASS: metadata workflow preserves reviewed refresh, store identity locks, Battle.net identity, cached artwork, repair queues and bulk confirmation. Injected native API only.');
