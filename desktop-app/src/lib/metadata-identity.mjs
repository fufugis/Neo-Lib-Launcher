import { normalizeArtworkLocks } from './artwork-revision-model.mjs';

const validSteamId = v => ['string','number'].includes(typeof v) && /^[1-9]\d{0,11}$/.test(String(v || ''));
export function metadataIdentity(game = {}) {
  const launcher = typeof game.launcher === 'string' ? game.launcher.trim().toLowerCase().slice(0,100) : '';
  const product = game.launcherProductId;
  const launcherProductId = ['string','number'].includes(typeof product) ? String(product).slice(0,500) : '';
  const lockedAppid = launcher === 'battlenet' ? null
    : [game.steamAppId, launcher === 'steam' ? product : null, game.appid].find(validSteamId) ?? null;
  return { launcher, launcherProductId, lockedAppid };
}

export function exactMetadataRequest(game) {
  const identity = metadataIdentity(game);
  if (!identity.lockedAppid && identity.launcher !== 'battlenet') return null;
  return { ...identity, query: String(game.name || game.metadataQuery || identity.launcherProductId || identity.lockedAppid || '').trim().slice(0,500), force:true, exactOnly:true };
}

export function usableMetadata(record, request = {}) {
  if (!record || record.metadataUnavailable || typeof record.name !== 'string' || !record.name.trim()) return false;
  if (request.exactOnly && request.launcher === 'battlenet') return record.source === 'battlenet';
  if (request.lockedAppid) return record.source === 'steam'
    && (record.appid == null ? !request.exactOnly : String(record.appid) === String(request.lockedAppid));
  return true;
}

// A predicted CDN path is useful when no art exists. It is not evidence
// that the store actually has a replacement for a saved portrait.
export function preserveExistingPortrait(game, record) {
  if (!record || !(game?.coverUrl || game?.portraitImage)) return record;
  if (record.portraitFallback || (record.metadataFallback && record.source === 'steam')) {
    return {...record,portraitImage:'',capsuleImage:'',coverUrl:''};
  }
  return record;
}

const slots = {icon:'icon',coverUrl:'cover',portraitImage:'cover',capsuleImage:'cover',
  headerImage:'hero',background:'background',logo:'logo',logoImage:'logo'};

// Only descriptive fields can be transferred from a provider or review. An
// omitted/empty field never means "delete my existing data".
const allowed = new Set([...Object.keys(slots), 'name','source','appid','about','shortDescription',
  'genres','genreTags','developers','publishers','releaseDate','metacritic','screenshots','website',
  'capabilities','achievementSummary','metadataFetchedAt','artworkSources','artworkRevisions']);
export function protectMetadataPatch(game, proposed) {
  const locks = normalizeArtworkLocks(game.artworkLocks);
  const patch = {};
  for (const [key,value] of Object.entries(proposed)) {
    if (!allowed.has(key) || locks[slots[key]] || value == null || (typeof value === 'string' && !value.trim())
      || (Array.isArray(value) && !value.length)) continue;
    patch[key] = value;
  }
  if (patch.artworkSources) {
    const sources = {...game.artworkSources};
    for (const [key,slot] of Object.entries(slots)) {
      if (patch[key] && patch.artworkSources[slot]) sources[slot] = patch.artworkSources[slot];
    }
    patch.artworkSources = sources;
  }
  const {launcher,lockedAppid} = metadataIdentity(game);
  // A title search cannot redirect the Steam Launch button to another app
  // or attach achievements belonging to a different game.
  if (launcher === 'battlenet' || (lockedAppid && patch.appid && String(patch.appid) !== String(lockedAppid))) {
    delete patch.appid;
    delete patch.achievementSummary;
  }
  if (!validSteamId(patch.appid)) delete patch.appid;
  if (game.source === 'steam-import' && launcher === 'steam') delete patch.source;
  return patch;
}

export async function cacheReviewedImage(api, url, name) {
  if (!/^https?:\/\//i.test(url || '') || !api?.cacheImage) return url;
  try { return await api.cacheImage(url,name) || url; }
  catch { return url; }
}
