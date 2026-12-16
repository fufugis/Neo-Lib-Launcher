// Loaded inside the isolated, network-blocked Electron fixture.
// Observe Chromium's actual paint events and surface bounds, independently
// of the frame callbacks used by application JavaScript.
const assert = require('node:assert/strict');
module.exports = async function profile({ title, wc, dbg, run, metrics, wait, baseline }) {
  const send = (method, params) => dbg.sendCommand(method, params);
  const layers = new Map();
  const paints = new Map();
  let observing = false;
  const listener = (_, method, data) => {
    if (method === 'LayerTree.layerTreeDidChange') {
      layers.clear();
      for (const l of data.layers || []) if (l.drawsContent) layers.set(l.layerId,l);
    } else if (observing && method === 'LayerTree.layerPainted') {
      const {layerId:id,clip} = data;
      const row = paints.get(id) || { count:0, area:0, node:layers.get(id)?.backendNodeId };
      row.count++;
      row.area += clip.width*clip.height;
      paints.set(id,row);
    }
  };
  dbg.on('message',listener);
  await send('DOM.enable');
  await send('LayerTree.enable');
  async function name(id) {
    if (!id) return 'root';
    try {
      const {node} = await send('DOM.describeNode',{backendNodeId:id});
      if (node.pseudoType) return node.nodeName;
      const a = node.attributes || [];
      const key = ['data-testid','class','id'].find(k=>a.includes(k));
      return node.nodeName+' '+(key ? a[a.indexOf(key)+1].slice(0,56) : '');
    } catch { return 'detached'; }
  }
  const snapshot = async label => {
    await wait(540);
    paints.clear();
    const start=await metrics();
    observing=true;
    await wait(1650);
    observing=false;
    const end=await metrics();
    const secs=end.Timestamp-start.Timestamp;
    const rate = field => Math.round((end[field]-start[field])/secs*1000);
    const sorted = [...paints.values()].sort((a,b)=>b.area-a.area);
    const current = [...layers.values()].sort((a,b)=>b.width*b.height-a.width*a.height);
    const data = { title, label, layers:current.length, layerMP:+(current.reduce((n,l)=>n+l.width*l.height,0)/1e6).toFixed(2),
      paints:sorted.reduce((n,p)=>n+p.count,0), paintMP:+(sorted.reduce((n,p)=>n+p.area,0)/1e6).toFixed(1),
      task:rate('TaskDuration'), script:rate('ScriptDuration'), style:rate('RecalcStyleDuration'), layout:rate('LayoutDuration') };
    console.log(JSON.stringify(data));
    if (label==='normal') {
      console.log('Paints',JSON.stringify(await Promise.all(sorted.slice(0,7).map(async p=>[p.count,Math.round(p.area/1e6),await name(p.node)]))));
      console.log('Layers',JSON.stringify(await Promise.all(current.slice(0,15).map(async l=>[l.width,l.height,await name(l.backendNodeId)]))));
    }
    return data;
  };
  await wait(6800);
  console.log('Surfaces',JSON.stringify(await run(`(()=>{
    const out=[];
    for (const e of document.querySelectorAll('*')) {
      const s=getComputedStyle(e);
      if(s.backdropFilter==='none' && s.filter==='none' && s.mixBlendMode==='normal') continue;
      const b=e.getBoundingClientRect();
      if(b.width*b.height>50000) out.push([e.dataset.testid||e.getAttribute('class')?.slice(0,46), Math.round(b.width),Math.round(b.height),s.backdropFilter,s.filter.slice(0,48),s.mixBlendMode]);
    }
    return out.slice(0,23);
  })()`)));
  console.log('Animations',JSON.stringify(await run(`document.getAnimations().filter(a=>a.playState==='running').map(a=>[a.animationName,a.effect.pseudoElement||'',a.effect.target?.getAttribute?.('class')?.slice(0,44)]).filter((e,i,all)=>i===all.findIndex(z=>z[0]===e[0]))`)));
  const measured = await snapshot('normal');
  assert(measured.layers > 1, 'compositor telemetry available');
  if (!baseline) {
    assert(measured.paints < 80, 'steady motion must not repaint the shelf or game card every frame');
    assert(measured.paintMP < 18, 'no sustained full-layer invalidations');
  }
  if (process.env.NEOLIB_PROFILE_SWEEP) {
    for (const [label,css] of [
      ['ring','.row-5star-shimmer::before,.favorite-ring::before{animation:none!important}'],
      ['hint','.lounge-living-backdrop__highlight::before{animation:none!important}'],
      ['after','.lounge-game-card::after,.lounge-focus-light::before,.lounge-focus-light::after{animation:none!important}'],
      ['no glass','*{backdrop-filter:none!important}'],
      ['no filter','*{filter:none!important}'],
      ['no backdrop','.fx-cadence-layer,.lounge-living-backdrop,.theme-artwork,.visual-motion{display:none!important}'],
      ['no motion','*,*::before,*::after{animation-play-state:paused!important}'],
    ]) {
      const key=await wc.insertCSS(css);
      await snapshot(label);
      await wc.removeInsertedCSS(key);
    }
  }
  if (title === 'Lounge') {
    const cards = () => run(`(()=>{
      const list=Array.from(document.querySelectorAll('[data-lounge-game]'));
      const current=list.find(e=>e.matches('[aria-current=true]'));
      const clip=document.querySelector('.lounge-browser-shelf,.lounge-wall-grid')?.getBoundingClientRect();
      const b=current?.getBoundingClientRect();
      return { count:list.length, selected:current?.dataset.loungeGameId, observers:probe.shelves,
        initial:probe.mounted.size, covers:list.filter(e=>e.querySelector(':scope > span:first-child img')).length,
        selectedLoaded:!!current?.querySelector(':scope > span:first-child img'),
        centered:b && clip && Math.abs(b.x+b.width/2-clip.x-clip.width/2)<5,
      };
    })()`);
    const before=await cards();
    console.log('Shelf',JSON.stringify(before));
    assert.equal(before.count,109);
    if (!baseline) assert(before.observers===1 && before.initial<25 && before.covers<25 && before.covers>=5);
    await run("document.querySelectorAll('[data-lounge-game]')[108].dispatchEvent(new FocusEvent('focusin',{bubbles:true}))");
    for (let i=0;i<50;i++) {
      const candidate=await cards();
      if (candidate.selected!==before.selected && candidate.centered && candidate.selectedLoaded && candidate.covers<25) break;
      await wait(100);
    }
    const last=await cards();
    console.log('End',JSON.stringify(last));
    assert(last.centered && last.selectedLoaded && last.covers<25 && last.selected!==before.selected);
    await run("document.querySelector('[data-lounge-layout-button]').click()");
    await wait(500);
    const wall=await cards();
    console.log('Wall',JSON.stringify(wall));
    assert(wall.count===109 && wall.covers>2 && (baseline || wall.covers<109) && wall.selectedLoaded);
    await run("document.querySelector('[data-lounge-game]').dispatchEvent(new FocusEvent('focusin',{bubbles:true})); document.querySelector('.lounge-main-content').scrollTop=0");
    await wait(450);
    assert((await cards()).selectedLoaded);
    await run("document.querySelectorAll('[data-lounge-layout-button]')[1].click()");
    await wait(580);
    assert((await cards()).centered);
    await run(`const lounge=byTest("neo-lounge");lounge.dataset.loungeCoverGlow='neon';
      for (const card of lounge.querySelectorAll('.lounge-browser-card')) card.dataset.loungeCoverFrame='reactor';`);
    await wait(500);
    assert(await run('document.getAnimations().filter(a=>a.animationName==="lounge-neon-orbit").length>=4'));
    const neon = await snapshot('neon + reactor');
    if (!baseline) assert(neon.paintMP < 30, 'Neon and Reactor avoid large paint invalidations');
    await run("byTest('neo-lounge').dataset.loungeMotion='off'");
    assert.equal(await run('document.getAnimations().filter(a=>a.animationName==="lounge-neon-orbit").length'),0);
  } else if (!baseline) {
    assert(await run(`[...document.querySelectorAll('.favorite-ring')].some(e=>parseFloat(getComputedStyle(e,'::before').width)>e.clientWidth)`));
  }
  await send('LayerTree.disable');
  dbg.removeListener('message',listener);
  assert(!await run("document.body.textContent.includes('could not finish starting')"));
};
