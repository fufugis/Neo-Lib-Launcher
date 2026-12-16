// Real Chromium decode, resampling, source selection and cancellation.
// Everything is synthetic, including the two simulated remote image hosts.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
if (!process.versions.electron) {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require('node:child_process').spawnSync(require('electron'), [__filename],
    { env, stdio: 'inherit', windowsHide: true, timeout: 60000 });
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}
const { app, BrowserWindow } = require('electron');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'neolib-cover-quality-')));
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

app.whenReady().then(async () => {
  const esbuild = require('node:module').createRequire(require.resolve('vite'))('esbuild');
  const bundle = await esbuild.build({
    stdin: { resolveDir: path.resolve(__dirname, '..'), loader: 'jsx', contents: `
      import React from 'react';
      import { createRoot } from 'react-dom/client';
      import { flushSync } from 'react-dom';
      import LoungeCover from './src/components/lounge/LoungeCover.jsx';
      import { inspectCover } from './src/components/lounge/lounge-cover-quality.mjs';
      const root = createRoot(document.getElementById('root'));
      const make = (w,h) => Object.assign(document.createElement('canvas'), { width:w, height:h });
      const poster = make(600,900);
      const paint = poster.getContext('2d');
      paint.fillStyle='#184061'; paint.fillRect(0,0,600,900);
      for(let i=0;i<160;i++) {
        paint.fillStyle=['#f6ce81','#407990','#252850','#c32f66'][i%4];
        paint.fillRect(i*163%600,i*197%900,60,70);
      }
      paint.fillStyle='#ffffff';paint.font='bold 70px Arial';paint.fillText('ASTRAL',125,460);
      const blur=make(600,900), blurred=blur.getContext('2d');
      blurred.filter='blur(10px)';blurred.drawImage(poster,0,0);
      const tiny=make(50,75);tiny.getContext('2d').drawImage(poster,0,0,50,75);
      const pixel=make(600,900), pix=pixel.getContext('2d');
      pix.imageSmoothingEnabled=false;pix.drawImage(tiny,0,0,600,900);
      const padded=make(780,1020);padded.getContext('2d').drawImage(poster,160,10);
      const matte=make(780,1020);matte.getContext('2d').fillRect(0,0,780,1020);matte.getContext('2d').drawImage(poster,160,10);
      const wide=make(600,260);wide.getContext('2d').drawImage(poster,0,0,600,260);
      const medium=make(300,450);medium.getContext('2d').drawImage(poster,0,0,300,450);
      const sky=make(600,900), skyPaint=sky.getContext('2d');
      skyPaint.drawImage(poster,0,0);skyPaint.fillStyle='#123859';skyPaint.fillRect(0,0,600,180);
      const assets={poster,tiny,pixel,blur,padded,matte,wide,medium,sky,blank:make(600,900)};
      window.data=Object.fromEntries(Object.entries(assets).map(([name,canvas])=>[name,canvas.toDataURL()]));
      window.sample=async name=>{const im=new Image();im.src=data[name];await im.decode();return inspectCover(im)};
      window.api={ steamArtwork: async ids=>ids.map(appid=>({appid,portraitImage:data.tiny,portraits:[data.tiny,data.poster]})) };
      window.show=(record,scale=1)=>{
        const g={id:'game',name:'Astral',...record}; window.saved=JSON.stringify(g); window.current=g;
        flushSync(()=>root.render(<LoungeCover game={g} scale={scale} />));
      };
      window.check=()=>{ const i=document.querySelector('[data-lounge-cover].visible');
        if(!i)return null;
        const rect=i.getBoundingClientRect(), box=i.parentElement.getBoundingClientRect();
        return { which:Object.keys(data).find(k=>data[k]===i.src)||i.dataset.loungeCover,detail:i.dataset.coverDetail,
          width:rect.width,height:rect.height,x:rect.left-box.left,y:rect.top-box.top,
          unchanged:window.saved===JSON.stringify(window.current),url:i.src.startsWith('http')?i.src:'' };
      };
    ` }, bundle:true, write:false, format:'iife', define:{ 'process.env.NODE_ENV':'"development"' },
  });
  const win = new BrowserWindow({ show:false, width:850, height:640,
    webPreferences:{ sandbox:true, contextIsolation:true, backgroundThrottling:false, offscreen:true } });
  const wc=win.webContents;
  const run=source=>wc.executeJavaScript(source);
  const requests=[];
  let remoteImage, available = false;
  await wc.session.protocol.handle('https',async request=>{
    requests.push(request.url);
    if (request.url.startsWith('https://retry.test/') && !available) return new Response('',{status:503});
    if(request.url.startsWith('https://slow.test/')) await wait(330);
    if(!request.url.endsWith('/cover'))return new Response('',{status:404});
    return new Response(remoteImage,{ headers:{'content-type':'image/png','access-control-allow-origin':'*'} });
  });
  await win.loadURL('data:text/html,'+encodeURIComponent(`<style>
    #root{width:200px;height:300px}.lounge-cover-art{position:relative;display:block;width:100%;height:100%;overflow:hidden}
    [data-lounge-cover]{position:absolute}.invisible{visibility:hidden} .lounge-cover-bleed{position:absolute;width:100%;height:100%}
    </style><div id="root"></div>`));
  await run(bundle.outputFiles[0].text);
  remoteImage=Buffer.from(await run("data.poster.split(',')[1]"),'base64');
  async function expect(source, which) {
    await run(source+';void 0');
    let state;
    for(let i=0;i<80;i++) {
      await wait(30);
      state=await run('check()');
      if(state?.which===which) { assert(state.unchanged); return state; }
    }
    assert.fail(source+' expected '+which+' got '+JSON.stringify(state));
  }
  for(const [name,detail] of [['poster','clear'],['pixel','blocky'],['blur','soft']]) {
    const metrics=await run("sample('"+name+"')");
    assert.equal(metrics.detail, detail, JSON.stringify(metrics));
  }
  for(const name of ['pixel','blur','tiny','wide','blank']) {
    await expect('show({portraitImage:data.'+name+',coverUrl:data.poster})','poster');
  }
  const sky=await expect('show({coverUrl:data.sky})','sky');
  assert(Math.abs(sky.y)<1 && Math.abs(sky.height-300)<1,'solid artwork is not padding');
  for(const name of ['matte','padded']) {
    const f=await expect('show({coverUrl:data.'+name+'})',name);
    assert(Math.abs(f.x+f.width*460/780-100)<3 && Math.abs(f.y+f.height*460/1020-150)<3, JSON.stringify(f));
    assert(Math.abs(f.width/f.height-780/1020)<.01);
  }
  await expect('show({portraitImage:data.medium,coverUrl:data.poster})','medium');
  await expect('show({portraitImage:data.medium,coverUrl:data.poster},2)','poster');
  await expect('show({portraitImage:data.medium,coverUrl:data.poster})','medium');
  await expect('document.getElementById("root").style.cssText="width:420px;height:630px"','poster');
  await run('document.getElementById("root").style.cssText=""');
  await expect('show({coverUrl:data.blur,portraitImage:data.poster,artworkLocks:{cover:true}})','blur');
  await expect('show({coverUrl:data.wide,portraitImage:data.poster,artworkSources:{cover:"Player selected"}})','wide');
  await expect('show({coverUrl:"data:image/png;base64,broken",manualOverride:true,portraitImage:data.poster})','poster');
  await expect('show({appid:"620",coverUrl:data.wide})','poster');
  // The protocol mock bypasses the browser's CORS enforcement. Exercise
  // the actual embed-only path against a loopback server with no CORS header.
  const server=require('node:http').createServer((req,res)=>{
    res.writeHead(200,{'content-type':'image/png'});
    res.end(remoteImage);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const src='http://127.0.0.1:'+server.address().port+'/cover';
    const embedded=await expect('show({coverUrl:"'+src+'"})','portrait');
    assert.equal(embedded.url,src);
    assert.equal(embedded.detail,'unknown');
  } finally { server.close(); }
  await expect('show({launcher:"steam",launcherProductId:"570",coverUrl:data.tiny})','poster');
  await expect('show({launcher:"battlenet",appid:"570",coverUrl:data.wide})','wide');
  await wait(120); assert.equal((await run('check()')).which,'wide','no stale Steam match on Battle.net');
  await expect('show({coverUrl:"https://retry.test/cover"})','generated');
  available=true;
  await expect('window.dispatchEvent(new Event("online"))','portrait');
  await expect('show({coverUrl:data.tiny,headerImage:"https://slow.test/cover"})','tiny');
  await expect('void 0','portrait');
  await expect('show({coverUrl:data.tiny,headerImage:"https://slow.test/second/cover"})','tiny');
  await expect('show({id:"other",coverUrl:data.wide})','wide');await wait(420);
  assert.equal((await run('check()')).which,'wide','stale upgrade is not committed after a switch');
  const small=await expect('show({coverUrl:data.tiny})','tiny');
  assert(small.width<=63,'avoid enlarging a tiny icon to fill the entire card');
  await expect('show({coverUrl:data.poster,headerImage:"https://unused.test/cover"})','poster');
  assert(!requests.includes('https://unused.test/cover'));
  await expect('show({})','generated');
  console.log('PASS: Lounge checks blur, nearest-neighbour blocks, missing, tiny, wide, empty and CORS-limited art, full-resolution Steam alternatives, asymmetric padding, protected choices, unchanged records and stale requests.');
  win.destroy();app.quit();
}).catch(error=>{console.error(error);app.exit(1)});
