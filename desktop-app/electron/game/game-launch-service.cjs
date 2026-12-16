const { handoffFor } = require('./game-process-identity.cjs');

function createGameLaunchService({
  shell, spawn, path, crypto, platform = process.platform, appStartedAt,
  recordSafety, readSharedSafety, writeSharedSafety, setDiscordActivity,
  clearDiscordActivity, sendExited, checkLibraryRoot, nowMs = () => Date.now(),
}) {
  if (!shell || typeof spawn !== 'function' || !path || !crypto || typeof recordSafety !== 'function') {
    throw new TypeError('createGameLaunchService requires shell, process, path, crypto and safety dependencies.');
  }
  const runningGames = new Map();
  const authorizations = new Map();
  const safety = { lastAt: 0, lockedUntil: 0 };
  const cooldownMs = 3500;
  const lockMs = 10000;
  const quarantineMs = 15000;

  function arm(event) {
    const now = nowMs();
    const senderId = event?.sender?.id;
    if (now - appStartedAt < quarantineMs) {
      recordSafety('blocked-arm-during-startup-quarantine', { senderId });
      return { ok: false, error: 'NEO-LIB is still settling after startup. Please wait a moment before launching a game.' };
    }
    const token = crypto.randomBytes(24).toString('hex');
    authorizations.set(senderId, { token, expiresAt: now + 1200 });
    recordSafety('armed-by-trusted-launch-control', { senderId });
    return { ok: true, token };
  }

  async function launch(event, { exePath, launchArgs, workingDirectory, gameId, name, launchToken, libraryRootPath, launcher, source, appid, steamOwned, launchRouteId, trackPlaytime = true } = {}) {
    if (!exePath || typeof exePath !== 'string') return { ok: false, error: 'No exePath provided' };
    try {
      if (/^(?:ms-settings:|shell:)/i.test(exePath)) {
        await shell.openExternal(exePath);
        return { ok: true, target: 'uri' };
      }
      const now = nowMs();
      const senderId = event?.sender?.id;
      const safeName = String(name || path.basename(exePath) || 'unknown').slice(0, 120);
      const authorization = authorizations.get(senderId);
      authorizations.delete(senderId);
      if (!authorization || authorization.token !== launchToken || now > authorization.expiresAt) {
        recordSafety('blocked-missing-launch-authorization', { gameId, name: safeName, senderId });
        return { ok: false, error: 'Launch safety blocked a request that did not come from the Launch button.' };
      }
      if (now - appStartedAt < quarantineMs) {
        recordSafety('blocked-startup-quarantine', { gameId, name: safeName, sinceStartMs: now - appStartedAt });
        return { ok: false, error: 'NEO-LIB is still settling after startup. Please wait a moment before launching a game.' };
      }
      if (libraryRootPath) {
        const root = String(libraryRootPath).replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
        const target = exePath.replace(/\//g, '\\').toLowerCase();
        if (!path.isAbsolute(libraryRootPath) || !(target === root || target.startsWith(`${root}${path.sep}`)) || typeof checkLibraryRoot !== 'function') {
          return { ok: false, error: 'This game is not inside its configured library root.' };
        }
        const status = await checkLibraryRoot(libraryRootPath);
        if (!status?.available) {
          recordSafety('blocked-offline-library-root', { gameId, name: safeName });
          return { ok: false, error: `Library root ${libraryRootPath}: ${status?.error || 'drive or network folder unavailable.'}` };
        }
      }
      if (now < safety.lockedUntil) {
        recordSafety('blocked-local-lock', { gameId, name: safeName });
        return { ok: false, error: 'Launch safety lock is active. Please wait a moment before starting another game.' };
      }
      if (now - safety.lastAt < cooldownMs) {
        safety.lockedUntil = now + lockMs;
        recordSafety('blocked-local-rapid-repeat', { gameId, name: safeName });
        return { ok: false, error: 'Launch safety blocked rapid repeated game starts. Please wait a moment and try again.' };
      }
      const shared = readSharedSafety();
      if (now < Number(shared.lockedUntil || 0)) {
        recordSafety('blocked-shared-lock', { gameId, name: safeName });
        return { ok: false, error: 'Launch safety lock is active in another NEO-LIB process. Please wait a moment.' };
      }
      if (now - Number(shared.lastAt || 0) < cooldownMs) {
        const lockedUntil = now + lockMs;
        writeSharedSafety({ lastAt: shared.lastAt || now, lockedUntil });
        recordSafety('blocked-shared-rapid-repeat', { gameId, name: safeName });
        return { ok: false, error: 'Launch safety blocked rapid repeated starts across NEO-LIB windows.' };
      }
      safety.lastAt = now;
      writeSharedSafety({ lastAt: now, lockedUntil: 0 });
      recordSafety('accepted', { gameId, name: safeName });
      // A Steam import must enter through Steam, not its discovered EXE: Steam
      // owns launch choices, cloud saves and the Steamworks app context. Build
      // the URL from a numeric ID rather than accepting an arbitrary URI.
      const steamImport = String(launcher || '').toLowerCase() === 'steam'
        && (source === 'steam-import' || steamOwned === true)
        && steamOwned !== false && !launchRouteId && /^\d{1,10}$/.test(String(appid || ''));
      if (steamImport) {
        await shell.openExternal(`steam://run/${appid}`);
        return { ok: true, target: 'steam' };
      }
      const argv = parseLaunchArguments(launchArgs || '');
      if (platform === 'win32') {
        const child = spawn(exePath, argv, { detached: true, stdio: 'ignore', cwd: workingDirectory || path.dirname(exePath) });
        // These clients can outlive the actual game. The path watcher owns
        // gameplay from the first confirmed game process until the last exit.
        if (handoffFor(launcher, path.basename(exePath))) {
          return new Promise(resolve => {
            child.once('error', error => resolve({ ok: false, error: String(error) }));
            child.once('spawn', () => { child.unref(); resolve({ ok: true, target: 'launcher' }); });
          });
        }
        // Windows reports failures such as a missing executable asynchronously.
        // Wait for spawn before entering Rest Mode or opening a play session.
        return new Promise(resolve => {
          child.once('error', error => resolve({ ok: false, error: String(error) }));
          child.once('spawn', () => {
            const startedAt = nowMs();
            const key = gameId || exePath;
            runningGames.set(key, { startedAt });
            setDiscordActivity({ name, startedAt });
            child.once('exit', () => {
              const seconds = Math.max(1, Math.round((nowMs() - startedAt) / 1000));
              runningGames.delete(key);
              clearDiscordActivity();
              sendExited({ gameId, exePath, seconds: trackPlaytime ? seconds : 0, ...(!trackPlaytime ? { trackingDisabled: true } : {}) });
            });
            child.unref();
            resolve({ ok: true });
          });
        });
      }
      const error = await shell.openPath(exePath);
      return { ok: !error, error: error || undefined };
    } catch (error) {
      return { ok: false, error: String(error) };
    }
  }

  return Object.freeze({ arm, launch, runningKeys: () => runningGames.keys() });
}

module.exports = { createGameLaunchService };

// Spawn receives an argument array, never a shell command. This small parser
// supports the quoted path arguments used by an emulator profile (for example
// `--fullscreen "D:\\ROM Library\\Mario.nes"`) while keeping the current
// plain `--safe windowed` behavior. It deliberately has no variable, command,
// environment or shell expansion.
function parseLaunchArguments(value) {
  const input = String(value || '').trim();
  if (!input) return [];
  const args = [];
  let current = '';
  let quote = '';
  const push = () => { if (current) { args.push(current); current = ''; } };
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next = input[index + 1] || '';
    // A Windows path uses ordinary backslashes. Only consume a slash when it
    // explicitly escapes a quote or another slash inside a quoted argument.
    if (char === '\\' && (next === '"' || next === "'" || next === '\\')) { current += next; index += 1; continue; }
    if ((char === '"' || char === "'") && (!quote || quote === char)) { quote = quote ? '' : char; continue; }
    if (/\s/.test(char) && !quote) { push(); continue; }
    current += char;
  }
  if (quote) throw new Error('Launch arguments contain an unmatched quote.');
  push();
  if (args.length > 128 || args.some((arg) => arg.length > 4096 || /[\0\r\n]/.test(arg))) throw new Error('Launch arguments are outside the allowed bounds.');
  return args;
}
