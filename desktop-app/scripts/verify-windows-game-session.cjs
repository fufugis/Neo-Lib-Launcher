// Optional Windows-only integration test. Requires a local build. No installed
// game, real app profile, launcher, admin privileges or network needed.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const cp=require('node:child_process'),assert=require('node:assert/strict');
if (!process.versions.electron) {
  const env={...process.env}; delete env.ELECTRON_RUN_AS_NODE;
  const result=cp.spawnSync(require('electron'),[__filename,...process.argv.slice(2)],{env,stdio:'inherit',windowsHide:true,timeout:60000});
  process.exit(result.status??1);
}
const {app,BrowserWindow,ipcMain,shell}=require('electron');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'neolib-windows-session-'));
app.setPath('userData',profile);
app.whenReady().then(async()=>{
  const root=process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname,'..');
  const load=relative=>require(path.join(root,'electron',relative));
  const preload=path.join(root,'electron/preload.js');
  const win=new BrowserWindow({show:false,width:1400,height:900,webPreferences:{preload,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,offscreen:true}});
  win.webContents.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_details,callback)=>callback({cancel:true}));
  const storage=load('storage/app-storage.cjs').createAppStorage({app,path,fs,fsp:fs.promises});
  assert.equal(storage.dataDir(),profile);
  const documents=load('storage/document-store.cjs').createDocumentStore({storage});
  const folder=path.join(profile,'World of Warcraft'),edition=path.join(folder,'_retail_');
  const exe=path.join(edition,'Wow.exe'),code=path.join(profile,'test-sleeper.cs');
  fs.mkdirSync(edition,{recursive:true});
  fs.writeFileSync(code,'class NeoLibDetectionTest { static void Main() { System.Threading.Thread.Sleep(10000); } }');
  const compiler=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe');
  cp.execFileSync(compiler,['/nologo','/target:exe','/out:'+exe,code],{windowsHide:true,timeout:12000});
  const title='Synthetic Windows session';
  await documents.saveLibrary({games:[{id:'wow-fixture',name:title,exePath:path.join(folder,'World of Warcraft Launcher.exe'),launcher:'battlenet',playtime:0}],categories:[]});
  await documents.saveSettings({welcomeCompleted:true,firstRun:false,lastSeenVersion:require('../package.json').version,tutorialSeen:true,ratingSystemVersion:2,graphicsSuggestionsVersion:1,gpuSetupVersion:1,soundsEnabled:false,usageReportingEnabled:false});
  // Exercise the packaged adapter with only the native services needed here.
  const main=fs.readFileSync(path.join(root,'electron/main.js'),'utf8');
  const services={};
  const deps={fs,path,shell,appStorage:storage,mainWindow:win,crypto:require('node:crypto'),execFile:cp.execFile,
    gameLaunchService:{runningKeys:()=>[]},remainingIpcServices:services,
    ...load('game/external-game-watch-service.cjs'),...load('game/external-session-journal.cjs')};
  // Shut down mid-query and verify the actual helper exits, including when
  // its normal 8-second timeout has not elapsed. No game has been launched.
  let helper, helperExit, querySignal;
  const watcher = deps.createExternalGameWatchService({
    path, normalWinPath:value=>String(value||'').toLowerCase(), isLikelyGameExe:()=>true,
    getRunningGameKeys:()=>[],sendExternalState(){assert.fail('late state after shutdown');},
    execFile(file,args,options,callback) {
      querySignal = options.signal;
      helper = cp.execFile(file,args,options,callback);
      helperExit = new Promise(resolve=>helper.once('close',resolve));
      return helper;
    },
  });
  await watcher.watch({games:[{id:'cleanup',name:title,exePath:exe}]});
  assert(helper?.pid);
  const scanning = watcher.scanNow();
  watcher.shutdown();
  assert.equal(querySignal?.aborted,true);
  assert.equal((await scanning).ok,false);
  await helperExit;
  assert(helper.killed,'shutdown did not cancel the process query');
  console.log('PASS: Windows process-list helper closed on mid-scan shutdown.');
  const monitor=new Function(...Object.keys(deps),
    main.match(/const NOISE_KEYWORDS = \[[\s\S]*?function isLikelyGameExe\(filename\) \{[\s\S]*?\n\}/)[0]+'\n'+
    main.slice(main.indexOf('function normalWinPath('),main.indexOf("powerMonitor?.on?.('suspend'"))+
    '\nreturn externalGameWatch;')(...Object.values(deps));
  services['game:scanExternalNow']=()=>monitor.scanNow();
  const registered=new Set();
  const registerIpc=(name,fn)=>{registered.add(name);ipcMain.handle(name,fn);};
  load('ipc/game-ipc.cjs').registerGameIpc({registerIpc,services:new Proxy(services,{get:(obj,key)=>obj[key]||(()=>{throw Error('No launches in a session test');})})});
  load('ipc/persistence-ipc.cjs').registerPersistenceIpc({registerIpc,documents});
  for (const [,name] of fs.readFileSync(preload,'utf8').matchAll(/ipcRenderer\.invoke\(['"]([^'"]+)['"]/g)) {
    if (!registered.has(name)) registerIpc(name,()=>/(?:list|load|detectLaunchers)$/.test(name)?[]:{ok:false,error:'Outside test'});
  }
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const run=s=>win.webContents.executeJavaScript(s);
  const indicator=()=>run('document.querySelector("[data-testid=titlebar-playing-game]")?.textContent || ""');
  const child=cp.spawn(exe,[],{windowsHide:true,stdio:'ignore'});
  const finished=new Promise((resolve,reject)=>{child.once('exit',resolve);child.once('error',reject)});
  try {
    const html=path.join(root,'dist-renderer/index.html');
    await win.loadFile(html);
    for(let i=0;i<75&&!await indicator();i++)await wait(100);
    assert((await indicator()).includes(title),'real Windows game match reaches the Playing indicator');
    assert.equal(await finished,0);
    const check=await run('window.api.scanExternalGamesNow()');
    assert(check.ok && !check.active);
    await wait(700);
    assert.equal(await indicator(),'');
    const game=(await documents.loadLibrary()).games[0],seconds=Math.round(game.playtime*60);
    assert(seconds>=6&&seconds<19,'expected a single approximately ten second session, got '+seconds);
    assert.equal(Math.round(Object.values(game.playtimeDays).reduce((a,b)=>a+b,0)*60),seconds);
    const journal=JSON.parse(fs.readFileSync(path.join(profile,'external-playtime.json'),'utf8'));
    assert.equal(journal.entries.length,1);
    assert.equal(journal.entries[0].final,true);
    assert.equal(journal.entries[0].totalSeconds,seconds);
    const reloaded=new Promise(resolve=>win.webContents.once('did-finish-load',resolve));
    win.reload();await reloaded;await wait(1500);
    assert(await run('!!document.querySelector("[data-testid=side-navigation-rail]")'),'reload completed');
    assert.equal(await indicator(),'');
    assert.equal((await documents.loadLibrary()).games[0].playtime,game.playtime,'reloading must not count the journal twice');
    console.log('PASS: Windows process, watcher, renderer, Playing indicator, exit, disk, calendar and reload. Seconds credited once:',seconds);
  } finally {
    monitor.shutdown();await finished;
    fs.unlinkSync(exe);fs.unlinkSync(code);
    win.destroy();
  }
  app.quit();
}).catch(error=>{console.error(error);app.exit(1)});
