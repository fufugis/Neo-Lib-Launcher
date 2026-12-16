const assert = require('node:assert/strict');
const { createStoreProviderService } = require('../electron/providers/store-provider-service.cjs');

(async () => {
  const requests = [];
  let fail = false;
  const service = createStoreProviderService({
    cleanSearchTerm: value => String(value || '').replace(/[_-]+/g, ' ').trim(),
    stripHtml: value => String(value).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'),
    async steamGenreEvidence(appid, details) { assert.equal(appid, '620'); assert.equal(details.name, 'Portal 2'); return ['Puzzle', 'Co-op']; },
    async httpGetJson(url) {
      requests.push(url);
      if (fail) throw new Error('offline');
      if (url.includes('storesearch')) return { items: [{ id: 620, name: 'Portal 2', tiny_image: 'tiny.jpg', price: { final: 999 } }, { id: 400, name: 'Portal', tiny_image: 'one.jpg' }] };
      if (url.includes('appdetails')) return { 620: { success: true, data: { name: 'Portal 2', type: 'game', short_description: 'Test', about_the_game: '<p>Science &amp; portals</p>', header_image: 'header.jpg', capsule_image: 'capsule.jpg', background: 'background.jpg', screenshots: Array.from({ length: 8 }, (_, index) => ({ path_full: `shot-${index}.jpg` })), genres: [{ description: 'Puzzle' }], categories: [{ description: 'Single-player' }, { description: 'Co-op' }, { description: 'Full controller support' }, { description: 'Steam Achievements' }, { description: 'Steam Cloud' }], achievements: { total: 51 }, developers: ['Valve'], publishers: ['Valve'], release_date: { date: '19 Apr, 2011' }, metacritic: { score: 95 }, website: 'https://example.test' } } };
      if (url.includes('catalog.gog.com')) return { products: [{ id: 'g1', slug: 'game', title: 'Game', genres: [{ name: 'RPG' }, 'Indie'], developers: ['Dev'], publishers: ['Pub'], releaseDate: '2026-09-16T00:00:00Z', coverHorizontal: 'wide.jpg', coverVertical: 'tall.jpg', screenshots: [{ url: 'https://cdn/{formatter}/one.{ext}' }, 'https://cdn/{formatter}/two.{ext}'], storeLink: '/game/game' }] };
      throw new Error(`unexpected URL ${url}`);
    },
  });
  assert.deepEqual(await service.searchSteam('Portal_2'), [
    { appid: 620, name: 'Portal 2', tinyImage: 'tiny.jpg', price: 999 },
    { appid: 400, name: 'Portal', tinyImage: 'one.jpg', price: null },
  ]);
  assert.match(requests[0], /term=Portal%202&l=en&cc=us$/);
  const details = await service.getSteamDetails('620');
  assert.equal(details.aboutTheGame, 'Science & portals');
  assert.equal(details.screenshots.length, 6);
  assert.deepEqual(details.genreTags, ['Puzzle', 'Co-op']);
  assert.deepEqual(details.capabilities.map((item) => item.id), ['single-player', 'co-op', 'controller-full', 'achievements', 'cloud-saves']);
  assert.deepEqual(details.achievementSummary, { source: 'steam', supported: true, total: 51, syncState: 'not-linked' });
  assert.equal(details.portraitImage, 'https://cdn.cloudflare.steamstatic.com/steam/apps/620/library_600x900.jpg');
  const gog = await service.searchGog('Game');
  assert.equal(gog[0].releaseDate, '2026-09-16');
  assert.deepEqual(gog[0].genres, ['RPG', 'Indie']);
  assert.deepEqual(gog[0].screenshots, ['https://cdn/product_card_v2_logo_710x355/one.webp', 'https://cdn/product_card_v2_logo_710x355/two.webp']);
  assert.equal(gog[0].url, 'https://www.gog.com/game/game');
  assert.deepEqual(await service.searchSteam(''), []);
  fail = true;
  assert.deepEqual(await service.searchSteam('Portal'), []);
  assert.equal(await service.getSteamDetails('620'), null);
  assert.deepEqual(await service.searchGog('Game'), []);
  let lookupCount=0,conflict=false;
  const imperfect=createStoreProviderService({cleanSearchTerm:String,stripHtml:String,steamGenreEvidence:async()=>{throw Error('no tags')},
    httpGetJson:async url=>{
      if(!url.includes('appdetails'))throw Error('no assets');
      lookupCount++;
      return {620:{success:true,data:{steam_appid:conflict?410:620,name:'Portal 2',genres:[null,{description:'Puzzle'}],screenshots:[null,{path_full:'shot'}],categories:42,developers:'bad'}}};
    }});
  const [one,two]=await Promise.all([imperfect.getSteamDetails('620'),imperfect.getSteamDetails('620')]);
  assert.equal(lookupCount,1);assert.deepEqual(one,two);assert.equal(one.portraitFallback,true);
  assert.deepEqual(one.genreTags,['Puzzle']);assert.deepEqual(one.screenshots,['shot']);
  assert.equal(await imperfect.getSteamDetails('620&cc=jp'),null);assert.equal(lookupCount,1);
  conflict=true;assert.equal(await imperfect.getSteamDetails('620'),null,'mismatched app identity rejected');
  let assetCalls = 0, assetMode = 'valid';
  const assetsService = createStoreProviderService({
    cleanSearchTerm: String, stripHtml: String, steamGenreEvidence: async () => [],
    httpGetJson: async url => {
      assetCalls++;
      const input = JSON.parse(new URL(url).searchParams.get('input_json'));
      assert.equal(input.ids[0].appid, 2483190);
      if (assetMode === 'offline') throw Error('offline');
      return {response: {store_items: [{appid: assetMode === 'other-game' ? 3596700 : 2483190, success: 1, item_type: 0, assets: {
        asset_url_format: 'steam/apps/2483190/${FILENAME}?t=123',
        library_capsule: `${'a'.repeat(40)}/library_capsule.jpg`,
        library_capsule_2x: assetMode === 'traversal' ? '../private.png' : `${'a'.repeat(40)}/library_600x900_2x.jpg`,
      }}]}};
    },
  });
  assetMode = 'other-game'; assert.deepEqual(await assetsService.getSteamPortraitImages(2483190), []);
  assetMode = 'offline'; assert.deepEqual(await assetsService.getSteamPortraitImages(2483190), []);
  assetMode = 'traversal';
  const recoveredAssets = await assetsService.getSteamPortraitImages(2483190);
  assert.equal(recoveredAssets.length, 1, 'traversal rejected; legitimate portrait retained');
  assert.match(recoveredAssets[0], /\/2483190\/a{40}\/library_capsule\.jpg\?t=123$/);
  const beforeCache = assetCalls;
  assert.deepEqual(await assetsService.getSteamPortraitImages(2483190), recoveredAssets);
  assert.equal(assetCalls, beforeCache, 'positive cache avoids repeated metadata requests');
  assert.deepEqual(await assetsService.getSteamPortraitImages('../private'), []);
  console.log('PASS: Steam/GOG metadata and identity-bound hashed portrait discovery, offline retry, safe asset paths and positive cache. Injected HTTP only; no network request ran.');
})().catch(error => { console.error(error); process.exitCode = 1; });
