const { guardHandler, guardResult, isBoolean, isBoundedArray, isBoundedString, isHttpUrl, isIdentifier, isJsonObjectWithin, isPath, isPlainObject } = require('./contract-guards.cjs');

const METADATA_SOURCES = new Set(['steam', 'steamgriddb', 'gog', 'itch', 'dlsite', 'jast', 'gamejolt', 'vndb', 'ryuugames', 'f95zone', 'google', 'ai']);
const METADATA_SEARCH_SOURCES = new Set([...METADATA_SOURCES, 'all']);
const validSecret = value => isBoundedString(value, { max: 4096 });
const { normalizeMetadata } = require('./metadata-normalization.cjs');
const isMetadata = value => value === null || (isJsonObjectWithin(value, { maxDepth: 12, maxEntries: 2000, maxString: 50000 })
  && isBoundedString(value.source, { required: true, max: 100 })
  && isBoundedString(value.name, { required: true, max: 500 })
  && ['developers','publishers','genres','genreTags','screenshots'].every(key => value[key] == null || isBoundedArray(value[key], 2000, item => typeof item === 'string'))
  && (value.releaseDate == null || typeof value.releaseDate === 'string'));
const isCandidate = candidate => isJsonObjectWithin(candidate, { maxDepth: 10, maxEntries: 1000, maxString: 50000 })
  && METADATA_SOURCES.has(candidate.source)
  && isIdentifier(candidate.id)
  && isBoundedString(candidate.name, { required: true, max: 500 })
  && isBoundedString(candidate.image, { max: 4096 })
  && isBoundedString(candidate.year, { max: 20 })
  && isBoundedString(candidate.shortDescription, { max: 5000 });
const isCandidateList = result => isPlainObject(result)
  && isBoundedArray(result.candidates, 100, isCandidate)
  && isBoundedString(result.error, { max: 4000 })
  && (result.sourcesSearched == null || (Number.isInteger(result.sourcesSearched) && result.sourcesSearched >= 0 && result.sourcesSearched <= METADATA_SOURCES.size))
  && (result.sourceErrors == null || isBoundedArray(result.sourceErrors, METADATA_SOURCES.size, source => METADATA_SOURCES.has(source)));
const isHint = hint => isPlainObject(hint)
  && isBoundedString(hint.query, { required: true, max: 100 })
  && isBoundedString(hint.evidence, { required: true, max: 500 });
const isArtworkResult = result => isPlainObject(result)
  && isBoolean(result.ok, { required: true })
  && isBoundedString(result.error, { max: 4000 })
  && (result.games == null || isBoundedArray(result.games, 12, game => isPlainObject(game) && isIdentifier(game.id) && isBoundedString(game.name, { required: true, max: 300 }) && isBoolean(game.verified) && isBoundedArray(game.types, 12, type => isBoundedString(type, { required: true, max: 80 }))))
  && (result.assets == null || isBoundedArray(result.assets, 36, asset => isPlainObject(asset) && isIdentifier(asset.id) && isHttpUrl(asset.url) && isHttpUrl(asset.thumb) && isBoundedString(asset.author, { required: true, max: 120 }) && isBoundedString(asset.style, { max: 80 }) && isBoolean(asset.nsfw) && isBoolean(asset.humor)));

function registerMetadataIpc({ registerIpc, services }) {
  if (typeof registerIpc !== 'function' || !services) throw new TypeError('registerMetadataIpc requires registerIpc and services.');
  const requireService = (all, channel) => {
    const handler = all[channel];
    if (typeof handler !== 'function') throw new TypeError(`Missing service for ${channel}.`);
    if (channel === 'metadata:listCandidates') return async function (...args) {
      const result = await handler.apply(this, args);
      if (!isPlainObject(result) || !Array.isArray(result.candidates) || result.candidates.length > 100) return result;
      const candidates = result.candidates.filter(isCandidate);
      // Keep the response guard's explicit error when the whole list is unusable.
      return candidates.length ? { ...result, candidates } : result;
    };
    if (!['metadata:auto','metadata:expandCandidate','gemini:metadata'].includes(channel)) return handler;
    return async function (...args) { return normalizeMetadata(await handler.apply(this, args)); };
  };
  registerIpc("metadata:auto", guardResult(guardHandler(
    requireService(services, "metadata:auto"),
    payload => isPlainObject(payload)
      && isBoundedString(payload.query, { required: true, max: 500 })
      && (payload.skipSources == null || isBoundedArray(payload.skipSources, 20, source => isBoundedString(source, { required: true, max: 50 })))
      && validSecret(payload.geminiKey)
      && isBoundedString(payload.aiModel, { max: 200 })
      && (payload.lockedAppid == null || /^[1-9]\d{0,11}$/.test(String(payload.lockedAppid)))
      && isBoolean(payload.exactOnly)
      && isBoundedString(payload.launcher, { max: 200 })
      && isIdentifier(payload.launcherProductId, { required: false })
      && isBoolean(payload.force),
    null,
  ), isMetadata, null));
  registerIpc("metadata:expandCandidate", guardResult(guardHandler(
    requireService(services, "metadata:expandCandidate"),
    payload => isPlainObject(payload)
      && isJsonObjectWithin(payload.candidate, { maxDepth: 10, maxEntries: 1000, maxString: 50000 })
      && METADATA_SOURCES.has(payload.candidate.source),
    null,
  ), isMetadata, null));
  registerIpc("metadata:listCandidates", guardResult(guardHandler(
    requireService(services, "metadata:listCandidates"),
    payload => isPlainObject(payload)
      && METADATA_SEARCH_SOURCES.has(payload.source)
      && isBoundedString(payload.query, { required: true, max: 500 })
      && validSecret(payload.geminiKey)
      && validSecret(payload.steamGridDbKey)
      && isBoundedString(payload.aiModel, { max: 200 }),
    { candidates: [], error: 'The metadata candidate request was malformed.' },
  ), isCandidateList, { candidates: [], error: 'The metadata candidate service returned an invalid result.', code: 'INVALID_RESPONSE' }));
  registerIpc("metadata:deriveHints", guardResult(guardHandler(
    requireService(services, "metadata:deriveHints"),
    payload => isPlainObject(payload)
      && isPath(payload.exePath, { required: false })
      && isBoundedString(payload.currentName, { max: 500 }),
    { hints: [] },
  ), result => isPlainObject(result) && isBoundedArray(result.hints, 10, isHint), { hints: [], error: 'Metadata hints returned an invalid result.', code: 'INVALID_RESPONSE' }));
  registerIpc('artwork:steamGridDb', guardResult(guardHandler(
    requireService(services, 'artwork:steamGridDb'),
    payload => isPlainObject(payload)
      && validSecret(payload.apiKey)
      && ['search', 'assets'].includes(payload.action)
      && isBoundedString(payload.query, { max: 300 })
      && isIdentifier(payload.gameId, { required: false })
      && isBoundedString(payload.kind, { max: 20 }),
    { ok: false, code: 'INVALID_REQUEST', error: 'The artwork request was malformed.' },
  ), isArtworkResult, { ok: false, code: 'INVALID_RESPONSE', error: 'SteamGridDB returned an invalid artwork response.' }));
}

module.exports = { registerMetadataIpc };
