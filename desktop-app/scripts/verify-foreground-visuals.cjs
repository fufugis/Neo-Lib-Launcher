// Compare equal phases with an earlier local Windows app.asar. All artwork
// and test labels are synthetic, and the hidden window never uses app data.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
if (!process.versions.electron) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(),'neolib-effect-'));
  const env = {...process.env, NEOLIB_EFFECT_PROFILE:profile};
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require('node:child_process').spawnSync(require('electron'),[__filename,...process.argv.slice(2)],{
    env, timeout:90000, windowsHide:true, stdio:'inherit',
  });
  if (path.dirname(profile)===os.tmpdir() && path.basename(profile).startsWith('neolib-effect-')) {
    try { fs.rmSync(profile,{recursive:true,force:true,maxRetries:3}); } catch { console.warn('Test profile busy'); }
  }
  process.exit(result.status ?? 1);
}
const { app, BrowserWindow } = require('electron');
app.setPath('userData',process.env.NEOLIB_EFFECT_PROFILE);
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));

app.whenReady().then(async()=>{
  assert(process.argv[2], 'Supply the previous Windows package path (resources/app.asar)');
  const win = new BrowserWindow({width:700,height:390,useContentSize:true,show:false,
    webPreferences:{backgroundThrottling:false,sandbox:true,contextIsolation:true,nodeIntegration:false}});
  const wc=win.webContents;
  wc.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_,cb)=>cb({cancel:true}));
  const run=code=>wc.executeJavaScript(code);
  const capture=async (root,previous)=>{
    const assets=path.resolve(root,'dist-renderer','assets');
    const style=fs.readFileSync(path.join(assets,fs.readdirSync(assets).find(p=>/^index-.*\.css$/.test(p))),'utf8');
    await wc.loadURL('about:blank');
    await wc.insertCSS(style);
    const row=(w,h,scale)=>`<div class="row-5star-shimmer" style="position:relative;overflow:hidden;border-radius:6px;background:#324359;width:${w}px;height:${h}px;--ring-scale:${scale}">${previous?'':'<i class="favorite-ring"></i>'}</div>`;
    const card=(glow,frame)=>`<div data-lounge-cover-glow="${glow}"><div class="lounge-game-card" data-lounge-cover-frame="${frame}" data-lounge-selected="true" style="width:160px;height:240px;border-radius:16px;position:relative;overflow:hidden;transform:none;background:#243254;border:2px solid #76828c"><span style="position:relative;display:block;height:188px;overflow:hidden;background:linear-gradient(60deg,#192a30,#bf8559)">${previous?'':'<i class="lounge-cover-light"></i>'}</span>${previous?'':'<i class="lounge-focus-light"></i>'}<i class="lounge-card-frame"></i></div></div>`;
    const markup=`<main style="background:#24344c;width:700px;height:390px;--accent:48 210 248;--accent-2:245 126 209;--lounge-glow:0.3">
      <div style="display:flex;gap:10px;padding:20px">${row(287,33,1)}${row(238,25,0.7)}${row(49,49,1.4)}</div>
      <div style="display:flex;justify-content:space-around;padding:16px">${card('off','classic')}${card('soft','classic')}${card('neon','reactor')}</div></main>`;
    await run('document.body.innerHTML='+JSON.stringify(markup)+'; void 0');
    const names=await run(`document.getAnimations().map(a=>{a.pause();return a.animationName})`);
    for(const name of ['lounge-focus-pulse','goldSparkSpin','lounge-neon-orbit']) assert(names.includes(name),name);
    const frames=[];
    for (const time of [0,320,625,945,1250,1860,2710,4190]) {
      await run('document.getAnimations().forEach(a=>{a.currentTime='+time+'})');
      await wait(100);
      const shot=await wc.capturePage();
      assert.equal(shot.isEmpty(),false);
      frames.push(shot.resize({width:700,height:390}).toBitmap());
    }
    return frames;
  };
  const before=await capture(process.argv[2],true);
  const after=await capture(process.env.NEOLIB_TEST_PACKAGE || path.join(__dirname,'..'),false);
  for (const [name,x1,y1,x2,y2] of [['stars',14,14,627,77],['focus',22,96,209,357],['soft',255,96,443,357],['neon',487,96,675,357]]) {
    let peakMean=0,peakDiff=0,motion=0;
    for (let frame=0; frame<before.length; frame++) {
      let samples=0,sum=0,changed=0;
      for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++)for(let channel=0;channel<3;channel++){
        const i=(y*700+x)*4+channel;
        const diff=Math.abs(before[frame][i]-after[frame][i]);
        sum+=diff;
        changed+=Number(diff>12);
        motion+=Math.abs(after[frame][i]-after[0][i]);
        samples++;
      }
      peakMean=Math.max(peakMean,sum/samples);
      peakDiff=Math.max(peakDiff,changed/samples);
    }
    console.log(name,{peakMean,peakDiff,motion});
    assert(motion>5000,name+' visibly animates');
    assert(peakMean<1.5 && peakDiff<0.025, name+' preserve highlights at matched phases');
  }
  win.destroy();
  app.quit();
}).catch(error=>{ console.error(error); app.exit(1); });
