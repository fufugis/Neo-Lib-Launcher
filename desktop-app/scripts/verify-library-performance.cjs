// Offline production benchmark. Optional arguments: game count and tree|flat|icons|shelves|latency.
// In latency mode use NEOLIB_SAVED_SIZES=1 for a full Storage widget,
// or run test:responsive-controls for keyboard, pointer and stale-data checks.
// NEOLIB_TEST_PACKAGE selects a packaged app.asar. Set NEOLIB_BASELINE=1
// on both sides of a timing comparison to run only the common interactions.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
if (!process.versions.electron) {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'neolib-library-bench-'));
  let status = 1;
  try {
    const result = require('node:child_process').spawnSync(require('electron'), [__filename, ...process.argv.slice(2)],
      { env: { ...env, NEOLIB_BENCH_PROFILE: temp }, stdio: 'inherit', windowsHide: true, timeout: 300000 });
    if (result.error) console.error(result.error);
    status = result.status ?? 1;
  } finally {
    // Only this run's new temporary profile, after the Electron process exits.
    if (path.dirname(temp) === os.tmpdir() && path.basename(temp).startsWith('neolib-library-bench-')) {
      try { fs.rmSync(temp, { recursive:true, force:true, maxRetries:3 }); }
      catch { console.warn('Temporary test profile still in use.'); }
    }
  }
  process.exit(status);
}

const { app, BrowserWindow, ipcMain } = require('electron');
const profile = process.env.NEOLIB_BENCH_PROFILE || fs.mkdtempSync(path.join(os.tmpdir(), 'neolib-library-bench-'));
app.setPath('userData', profile);
const root = path.resolve(process.env.NEOLIB_TEST_PACKAGE || path.join(__dirname, '..'));
const preload = path.join(root, 'electron/preload.js');
const count = Number(process.argv[2] || 1200);
const mode = process.argv[3] || 'tree';
const baseline = process.env.NEOLIB_BASELINE === '1';
assert(Number.isInteger(count) && count >= 100 && count <= 10000);
const name = i => 'Orbit ' + String(i).padStart(5, '0') + (mode === 'flat' ? ' A long title designed to wrap onto a second line' : '');
const many = mode === 'shelves';
const categoryId = i => many ? 'shelf-' + Math.floor(i / 12) : 'orbit';
const games = Array.from({ length: count }, (_, i) => {
  const art = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="hsl(' + (i%360) + ',60%,45%)"/><text x="10" y="50">' + i + '</text></svg>');
  const stored = process.env.NEOLIB_SAVED_SIZES === '1' ? {
    installSizeBytes:(i+1)*1048576, installSizeMeasuredAt:1700000000000,
    installSizeScan:{exePath:'C:/Synthetic/'+i+'.exe',root:'C:/Synthetic/folder'+i},
  } : {};
  return { ...stored, id: 'g' + i, name: name(i), icon: art, coverUrl: art, launcher: 'manual',
    exePath: 'C:/Synthetic/' + i + '.exe', categoryIds: [categoryId(i)], rating: i%6, about: 'Offline fixture' };
});
const library = { _neoLibSchemaVersion: 1, games, categories: Array.from(new Set(games.map(g=>g.categoryIds[0])),id=>({id,name:id})), tools:[], toolCategories:[] };
const settings = { welcomeCompleted:true, firstRun:false, lastSeenVersion:require('../package.json').version,
  tutorialSeen:true, ratingSystemVersion:2, graphicsSuggestionsVersion:1, gpuSetupVersion:1,
  fungistEnabled:false, soundsEnabled:false, theme:'synthwave', twoRow:many, coverWallShape:many?'square':'portrait', coverWallDensity:many?14:5, libraryIconMode:mode==='icons', showLibraryCategories:mode!=='flat' };
// A locked game also belongs to a public shelf and is pinned. This extra
// fixture only runs in the multi-shelf test, outside the benchmark comparison.
if (many) {
  library.categories.push({id:'private',name:'Locked',private:true,pinHash:'test-only'});
  games.push({id:'secret', name:'Forbidden title', categoryIds:[categoryId(0),'private'], launcher:'manual', exePath:'C:/Synthetic/hidden.exe'});
  settings.pinnedGameIds = ['secret'];
}
const channels = [...fs.readFileSync(preload, 'utf8').matchAll(/ipcRenderer\.invoke\(['"]([^'"]+)['"]/g)].map(m => m[1]);
const latency = mode === 'latency';
const counts = {};
const actions = [];
if (process.env.NEOLIB_INTERACTIONS === '1') {
  settings.homeLayout = { playtimeCalendarPreferences: { gameId:'g7' } };
  for (const [i,game] of games.slice(0,6).entries()) {
    game.playtime = 120 + i;
    game.lastPlayedAt = Date.now() - (i === 5 ? 10 : 1) * 86400000;
    game.headerImage = game.coverUrl;
    game.developers = ['Sample studio'];
    game.publishers = ['Publisher'];
    game.releaseDate = '1 Jan, 2024';
    game.metacritic = 87;
    game.website = 'https://example.invalid';
    game.genres = ['Action', 'Adventure'];
    game.screenshots = [games[(i+1)%6].coverUrl];
  }
  for (const game of games.slice(0,8)) { game.appid = Number(game.id.slice(1))+1; game.source='steam'; }
}
// Hold the first game's replies until a later selection has painted its data.
const delayed = [];
const reply = (first, value) => first ? new Promise(resolve => delayed.push(() => resolve(value))) : value;
let launches = 0;
for (const channel of new Set(channels)) ipcMain.handle(channel, (_event,payload) => {
  if (latency && process.env.NEOLIB_INTERACTIONS === '1') {
    if (channel==='news:fetchAll') return {ok:true,items:games.slice(0,4).map((game,i) => ({
      id:'news-'+i,gameId:game.id,gameName:game.name,title:'Test story '+i,date:Date.now()-i*60000,
    }))};
    if (channel==='app:openPath') { actions.push(payload); return {ok:true}; }
    if (channel==='updates:scan' && payload?.games?.length===1) {
      const {id,appid} = payload.games[0];
      actions.push('scan:'+id);
      return reply(id==='g0', {ok:true, items:[{platform:'Steam',remainingBytes:appid*1048576}]});
    }
    if (channel==='steam:manifest') {
      actions.push('manifest:'+payload);
      return reply(payload===1, {ok:true,buildid:'fixture-'+payload});
    }
    if (channel==='settings:save') actions.push('calendar:'+payload?.homeLayout?.playtimeCalendarPreferences?.gameId);
  }
  if (latency) counts[channel] = (counts[channel] || 0) + 1;
  if (channel === 'game:launch') launches++;
  if (channel === 'library:load') return library;
  if (channel === 'settings:load') return settings;
  if (channel.endsWith(':save')) return true;
  if (channel === 'game:watchExternal') return {ok:true,watching:count,ignored:0};
  if (channel === 'launcher:detect') return {};
  if (channel === 'news:historyForGame') return {ok:true,items:[],fetchedAt:Date.now(),noSource:true};
  if (/(?:list|load|detectLaunchers)$/.test(channel)) return [];
  return {ok:false,error:'Offline fixture'};
});
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:1440, height:900,
    webPreferences:{preload,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,offscreen:true} });
  const wc = win.webContents;
  wc.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']}, (_, callback) => callback({cancel:true}));
  const run = source => wc.executeJavaScript(source);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (condition, description) => {
    for (let i=0; i<100; i++) {
      if (await run(condition)) return;
      await wait(50);
    }
    throw Error('Timed out waiting for ' + description + ' ' + await run('document.body.innerText.slice(0,420)'));
  };
  if (latency) {
    await require('./responsiveness-probe.cjs')({root,win,wc,run,wait,counts,name,count,actions,until,delayed});
    assert.equal(launches,0);
    win.destroy();
    app.quit();
    return;
  }
  await win.loadFile(path.join(root, 'dist-renderer/index.html'));
  await until('!!document.querySelector("[data-testid=tab-library]")', 'sidebar');
  await wait(1000);
  await run(`window.byTest=id=>document.querySelector('[data-testid="'+id+'"]');void 0`);
  wc.debugger.attach('1.3');
  const stats = {count,mode};
  console.log('Ready', count, mode);
  const measure = async (key, selector) => {
    await wait(750);
    await wc.debugger.sendCommand('HeapProfiler.collectGarbage');
    const heap = await wc.debugger.sendCommand('Runtime.getHeapUsage');
    const mem = app.getAppMetrics().find(item => item.pid === wc.getOSProcessId())?.memory;
    const data = await run(`({mounted:document.querySelectorAll('${selector}').length, nodes:document.querySelectorAll('*').length, images:document.images.length})`);
    stats[key] = {...data, heapMiB: +(heap.usedSize/1048576).toFixed(1), residentMiB: Math.round(mem?.workingSetSize/1024)};
    console.log(key, JSON.stringify(stats[key]));
    assert(data.mounted > 0);
    if (many) assert(!await run("document.body.textContent.includes('Forbidden title') || !!byTest('pinned-tile-secret')"), 'locked game leaked in '+key);
    if (!baseline && count >= 800) assert(data.mounted < count/2, key + ' mounts too many rows');
  };
  const click = async (id, ready) => {
    await run(`window.started=performance.now();byTest("${id}").click();void 0`);
    await until(ready, id);
    return run('Math.round(performance.now()-started)');
  };
  stats.openMs = await click('tab-library', '!!byTest("game-row-g0")');
  const rows = '[data-testid^="game-row-g"]';
  await measure('library', rows);
  assert(await run(`!!byTest("${mode==='flat'?'sidebar-flat-game-list':mode==='icons'?'library-icon-grid':'section-'+categoryId(0)}")`));
  const last = count-1;
  const key = async name => {
    await run(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'${name}',bubbles:true,cancelable:true}));void 0`);
    await wait(130);
  };
  const checkMenu = async (trigger, id, finalItem) => {
    await run(`(()=>{const el=byTest("${trigger}");el.focus({preventScroll:true});el.dispatchEvent(new MouseEvent('contextmenu',{clientX:innerWidth-1,clientY:innerHeight-1,bubbles:true,cancelable:true}))})()`);
    await until(`!!byTest("${id}")`, id);
    await wait(240);
    const position = await run(`(()=>{const m=byTest("${id}"),r=m.getBoundingClientRect();return [r.left,r.top,innerWidth-r.right,innerHeight-r.bottom,m.contains(document.activeElement)]})()`);
    assert(position[4] && position.slice(0,4).every(v=>v>=8), 'menu position and focus: ' + position);
    await key('End');
    assert.equal(await run('document.activeElement.dataset.testid'), finalItem);
    await key('Escape');
    assert.equal(await run(`!!byTest("${id}")`), false);
    assert.equal(await run('document.activeElement.dataset.testid'), trigger);
  };
  if (!baseline) {
    await checkMenu('select-game-g0','game-options-g0','game-ctx-remove-g0');
    if (mode==='tree') await checkMenu('section-menu-btn-orbit','category-context-menu','cat-ctx-delete-orbit');
  }
  if (!baseline && (mode === 'icons' || mode === 'flat')) {
    await run("byTest('select-game-g0').focus();void 0");
    await key('ContextMenu');
    await click('game-ctx-pin-g0', mode === 'flat' ? "!!byTest('pinned-tile-g0')" : "!byTest('game-ctx-pin-g0')");
    const origin = mode==='flat' ? 'pinned-tile-g0' : 'select-game-g0';
    await run("byTest('"+origin+"').focus();void 0");
    await key('ContextMenu');
    await until("byTest('game-ctx-pin-g0')?.textContent.includes('Unpin')", 'unpin available');
    await click('game-ctx-pin-g0',"!byTest('pinned-tile-g0') && !!byTest('game-row-g0')");
  }
  const scroll = async (id, target) => {
    await run(`byTest("${id}").scrollTop=byTest("${id}").scrollHeight;void 0`);
    await until(target, 'last entry of ' + id);
    await wait(240);
    const result = await run(`(()=>{const box=byTest("${id}");const r=(${target}).getBoundingClientRect(), b=box.getBoundingClientRect();return {bottom:r.bottom,top:r.top,rootTop:b.top,rootBottom:b.bottom,scroll:box.scrollTop,height:box.scrollHeight,focused:document.activeElement.dataset.testid}})()`);
    assert(result.bottom > result.rootTop && result.top < result.rootBottom,'last item visible in '+id+' '+JSON.stringify(result));
  };
  if (!baseline) {
    if (mode === 'tree') {
      // A native drag must keep its source even as the page beneath it changes.
      await run(`window.dragData=new DataTransfer();byTest("game-row-g0").dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:dragData}));void 0`);
      assert.equal(await run("dragData.getData('text/game-id')"), 'g0');
    }
    await run('byTest("sidebar-tree").scrollTop=byTest("sidebar-tree").scrollHeight / 2;void 0');
    await wait(480);
    assert(await run(`(()=>{const root=byTest("sidebar-tree"), b=root.getBoundingClientRect();
      return [...root.querySelectorAll('${rows}')].some(el=>{const r=el.getBoundingClientRect();return r.bottom>b.top && r.top<b.bottom})})()`), 'middle of tree visible');
  }
  await scroll('sidebar-tree', 'byTest("game-row-g'+last+'")');
  if (mode === 'tree' && !baseline) {
    assert(await run('!!byTest("game-row-g0")'), 'drag source retained');
    await run(`byTest("game-row-g0").dispatchEvent(new DragEvent("dragend",{bubbles:true,dataTransfer:dragData}));delete window.dragData;void 0`);
    await until('!byTest("game-row-g0")', 'release drag source');
  }
  stats.selectMs = await click((baseline?'game-row-g':'select-game-g')+last, 'byTest("detail-title")?.textContent==="'+name(last)+'"');
  await wait(300);
  if (!baseline) {
    const button = 'select-game-g'+last;
    await until(`byTest('${button}')?.getAttribute('aria-current')==='true'`, 'selected game');
    await run(`byTest('${button}').focus();void 0`);
    await key('ContextMenu');
    await until(`!!byTest('game-options-g${last}')`, 'keyboard menu');
    await key('Escape');
    await run(`byTest('${button}').blur();void 0`);
  }
  const search = async term => {
    await run(`(()=>{const el=byTest('library-search-input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,"${term}");el.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  };
  if (!baseline && mode === 'tree') {
    await run(`byTest('section-orbit').querySelector('[aria-expanded="true"]').click();void 0`);
    await until("!byTest('game-row-g"+last+"')", 'collapse before search');
  }
  await search(name(7));
  await until(`!!byTest('game-row-g7')&&!byTest('game-row-g0')&&!byTest('game-row-g${last}')`, 'filter');
  await search('');
  if (!baseline && mode === 'tree') {
    await until(`!!byTest("section-orbit").querySelector('[aria-expanded="false"]')`, 'restore collapsed state');
    await run(`byTest('section-orbit').querySelector('[aria-expanded="false"]').click();void 0`);
    await wait(300);
  }
  await until("!!byTest('game-row-g0')", 'clear filter');
  if (!baseline && mode === 'tree') {
    await click('sidebar-select-games','!!byTest("sidebar-collection-actions")');
    await click('select-game-g0','byTest("select-game-g0").getAttribute("aria-pressed")==="true"');
    await scroll('sidebar-tree', 'byTest("game-row-g'+last+'")');
    await click('select-game-g'+last, 'byTest("sidebar-collection-actions").textContent.includes("2 selected")');
    await run('byTest("sidebar-tree").scrollTop=0;void 0');
    await until('byTest("select-game-g0")?.getAttribute("aria-pressed")==="true"', 'selection after scroll');
    await click('sidebar-select-games','!byTest("sidebar-collection-actions")');
  }
  if (many) {
    await search('Forbidden title');
    await until('!!byTest("library-no-results") && !byTest("game-row-g0")', 'protected search');
    assert(!await run('!!byTest("game-row-secret") || !!byTest("pinned-tile-secret")'));
    await search('');
    await until('!!byTest("game-row-g0")','protected search cleared');
  }
  stats.wallMs = await click('tab-cover-wall', '!!byTest("cover-wall-title")');
  await measure('wall','[data-testid="cover-wall-title"]');
  if (!baseline) {
    win.setSize(1120,760);
    await wait(350);
    const grid = await run(`(()=>{const button=byTest('cover-wall-title').closest('button'), parent=button.parentElement;
      return [parent.querySelectorAll('button').length,button.getBoundingClientRect().width,
        [...parent.querySelectorAll('button')].filter(b=>b.offsetTop===button.offsetTop).length]})()`);
    assert.equal(grid[2], many?14:5,'grid lanes after resize');
    assert(grid[1]>30);
    win.setSize(1440,900);
    await wait(350);
  }
  await scroll('library-cover-wall', 'document.querySelector(\'button[title="Open '+name(last)+' details"]\')');
  const checkPeek = async target => {
    await run(`window.originButton=(${target});originButton.click();void 0`);
    await until('!!byTest("wall-peek")','Wall quick preview');
    await wait(350);
    assert(await run(`(()=>{const b=byTest('wall-peek').getBoundingClientRect();
      const close=byTest('wall-peek-close'), r=close.getBoundingClientRect();
      return b.top>=0 && b.bottom<=innerHeight && close===document.activeElement &&
        close.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`), 'quick preview accessible after scrolling');
    await key('Escape');
    assert(await run('!byTest("wall-peek") && document.activeElement===originButton'), 'return focus to last game');
    await run('originButton.blur();delete window.originButton;void 0');
  };
  if (!baseline) await checkPeek(`document.querySelector('button[title="Open ${name(last)} details"]')`);
  await run('byTest("library-cover-wall").scrollTop=0;void 0');
  await wait(350);
  await click('wall-view-details', '!!byTest("wall-details-list")');
  await measure('details', '[data-testid="wall-details-list"] button.w-full.grid');
  await scroll('library-cover-wall', 'Array.from(byTest("wall-details-list").querySelectorAll("button.grid")).find(b=>b.textContent.includes("'+name(last)+'"))');
  if (!baseline) await checkPeek(`Array.from(byTest('wall-details-list').querySelectorAll('button.grid')).find(b=>b.textContent.includes('${name(last)}'))`);
  await click('tab-library', '!!byTest("sidebar-tree")');
  await measure('returned', rows);
  assert.equal(launches, 0);
  assert.equal(await run('document.body.textContent.includes("NEO-LIB could not finish starting")'),false);
  console.log(JSON.stringify(stats));
  wc.debugger.detach();
  win.destroy();
  app.quit();
}).catch(error => { console.error(error); app.exit(1); });
