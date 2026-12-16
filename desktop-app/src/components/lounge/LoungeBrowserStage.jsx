import React from 'react';
import { ArrowUpRight, Clock3, Gamepad2, Star, Award } from 'lucide-react';
import LoungeCover from './LoungeCover';
import { loungeSessionContext, loungeSourceLabel } from './lounge-context.mjs';

export default function LoungeBrowserStage({ game, index, total, preferences, updateLedger, onOpenDetails }) {
  if (!game) return null;
  const facts = loungeSessionContext(game, updateLedger);
  const description = game.shortDescription || game.description || game.about || 'Your next story is waiting.';
  const isMinimal = preferences.infoDensity === 'minimal';
  const isDetailed = preferences.infoDensity === 'rich';
  const position = Math.max(0, Math.min(100, ((index + 1) / Math.max(1, total)) * 100));
  const personalRating = Number(game.myRating ?? game.rating);
  const detailFacts = !preferences.previewShowFacts ? [] : [
    preferences.previewShowPlaytime && facts?.playtime && { key: 'playtime', icon: <Clock3 size={14} />, text: facts.playtime },
    preferences.previewShowJourney && facts?.journey && { key: 'journey', icon: <Gamepad2 size={14} />, text: facts.journey },
    preferences.previewShowSource && (game.launcher || game.source) && { key: 'source', text: loungeSourceLabel(game) },
    preferences.previewShowRelease && game.releaseDate && { key: 'release', text: `Released ${game.releaseDate}` },
    preferences.previewShowYourRating && personalRating > 0 && { key: 'rating', icon: <Star size={14} />, text: `Your rating ${personalRating.toFixed(1)}/5` },
    preferences.previewShowMetacritic && Number(game.metacritic) > 0 && { key: 'metacritic', icon: <Award size={14} />, text: `Metacritic ${game.metacritic}` },
  ].filter(Boolean);
  const developer = (Array.isArray(game.developers) ? game.developers : []).filter(Boolean).join(', ');
  const publisher = (Array.isArray(game.publishers) ? game.publishers : []).filter(Boolean).join(', ');
  const genres = (Array.isArray(game.genres) ? game.genres : []).map(genre => typeof genre === 'string' ? genre : genre?.name).filter(Boolean).slice(0, 4).join(' · ');
  const installBytes = Number(game.installSizeBytes);
  const installSize = installBytes > 0
    ? installBytes >= 1024 ** 3 ? `${(installBytes / 1024 ** 3).toFixed(installBytes >= 10 * 1024 ** 3 ? 0 : 1)} GB installed`
      : `${Math.max(1, Math.round(installBytes / 1024 ** 2))} MB installed`
    : '';
  const expandedFacts = !preferences.previewShowFacts || !isDetailed ? [] : [
    developer && { key: 'developer', text: `Developer ${developer}` },
    publisher && publisher !== developer && { key: 'publisher', text: `Publisher ${publisher}` },
    genres && { key: 'genres', text: genres },
    installSize && { key: 'install-size', text: installSize },
  ].filter(Boolean);
  const visibleFacts = isMinimal ? [] : isDetailed ? [...detailFacts, ...expandedFacts] : detailFacts.slice(0, 3);
  return <article
    className="lounge-browser-stage lounge-scene-stage relative isolate"
    data-testid="lounge-selected-stage"
    data-preview-style="scene"
    style={{ '--lounge-preview-height': String(preferences.previewBoxHeight) + 'px' }}
  >
    <div className="lounge-scene-stage__content">
      {preferences.previewShowCover && <div className="lounge-scene-stage__cover" aria-hidden="true">
        <LoungeCover game={game} />
      </div>}
      <div className="lounge-stage-copy">
        <div key={game.id} className="lounge-stage-story">
          {preferences.previewShowIndex && <div className="lounge-stage-index">
            <span>{String(index + 1).padStart(2, '0')}</span> / {String(total).padStart(2, '0')}
          </div>}
          <h2 className="lounge-stage-title" title={game.name}>{game.name || 'Untitled game'}</h2>
          {!isMinimal && preferences.previewShowDescription && <p className={isDetailed ? 'line-clamp-3' : 'line-clamp-2'}>{description}</p>}
        </div>
        <div className="lounge-stage-footer">
          {visibleFacts.length > 0 && <div key={game.id} className={`lounge-stage-facts ${isDetailed ? 'lounge-stage-facts--detailed' : ''}`}>
            {visibleFacts.map(fact => <span key={fact.key} className="lounge-stage-fact">{preferences.previewShowFactIcons && fact.icon}{fact.text}</span>)}
          </div>}
          <button type="button" onClick={() => onOpenDetails(game.id)} aria-label="Explore game" title="Explore game" className="lounge-stage-action"><span>Explore game</span><ArrowUpRight size={18} /></button>
        </div>
      </div>
      {preferences.previewShowProgress && <div className="lounge-scene-progress" aria-hidden="true"><span style={{ width: String(position) + '%' }} /></div>}
    </div>
  </article>;
}
