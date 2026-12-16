const assert = require('node:assert/strict');
const path = require('node:path');
const { createExternalGameWatchService } = require('../electron/game/external-game-watch-service.cjs');

(async () => {
  let processPaths = ['C:\\Games\\Overwatch\\Overwatch.exe'];
  const locallyLaunched = new Set();
  const events = [];
  const timers = [];
  const cleared = [];
  const execCalls = [];
  const service = createExternalGameWatchService({
    path: path.win32, platform: 'win32',
    normalWinPath: value => String(value || '').replace(/^"|"$/g, '').replace(/\//g, '\\').toLowerCase(),
    isLikelyGameExe: name => name.toLowerCase().endsWith('.exe') && !/(helper|assistant|launcher)/i.test(name),
    readShortcutLink(file) {
      if (file.endsWith('missing.lnk')) throw Error('Invalid');
      return {target:file.endsWith('helper.lnk')?'C:\\Games\\launcher.exe':'C:\\Games\\Shortcut Game\\play.exe'};
    },
    getRunningGameKeys: () => locallyLaunched.values(),
    sendExternalState: payload => events.push(payload),
    setTimer(callback, delay) { const timer = { callback, delay }; timers.push(timer); return timer; },
    clearTimer(timer) { cleared.push(timer); },
    execFile(file, args, options, callback) {
      execCalls.push({ file, args, options });
      callback(null, JSON.stringify(processPaths.map((ExecutablePath, index) => ({ ProcessId: index + 1, ExecutablePath }))));
    },
  });
  const games = [
    { id: 'ow', name: 'Overwatch', exePath: 'C:\\Games\\Overwatch\\Overwatch.exe' },
    { id: 'helper', name: 'Helper', exePath: 'C:\\Games\\Helper.exe' },
    { id: 'relative', name: 'Relative', exePath: 'game.exe' },
  ];
  assert.deepEqual(await service.watch({ games }), { ok: true, watching: 1, ignored: 2 });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(events, [{ active: true, gameId: 'ow', name: 'Overwatch' }]);
  assert.equal(timers.at(-1).delay, 8000);
  assert.equal(execCalls[0].file, 'powershell.exe');
  assert(execCalls[0].args.includes('-Command'));

  processPaths = [];
  assert.deepEqual(await service.scanNow(), { ok: true, active: false, gameId: null, name: '' });
  assert.deepEqual(events.at(-1), { active: false, gameId: null, name: '' });
  assert.equal(timers.at(-1).delay, 30000);

  // Battle.net can save a bootstrapper while the actual game runs as a child
  // executable inside the same owned install folder. This must be detected
  // without treating an idle Battle.net client elsewhere on disk as a game.
  processPaths = ['C:\\Games\\Overwatch\\retail\\Overwatch.exe'];
  locallyLaunched.clear();
  assert.deepEqual(await service.watch({ games: [{ id: 'ow-child', name: 'Overwatch', exePath: 'C:\\Games\\Overwatch\\OverwatchLauncher.exe', installDir: 'C:\\Games\\Overwatch' }] }), { ok: true, watching: 1, ignored: 0 });
  await service.scanNow();
  assert.deepEqual(events.at(-1), { active: true, gameId: 'ow-child', name: 'Overwatch' });
  processPaths = ['C:\\Program Files (x86)\\Battle.net\\Battle.net.exe'];
  assert.deepEqual(await service.scanNow(), { ok: true, active: false, gameId: null, name: '' });

  processPaths = ['C:\\Games\\Overwatch\\Overwatch.exe'];
  locallyLaunched.add('ow-child');
  assert.deepEqual(await service.scanNow(), { ok: true, active: false, gameId: null, name: '' });
  assert.equal(events.length, 4, 'the child-game transition and its local-launch exclusion must each be visible once');
  assert.deepEqual(await service.watch({ games: [] }), { ok: true, watching: 0, ignored: 0 });
  assert(cleared.length > 0, 'disabling the watch must clear the scheduled timer');
  assert.deepEqual(await service.scanNow(), { ok: false, noTargets: true });
  processPaths=['C:\\Games\\Shortcut Game\\play.exe'];
  assert.deepEqual(await service.watch({games:['valid','missing','helper'].map(id=>({id,exePath:'C:\\Desktop\\'+id+'.lnk'}))}),{ok:true,watching:1,ignored:2});
  assert.equal((await service.scanNow()).gameId,'valid','local shortcut target is readable without launching it');
  processPaths=['C:\\Games\\Shortcut Game\\another.exe'];
  const pendingScan=service.scanNow();
  assert.equal(service.scanNow(),pendingScan,'simultaneous checks reuse one Windows scan');
  assert.equal((await pendingScan).active,false,'shortcut does not grant ownership of the folder');
  await service.watch({games:[]});
  const legacyWow={id:'wow',name:'World of Warcraft',launcher:'battlenet',exePath:'B:\\World of Warcraft\\World of Warcraft Launcher.exe'};
  for(const [edition,exe] of [['_forever_','Wow.exe'],['_retail_','Wow.exe'],['_classic_','WowClassic.exe'],['_classic_era_','WowClassic.exe']]){
    processPaths=[`B:\\World of Warcraft\\${edition}\\${exe}`,`B:\\World of Warcraft\\${edition}\\Utils\\WowVoiceProxy.exe`];
    await service.watch({games:[legacyWow]});await new Promise(resolve=>setImmediate(resolve));
    assert.equal((await service.scanNow()).gameId,'wow',`${edition}: legacy launcher-only entry detects its real process`);
    processPaths=[`B:\\World of Warcraft\\${edition}\\Utils\\WowVoiceProxy.exe`,'B:\\World of Warcraft\\WowError.exe'];
    assert.equal((await service.scanNow()).active,false,'Voice/error helpers must not keep WoW running');
  }
  processPaths=['E:\\World of Warcraft\\_retail_\\Wow.exe'];
  assert.equal((await service.scanNow()).active,false,'No cross-install or name-only WoW matching');
  await service.watch({games:[{...legacyWow,launcher:'other'}]});await new Promise(resolve=>setImmediate(resolve));
  assert.notEqual((await service.scanNow()).active,true,'Only confirmed Battle.net legacy entries receive the compatibility fallback');
  await service.watch({games:[{...legacyWow,installDir:'E:\\World of Warcraft'}]});await new Promise(resolve=>setImmediate(resolve));
  assert.equal((await service.scanNow()).gameId,'wow','An explicit saved install folder wins over legacy inference');
  await service.watch({games:[]});
  const oldGames=[
    legacyWow,
    {id:'overwatch',launcher:'battlenet',exePath:'D:\\BattleNet\\Overwatch\\Overwatch Launcher.exe'},
    {id:'warcraft',launcher:'BattleNet',exePath:'D:\\BattleNet\\Warcraft III\\Warcraft III Launcher.exe'},
    {id:'lol',launcher:'riot',exePath:'D:\\Riot Games\\League of Legends\\LeagueClient.exe'},
    {id:'steam-game',launcher:'steam',exePath:'D:\\SteamLibrary\\steamapps\\common\\Title\\Installer\\D3D11Install.exe'},
  ];
  const cases=[
    ['wow','B:\\World of Warcraft\\_retail_\\Wow.exe'],
    ['overwatch','D:\\BattleNet\\Overwatch\\_retail_\\Overwatch.exe'],
    ['warcraft','D:\\BattleNet\\Warcraft III\\_retail_\\x86_64\\Warcraft III.exe'],
    ['lol','D:\\Riot Games\\League of Legends\\Game\\League of Legends.exe'],
    ['steam-game','D:\\SteamLibrary\\steamapps\\common\\Title\\Game\\Binaries\\Game-Win64-Shipping.exe'],
  ];
  processPaths=[];
  await service.watch({games:oldGames});await new Promise(resolve=>setImmediate(resolve));
  for(const [id,exe] of cases){
    processPaths=[exe];
    assert.equal((await service.scanNow()).gameId,id,exe);
    assert.equal(service.activeState().gameId,id);
    processPaths=[exe.replace(/[^\\]+$/,'BlizzardBrowser.exe'),exe.replace(/[^\\]+$/,'ffmpeg.exe')];
    assert.equal((await service.scanNow()).active,false);
  }
  processPaths=[...oldGames.map(g=>g.exePath),'B:\\World of Warcraft\\Mods\\Other.exe','D:\\BattleNet\\Overwatch\\_retail_\\BlizzardBrowser\\Browser.exe','D:\\SteamLibrary\\steamapps\\common\\Title 2\\Game.exe'];
  assert.equal((await service.scanNow()).active,false,'launchers, helpers and sibling games excluded');
  await service.watch({games:[{...legacyWow,exePath:'B:\\World of Warcraft\\_retail_\\Wow.exe',installDir:'B:\\World of Warcraft'}]});
  processPaths=['B:\\World of Warcraft\\Mods\\Other.exe'];
  assert.equal((await service.scanNow()).active,false,'explicit WoW folders reject unrelated tools');
  const folder='D:\\Games\\Shared';
  processPaths=[folder+'\\another.exe'];
  await service.watch({games:['a','b'].map(id=>({id,exePath:folder+'\\'+id+'.exe',installDir:folder}))});
  assert.equal((await service.scanNow()).active,false,'ambiguity cannot silently assign playtime');
  processPaths=[folder+'\\b.exe'];
  assert.equal((await service.scanNow()).gameId,'b','exact file wins');
  await service.watch({games:['x','y'].map(id=>({id,installDir:folder}))});
  assert.equal((await service.scanNow()).active,false,'ambiguous folder-only entries cannot earn arbitrary time');
  await service.watch({games:[{id:'folder',installDir:folder}]});
  assert.equal((await service.scanNow()).gameId,'folder','explicit install directory with no launch target');
  await service.watch({games:[]});
  console.log('PASS: external-game watch filters helper/relative targets, detects exact executable paths, ignores games launched by NEO-LIB, emits only state changes and uses 8s active/30s idle scheduling. No real process query ran.');
})().catch(error => { console.error(error); process.exitCode = 1; });
