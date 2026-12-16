// Use the packaged module service and both real preloads, with offline test data.
const assert = require('node:assert/strict');
const path = require('node:path');
module.exports = function session({root, win, wait, BrowserWindow, app}) {
  const { createModuleWindowService } = require(path.join(root, 'electron/ipc/modules-ipc.cjs'));
  const timers = new Set();
  const core = {webContents:win.webContents, isDestroyed:()=>win.isDestroyed(), show(){}};
  let lounge, loaded;
  const service = createModuleWindowService({
    getCoreWindow:()=>core,
    setTimer(fn,ms) {
      const timer = setTimeout(() => { timers.delete(timer); fn(); }, ms);
      timers.add(timer);
      return timer;
    },
    clearTimer(timer) { timers.delete(timer); clearTimeout(timer); },
    createWindow({id}) {
      lounge = new BrowserWindow({show:false,width:1440,height:900,webPreferences:{
        preload:path.join(root,'electron/module-preload.cjs'),sandbox:true,contextIsolation:true,
        nodeIntegration:false,backgroundThrottling:false,offscreen:true,
      }});
      // Exercise actual renderer shutdown without ever stealing desktop focus.
      lounge.show = lounge.focus = lounge.setFullScreen = () => {};
      loaded = lounge.loadFile(path.join(root,'dist-renderer/index.html'), {query:{module:id}});
      return lounge;
    },
  });
  async function poll(check, message) {
    for (let n=0;n<120;n++) { if (await check()) return; await wait(75); }
    throw Error(message);
  }
  async function runCycles({wc,dbg,run,until,counts}) {
    const metrics = [];
    const cycles = Number(process.env.NEOLIB_SESSION_CYCLES || 10);
    assert(Number.isInteger(cycles) && cycles >= 10 && cycles <= 60);
    for (let i=1;i<=cycles;i++) {
      await run("byTest('tab-home').click();void 0");
      await until("!!byTest('home-widget-settings-button')");
      await run("byTest('tab-cover-wall').click();void 0");
      await until("!!byTest('cover-wall-title')");
      await run("byTest('tab-library').click();void 0");
      await until("!!byTest('game-row-g0')");
      for (const id of [1,2,3,0]) {
        await run("byTest('game-row-g"+id+"').click();void 0");
        await until("byTest('detail-title')?.innerText.includes('Orbit 00"+id+"')");
      }
      const opened = await service.open();
      assert(opened.ok,opened.error);
      await loaded;
      const renderer = lounge.webContents;
      const pid = renderer.getOSProcessId();
      await poll(()=>renderer.executeJavaScript('!!document.querySelector("[data-testid=neo-lounge]")'),'Lounge did not open');
      await wait(150);
      lounge.close();
      await poll(()=>lounge.isDestroyed() && !app.getAppMetrics().some(p=>p.pid===pid),'Lounge process survived close');
      assert.equal(timers.size,0);
      assert.equal(BrowserWindow.getAllWindows().length,1);
      assert.equal(counts['modules:close'],i,'Lounge did not finish its close handshake');
      await wait(300);
      await dbg.sendCommand('HeapProfiler.collectGarbage');
      const {usedSize} = await dbg.sendCommand('Runtime.getHeapUsage');
      const {nodes,jsEventListeners} = await dbg.sendCommand('Memory.getDOMCounters');
      const memory = app.getAppMetrics().find(p=>p.pid===wc.getOSProcessId()).memory;
      const sample = {i,heapMiB:+(usedSize/1048576).toFixed(2),nodes,jsEventListeners,workingMiB:Math.round(memory.workingSetSize/1024)};
      metrics.push(sample);
      console.log(JSON.stringify(sample));
    }
    const warm = metrics[2], last = metrics.at(-1);
    assert(last.heapMiB-warm.heapMiB < 8, 'Core JS heap grew across cycles');
    assert(last.nodes-warm.nodes < 400, 'Detached DOM grew across cycles');
    assert(last.jsEventListeners-warm.jsEventListeners < 150, 'Listener count grew across cycles');
    assert.equal(counts['game:launch'],0);
    service.closeAll();
  }
  return {service,runCycles};
};
