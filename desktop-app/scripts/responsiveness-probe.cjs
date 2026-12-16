// Measure the real packaged renderer with the same local data and window size.
// Start at navigation and include two frame boundaries after the expected DOM.
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
function install() {
  window.by = key=>document.querySelector('[data-testid="'+key+'"]');
  window.timing = { tasks:[], errors:[] };
  new PerformanceObserver(list=>{
    for (const entry of list.getEntries()) timing.tasks.push([Math.round(entry.startTime),Math.round(entry.duration)]);
  }).observe({type:'longtask',buffered:true});
  window.addEventListener('error',e=>timing.errors.push(e.message));
  const frame = ()=>new Promise(resolve=>requestAnimationFrame(resolve));
  window.measureChange = async (act,ready,start=performance.now())=>{
    act();
    const sync = performance.now()-start;
    while(!ready()){
      if(performance.now()-start>12000) throw Error('Timed out: '+ready+' '+document.body.innerText.slice(0,60));
      await frame();
    }
    const dom = performance.now()-start;
    await frame();
    await frame();
    return [sync,dom,performance.now()-start].map(Math.round);
  };
  window.boot = measureChange(()=>{},()=>!!by('home-hub') && !!by('tab-library'),0);
}
module.exports = async function({root,win,wc,run,wait,counts,name,count,actions,until,delayed}) {
  const profile = process.env.NEOLIB_PROFILE === '1';
  const inspect = async label=>{
    if (!profile) return;
    console.log(label,await run(`JSON.stringify({nodes:document.querySelectorAll('*').length,option:document.querySelectorAll('option').length,
      areas:[...document.querySelectorAll('[data-testid]')].map(n=>[n.dataset.testid,n.querySelectorAll('*').length]).sort((a,b)=>b[1]-a[1]).slice(0,10),
      many:[...document.querySelectorAll('*')].filter(n=>n.childElementCount>50).map(n=>[n.dataset.testid||n.tagName,n.childElementCount]).slice(0,10)})`));
  };
  const dbg = wc.debugger;
  await win.loadURL('about:blank');
  dbg.attach('1.3');
  const command = (key,data)=>dbg.sendCommand(key,data);
  await command('Page.enable');
  await command('Page.addScriptToEvaluateOnNewDocument',{source:'('+install.toString()+')()'});
  if (profile) await command('Profiler.enable');
  const start = async()=>{if(profile)await command('Profiler.start');};
  async function stop(label) {
    if(!profile)return;
    const {profile:{nodes,samples}} = await command('Profiler.stop');
    const byId = new Map(nodes.map(n=>[n.id,n]));
    const parents = new Map();
    for (const n of nodes) for(const id of n.children||[]) parents.set(id,n.id);
    const totals = new Map(), source = new Map();
    for(const id of samples) {
      const seen = new Set();
      for(let p=id;p;p=parents.get(p)){
        const fn=byId.get(p).callFrame;
        if(!fn.url.includes('/assets/') || !fn.url.endsWith('.js')) continue;
        const file=path.basename(fn.url);
        if(!source.has(file))source.set(file,fs.readFileSync(path.join(root,'dist-renderer/assets',file),'utf8').split('\n'));
        const line = source.get(file)[fn.lineNumber] || '';
        const key=file.split('-')[0]+':'+(fn.lineNumber+1)+':'+fn.columnNumber+' '+line.slice(fn.columnNumber,fn.columnNumber+88);
        if(seen.has(key))continue;
        seen.add(key);
        const value=totals.get(key)||[0,0];
        value[0]++;if(id===p)value[1]++;
        totals.set(key,value);
      }
    }
    console.log('PROFILE',label,samples.length);
    for(const [name,[total,self]] of [...totals].filter(([k])=>!k.startsWith('index:')).sort((a,b)=>b[1][0]-a[1][0]).slice(0,35))console.log(total,self,name);
  }
  const result = {count, boot:[], library:[], switches:[], settings:[], close:[]};
  const measure = (action,ready)=>run('measureChange(()=>{'+action+'},()=>'+ready+')');
  await start();
  await win.loadFile(path.join(root,'dist-renderer/index.html'));
  result.boot.push(await run('boot'));
  await wait(350);
  await stop('startup');
  await inspect('HOME');
  if (process.env.NEOLIB_INTERACTIONS === '1') {
    await require('./verify-responsive-controls.cjs')({win,run,wait,actions,until,command,count,delayed});
    dbg.detach();
    return;
  }
  console.log('START',JSON.stringify(result.boot),JSON.stringify(counts));
  result.library.push(await measure("by('tab-library').click()","!!by('game-row-g0') && !!by('detail-title')"));
  await wait(350);
  await inspect('LIBRARY');
  await start();
  for(const id of [2,5,1,3,4,0,5,3,1,2,4,0]) {
    result.switches.push(await measure("by('game-row-g"+id+"').click()","by('detail-title')?.innerText.includes('"+name(id)+"')"));
    await wait(90);
  }
  await stop('switches');
  await start();
  for(let i=0;i<5;i++) {
    await measure("by('sidebar-rail-settings-menu-btn').click()","!!by('sidebar-rail-settings-btn')");
    result.settings.push(await measure("by('sidebar-rail-settings-btn').click()","!!by('settings-modal') && !!by('opt-game-rest-mode')"));
    await wait(300);
    if(!i)await inspect('SETTINGS');
    result.close.push(await measure("by('settings-modal').querySelector('[data-testid=modal-close-btn]').click()","!by('settings-modal')"));
    await wait(80);
  }
  await stop('settings');
  const timing = await run('timing');
  assert.deepEqual(timing.errors,[]);
  assert.equal(await run("by('detail-title')?.innerText.includes('"+name(0)+"')"),true);
  assert(!await run("document.body.innerText.includes('could not finish starting')"));
  assert.equal(counts['library:load'],1);
  console.log('RESULT',JSON.stringify({...result,...timing,counts}));
  dbg.detach();
};
