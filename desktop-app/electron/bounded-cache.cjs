// Small, disposable JSON results only. Weigh UTF-8 payloads once on insertion.
// This budget covers serialized data, not the runtime's object overhead.
function createBoundedCache({ maxEntries, maxBytes, ttlMs, now = Date.now }) {
  const entries = new Map();
  let bytes = 0, nextExpiry = Infinity;

  function remove(key) {
    const entry = entries.get(key);
    if (!entry) return;
    bytes -= entry.bytes;
    entries.delete(key);
  }

  function prune(time) {
    if (time < nextExpiry) return;
    nextExpiry = Infinity;
    for (const [key, entry] of entries) {
      if (entry.expires <= time) remove(key);
      else nextExpiry = Math.min(nextExpiry, entry.expires);
    }
  }

  function get(key) {
    prune(now());
    const entry = entries.get(key);
    if (!entry) return;
    entries.delete(key);
    entries.set(key, entry);
    return entry.value;
  }

  function set(key, value) {
    const time = now();
    prune(time);
    remove(key);
    let weight;
    try { weight = Buffer.byteLength(JSON.stringify([key, value])); }
    catch { return; } // A non-serializable response must still reach the caller.
    if (weight > maxBytes || maxEntries < 1 || ttlMs <= 0) return;
    while (entries.size >= maxEntries || bytes + weight > maxBytes) {
      remove(entries.keys().next().value);
    }
    const expires = time + ttlMs;
    entries.set(key, { value, bytes: weight, expires });
    bytes += weight;
    nextExpiry = Math.min(nextExpiry, expires);
  }

  return { get, set };
}
module.exports = { createBoundedCache };
