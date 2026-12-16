import React from 'react';

// A one-shot check through the same native monitor as automatic tracking.
// Names and tracking preferences come from the currently unlocked Library.
export default function RunningGameCheck({ playingGame, nativeId }) {
  const [result, setResult] = React.useState(null);
  const check = async () => {
    if (result?.checking) return;
    if (nativeId != null) { setResult({active:true,gameId:nativeId}); return; }
    setResult({checking:true});
    try { setResult(await window.api.scanExternalGamesNow() || {}); }
    catch { setResult({}); }
  };
  if (!window.api?.scanExternalGamesNow) return null;
  const visible = playingGame && playingGame.id === result?.gameId;
  const status = !result ? '' : result.checking ? 'Checking Windows…'
    : result.noTargets ? 'No local game paths to check. Add a game or locate its executable in Library.'
    : result.busy ? 'A scan is in progress. Check again in a moment.'
    : result.unavailable ? 'Windows could not provide game paths. NEO-LIB will retry automatically.'
    : result.active ? (visible ? `${playingGame.name} · ${playingGame.trackingMethod === 'manual' ? 'Manual playtime' : 'Automatic playtime'}` : 'A Library game was detected.')
    : result.ok ? 'No match. Start the actual game, then check its executable or folder in Library.'
    : 'The check failed. Please try again.';
  return <>
    <div className="prefs-row">
      <div>
        <div className="prefs-label">Game detection</div>
        <p>Keep NEO-LIB open or in the tray. Games started elsewhere can take about 30 seconds to appear.</p>
      </div>
      <button type="button" data-testid="check-running-games" disabled={result?.checking} onClick={check}
        className="prefs-action">{result?.checking ? 'Checking…' : 'Check running games'}</button>
    </div>
    {status && <p role="status" data-testid="game-check-result" className="prefs-status">{result.active ? 'Last check · ' : ''}{status}</p>}
  </>;
}
