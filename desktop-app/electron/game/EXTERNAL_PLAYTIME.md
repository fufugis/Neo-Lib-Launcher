# External game playtime

While NEO-LIB is open (including the tray or Rest Mode), the existing Windows
process-path monitor also records time for known Library games started from
Steam, Battle.net, Epic and other launchers. It does not install a background
service. Time played while NEO-LIB is completely closed cannot be reconstructed.

Use **Settings → General → Check running games** with the game open.
A manual scan shares any Windows query already in progress. The last check
shows a matched visible title and its tracking mode, or explains a missing
match, unavailable Windows data or an empty watch list. Rest Mode preferences
are separate from automatic playtime. A private title stays hidden when locked.

## Identification and timing

- Match a saved executable exactly; alternatively match a playable executable
  under the game's explicit install folder. More-specific folders win. Drive
  roots and generic shared install folders are not fallback game identities.
- Launcher imports retain their installation folder. Legacy Battle.net WoW
  entries pointing at World of Warcraft Launcher.exe or WowLauncher.exe can
  recover that launcher's owned parent folder for detection without changing
  the saved launch target. An explicit install folder takes precedence. Retail,
  Classic and other edition subfolders share this path-based fallback; another
  drive/install or a game title alone cannot match. WowVoiceProxy/WowError are
  excluded, so a remaining voice/error helper cannot keep gameplay active.
- Older Steam entries can derive their own game folder under steamapps/common.
  Known Blizzard and League of Legends launchers wait for the matching game
  client. A local Windows shortcut can match a local executable target exactly.
  Its arguments are never run by the detector. Ambiguous shared folders are
  skipped unless a specific executable identifies the game.
- Reject launchers, helpers, updaters and crash reporters. One process belongs
  to one Library game. Native-tracked games and their duplicate paths are
  excluded. Steam URI launches are observed through the real game process.
- Games that begin and end between checks or whose paths Windows withholds
  may be missed. A normal exit can include time until the next observation.
  Tracking does not inspect game memory or send a process inventory.
- The existing cadence remains 30 seconds idle / 8 seconds active. Initial
  credit is bounded to the monitor's current lifetime and at most 30 seconds of
  process age. Process-query failures are unknown state, not proof of exit.
- Only short confirmed observations accrue time. Sleep, failed-query gaps and
  long stalled-clock intervals do not. PC suspend and app quit flush known time.
- Manual tracking remains excluded from automatic hours. Emulator apps, ROMs
  sharing an emulator process, and Tools are not inferred as external sessions.
  ROM launches through NEO-LIB keep their existing per-ROM tracking.

## Storage and recovery

Every minute, and on exit/suspend/quit, native code emits a cumulative snapshot.
`external-session-journal.cjs` saves up to 64 recent snapshots to the app's own
`external-playtime.json` before notifying the renderer. It uses a temporary
write/rename and a `.bak` fallback. No process inventory, game title or executable
path is stored in this journal or uploaded to a server. Disk errors remain local;
unwritten snapshots are retried, but inaccessible storage cannot guarantee recovery.

The renderer saves total minutes, last-played time, dated minutes and bounded
session receipts in the ordinary Library document. Duplicate checkpoints and
replayed final snapshots are idempotent. Per-page delivery revisions prevent
library saves from triggering a replay loop. Absolute Steam imports reconcile
against anchored totals instead of adding the same minutes again; stale imports
cannot lower externally observed totals. Explicit reset/manual replacement sets
a reset epoch so old journal entries cannot resurrect cleared hours.

## Verification boundary

`npm run test:game-watch` exercises deterministic process, clock and disk fixtures.
`node scripts/verify-external-playtime-browser.cjs` tests the actual React
subscription/store path, Library and statistics output, dated minutes, saving,
reload receipts, native-event compatibility and listener cleanup in isolated
Electron. Neither fixture launches a game or reads the user's process inventory.
Actual installed Overwatch/other-game process identity, permissions and elapsed
time still need a real Windows gameplay check. Detection cannot see an executable
that Windows withholds, and cannot identify an unknown or moved game path.
