import { inspectCover, rateCover } from './lounge-cover-quality.mjs';

// Cache measurements, never decoded images, canvases or large inline strings.
// Share probes between the shelf, selected preview and guide.
const probes = new Map();
const results = new Map();
const waiting = new Set();
let running = 0;

const subscribers = new Set();
function retryMissing() {
  for (const [key, result] of results) if (!result.value) results.delete(key);
  for (const retry of subscribers) retry();
}
export function subscribeCoverRecovery(retry) {
  if (!subscribers.size) window.addEventListener('online', retryMissing);
  subscribers.add(retry);
  return () => {
    subscribers.delete(retry);
    if (!subscribers.size) window.removeEventListener('online', retryMissing);
  };
}

function pump() {
  while (running < 4 && waiting.size) {
    const job = waiting.values().next().value;
    waiting.delete(job);
    running++;
    job.start().finally(() => { running--; pump(); });
  }
}

function load(src, signal) {
  return new Promise(resolve => {
    const image = new Image();
    image.decoding = 'async';
    const finish = result => {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      image.onload = image.onerror = null;
      resolve(result);
    };
    const cancel = () => { finish(null); image.removeAttribute('src'); };
    const timer = setTimeout(cancel, 5500);
    signal.addEventListener('abort', cancel, { once: true });
    image.onload = async () => {
      try {
        await image.decode();
        if (!signal.aborted && image.onload) finish({ metrics: inspectCover(image), cors: image.crossOrigin });
      } catch { finish(null); }
    };
    image.onerror = () => {
      if (image.crossOrigin) {
        // Some hosts allow embedding only. Fall back to dimensions without
        // weakening browser security or asking the main process to fetch a URL.
        image.removeAttribute('crossorigin');
        image.src = src;
      } else finish(null);
    };
    if (/^https?:/i.test(src)) image.crossOrigin = 'anonymous';
    image.src = src;
  });
}

function measure(src, revision, signal) {
  const key = src.length <= 2048 && !/^data:/i.test(src) ? JSON.stringify([src, revision]) : null;
  const hit = key && results.get(key);
  if (hit && hit.expires > Date.now()) return Promise.resolve(hit.value);
  let job = key && probes.get(key);
  if (!job) {
    const controller = new AbortController();
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    job = { controller, promise, resolve, users: 0, start: async () => {
      let value = null;
      try {
        const image = await load(src, controller.signal);
        if (image?.metrics) value = image;
      } catch { /* Decoding is optional, including while the window closes. */ }
      finally {
        if (key && probes.get(key) === job) {
          probes.delete(key);
          if (!controller.signal.aborted) {
            results.delete(key);
            results.set(key, { value, expires: Date.now() + (value ? 600000 : 30000) });
            if (results.size > 512) results.delete(results.keys().next().value);
          }
        }
        resolve(value);
      }
    } };
    if (key) probes.set(key, job);
    waiting.add(job);
    pump();
  }
  job.users++;
  const release = () => {
    if (--job.users) return;
    if (key && probes.get(key) === job) probes.delete(key);
    if (waiting.delete(job)) job.resolve(null);
    job.controller.abort();
  };
  signal.addEventListener('abort', release, { once: true });
  return job.promise.finally(() => signal.removeEventListener('abort', release));
}

export function invalidateCover(src, revision) {
  if (!/^data:/i.test(src) && src.length <= 2048) results.delete(JSON.stringify([src, revision]));
}

export async function findLoungeCover({ sources, frame, game, revision, rejected, signal, publish }) {
  let best = null;
  let alternatives = 0;
  const { urls, pinned, generated, primary } = sources;
  const scenery = new Set([game.background, ...(Array.isArray(game.screenshots) ? game.screenshots : [])]);
  let sampledScenery = false;
  for (const src of urls) {
    if (signal.aborted) return;
    if (rejected.includes(src)) continue;
    // Once art is available, cap speculative alternatives. Do not sweep a
    // screenshot gallery or query every Steam mirror for an acceptable poster.
    if (best && !primary.has(src)) {
      if (scenery.has(src) && sampledScenery) continue;
      if (++alternatives > 5) break;
    }
    if (!navigator.onLine && /^https?:/i.test(src) && best) continue;
    const probe = await measure(src, revision, signal);
    if (signal.aborted) return;
    if (!probe) continue;
    if (scenery.has(src)) sampledScenery = true;
    const options = { pinned: src === pinned, scenery: scenery.has(src) && src !== game.headerImage && src !== game.icon };
    const rate = rateCover(probe.metrics, frame, options);
    if (!best || rate.score > best.rate.score + 3 || rate.ready && !best.rate.ready) {
      best = { ...probe, src, rate, options };
      publish(best);
    }
    if (best.rate.ready) return;
  }
  if (!best && !signal.aborted && !rejected.includes(generated)) {
    publish({ src: generated, metrics: { width: 720, height: 960 }, options: {}, generated: true });
  }
}
