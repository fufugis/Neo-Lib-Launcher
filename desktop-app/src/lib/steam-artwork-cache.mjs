// One bounded queue per native bridge, shared by every artwork surface.
const bridges = new WeakMap();
export const steamArtworkId = game => {
  const value = String(game?.steamAppId || game?.appid || '').trim();
  return /^\d{1,12}$/.test(value) ? value : '';
};
const MAX_QUEUED = 512;
const MAX_RESULTS = 512;
const BATCH_TIMEOUT = 12000; // Native Steam requests normally time out after 7 seconds.
const noop = () => {};

function schedule(api, state) {
  if (state.timer !== null || !state.queue.size || state.active >= 2) return;
  state.timer = setTimeout(() => flush(api, state), 25);
}

function drop(state, id) {
  const job = state.queue.get(id);
  if (!job) return;
  state.queue.delete(id);
  state.pending.delete(id);
  job.finish(null);
  if (!state.queue.size && state.timer !== null) {
    clearTimeout(state.timer);
    state.timer = null;
  }
}

async function flush(api, state) {
  state.timer = null;
  const batch = [];
  for (const [id, job] of state.queue) {
    state.queue.delete(id);
    batch.push(job);
    if (batch.length === 40) break;
  }
  if (!batch.length) return;
  state.active++;
  schedule(api, state);
  let timer, rows;
  try {
    const timeout = new Promise(resolve => { timer = setTimeout(resolve, BATCH_TIMEOUT); });
    rows = await Promise.race([api.steamArtwork(batch.map(job => job.id)), timeout]);
  } catch { /* Offline or closing. Leave bridge failures retryable. */ }
  finally {
    clearTimeout(timer);
    const now = Date.now();
    for (const { id, finish, promise } of batch) {
      state.pending.delete(id);
      const row = Array.isArray(rows) ? rows.find(value => String(value?.appid) === id) : null;
      const value = row && (row.icon || row.portraitImage) ? row : null;
      if (Array.isArray(rows)) {
        state.results.set(id, { promise, missingPortrait: !value?.portraitImage, expires: now + (value ? 600000 : 60000) });
        if (state.results.size > MAX_RESULTS) state.results.delete(state.results.keys().next().value);
      }
      finish(value);
    }
    state.active--;
    schedule(api, state);
  }
}

// A row may disappear before its batch starts. Only drop the lookup once
// every surface that wanted this game has gone away.
export function acquireSteamArtwork(api, id, { retryMissing = false } = {}) {
  id = String(id);
  if (!api || typeof api.steamArtwork !== 'function' || !/^\d{1,12}$/.test(id)) {
    return { promise: Promise.resolve(null), release: noop };
  }
  let state = bridges.get(api);
  if (!state) {
    state = { results: new Map(), pending: new Map(), queue: new Map(), active: 0, timer: null };
    bridges.set(api, state);
  }
  const cached = state.results.get(id);
  if (cached && cached.expires > Date.now() && !(retryMissing && cached.missingPortrait)) return { promise: cached.promise, release: noop };
  state.results.delete(id);
  let job = state.pending.get(id);
  if (!job) {
    if (state.queue.size >= MAX_QUEUED) drop(state, state.queue.keys().next().value);
    let finish;
    const promise = new Promise(resolve => { finish = resolve; });
    job = { id, finish, promise, users: 0 };
    state.pending.set(id, job);
    state.queue.set(id, job);
    schedule(api, state);
  }
  job.users++;
  let released = false;
  return { promise: job.promise, release() {
    if (released) return;
    released = true;
    if (--job.users === 0 && state.queue.get(id) === job) drop(state, id);
  } };
}

export function requestSteamArtwork(api, id) {
  return acquireSteamArtwork(api, id).promise;
}
