// Deterministic hidden-window replay. Throttling is deliberately disabled so
// Chromium does not hide redundant work. No native app profile or live games.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
if (!process.versions.electron) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'neolib-background-'));
  const env = { ...process.env, NEOLIB_BACKGROUND_PROFILE: profile };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require('node:child_process').spawnSync(require('electron'), [__filename], {
    env, stdio: 'inherit', windowsHide: true, timeout: process.env.NEOLIB_SOAK === '1' ? 480000 : 140000,
  });
  if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith('neolib-background-')) {
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch { console.warn('Test profile still busy.'); }
  }
  if (result.error) console.error(result.error);
  process.exit(result.status ?? 1);
}
const { app, BrowserWindow, ipcMain } = require('electron');
app.setPath('userData', process.env.NEOLIB_BACKGROUND_PROFILE);
const root = path.resolve(process.env.NEOLIB_TEST_PACKAGE || path.join(__dirname, '..'));
const baseline = process.env.NEOLIB_BASELINE === '1';
const version = require('../package.json').version;
const games = Array.from({ length: 109 }, (_, i) => ({
  id: 'g'+i, name: 'Orbit '+String(i).padStart(3,'0'), exePath: 'C:/Synthetic/'+i+'.exe',
  launcher: 'manual', categoryIds: [], rating: i%6, about:'A synthetic game',
}));
const settings = { welcomeCompleted:true, firstRun:false, lastSeenVersion:version, tutorialSeen:true,
  ratingSystemVersion:2, graphicsSuggestionsVersion:1, gpuSetupVersion:1, fungistEnabled:true,
  soundsEnabled:false, theme:'synthwave', controllerNavigationEnabled:true, gameRestMode:true };
const lounge = { games, theme:settings.theme, themeSettings:settings, initialLayout:'browser',
  controllerEnabled:true, soundsEnabled:false, resting:false };
const counts = {};
let idleSeconds = 0;
const soakMode = process.env.NEOLIB_SOAK === '1';
let soak;
for (const file of ['preload.js','module-preload.cjs']) {
  const contents = fs.readFileSync(path.join(root,'electron',file),'utf8');
  for (const [,channel] of contents.matchAll(/ipcRenderer\.invoke\(['"]([^'"]+)['"]/g)) {
    if (channel in counts) continue;
    counts[channel] = 0;
    ipcMain.handle(channel, (event, payload) => {
      counts[channel]++;
      if (soak && channel.startsWith('modules:')) {
        const method = channel.slice(8);
        if (method === 'snapshot') return soak.service.read(event);
        if (['publish','request','complete','close'].includes(method)) return soak.service[method](event, payload);
      }
      switch(channel) {
        case 'library:load': return { games, categories:[], tools:[], toolCategories:[] };
        case 'settings:load': return settings;
        case 'modules:snapshot': return { ok:true, official:{official:true}, lounge };
        case 'system:idleSeconds': return idleSeconds;
        case 'game:watchExternal': return {ok:true, watching:games.length, ignored:0};
        case 'launcher:detect': return {};
        case 'system:health': return {cpuPercent:10,ramPercent:50};
        case 'news:fetchAll': return {ok:true,items:[]};
        case 'news:historyForGame': return {ok:true,items:[],noSource:true};
        case 'modules:publish': case 'modules:request': return {ok:true};
        case 'deals:fetch': return [{title:'Demo 1'},{title:'Demo 2'}];
      }
      if (channel.endsWith(':save')) return true;
      if (/(?:list|load|detectLaunchers)$/.test(channel)) return [];
      return {ok:false,error:'Offline fixture'};
    });
  }
}
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
const init = () => {
  const state = window.probe = { frames:0, pads:0, hidden:false, writers:{}, timers:0 };
  Object.defineProperties(document, {
    hidden:{ get:()=>state.hidden }, visibilityState:{get:()=>state.hidden?'hidden':'visible'},
    hasFocus:{value:()=>!state.hidden},
  });
  window.setHidden = hidden => {
    state.hidden=hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event(hidden?'blur':'focus'));
  };
  navigator.getGamepads = () => { state.pads++; return []; };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = fn => raf(time => { state.frames++; fn(time); });
  const interval = window.setInterval.bind(window);
  window.setInterval = (fn,ms,...args) => interval((...values) => {state.timers++; fn(...values);},ms,...args);
  window.byTest = id => document.querySelector('[data-testid="'+id+'"]');
  new MutationObserver(changes=>{
    for (const change of changes) {
      const el=change.target;
      const key=el.dataset?.testid || el.getAttribute?.('class')?.slice(0,42) || el.nodeName;
      state.writers[key]=(state.writers[key] || 0)+1;
    }
  }).observe(document,{subtree:true,attributes:true,attributeFilter:['style']});
};
function observeShelf() {
  const state = window.probe;
  const Observer = window.IntersectionObserver;
  state.shelves = 0;
  state.mounted = new Set();
  window.IntersectionObserver = class extends Observer {
    constructor(fn, opts) {
      super(fn,opts);
      if (opts?.rootMargin === '1000px') state.shelves++;
    }
  };
  const observer = new MutationObserver(changes => {
    for (const change of changes) for (const el of change.addedNodes) {
      if (!el.querySelectorAll) continue;
      for (const card of [el,...el.querySelectorAll('[data-lounge-game]')]) {
        if (card.dataset?.loungeCardVisible === 'true') state.mounted.add(card.dataset.loungeGameId);
      }
    }
    if (state.mounted.size) observer.disconnect();
  });
  observer.observe(document,{subtree:true,childList:true});
}
async function check(module) {
  const preload=path.join(root,'electron',module?'module-preload.cjs':'preload.js');
  const win=new BrowserWindow({show:false,width:1440,height:900,webPreferences:{
    preload,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,offscreen:true,
  }});
  console.log("Opening",module?'Lounge':'Library');
  const wc=win.webContents;
  if (soakMode) soak = require('./long-session.cjs')({root,win,wait,BrowserWindow,app});
  wc.on('render-process-gone',(_e,details)=>console.error(details));
  wc.on('console-message',(_e,level,msg)=>{ if(level>=3) console.warn(msg.slice(0,140)); });
  wc.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_,cb)=>cb({cancel:true}));
  const run = code => wc.executeJavaScript(code);
  await win.loadURL('about:blank');
  const dbg = wc.debugger;
  dbg.attach('1.3');
  console.log('Preparing probe');
  await dbg.sendCommand('Page.enable');
  console.log('Page ready');
  await dbg.sendCommand('Performance.enable');
  console.log('Counters ready');
  await dbg.sendCommand('Page.addScriptToEvaluateOnNewDocument',{source:'('+init.toString()+')()'});
  if (process.env.NEOLIB_FOREGROUND === '1') {
    await dbg.sendCommand('Page.addScriptToEvaluateOnNewDocument',{source:'('+observeShelf.toString()+')()'});
  }
  const metrics = async () => Object.fromEntries((await dbg.sendCommand('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const sample = async label => {
    await wait(1700);
    await run('Object.assign(probe,{frames:0,pads:0,writers:{},timers:0});void 0');
    const before=await metrics();
    app.getAppMetrics();
    await wait(2300);
    const after=await metrics();
    const cpu=app.getAppMetrics().find(p=>p.pid===wc.getOSProcessId())?.cpu.percentCPUUsage;
    const data=await run(`(()=>{
      const {frames,pads,writers,timers}=probe;
      const anim=document.getAnimations().filter(a=>a.playState==='running');
      return {frames,pads,timers,animations:anim.length, css:[...new Set(anim.map(a=>a.animationName))].slice(0,8),
        writers:Object.entries(writers).sort((a,b)=>b[1]-a[1]).slice(0,4),
        rest:document.querySelector('[data-neolib-resting]')?.dataset.neolibResting,
        idle:!!document.querySelector('[data-neolib-idle=true]')};
    })()`);
    const perSecond = k => Math.round(1000*(after[k]-before[k])/(after.Timestamp-before.Timestamp));
    console.log(label,JSON.stringify({...data,taskMsPerSec:perSecond('TaskDuration'),scriptMsPerSec:perSecond('ScriptDuration'),rendererCPU:cpu?.toFixed(2)}));
    assert(!await run("document.body.textContent.includes('could not finish starting')"));
    return data;
  };
  const until = async expression => {
    for (let n=0;n<80;n++) { if (await run(expression)) return; await wait(100); }
    throw Error(expression+' '+await run('document.body.innerText.slice(0,300)'));
  };
  console.log('Loading files');
  await win.loadFile(path.join(root,'dist-renderer/index.html'), module ? {query:{module:'neolib.lounge'}} : {});
  console.log('Ready',await run('document.readyState'));
  await until(module?'!!byTest("neo-lounge")':'!!byTest("tab-library")');
  if (!module) {
    await run("byTest('tab-library').click();void 0");
    await until("!!byTest('game-row-g0')");
    await run("byTest('game-row-g0').click();void 0");
    await until("!!byTest('detail-title')");
  }
  if (soak) {
    await soak.runCycles({wc,dbg,run,until,counts});
    dbg.detach();
    win.destroy();
    return;
  }
  const title = module?'Lounge':'Library';
  if (process.env.NEOLIB_FOREGROUND === '1') {
    await require('./foreground-probe.cjs')({ title, wc, dbg, run, metrics, wait, baseline });
    dbg.detach();
    win.destroy();
    return;
  }
  console.log('Running samples');
  const visible = await sample(title);
  await run('setHidden(true)');
  const hidden = await sample(title+' hidden');
  await run('setHidden(false)');
  await wait(600);
  const game = active => module
    ? wc.send('modules:context',{ok:true,patch:true,lounge:{ resting:active }})
    : wc.send('game:externalState',{active,gameId:active?'g0':null,name:active?games[0].name:''});
  game(true);
  const resting = await sample(title+' playing');
  game(false);
  if (!module) {
    await wait(400);
    wc.send('window:visibility',{visible:false});
    const tray = await sample(title+' tray');
    if (!baseline) {
      assert.equal(tray.rest,'true');
      assert.equal(tray.animations,0);
      assert.equal(tray.pads,0);
      assert(!tray.writers.some(([id])=>id.includes('deals-bar-view-all')));
    }
    wc.send('window:visibility',{visible:true});
    await wait(1600);
  }
  const resumed = await sample(title+' resumed');
  assert.equal(counts['game:launch'],0);
  if (!baseline) {
    assert(visible.pads>0 && resumed.pads>0, 'controller discovery restarts');
    assert(visible.animations>0 && resumed.animations>0,'visible motion returns');
    assert.equal(hidden.pads,0);
    assert(resting.pads <= (module ? 3 : 0), 'Rest has no frame-rate device discovery');
    assert(visible.pads<=3 && resumed.pads<=3, 'absent controller checks are sparse');
    assert.equal(hidden.animations,0);
    assert.equal(resting.animations,0);
    for (const state of [hidden,resting]) {
      assert(!state.writers.some(([key])=>key.includes('deals-bar-view-all')));
      assert(state.frames < 15, 'no continuous background frame driver');
    }
    if (!module) {
      assert.equal(hidden.rest,'false');
      assert.equal(resting.rest,'true');
      assert.equal(resumed.rest,'false');
      assert(await run("!!byTest('fungist-mascot') && !!document.querySelector('[data-deals-pulse]')"));
      // Exercise the distinct soft idle path and controller wake.
      game(true);
      await until("!!document.querySelector('[data-neolib-resting=true]')");
      idleSeconds = 900;
      game(false);
      await until("!!document.querySelector('[data-neolib-idle=true]')");
      assert(await run("!!byTest('fungist-mascot') && !document.querySelector('[data-deals-pulse]')"));
      idleSeconds = 0;
      await run("window.dispatchEvent(new Event('neolib:controller-activity'))");
      await until("!!document.querySelector('[data-deals-pulse]')");
      assert(await run("!document.querySelector('[data-neolib-idle=true]') && !!byTest('fungist-mascot')"));
      console.log('PASS: mascot stays available in soft idle, controller activity wakes the UI.');
    }
  }
  if (!module) {
    await wait(500);
    const before = counts['news:fetchAll'];
    const saves = counts['library:save'];
    const at = Date.now();
    wc.send('playtime:externalSession', {gameId:'g0',sessionId:'checkpoint',basePlaytime:0,totalSeconds:60,startedAt:at-60000,at,final:false});
    for (let step=0; step<30 && saves === counts['library:save']; step++) await wait(100);
    console.log('Playtime checkpoint', { writes:counts['library:save']-saves, news:counts['news:fetchAll']-before });
    assert(before>0 && counts['library:save']>saves, 'playtime checkpoint saved and news supported');
    if (!baseline) assert.equal(counts['news:fetchAll'],before,'checkpoint should not refetch news');
  }
  dbg.detach();
  win.destroy();
}
app.on('window-all-closed', () => {});
app.whenReady().then(async()=>{
  if (soakMode || !process.env.NEOLIB_LOUNGE_ONLY) await check(false);
  if (!soakMode) await check(true);
  app.quit();
}).catch(error=>{console.error(error);app.exit(1);});
