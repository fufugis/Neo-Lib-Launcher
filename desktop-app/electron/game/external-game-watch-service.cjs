const {createProcessIdentity} = require('./game-process-identity.cjs');
const PROCESS_PATH_SCRIPT = '[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false); $ErrorActionPreference = "Stop"; Get-CimInstance -ClassName Win32_Process | Where-Object { $_.ExecutablePath } | Select-Object ProcessId,ExecutablePath,@{Name="StartedAtMs";Expression={try { ([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds() } catch { 0 }}} | ConvertTo-Json -Compress';

function createExternalGameWatchService({
  execFile,path,platform=process.platform,normalWinPath,isLikelyGameExe,readShortcutLink,
  getRunningGameKeys,sendExternalState,sendSession=()=>{},now=Date.now,makeSessionId,
  setTimer=setTimeout,clearTimer=clearTimeout,
}) {
  if(typeof execFile!=='function'||!path||typeof normalWinPath!=='function'||typeof isLikelyGameExe!=='function')throw new TypeError('createExternalGameWatchService requires process, path and game-filter dependencies.');
  const bootAt=now(),state={games:[],timer:null,checking:false,activeId:null,paused:false,generation:0};
  const sessions=new Map();let serial=0;
  const identity=createProcessIdentity({path,normalWinPath,isLikelyGameExe,readShortcutLink});
  let match=identity.index([]);
  let scanner;
  function runningProcesses(signal) {
    return new Promise(resolve=>{
      if(platform!=='win32')return resolve({ok:false,processes:[]});
      execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',PROCESS_PATH_SCRIPT],{signal,windowsHide:true,timeout:8000,maxBuffer:8*1024*1024},(error,stdout)=>{
        if(error||!stdout)return resolve({ok:false,processes:[]});
        try{const parsed=JSON.parse(String(stdout).trim()),records=parsed==null?[]:Array.isArray(parsed)?parsed:[parsed];
          if(records.some(v=>!v||typeof v.ExecutablePath!=='string'))return resolve({ok:false,processes:[]});
          resolve({ok:true,processes:records.map(v=>({path:identity.canonical(v.ExecutablePath),startedAt:Number(v.StartedAtMs)||0})).filter(v=>v.path)});
        }catch{resolve({ok:false,processes:[]});}
      });
    });
  }
  function schedule(delay){
    if(state.timer)clearTimer(state.timer);state.timer=null;
    if(!state.games.length||state.paused)return;
    state.timer=setTimer(()=>{state.timer=null;check();},delay);
  }
  function credit(session,at){
    const gap=at-session.observedAt;
    if(session.observedAt!=null&&gap>=0&&gap<=45000)session.totalMs+=gap;
    session.observedAt=at;
  }
  function checkpoint(session,at,{final=false,force=false}={}){
    if(!force&&!final&&at-session.checkpointAt<60000)return;
    const payload={gameId:String(session.gameId),sessionId:session.id,totalSeconds:Math.floor(session.totalMs/1000),basePlaytime:session.basePlaytime,startedAt:session.startedAt,at,final};
    session.checkpointAt=at;session.lastPayload=payload;sendSession(payload);
  }
  function finish(id,at,{creditTail=true}={}){
    const session=sessions.get(id);if(!session)return;
    const uncertain=session.observedAt==null;
    if(creditTail&&!uncertain)credit(session,at);
    checkpoint(session,uncertain?session.seenAt:at,{final:true});sessions.delete(id);
  }
  function publish(active){
    const nextId=active?.id??null;if(nextId===state.activeId)return;
    state.activeId=nextId;sendExternalState({active:Boolean(active),gameId:nextId,name:active?.name||''});
  }
  let pending;
  function check(){
    if(!state.games.length)return Promise.resolve({ok:false,noTargets:true});
    if(state.paused)return Promise.resolve({ok:false,busy:true});
    if(state.checking)return pending;
    pending=scan();
    return pending;
  }
  async function scan(){
    state.checking=true;const generation=state.generation;
    scanner=new AbortController();
    try{
      const result=await runningProcesses(scanner.signal).catch(()=>({ok:false})),at=now();
      if(scanner.signal.aborted||state.paused||generation!==state.generation)return {ok:false,busy:true};
      if(!result.ok){
        for(const session of sessions.values()){
          if(session.observedAt!=null)checkpoint(session,session.seenAt,{force:true});
          session.observedAt=null;
        }
        return {ok:false,unavailable:true};
      }
      const launchedHere=new Set([...getRunningGameKeys()].map(v=>String(v).toLowerCase()));
      const local=game=>launchedHere.has(String(game.id).toLowerCase())||launchedHere.has(game.exePath);
      const native=state.games.filter(local);
      const ownedPaths=new Set(native.map(g=>g.exePath).filter(Boolean));
      const ownedRoots=new Set(native.map(g=>g.root).filter(Boolean));
      const owns=game=>local(game)||ownedPaths.has(game.exePath)||ownedRoots.has(game.root);
      const found=new Map();
      for(const process of result.processes){
        const game=match(process.path,owns);
        if(game&&!found.has(game.id))found.set(game.id,{game,process});
      }
      for(const [id,session] of sessions){
        if(owns(session.game)){finish(id,session.seenAt,{creditTail:false});continue;}
        const game=found.get(id)?.game;
        if(!game||!game.trackingEnabled||game.resetAt!==session.resetAt)finish(id,at);
      }
      for(const {game,process} of found.values()){
        if(!game.trackingEnabled)continue;
        let session=sessions.get(game.id);
        if(!session){
          const startedAt=Math.max(bootAt,game.resetAt,at-30000,Math.min(at,process.startedAt||at));
          session={game,id:makeSessionId?.()||'external-'+bootAt+'-'+(++serial),gameId:game.id,basePlaytime:game.playtime,resetAt:game.resetAt,startedAt,totalMs:at-startedAt,observedAt:at,seenAt:at,checkpointAt:at};sessions.set(game.id,session);
          checkpoint(session,at,{force:true});
        }else{credit(session,at);session.seenAt=at;checkpoint(session,at);}
      }
      const active=found.get(state.activeId)?.game||found.values().next().value?.game||null;publish(active);
      return {ok:true,active:Boolean(active),gameId:active?.id??null,name:active?.name||''};
    }finally{scanner=null;state.checking=false;schedule(generation!==state.generation?0:state.activeId!=null?8000:30000);}
  }
  async function watch({games=[]}={}){
    const candidates=games.map(identity.candidate).filter(Boolean);
    const current=new Map(candidates.map(game=>[game.id,game]));
    for(const [id,session] of sessions){
      const updated=current.get(id);
      if(!updated?.trackingEnabled || updated.resetAt!==session.resetAt
        || updated.exePath!==session.game.exePath || updated.root!==session.game.root)finish(id,now());
    }
    // A process query contains no Library data. Resolve against the newest
    // index when it completes, even if metadata or playtime changed meanwhile.
    state.games=candidates;
    match=identity.index(candidates);
    if(!current.has(state.activeId))publish(null);
    if(!state.games.length){if(scanner){state.generation++;scanner.abort();}publish(null);if(state.timer)clearTimer(state.timer);state.timer=null;}
    else if(!state.timer&&!state.checking&&!state.paused)check();
    return {ok:true,watching:state.games.length,ignored:games.length-state.games.length};
  }
  function suspend(){
    for(const session of sessions.values()){const at=now();credit(session,at);session.seenAt=at;checkpoint(session,at,{force:true});session.observedAt=null;}
    state.generation++;state.paused=true;scanner?.abort();if(state.timer)clearTimer(state.timer);state.timer=null;
  }
  function resume(){
    state.paused=false;
    for(const session of sessions.values())session.observedAt=now();
    if(!state.checking)check();
  }
  function shutdown(){
    // Only stop our process-list helper. Games and their launchers belong to the user.
    state.paused=true;state.generation++;scanner?.abort();
    if(state.timer)clearTimer(state.timer);
    state.timer=null;
    for(const id of [...sessions.keys()])finish(id,now());
    state.activeId=null;state.games=[];match=identity.index([]);
  }
  function activeState(){
    const game=state.games.find(entry=>entry.id===state.activeId);
    return game ? {active:true,gameId:game.id,name:game.name} : null;
  }
  return Object.freeze({watch,scanNow:check,activeState,suspend,resume,shutdown});
}
module.exports={createExternalGameWatchService};
