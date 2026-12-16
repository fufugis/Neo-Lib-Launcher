const assert = require('node:assert/strict');

// Runs in the same isolated desktop window and offline profile as the other
// responsive control checks. Uses the real preload and Chromium keyboard input.
module.exports = async function verifySettingsNavigation({run, click, command, until}) {
  const page = async id => {
    await click('settings-nav-' + id);
    await until(`!!by('settings-page-${id}')?.offsetHeight`, id);
    assert(await run(`by('settings-nav-${id}').getAttribute('aria-current') === 'page'`));
    assert(await run(`document.querySelectorAll('.prefs-page:not([hidden])').length === 1`));
    assert(await run(`[...document.querySelectorAll('.prefs-content,.prefs-nav')].every(el=>el.scrollWidth<=el.clientWidth+1)`), id + ' fits');
  };
  const key = (key, code, windowsVirtualKeyCode, modifiers=0) =>
    command('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode,modifiers});
  const search = async text => {
    await key('f','KeyF',70,2);
    await until("document.activeElement===by('settings-search')",'Ctrl+F');
    await command('Input.insertText',{text});
    await until("!!by('settings-results')",'Settings results');
  };
  assert(await run("!by('settings-library-reset') && !by('addon-settings')"),'unvisited sections load on demand');
  await search('steam grid db');
  await key('Enter','Enter',13);
  await until("!!by('settings-steamgriddb-key')",'SteamGridDB search');
  assert.equal(await run("by('settings-steamgriddb-key').type"),'password');
  await run("by('settings-steamgriddb-key').nextElementSibling.click();void 0");
  assert.equal(await run("by('settings-steamgriddb-key').type"),'text');
  await search('not-a-real-control');
  assert(await run("by('settings-results').innerText.includes('No matching settings')"));
  await key('Escape','Escape',27);
  await until("!!by('settings-page-artwork')?.offsetHeight && !by('settings-results')",'Escape clears the filter');
  await page('retro');
  const url = "by('settings-page-retro').querySelector('input')";
  await run(url+'.focus();void 0');
  await command('Input.insertText',{text:'https://example.invalid'});
  await page('personalise');
  await page('retro');
  assert.equal(await run(url+'.value'),'https://example.invalid','unsaved connection survives category changes');
  await page('artwork');
  assert.equal(await run("by('settings-steamgriddb-key').type"),'password','navigation masks keys again');
  await page('privacy');
  const consent = await run("by('opt-usage-reporting').getAttribute('aria-pressed')");
  await click('usage-privacy-open');
  assert(await run("!!by('usage-privacy').querySelector('section')"));
  assert.equal(await run("by('opt-usage-reporting').getAttribute('aria-pressed')"),consent);
  await page('sounds');
  assert.equal(await run("document.querySelectorAll('.prefs-packs [aria-pressed=true]').length"),1);
  await page('addons');
  await page('about');
  await search('library');
  assert.equal(await run("by('settings-results').querySelector('small').textContent"),'Library');
  await key('Enter','Enter',13);
  await until("!!by('opt-cats-collapsed')",'Library exact match');
  await page('backup');
  assert(await run("!!by('settings-library-export') && !!by('settings-library-import') && !!by('settings-library-reset')"));
  await page('general');
  console.log('PASS: Settings pages, on-demand loading, Ctrl+F, result ranking, Enter, empty search, Escape, masked keys, connection draft, privacy and backup.');
};
