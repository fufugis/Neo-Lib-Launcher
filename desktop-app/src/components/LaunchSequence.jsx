import React from 'react';
import { renderForegroundPortal } from './ui/VisualBoundary';
import { Play } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { usePageHidden } from '../state/use-page-hidden.mjs';
import { libraryHeroCandidates, libraryHeroFocalPoint, libraryHeroMediaKind } from './preview/library-hero-artwork.mjs';

const still = url => /^(https?:\/\/|file:|neolib-background:|data:image\/)/i.test(url) && libraryHeroMediaKind(url) === 'image';

// Run only after the existing launch owner accepts a request. This component
// never handles input, contacts a launcher or waits for artwork to download.
export function useLaunchSequence(settings = {}, games = [], blocked = false) {
  const [request, setRequest] = React.useState(null);
  const hidden = usePageHidden();
  const reduced = useReducedMotion();
  const effects = settings.effectsLevelByTheme?.[settings.theme] ?? settings.effectsLevel ?? 2;
  const allowed = !blocked && !hidden && !reduced && settings.cinematicLaunch !== false && effects > 0;
  const start = (game, caption = 'Launching') => {
    if (!allowed || !games.some(row => row.id === game.id && !row.skipLaunchScene)) return false;
    setRequest({ id: game.id, at: Date.now(), caption });
    return true;
  };
  const game = allowed && request && games.find(row => row.id === request.id && !row.skipLaunchScene);
  React.useEffect(() => {
    if (!request) return;
    if (!game) { setRequest(null); return; }
    const timer = window.setTimeout(() => setRequest(null), 1550);
    return () => window.clearTimeout(timer);
  }, [request, !!game]);
  return {
    start,
    scene: game ? renderForegroundPortal(<LaunchScene key={request.at} game={game} caption={request.caption}
      mascot={settings.fungistEnabled !== false && settings.mascotSendoff !== false && settings.fungistNotifications?.gameLaunch !== false
        ? settings.mascotId || 'fungist' : null} />) : null,
  };
}

function LaunchScene({ game, caption, mascot }) {
  const art = React.useMemo(() => libraryHeroCandidates(game).filter(still).slice(0, 3), [game]);
  const [index, setIndex] = React.useState(0);
  const point = libraryHeroFocalPoint(game);
  const logo = [game.logo, game.logoImage].find(url => typeof url === 'string' && still(url)
    && ![...art, game.headerImage, game.coverUrl, game.icon].includes(url));
  const [logoReady, setLogoReady] = React.useState(false);
  const fifi = mascot === 'fifi';
  return <div className="launch-film" data-testid="launch-film" role="status" aria-label={`${caption} · ${game.name}`}>
    {art[index] && <img key={art[index]} src={art[index]} alt="" className="launch-film-art" referrerPolicy="no-referrer"
      onError={() => setIndex(value => value + 1)} style={{ objectPosition: `${point.x}% ${point.y}%` }} />}
    <div className="launch-film-shade" />
    <div className="launch-film-caption">
      <div><Play fill="currentColor" size={15} />{caption}</div>
      {logo && <img className="launch-film-logo" alt="" src={logo} referrerPolicy="no-referrer"
        hidden={!logoReady} onLoad={() => setLogoReady(true)} />}
      {!logoReady && <strong>{game.name}</strong>}
      <i />
    </div>
    {mascot && <img alt="" className="launch-farewell" data-character={mascot}
      src={`${import.meta.env.BASE_URL}mascot/${fifi ? 'fifi/poses/fifi-wave-v1.png' : 'fungist-3d-idle.png'}`} />}
  </div>;
}
