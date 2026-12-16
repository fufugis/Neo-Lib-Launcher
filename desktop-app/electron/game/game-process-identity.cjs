// Only use local installation evidence. A display name, store ID or process
// basename on its own is never enough to identify a running game.
const products = [
  { launcher: /^(?:world of warcraft\s*launcher|wowlauncher)\.exe$/, client: /^wow(?:classic|classict|t|b|beta|classicera)?(?:-64)?\.exe$/ },
  { launcher: /^overwatch(?: 2)?\s*launcher\.exe$/, client: /^overwatch(?: 2)?\.exe$/ },
  { launcher: /^warcraft (?:iii|3)\s*launcher\.exe$/, client: /^warcraft (?:iii|3)\.exe$/ },
  { launcher: /^diablo (?:iii|iv)\s*launcher\.exe$/, client: /^diablo (?:iii|iv)(?:64)?\.exe$/ },
  { launcher: /^hearthstone\s*launcher\.exe$/, client: /^hearthstone\.exe$/ },
];

function handoffFor(launcher, filename) {
  const store = String(launcher || '').toLowerCase();
  const name = String(filename || '').toLowerCase();
  if (store === 'battlenet') return products.find(product => product.launcher.test(name));
  if (store === 'riot' && name === 'leagueclient.exe') return { client: /^league of legends\.exe$/ };
  return undefined;
}

const sharedFolder = /^(games|common|steamapps|steamlibrary|steam|epic games|riot games|battle\.?net|blizzard entertainment|gog games|xboxgames|ea games|program files(?: \(x86\))?|applications|programs|users|windows|system32|downloads|desktop|documents|bin)$/i;
const auxiliary = /(?:launcher|bootstrapper|helper|assistant|updater|crash|reporter|anticheat|anti-cheat|unins|redist|webview|installer|cefprocess|voiceproxy|servicehost)|^(?:wowerror|blizzardbrowser|blizzarderror|clientsdkmdnshost|steam|battle\.?net|agent|eadesktop|eabackgroundservice|origin|ubisoftconnect|upc|riotclientservices|riotclientux|leagueclient(?:ux(?:render)?)?|rockstargameslauncher|galaxyclient|gamingservices|explorer|cmd|powershell|pwsh|rundll32|conhost|wscript|cscript|ffmpeg|assetsprocessor|setup|unitycrashhandler64|notification_helper|unrealcefsubprocess|werfault)\.exe$/i;
const utilityPath = /\\(?:_commonredist|modtools|devtools|installer|redist|support|prereqs|easyanticheat|battleye|blizzardbrowser|directx|crashreporter)\\/i;

function createProcessIdentity({path,normalWinPath,isLikelyGameExe,readShortcutLink}) {
  function canonical(value) {
    if (typeof value !== 'string') return '';
    const clean = normalWinPath(value.trim()).replace(/^\\\\\?\\(?=[a-z]:\\)/, '');
    if (!/^(?:[a-z]:\\|\\\\[^\\]+\\[^\\]+)/.test(clean)) return '';
    return path.normalize(clean).replace(/\\+$/, '');
  }
  const playable = file => Boolean(file && !utilityPath.test(file)
    && isLikelyGameExe(path.basename(file)) && !auxiliary.test(path.basename(file)));
  function candidate(game) {
    if (!game || game.id == null || game.id === '') return null;
    let exePath = canonical(game.exePath);
    // A shortcut is evidence of a local executable, never an instruction to
    // launch it. Do not use arguments, commands, network links or folder guesses.
    if (exePath.endsWith('.lnk')) {
      if (!/^[a-z]:\\/.test(exePath) || !readShortcutLink) return null;
      try {
        const target = canonical(readShortcutLink(exePath)?.target);
        if (!/^[a-z]:\\/.test(target) || !playable(target)) return null;
        exePath = target;
        game = {...game,installDir:'',installdir:'',launcher:''};
      } catch { return null; }
    }
    const handoff = handoffFor(game.launcher, path.basename(exePath));
    const product = handoff || (String(game.launcher).toLowerCase() === 'battlenet'
      && products.find(entry => entry.client.test(path.basename(exePath))));
    const steam = String(game.launcher).toLowerCase() === 'steam'
      && exePath.match(/^(.+\\steamapps\\common\\[^\\]+)(?:\\|$)/);
    const inferred = handoff ? path.dirname(exePath) : steam?.[1];
    const installDir = canonical(game.installDir || game.installdir || inferred);
    const safe = installDir && path.isAbsolute(installDir) && path.dirname(installDir) !== installDir
      && !sharedFolder.test(path.basename(installDir)) && !path.basename(installDir).endsWith('.exe');
    if (!playable(exePath) && !safe) return null;
    return {
      id: game.id, name: String(game.name || 'Game'), exePath,
      root: safe ? installDir : '', client: product?.client,
      trackingEnabled: game.trackingEnabled !== false,
      playtime: Number.isFinite(game.playtime) ? Math.max(0,game.playtime) : 0,
      resetAt: Number(game.playtimeResetAt) || 0,
    };
  }
  // Resolve each process by exact path, then walk up its parent directories.
  // Keep the existing registration order for duplicate copies of one target.
  function index(games) {
    const files = new Map(), roots = new Map();
    for (const game of games) {
      if (game.exePath && !files.has(game.exePath)) files.set(game.exePath,game);
      if (game.root) {
        if (!roots.has(game.root)) roots.set(game.root,[]);
        roots.get(game.root).push(game);
      }
    }
    return (file, local) => {
      if (!playable(file)) return null;
      const exact = files.get(file);
      if (exact) return local(exact) ? null : exact;
      const name = path.basename(file);
      for (let dir = path.dirname(file); dir !== path.dirname(dir); dir = path.dirname(dir)) {
        const entries = roots.get(dir);
        if (!entries) continue;
        const matches = entries.filter(game => !game.client || game.client.test(name));
        if (!matches.length || matches.some(local)) return null;
        const known = matches.filter(game => game.client);
        const pool = known.length ? known : matches;
        // An ambiguous shared folder must never award time to an arbitrary game.
        if (pool.length > 1 && (!pool[0].exePath || pool.some(game => game.exePath !== pool[0].exePath))) return null;
        return pool[0];
      }
      return null;
    };
  }
  return {canonical,candidate,index};
}

module.exports = {createProcessIdentity,handoffFor};
