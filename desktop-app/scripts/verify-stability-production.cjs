const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=require('node:child_process').spawnSync(require('electron'),[__filename],{env,stdio:'inherit',windowsHide:true,timeout:60000});if(result.error)console.error(result.error);process.exit(result.status??1);}
const {app,BrowserWindow,ipcMain}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'neolib-production-smoke-')));
app.whenReady().then(async()=>{
 const root=process.env.NEOLIB_TEST_PACKAGE
   ? path.resolve(process.env.NEOLIB_TEST_PACKAGE)
   : path.resolve(__dirname,'..');
 const preload=path.join(root,'electron/preload.js'),version=require('../package.json').version;
 let library={_neoLibSchemaVersion:1,games:[{id:'safe',name:'Synthetic smoke game',launcher:'battlenet',launcherProductId:'battlenet:World of Warcraft',artworkLocks:{cover:true},coverUrl:'https://example.invalid/mine.png',exePath:'C:/Synthetic/Game.exe',categoryIds:[],developers:'Studio',genres:[{description:'Action'}],screenshots:'https://example.invalid/one.png',about:'Synthetic test game'}],categories:[null],tools:[],toolCategories:[]};
 let settings={welcomeCompleted:true,firstRun:false,lastSeenVersion:version,tutorialSeen:true,ratingSystemVersion:2,graphicsSuggestionsVersion:1,gpuSetupVersion:1,fungistEnabled:true,soundsEnabled:false,theme:'synthwave'};
 const calls=[];let saveAllowed=true, failLoad=true, resolveOld;
 const reviews=[];
 for(const channel of new Set([...fs.readFileSync(preload,'utf8').matchAll(/ipcRenderer\.invoke\(['"]([^'"]+)['"]/g)].map(match=>match[1])))ipcMain.handle(channel,async(_event,value)=>{
   calls.push(channel);
   if(channel==='game:launch')throw Error('No game launch is permitted in this fixture.');
   if(channel==='game:scanExternalNow'){
     const state={active:true,gameId:'safe',name:'World of Warcraft'};
     win.webContents.send('game:externalState',state);
     return {ok:true,...state};
   }
   if(channel==='metadata:auto'){
     reviews.push(value);
     if(reviews.length===1)return new Promise(resolve=>{resolveOld=resolve;});
     return {source:'battlenet',name:'World of Warcraft',shortDescription:'Reviewed description',portraitImage:'https://example.invalid/new.png',screenshots:[],genres:[]};
   }
   if(channel==='metadata:deriveHints')return {hints:[]};
   if(channel==='library:load')return failLoad?null:library;if(channel==='settings:load')return settings;
   if(channel==='library:save'){if(!saveAllowed)return false;library=JSON.parse(JSON.stringify(value));return true;}
   if(channel==='settings:save'){settings=JSON.parse(JSON.stringify(value));return true;}
   if(channel==='game:watchExternal')return {ok:true,watching:1,ignored:0};
   if(channel==='launcher:detect')return {};
   if(channel==='news:historyForGame')return {ok:true,items:[],fetchedAt:Date.now(),noSource:true};
   if(/(?:list|load|detectLaunchers)$/.test(channel))return [];
   return {ok:false,error:'Unavailable in isolated smoke fixture'};
 });
 const win=new BrowserWindow({show:false,width:1500,height:950,webPreferences:{preload,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,offscreen:true}});
 // No network, user app-data, actual launcher services, game launch or file writes.
 win.webContents.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_details,callback)=>callback({cancel:true}));
 const run=source=>win.webContents.executeJavaScript(source),wait=ms=>new Promise(r=>setTimeout(r,ms));
 await win.loadFile(path.join(root,'dist-renderer/index.html'));await wait(1400);
 assert.equal(await run('!!document.querySelector("[data-testid=retry-startup]")'),true,'read failure exposes recovery');
 assert(!calls.some(c=>['settings:save','library:save','game:watchExternal'].includes(c)),'no saves or game tracking on failed boot');
 failLoad=false;
 const click=async id=>{
   const hit=await run(`(()=>{const el=document.querySelector('[data-testid="${id}"]');if(!el||el.disabled)return false;el.scrollIntoView({block:'center'});const b=el.getBoundingClientRect();const target=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);if(!el.contains(target))return target?.outerHTML?.slice(0,100)||'outside';el.click();return true;})()`);
   assert.equal(hit,true,'expected interactive '+id);await wait(430);
 };
 await click('retry-startup');await wait(1100);
 assert.equal(await run('document.body.textContent.includes("NEO-LIB could not finish starting")'),false);
 assert.equal(await run('!!document.querySelector("[data-testid=side-navigation-rail]")'),true,'production root completed native hydration');
 await run('document.querySelector("[data-testid=tab-library]").click();void 0');await wait(400);
 assert.equal(await run('!!document.querySelector("[data-testid=game-row-safe]")'),true);
 await run('document.querySelector("[data-testid=game-row-safe]").click();void 0');await wait(500);
 assert.equal(await run('document.querySelector("[data-testid=detail-title]")?.textContent'),'Synthetic smoke game');
 assert.equal(await run('!!document.querySelector("[data-testid=preview-recovery]")'),false,'malformed legacy metadata was repaired, not merely caught');
 assert.equal(await run('!!document.querySelector("[data-testid=storage-safety-notice]")'),true,'quarantined category is explained');
 win.webContents.send('game:externalState',{active:true,gameId:'safe',name:'Synthetic smoke game'});await wait(200);
 assert.equal(await run('document.querySelector(".neolib-app-shell").dataset.neolibResting'),"true");
 assert.equal(await run('document.querySelector("[data-testid=titlebar-playing-game]")?.textContent.includes("Synthetic smoke game")'),true);
 win.webContents.send('game:externalState',{active:false});await wait(320);
 assert.equal(await run('!!document.querySelector("[data-testid=titlebar-playing-game]")'),false);
 assert.equal(await run('document.body.innerText.includes("Your library is ready whenever")'),false,'finishing gameplay does not restart the welcome bubble');
 const at=Date.now();win.webContents.send('playtime:externalSession',{gameId:'safe',sessionId:'smoke-session',basePlaytime:0,totalSeconds:60,startedAt:at-60000,at,final:false});await wait(250);
 assert.equal(calls.includes('game:launch'),false);
 assert.equal(library.games[0].developers[0],'Studio');assert.equal(library.libraryRecovery[0].value,null);assert.equal(library.games[0].playtime,1);
 saveAllowed=false;win.webContents.send('playtime:externalSession',{gameId:'safe',sessionId:'smoke-session',basePlaytime:0,totalSeconds:120,startedAt:at-60000,at:at+60000,final:false});await wait(250);
 assert.equal(await run('document.querySelector("[data-testid=storage-safety-notice]")?.textContent.includes("Changes have not been saved")'),true,'production root presents actual false save acknowledgements');
 if(process.env.NEOLIB_CAPTURE_STABILITY){const shot=path.join(os.tmpdir(),'neolib-storage-safety.png');fs.writeFileSync(shot,(await win.capturePage()).toPNG());console.log('Save warning preview:',shot);}
 saveAllowed=true;await run('[...document.querySelectorAll("button")].find(button=>button.textContent==="Retry saving").click();void 0');await wait(250);assert.equal(library.games[0].playtime,2);assert.equal(await run('document.body.textContent.includes("Changes have not been saved")'),false);
 await wait(450);
 await click('detail-refetch-btn');await click('fetch-picker-installed');
 assert.equal(reviews[0]?.exactOnly,true);assert.equal(reviews[0]?.launcherProductId,'battlenet:World of Warcraft');
 await click('fetch-picker-close');
 win.setSize(1000,700);await wait(380);
 await click('detail-refetch-btn');
 resolveOld({name:'Stale',source:'battlenet'});await wait(240);
 assert.equal(await run('!!document.querySelector("[data-testid=accept-meta-modal]")'),false,'a cancelled response cannot reopen a stale review');
 await click('fetch-picker-installed');await click('accept-meta-accept');
 assert.equal(library.games[0].name,'World of Warcraft');
 assert.equal(library.games[0].shortDescription,'Reviewed description');
 assert.equal(library.games[0].about,'Synthetic test game');
 assert.equal(library.games[0].screenshots.length,1);
 assert.equal(library.games[0].coverUrl,'https://example.invalid/mine.png');
 assert.equal(library.games[0].playtime,2);
 assert.equal(library.games[0].exePath,'C:/Synthetic/Game.exe');
 await click('sidebar-rail-settings-menu-btn');await click('sidebar-rail-settings-btn');
 await click('opt-game-rest-mode');
 await click('check-running-games');
 assert.match(await run('document.querySelector("[data-testid=game-check-result]")?.textContent'),/World of Warcraft · Automatic playtime/);
 assert.equal(await run('document.querySelector(".neolib-app-shell").dataset.neolibResting'),"false",'Rest opt-out keeps tracking');
 win.webContents.send('game:externalState',{active:false});await wait(250);
 await click('opt-autostart');
 assert.equal(await run('document.body.innerText.includes("Windows could not change")'),true);
 await click('settings-nav-library');
 const original = await run('document.querySelector("[data-testid=opt-cats-collapsed]").getAttribute("aria-pressed")');
 await click('opt-cats-collapsed');
 await click('settings-done-btn');
 await wait(400);
 assert.equal(settings.categoriesCollapsedDefault,original!=='true','Library preference persisted');
 await click('sidebar-rail-settings-menu-btn');await click('sidebar-rail-settings-btn');
 await click('settings-nav-library');
 assert.equal(await run('document.querySelector("[data-testid=opt-cats-collapsed]").getAttribute("aria-pressed")'),String(settings.categoriesCollapsedDefault));
 await click('settings-done-btn');
 console.log('PASS: Library preference saved across Settings visits.');
 console.log('PASS: manual game check, Rest opt-out and rejected startup change.');
 console.log('PASS: retry after failed load, playing indicator, cancelled lookup, exact Battle.net review and protected fields at 1000x700.');
 console.log('PASS: compiled production app + real isolated preload boot with malformed saved data; Home/Library navigation, game preview, automatic save and visible recovery notice work. Native services are synthetic; network blocked, no actual installed app or game tested.');
 win.destroy();app.quit();
}).catch(error=>{console.error(error);app.exit(1);});
