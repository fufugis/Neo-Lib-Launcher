import React from 'react';
import { Gamepad2 } from 'lucide-react';
import { useSteamArtwork } from '../../hooks/use-steam-artwork.mjs';
import { loungeArtworkGame, loungeCoverSources, protectedCover, rateCover } from './lounge-cover-quality.mjs';
import { findLoungeCover, invalidateCover, subscribeCoverRecovery } from './lounge-cover-loader.mjs';

function fallbackGradient(name) {
  let hash = 0;
  for (const character of String(name || 'NEO-LIB')) hash = ((hash << 5) - hash + character.charCodeAt(0)) | 0;
  const hue = Math.abs(hash) % 360;
  return `linear-gradient(145deg, hsl(${hue} 37% 28%), hsl(${(hue + 74) % 360} 50% 12%))`;
}

function useFrame(node, scale) {
  const [size, setSize] = React.useState(null);
  React.useLayoutEffect(() => {
    const element = node.current;
    const update = () => {
      const density = window.devicePixelRatio || 1;
      const width = (element.clientWidth || 180) * scale * density;
      const height = (element.clientHeight || 270) * scale * density;
      setSize(old => old?.width === width && old.height === height && old.density === density
        ? old : { width, height, density });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    window.addEventListener('resize', update);
    return () => { observer.disconnect(); window.removeEventListener('resize', update); };
  }, [node, scale]);
  return size;
}

function LoungeCover({ game, revision, scale }) {
  const [pinMissing, setPinMissing] = React.useState(false);
  const [reconnect, setReconnect] = React.useState(0);
  const enriched = useSteamArtwork(game, !protectedCover(game) || pinMissing, reconnect);
  const steamArtwork = enriched.steamArtwork;
  const sources = React.useMemo(() => loungeCoverSources({ ...game, steamArtwork }), [game, steamArtwork]);
  const box = React.useRef(null);
  const frame = useFrame(box, scale);
  const [rejected, setRejected] = React.useState([]);
  const [candidate, setCandidate] = React.useState(null);
  const [approved, setApproved] = React.useState(null);
  const [failedIcon, setFailedIcon] = React.useState(false);
  React.useEffect(() => {
    if (!frame) return;
    const controller = new AbortController();
    let resolved = false;
    const off = subscribeCoverRecovery(() => {
      if (!resolved) {
        setRejected([]);
        setReconnect(n => n + 1);
      }
    });
    findLoungeCover({ sources, frame, game, revision, rejected, signal: controller.signal,
      publish: next => {
        resolved = next.rate?.ready;
        if (sources.pinned && next.src !== sources.pinned) setPinMissing(true);
        setCandidate(old => {
          if (old?.src === next.src && old.metrics === next.metrics) return old;
          // Keep the best available art on screen during resize and late Steam lookups.
          if (old && !old.generated && !rejected.includes(old.src) && sources.urls.includes(old.src)
            && sources.pinned !== next.src && sources.pinned !== old.src) {
            const current = rateCover(old.metrics, frame, old.options);
            if (!next.rate || (current.score > next.rate.score + 3 && !next.rate.ready)) return old;
          }
          return next;
        });
      },
    });
    return () => { off(); controller.abort(); };
  }, [sources, game, revision, frame, rejected]);

  const rejectPortrait = src => {
    invalidateCover(src, revision);
    setRejected(old => old.includes(src) ? old : [...old, src]);
    setCandidate(old => old?.src === src ? null : old);
    setApproved(old => old?.src === src ? null : old);
  };
  const icon = typeof game.icon === 'string' ? game.icon.trim() : '';
  const images = approved && approved.src !== candidate?.src ? [approved, candidate] : [candidate || approved];
  return <span ref={box} className="lounge-cover-art relative grid h-full w-full place-items-center overflow-hidden"
    style={{ background: fallbackGradient(game.name) }} data-testid={approved ? undefined : 'lounge-cover-fallback'}>
    {!approved && <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-slate-950/35 to-slate-950/85" />}
    {!approved && <span className="relative z-[1] grid h-12 w-12 place-items-center overflow-hidden rounded-2xl border border-white/35 bg-black/40 shadow-[0_8px_28px_rgb(0_0_0/.45)]" aria-hidden="true">
      {icon && !failedIcon
        ? <img src={icon} alt="" onError={() => setFailedIcon(true)} className="h-full w-full object-cover" />
        : <Gamepad2 size={22} className="text-white/80" />}
    </span>}
    {frame && images.map(art => {
      if (!art) return null;
      const visible = art.src === approved?.src;
      const fit = rateCover(art.metrics, frame, art.options);
      return <React.Fragment key={art.src}>
        {visible && fit.bleed && <img crossOrigin={art.cors || undefined} src={art.src} alt="" aria-hidden="true"
          className="lounge-cover-bleed absolute inset-0 h-full w-full object-cover" />}
        <img data-lounge-cover={art.generated ? 'generated' : fit.portrait ? 'portrait' : 'related'}
          data-cover-detail={art.metrics.detail} alt="" decoding="async" crossOrigin={art.cors || undefined} src={art.src}
          onError={() => rejectPortrait(art.src)}
          onLoad={async event => {
            const image = event.currentTarget;
            try {
              if (!image.naturalWidth || !image.naturalHeight) throw new Error('Empty cover');
              await image.decode();
              if (image.isConnected) setApproved(art);
            } catch { if (image.isConnected) rejectPortrait(art.src); }
          }}
          style={fit.style} className={`absolute z-[2] ${visible ? 'visible' : 'invisible'}`} />
      </React.Fragment>;
    })}
  </span>;
}

function RetryingLoungeCover({ game, scale = 1 }) {
  const revision = game.coverRevision || game.artworkRevisions?.at?.(-1)?.at || game.metadataFetchedAt || 0;
  const record = React.useMemo(() => loungeArtworkGame(game), [game]);
  // Steam can supply new candidates later without unmounting the existing
  // image. An actual edit or game switch always creates a fresh owner.
  const identity = React.useMemo(() => JSON.stringify([record.id, record.name, revision,
    record.steamAppId, record.coverUrl, record.portraitImage, record.cover, record.capsuleImage,
    record.headerImage, record.hero, record.heroArtworkOverride, record.background, record.icon,
    record.iconUrl, record.logo, record.logoImage, Array.isArray(record.screenshots) ? record.screenshots.slice(0, 24) : record.screenshots, record.manualOverride,
    record.artworkLocks?.cover, record.artworkSources?.cover]), [record, revision]);
  return <LoungeCover key={identity} game={record} revision={revision} scale={scale} />;
}

export default React.memo(RetryingLoungeCover);
