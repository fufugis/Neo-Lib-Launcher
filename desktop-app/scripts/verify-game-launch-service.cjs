const assert = require('node:assert/strict');
const path = require('node:path');
const { createGameLaunchService } = require('../electron/game/game-launch-service.cjs');

(async () => {
  let clock = 1000;
  let shared = {};
  const safetyEvents = [];
  const sharedWrites = [];
  const spawnCalls = [];
  const discord = [];
  const exited = [];
  const childHandlers = {};
  let tokenIndex = 0;
  let rootOnline = false;
  const service = createGameLaunchService({
    path: path.win32, platform: 'win32', appStartedAt: 0, nowMs: () => clock,
    shell: { async openExternal(target) { safetyEvents.push(['uri', target]); }, async openPath() { return ''; } },
    crypto: { randomBytes() { tokenIndex += 1; return { toString: () => `token-${tokenIndex}` }; } },
    spawn(exe, args, options) {
      spawnCalls.push({ exe, args, options });
      if (!exe.includes('Launcher.exe')) queueMicrotask(() => {
        if (exe.endsWith('Missing.exe')) childHandlers.error(new Error('ENOENT'));
        else childHandlers.spawn();
      });
      return { once(event, handler) { childHandlers[event] = handler; }, on(event, handler) { childHandlers[event] = handler; }, unref() { spawnCalls.at(-1).unref = true; } };
    },
    recordSafety: (event, details) => safetyEvents.push([event, details]),
    readSharedSafety: () => shared,
    writeSharedSafety(value) { shared = value; sharedWrites.push(value); },
    setDiscordActivity: value => discord.push(['set', value]),
    clearDiscordActivity: () => discord.push(['clear']),
    sendExited: payload => exited.push(payload),
    checkLibraryRoot: async () => ({ ok: true, available: rootOnline }),
  });
  const event = { sender: { id: 7 } };
  assert.equal(service.arm(event).ok, false, 'startup quarantine must block arming');
  assert.deepEqual(await service.launch(event, { exePath: 'ms-settings:gaming-gamemode' }), { ok: true, target: 'uri' });
  clock = 20000;
  assert.deepEqual(service.arm(event), { ok: true, token: 'token-1' });
  assert.match((await service.launch(event, { exePath: 'C:\\Games\\One\\game.exe', gameId: 'one', name: 'Game', launchToken: 'wrong' })).error, /Launch button/);
  assert.deepEqual(service.arm(event), { ok: true, token: 'token-2' });
  assert.deepEqual(await service.launch(event, { exePath: 'C:\\Games\\One\\game.exe', launchArgs: '--safe windowed', gameId: 'one', name: 'Game', launchToken: 'token-2' }), { ok: true });
  assert.deepEqual(spawnCalls[0], { exe: 'C:\\Games\\One\\game.exe', args: ['--safe', 'windowed'], options: { detached: true, stdio: 'ignore', cwd: 'C:\\Games\\One' }, unref: true });
  assert.deepEqual([...service.runningKeys()], ['one']);
  clock += 2000;
  childHandlers.exit();
  assert.deepEqual(exited, [{ gameId: 'one', exePath: 'C:\\Games\\One\\game.exe', seconds: 2 }]);
  assert.deepEqual([...service.runningKeys()], []);
  assert.equal(discord.filter(entry => entry[0] === 'clear').length, 1);
  assert.deepEqual(sharedWrites[0], { lastAt: 20000, lockedUntil: 0 });

  assert.deepEqual(service.arm(event), { ok: true, token: 'token-3' });
  assert.match((await service.launch(event, { exePath: 'C:\\Games\\Two.exe', gameId: 'two', launchToken: 'token-3' })).error, /rapid repeated/);
  clock += 11000;
  assert.deepEqual(service.arm(event), { ok: true, token: 'token-4' });
  clock += 1300;
  assert.match((await service.launch(event, { exePath: 'C:\\Games\\Expired.exe', launchToken: 'token-4' })).error, /Launch button/);
  assert(safetyEvents.some(([name]) => name === 'blocked-missing-launch-authorization'));
  assert(safetyEvents.some(([name]) => name === 'blocked-local-rapid-repeat'));
  assert.equal(spawnCalls.length, 1, 'only one authorized non-cooled-down launch may spawn');
  clock += 12000;
  assert.deepEqual(service.arm(event), { ok: true, token: 'token-5' });
  assert.deepEqual(await service.launch(event, { exePath: 'C:\\Emulators\\RetroArch.exe', launchArgs: '--fullscreen "D:\\ROM Library\\Mario World.sfc"', workingDirectory: 'C:\\Emulators', gameId: 'rom-1', name: 'Super Mario World', launchToken: 'token-5' }), { ok: true });
  assert.deepEqual(spawnCalls.at(-1).args, ['--fullscreen', 'D:\\ROM Library\\Mario World.sfc'], 'Quoted ROM paths must remain one spawn argument.');
  assert.equal(spawnCalls.at(-1).options.cwd, 'C:\\Emulators', 'Retro profiles may choose the emulator working folder without invoking a shell.');
  clock += 12000;
  assert.deepEqual(service.arm(event), { ok: true, token: 'token-6' });
  assert.match((await service.launch(event, { exePath: 'D:\\Games\\Offline\\game.exe', libraryRootPath: 'D:\\Games', gameId: 'offline', launchToken: 'token-6' })).error, /unavailable/i);
  assert.equal(spawnCalls.length, 2, 'an offline root must not start the game');
  rootOnline = true;
  assert.deepEqual(service.arm(event), { ok: true, token: 'token-7' });
  assert.deepEqual(await service.launch(event, { exePath: 'D:\\Games\\Online\\game.exe', libraryRootPath: 'D:\\Games', gameId: 'online', launchToken: 'token-7' }), { ok: true });
  assert.equal(spawnCalls.length, 3);
  clock += 12000;
  assert.deepEqual(service.arm(event), { ok: true, token: 'token-8' });
  assert.deepEqual(await service.launch(event, { exePath: 'B:\\SteamLibrary\\steamapps\\common\\Icarus\\Icarus.exe', gameId: 'icarus', name: 'ICARUS', launcher: 'steam', source: 'steam-import', appid: '1149460', launchToken: 'token-8' }), { ok: true, target: 'steam' });
  assert(safetyEvents.some(([name, target]) => name === 'uri' && target === 'steam://run/1149460'), 'Steam imports must enter through Steam by app ID.');
  assert.equal(spawnCalls.length, 3, 'a normal Steam launch must not spawn the discovered game EXE.');
  clock += 12000;
  assert.deepEqual(service.arm(event), { ok: true, token: 'token-9' });
  assert.deepEqual(await service.launch(event, { exePath: 'B:\\SteamLibrary\\steamapps\\common\\Icarus\\Icarus.exe', gameId: 'icarus-route', launcher: 'steam', source: 'steam-import', appid: '1149460', launchRouteId: 'custom-dx11', launchToken: 'token-9' }), { ok: true });
  assert.equal(spawnCalls.length, 4, 'an explicitly selected custom route must keep its executable target.');
  clock += 12000;
  assert.deepEqual(service.arm(event), { ok: true, token: 'token-10' });
  assert.deepEqual(await service.launch(event, { exePath: 'C:\\Games\\Standalone.exe', gameId: 'standalone', launcher: 'steam', source: 'steam-import', appid: '1149460', steamOwned: false, launchToken: 'token-10' }), { ok: true });
  assert.equal(spawnCalls.length, 5, 'explicitly non-owned copies must not be redirected into Steam.');
  clock += 20000;
  let armed = service.arm(event);
  assert.equal((await service.launch(event, { exePath: 'C:\\Emulators\\RetroArch.exe', gameId: 'rom-two', launchArgs: '"D:\\ROMs\\Second.sfc"', launchToken: armed.token })).ok, true);
  clock += 90000; childHandlers.exit();
  assert.equal(exited.at(-1).gameId, 'rom-two'); assert.equal(exited.at(-1).seconds, 90, 'time belongs to ROM ID, not shared executable');
  clock += 20000; armed = service.arm(event);
  assert.equal((await service.launch(event, { exePath: 'C:\\Emulators\\RetroArch.exe', gameId: 'emulator-app', trackPlaytime: false, launchToken: armed.token })).ok, true);
  clock += 90000; childHandlers.exit();
  assert.deepEqual(exited.at(-1), { gameId: 'emulator-app', exePath: 'C:\\Emulators\\RetroArch.exe', seconds: 0, trackingDisabled: true });
  clock += 20000;
  const beforeFailure = [...service.runningKeys()], activityCount = discord.length;
  const failed = await service.launch(event, {exePath:'C:/Games/Missing.exe', gameId:'gone', launchToken:service.arm(event).token});
  assert.equal(failed.ok,false);
  assert.match(failed.error,/ENOENT/);
  assert.deepEqual([...service.runningKeys()],beforeFailure);
  assert.equal(discord.length,activityCount);
  for (const fail of [false, true]) {
    clock += 20000;
    const before = [...service.runningKeys()], exits = exited.length;
    const opening = service.launch(event, { exePath: 'B:\\World of Warcraft\\World of Warcraft Launcher.exe', gameId:'wow', launcher:'battlenet', launchToken:service.arm(event).token });
    assert.deepEqual([...service.runningKeys()],before,'Bootstrapper must not suppress the real game process');
    if(fail) childHandlers.error(new Error('missing'));
    else childHandlers.spawn();
    assert.deepEqual(await opening,fail ? {ok:false,error:'Error: missing'} : {ok:true,target:'launcher'});
    assert.equal(exited.length,exits,'No gameplay or short-launch failure from opening a launcher');
  }
  console.log('PASS: launch safety, exact spawn arguments, ROM-specific session identity and emulator/manual tracking suppression. Fake child events only; no process launched.');
})().catch(error => { console.error(error); process.exitCode = 1; });
