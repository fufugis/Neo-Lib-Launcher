// Overlap read-only disk work with loading the desktop UI. Never run for
// module windows, which use a separate, restricted bridge.
export async function readStartupDocuments(nativeApi) {
  return Promise.all([nativeApi.loadLibrary(), nativeApi.loadSettings()]);
}

export function beginStartupRead(nativeApi) {
  if (!nativeApi) return undefined;
  let pending = readStartupDocuments(nativeApi);
  // The module may take longer to load than a failed read. Keep the failure
  // for the regular recovery UI and release the snapshot after handoff.
  pending.catch(() => {});
  return () => {
    const initial = pending;
    pending = null;
    return initial || readStartupDocuments(nativeApi);
  };
}
