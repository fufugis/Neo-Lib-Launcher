import { V1811_CHANGELOG } from './v1811-changelog.mjs';
import { V1813_CHANGELOG } from './v1813-changelog.mjs';
import { V1812_CHANGELOG } from './v1812-changelog.mjs';
import { V1810_CHANGELOG } from './v1810-changelog.mjs';
import { V189_CHANGELOG } from './v189-changelog.mjs';
import { V188_CHANGELOG } from './v188-changelog.mjs';
import { V187_CHANGELOG } from './v187-changelog.mjs';
import { V186_CHANGELOG } from './v186-changelog.mjs';
import { V185_CHANGELOG } from './v185-changelog.mjs';
import { V184_CHANGELOG } from './v184-changelog.mjs';
import { V183_CHANGELOG } from './v183-changelog.mjs';
import { V182_CHANGELOG } from './v182-changelog.mjs';
import { V181_CHANGELOG } from './v181-changelog.mjs';
import { V179_CHANGELOG } from './v179-changelog.mjs';
import { V178_CHANGELOG } from './v178-changelog.mjs';
import { V177_CHANGELOG } from './v177-changelog.mjs';

const ARCHIVE_CHANGELOG = [
  {
    version: '1.7.7',
    title: 'Architecture, Reliability & FiFi',
      major: [
        {
          title: 'Release builds now fail safely when integrations are incomplete',
          body: 'GitHub refuses a missing or malformed feedback relay instead of shipping a Feedback button that cannot send. An offline relay fixture proves signing, replay and UTF-8 body limits, per-IP throttling, mention suppression, CORS, unavailable-service responses and capped Discord forwarding. If the relay is temporarily unavailable, the Feedback window keeps the typed report and offers a deliberate GitHub fallback. Final package inspection proves the configured relay reached the renderer, rejects known credential signatures and packaged .env files, and publishes installer/portable hashes without local paths or integration values. Optional Discord Rich Presence uses a numeric-only generated configuration prepared before provenance and verified inside the archive.',
        },
        {
          title: 'Smaller, more honest runtime dependency boundary',
          body: 'The obsolete electron-store production package and its shipped transitive tree are no longer declared. Library, settings and playtime already use NEO-LIB’s tested versioned document service, so the release gate now keeps native production dependencies empty until a real runtime import is deliberately introduced.',
        },
        {
          title: 'Controller Center foundation is now usable',
          body: 'Settings can open a focused Controller Center that detects gamepads only while visible, lets you choose a preferred pad and shows live button/stick input without recording input history. Pairing or removal opens the exact Windows Bluetooth page. NEO-LIB does not invent battery, wireless-strength or disconnect data the browser cannot reliably provide. Controller-wide navigation remains off until its focus and launch-safety behavior has been accepted with real hardware.',
        },
        {
          title: 'FiFi is now a selectable living companion',
          body: 'Settings can switch between Fungist and FiFi. FiFi uses the same tested alert, chat, drag, saved-dock, launch and Rest Mode host while rendering her articulated blink, gaze, breathing, fin, tendril, gesture and particle rig. Her separate 27-line local voice pool follows the existing voice mute, volume and event cooldown controls. Installed visual and listening acceptance remains pending.',
        },
        {
          title: 'Playtime ranges follow your local calendar',
          body: 'Daily snapshots, history pruning and week/month/year cutoffs now format the local calendar day directly. Local midnight in a positive UTC offset can no longer be converted into the previous date before Stats calculates its playtime delta.',
        },
        {
          title: 'CPU readings now use a current Windows-comparable window',
          body: 'Game Ready previously reused its last CPU counter snapshot, so after startup it displayed an average across the full 15-second refresh gap while Task Manager usually showed a much newer moment. NEO-LIB now takes a fresh one-second whole-machine sample for every reading. The panel labels the window and explains that rapidly changing CPU can still differ slightly between two apps viewed at different instants.',
        },
        {
          title: 'Private local crash reports you control',
          body: 'NEO-LIB now keeps a small rotating local diagnostic record for startup, renderer, native-command and process failures. It stores structured error types and safe status facts—not game names, paths, URLs, searches, request payloads, message text, keys, PINs or private-category identity. Feedback offers Copy diagnostic report and Open log folder; attaching the report remains off until the player explicitly checks it, and nothing is uploaded in the background.',
        },
        {
          title: 'Blank startup window repaired and made diagnosable',
          body: 'The mascot architecture split left one notification helper exported but not imported, so Fungist could throw immediately after mount and React would remove the entire interface. The missing binding is restored. Renderer startup now has a visible recovery screen, while the native shell records bounded local load, console and renderer-process failures. A source-wide binding gate checks every renderer module before future builds and rejects unbound runtime names.',
        },
        {
          title: 'Every packaged build now proves which source it contains',
          body: 'Settings → About now shows a build ID, architecture label, source revision and build time generated from the exact runtime source. Electron Builder verifies the same fingerprint before packaging and refuses missing or outdated interface output, preventing Visual Studio or a direct packaging command from silently combining current Windows code with an older renderer.',
        },
        {
          title: 'Release hardening now blocks architecture regressions',
          body: 'The first consolidation pass removed a shadowed HTML helper, eight unused metadata, Gemini and news helpers, and a deprecated no-output visual stub without replacing their active routes. Every renderer build now checks all runtime files for conflicting top-level declarations, broken local modules, version drift, missing release entry points/assets and returned legacy paths. A short ownership map and separate Windows acceptance, performance and rollback checklist make clear what is source-proven and what still needs a rebuilt app before release.',
        },
        {
          title: 'Operations no longer fail as endless spinners',
          body: 'Launcher scan/import, metadata review, Home and News refresh, weekly releases, game-update checks and storage scans now distinguish running, completed, partial, failed, cancelled, timed-out and unavailable work. Active manual scans can be cancelled and late superseded results are ignored. A bounded local diagnostic summary stores only operation type, status, duration, counts and error code; Feedback includes it only when the player explicitly checks the option. It contains no game names, paths, searches, keys, message text or private-category identity. Packaged Windows interaction testing remains pending.',
        },
        {
          title: 'Cleaner interface and visual architecture',
          body: 'Popup menus and modals now share one foreground gateway, decorative theme art is explicitly unable to intercept clicks, and changelog content, Settings controls, Home calculations and Fungist decisions have focused owners. A renderer-wide test parses every component and checks privacy redaction, popup ownership, decoration safety and mascot/Home behavior. Packaged Windows visual, focus and narrow-window acceptance is still pending.',
        },
        {
          title: 'Safer native command architecture completed in source',
          body: 'All 85 renderer-to-Windows commands now pass through one duplicate-safe registry and 28 explicit domain modules. All 53 commands that accept app data reject malformed or oversized requests before native work begins, and all 85 commands validate returned data against the interface shape they already use. Malformed results, service crashes and rejected background work now return safe contract-matched fallbacks. Local diagnostics identify the command and error class without recording request payloads or error text. Contracts and safe failure logging are complete; packaged Windows acceptance is still in progress.',
        },
        {
          title: 'Safer save backups and restores',
          body: 'Save inspection, backup, restore and discovery now have one independently tested native service. Its temporary-disk test exposed and fixed an old copy conflict that could reject a freshly created backup destination. Backup/restore now copy safely without overwriting existing files, restore stays confined to NEO-LIB backups, and occupied live save folders remain untouched. Packaged Windows interaction testing is still pending.',
        },
        {
          title: 'Safer storage measurement',
          body: 'Home storage measurement now has one independently tested native service. Missing targets, launcher executables, duplicate installs and misleading shared-library roots are excluded before folder measurement. Mod totals, cache reuse and forced rescans retain their existing behavior, and the scan remains user-triggered rather than a background drive crawl.',
        },
        {
          title: 'Safer Optimize junk review',
          body: 'Junk discovery and Recycle Bin actions now have one independently tested native service. Configured game and save paths stay protected; fresh files, small archives, changed files, unknown selections and stale scans are refused. Duplicate selections collapse and there is no force-delete path. Packaged Windows interaction testing remains pending.',
        },
        {
          title: 'Safer Optimize process controls',
          body: 'Windows performance inspection and cooperative process-close requests now have one independently tested native service. Critical Windows processes, NEO-LIB itself, stale lists and changed process names remain protected. An allowed close uses the exact PID without forced termination, and Windows refusal is never escalated to a force kill.',
        },
        {
          title: 'Safer game launch and external-game watching',
          body: 'Game launching and path-only external-game detection now have separate independently tested native services. Trusted one-use launch tokens, startup quarantine, local/cross-window cooldowns, exact process start, exit reporting, helper filtering and automatic low-usage resume cadence remain intact. Automated tests launch and query no real process; packaged Windows acceptance is still pending.',
        },
        {
          title: 'Store metadata now has a replaceable provider boundary',
          body: 'Steam search/details and GOG search now run through one independently tested provider service. Existing request URLs, result shapes, Steam genre evidence, cleaned descriptions, image limits and safe offline fallbacks remain unchanged. Tests use injected responses rather than the live internet; public and launcher-specific discovery now use their own tested providers too.',
        },
        {
          title: 'Public web discovery now has a tested boundary',
          body: 'DuckDuckGo and Google result parsing, game-specific query wording and fallback order now run through a separate provider service. Software/news searches remain generic while games retain their existing game-focused terms. Offline fixtures verify parsing and conservative year/genre synthesis without contacting a search engine; specialist providers now have their own tested boundary.',
        },
        {
          title: 'Specialist indie metadata now has a tested boundary',
          body: 'itch.io, DLsite, VNDB and Ryuugames lookup/parsing now run through a separate provider service. Existing identity, creator and image mapping remain intact, with offline fixtures proving safe failures without contacting those sites. Candidate orchestration is source-complete; packaged Windows acceptance remains open.',
        },
        {
          title: 'Metadata candidates now have one guarded dispatcher',
          body: 'All nine current candidate sources now pass through an explicit allow-list for result listing and expansion. Empty searches, unknown sources, malformed provider output and provider failures return safe results, while your existing Preview, selection and Apply steps remain unchanged.',
        },
        {
          title: 'Gemini requests now have a privacy-bounded adapter',
          body: 'Gemini model selection, game metadata and Fungist chat requests now have one independently tested boundary. Existing manual-send behavior, compact history, sanitized visible-library context and response limits remain intact. Tests use fake responses and send no key, prompt or library data online.',
        },
        {
          title: 'News discovery now has deterministic provider boundaries',
          body: 'News language, date, safe-link and game-match rules now have fixed-time tests. Public fallback news owns its official-site preference, DuckDuckGo/Google fallback, deduplication, two-item limit and cache without changing Steam, itch.io or GOG feed priority.',
        },
        {
          title: 'Weekly releases now use a tested discovery provider',
          body: 'The weekly feed still combines SteamSpy momentum with Steam’s New Releases shelf, verifies actual store dates and falls back from major to noteworthy or popular launches. Its seven-day window, tier thresholds, twelve-item cap, cache and offline result now have injected tests.',
        },
        {
          title: 'Owned game-news feeds now have tested providers',
          body: 'Steam news batching, caching, BBCode cleanup, images and English/date filtering now have one tested service. itch.io devlogs and GOG changelogs have another. Home keeps the same owned-feed-first order and uses public search only when those feeds are quiet.',
        },
        {
          title: 'Update-history pages now have a guarded provider',
          body: 'The manually requested update-history reader now accepts only public HTTP/HTTPS pages, bounds how much text it processes, removes duplicate versions, sorts them correctly and compares them with your installed version. Offline and invalid-page failures return safely.',
        },
        {
          title: 'Deal discovery now has one tested provider',
          body: 'Epic free games, Steam specials, Instant Gaming, GOG, Fanatical and Ubisoft deals now share one independently tested native provider. Existing source filters, limits, deal details, isolated failures and the one-hour populated cache remain unchanged; automated checks use offline fixtures only.',
        },
        {
          title: 'Update scans now coordinate through one tested service',
          body: 'Home and Preview still share an identical in-progress update scan, different library inputs wait their turn, forced refresh bypasses the short result cache and failed scans can retry cleanly. The update evidence rules are unchanged, and the coordinator tests inspect no real library.',
        },
        {
          title: 'Update pages now come through guarded discovery',
          body: 'Saved and official update pages, public Steam notes, maintained Battle.net pages and carefully matched public results now share one tested discovery service. It keeps the same source confidence, three-page limit and six-hour cache, and unrelated search results remain excluded.',
        },
        {
          title: 'Installed-version clues now have a bounded reader',
          body: 'Independent-game version clues from Blizzard files, Unity/config files, filenames and Windows resources now share one safety-tested service. It checks only nearby named files, retains the startup quarantine, and keeps executable paths as inert data rather than command text.',
        },
        {
          title: 'Update-page versions now use trusted evidence',
          body: 'Version and build numbers from public update pages now pass through one bounded evaluator. Saved and official sources outrank generic search results, numeric versions sort correctly, and search-only evidence remains available when it is genuinely the only source.',
        },
        {
          title: 'Provider and update architecture completed',
          body: 'Seventeen tested services now own metadata, news, releases, deals and update evidence instead of one growing native file. Per-game checks keep bounded requests and honest missing-evidence results; a cached page without a version can no longer appear current. Complete alpha, beta and release-candidate installed-version suffixes are retained. Offline regression and bounded live-provider checks pass; packaged Windows interaction acceptance remains pending.',
        },
        {
          title: 'Interface state now has clear owners',
          body: 'Library and category changes, Home/Library/Wall/Tools navigation, private-game hiding, metadata review queues, playtime and visual settings now live in small tested modules instead of one central screen. Home still opens first, previous Library/Tools selections are remembered, locked games are checked globally for identity leaks, and theme ambience now renders from a separate visual component without changing its appearance.',
        },
        {
          title: 'No repeated launcher names in category headers',
          body: 'Launcher badges no longer repeat their name in white text beside the badge. Custom category names, counts and private unlock controls remain visible.',
        },
        {
          title: 'Launcher wizard no longer waits for metadata before adding games',
          body: 'Launcher confirmations use a top-level dialog. Installed games and their category are added from local records; choose artwork/descriptions afterwards through Refresh info. Scans have a 30-second timeout and Cancel control, and non-Steam product IDs are no longer stored as Steam IDs.',
        },
        {
          title: 'A little more theme behind Preview',
          body: 'The outer Preview backdrop is slightly less opaque, from 62% to 56%. Inner reading-card surfaces, text and blur remain unchanged.',
        },
        {
          title: 'Finer magic in all four corners',
          body: 'Magical navigation buttons retain their existing illuminated border lines and replace chunky cropped ornaments with four mirrored wisp/star accents.',
        },
        {
          title: 'Larger welding sparks on responsive chain buttons',
          body: 'Industrial now has three larger welding spark clusters. Its illustrated chain stretches horizontally with each navigation button as the Library pane is resized.',
        },
        {
          title: 'Industrial chains and aligned Magical corners',
          body: 'Industrial buttons now use a continuous illustrated chain with small dark cogs and welding sparks instead of cropped machinery panels. Magical flourishes align with their intended upper-right and lower-left corners.',
        },
        {
          title: 'More expressive Special-theme buttons',
          body: 'Anime blossoms extend farther beyond the button edges, Industrial gains warmer cog details, and Magical gains stronger rune/crystal flourishes. The decoration slider still controls the artwork while labels remain in front.',
        },
        {
          title: 'Review game refresh results before replacing anything',
          body: 'Icon, banner, screenshot and description refreshes now open a candidate picker with up to five results initially and Show more for additional choices. Sources and candidate titles are visible; nothing changes until Apply. Bulk game refresh steps through each game with Skip and Stop controls.',
        },
        {
          title: 'Library dropdowns now stay above the game tree',
          body: 'Launcher, Sort, Categories, and Refresh menus now use one forced foreground plane above Library content. Their near-solid theme-aware surface prevents category names, game rows, and artwork from bleeding through menu choices.',
        },
        {
          title: 'Battle.net Re-fetch now visibly completes',
          body: 'When Warcraft III or World of Warcraft resolves through its exact local Blizzard identity, Re-fetch info now saves the maintained Blizzard result immediately. Manual Re-search remains a separate reviewable choice, but the normal refresh no longer appears to do nothing behind a generic approval screen.',
        },
        {
          title: 'Fungist now welcomes you only once per app window',
          body: '“Welcome to NEO-LIB” is now reserved for the completed intro. Normal companion notices cannot route through that voice or a fallback cue, so Fungist will not unexpectedly greet you again while NEO-LIB is already running.',
        },
        {
          title: 'Battle.net metadata now has a reliable Blizzard-first recovery path',
          body: 'Re-fetch info carries the local Battle.net product identity into NEO-LIB’s Blizzard catalogue before any Steam/store match can run. Warcraft III: Reforged and World of Warcraft recover their correct Blizzard title, publisher, description, website, genres, and tags even during a temporary product-page failure. A deliberate Refresh retries Blizzard’s live page for art and wording, but never falls into an unrelated Steam result.',
        },
        {
          title: 'News now checks every launcher and named library game',
          body: 'Steam, GOG, and itch.io retain their own public feeds. EA App, Epic, Ubisoft Connect, Battle.net, Riot, Xbox, Rockstar, and standalone/F95-style entries now receive an official-site-first public news check, with clearly-labelled web discovery only when a direct feed is quiet. The work is cached and rotated across larger libraries to stay light; web discovery is never described as a verified launcher update.',
        },
        {
          title: 'Library popups now always stay in front',
          body: 'Sort, launcher filter, Categories, Add, and Refresh menus now use a dedicated foreground layer. Category rows, game art, textures, and theme effects cannot paint through or cover an open menu.',
        },
        {
          title: 'Home now tells you when private categories are locked',
          body: 'A compact status notice appears whenever a PIN category remains locked. It reminds you that stats and news from those games stay hidden until you unlock them in Library, and disappears as soon as all private categories are open.',
        },
        {
          title: 'Preview actions now let the theme breathe',
          body: 'The dark strip behind Launch and the game actions is slightly more transparent with lighter blur. Buttons retain their readable surface, while more background animation and Special-theme art can show through the surrounding strip.',
        },
        {
          title: 'Private PIN setup now explains Lock private',
          body: 'When you protect a category for the first time, NEO-LIB now introduces the readable red-outline Lock private button at the top-right of Home. It immediately re-locks every PIN category, redacts protected content, and returns to a safe Library view. Your PIN remains intact; simply enter it again to reveal that category later.',
        },
        {
          title: 'Library toolbar remains readable above theme art',
          body: 'Add, Wizard, Visuals, launcher filter, Sort, Categories, Auto-sort, and Refresh now use denser themed control surfaces. Their opened menus are near-solid, so animated artwork and texture cannot wash out labels or choices.',
        },
        {
          title: 'Private games now stay private across Home',
          body: 'Games in a locked PIN category are now protected across Home’s rankings, activity, news, updates, Chronicle, and storage surfaces. Their title, art, client details, paths, and links become a category-only lock tile until you unlock that category. The readable red-outlined Lock private button on Home re-locks every PIN category and moves straight to a safe Library Preview.',
        },
        {
          title: 'Fungist hover text stays on-screen',
          body: 'Fungist now uses a compact in-app hover bubble rather than an uncontrolled browser tooltip. His remembered dock position automatically clamps in smaller windows so both mascot and bubble remain visible.',
        },
        {
          title: 'Library titles now stay inside the Library',
          body: 'The resizable Library and its game rows now enforce clear content boundaries. A game title can use two natural lines, but it cannot paint into the next row or Preview area; hover still reveals an unusually long full title.',
        },
        {
          title: 'Private categories keep their visual identity',
          body: 'A locked PIN category now follows your selected Dot or Backdrop marker style just like the rest of the Library. Its games, count, and launcher/client badge still stay private until you unlock it.',
        },
        {
          title: 'Category headers now scale as one',
          body: 'The Category text size slider now resizes the category name, launcher/client badge, count, dot, arrow, drag grip, and options control together. Their old independent vertical nudges are gone, keeping each header centred and balanced.',
        },
        {
          title: 'Private categories stay protected in Wall',
          body: 'Cover Wall now lists every still-locked PIN category as its own padlock button at the top. Enter the PIN for the category you want to show; only then do its games populate the Wall.',
        },
        {
          title: 'Fungist now speaks more simply',
        body: 'Routine companion voice lines now use one compact, text-sized bubble with a small tail. The large caption, quote treatment, heavy glow, and duplicate speech line inside attention notices are gone. Full notice cards remain only when Fungist needs you to make a decision.',
      },
      {
        title: 'Private shelves are cleaner',
        body: 'A locked category now uses one clear lock control and a simple Unlock label instead of repeating lock icons across the row. Its protected game count stays hidden until you enter the PIN.',
      },
      {
        title: 'Home now puts the week where it matters',
        body: 'The separate Your Week card has been folded into one compact summary strip inside the fixed Top 5 Played panel: hours played, games touched, today, and Library total stay visible without spending a full Home card. What Should I Play takes the freed half-width slot, with tighter artwork and concise reasons. This Week’s News is now a stronger pinned destination directly below Top 5, with a brighter accent top edge, larger icon/headline, clearer date context, and bigger readable story cards.',
      },
      {
        title: 'Tools now identify themselves like first-class entries',
        body: 'Tools no longer use the game/Steam importer. Add Tool and Re-fetch info now start with the selected program’s normal Windows icon and file identity, then use recognised vendor profiles and one bounded public official-software lookup when needed. GPU-Z, CPU-Z, OBS, driver panels, editors, and unfamiliar utilities can receive a name, icon, publisher, version, category, description, official page, and evidence trail. Existing incomplete Tools fill only missing fields the first time you open Tools; your custom details are never overwritten, and NEO-LIB never launches, installs, or uploads a program while identifying it.',
      },
      {
        title: 'Fungist can identify heavy apps outside your Library',
        body: 'A PC-use warning now offers Check background apps. It takes one on-demand, read-only Windows process snapshot and names the heaviest CPU and RAM users even when the game was never imported into NEO-LIB. Clear game/client names—such as Overwatch—are highlighted when Windows exposes them. It never reads game memory, injects, opens an overlay, touches accounts, or changes a process.',
      },
      {
        title: 'Home is now organised into real sections',
        body: 'Top 5 Played stays fixed at the top, with a compact This Week’s News rail immediately beneath it. Everything below is grouped into Play & history, News & updates, and Library & PC care, with deliberate breathing room between sections. Drag a card only within its own section; use the section handle to move an entire section. Your existing Home order and hidden-pane choices are safely carried forward.',
      },
      {
        title: 'Home’s smaller cards now share space intelligently',
        body: 'Recent Sessions sits beside My Best Games, Your Week beside Gaming Chronicle, and Library Health beside Storage Control on wide windows. Each remains its own movable/hideable card: hold its handle and the grid shows a live drop line while cards move aside before release. Smaller windows automatically return to a comfortable single column.',
      },
      {
        title: 'Released This Week no longer gives up on a quiet AAA week',
        body: 'The discovery feed now combines SteamSpy momentum with Steam’s actual New Releases shelf. It still prefers Major releases, then falls back to Noteworthy releases with real early momentum, then to clearly-labelled Popular new releases from Steam’s current shelf. Home stays selective and transparent about which fallback was used instead of looking empty.',
      },
      {
        title: 'External games now get a clear low-usage offer',
        body: 'When Fungist reports elevated or high PC use, he can now check whether a known NEO-LIB game is running from Steam, Battle.net, Epic, or another client. A match names the game and offers “Enable low usage until it closes.” The check compares only ordinary local executable paths—never accounts, game memory, injection, overlays, or network data. Once you enable it, NEO-LIB resumes automatically shortly after that game exits.',
      },
      {
        title: 'Library-only font choice',
        body: 'Visuals now gives your Library five clean system font choices, plus separate Fat and Cursive toggles. They affect only Library game/category names; Home, Preview, Tools, and Settings keep their established typography.',
      },
      {
        title: 'Proper Special-theme illustration assets',
        body: 'Anime, Industrial, and Magical now use real transparent decorative artwork instead of procedural pixel fragments: a blossom vine, graphite machinery/hazard detail, and a rune-light flourish. The existing Special decoration slider still controls them, they never block controls, and Rest Mode removes them completely.',
      },
      {
        title: 'Special themes now decorate the interface',
        body: 'Special theme decoration is no longer only a faint distant backdrop. The four main navigation buttons are now visibly framed by real transparent theme art, and Preview’s action strip gets a softer matching edge treatment: Anime has a blossom-vine surround, Industrial has graphite machinery and hazard detail, and Magical has a rune-light flourish. Controls remain fully clickable, labels stay clear, and one Special decoration slider still governs every flourish. FX 0 and Rest Mode remove them completely.',
      },
      {
        title: 'Proper graphical button frames for Special themes',
        body: 'The lightweight placeholder accents have been replaced with full illustrated transparent frames designed around the actual UI: Anime gets a complete blossom-vine surround, Industrial gets graphite gear machinery and orange hazard light, and Magical gets a pink/cyan rune-and-crystal frame. They now visibly wrap both the Home/Library/Wall/Tools bank and the game Preview action strip while controls stay above the art and retain full click targets.',
      },
      {
        title: 'Settings gray-screen recovery',
        body: 'The newer Settings-specific sizing route could leave a blank gray shell in the packaged app. Settings now returns to NEO-LIB’s established shared modal layout, where its controls render reliably and the panel remains draggable within the app. A Settings-only recovery layer also prevents any future control error from blanking the launcher: it gives you a safe return to Library and a direct bug-report action.',
      },
      {
        title: 'Cleaner Library names, bigger Preview media',
        body: 'Library game names are now clean text again, without the dark bordered plate behind them. Preview is anchored back toward the Library instead of centered in a narrow page: game details remain on the left, while a substantially larger dedicated right-side gallery shows up to eight verified headers, backgrounds, covers, and screenshots without interrupting the description. Preview glass is also deliberately lighter now, letting more of your theme’s real animation and artwork show through without sacrificing readable text.',
      },
      {
        title: 'Category dots now stay visible beside launcher labels',
        body: 'Choosing Dot now gives every normal category—including Steam, Battle.net, Epic, and other launcher-labelled groups—its own coloured marker after the collapse arrow. The launcher badge no longer replaces or hides that marker. Backdrop and None keep their intended behavior.',
      },
      {
        title: 'Visuals is now a shorter, structured control board',
        body: 'The long Visuals popover is now a three-column board: Object sizes and Layout, Text & category, and FX. Each family has a solid themed header tab, so it is immediately clear which controls you are changing. Smaller windows automatically use two columns or one, without controls spilling outside the app.',
      },
      {
        title: 'Effects now stay behind the interface everywhere',
        body: 'NEO-LIB now has an explicit foreground layer for the title bar, Library, Home, Preview, Tools, deals, text, buttons, inputs, and menus. Theme art, particles, textures, edge glow, and Special decorations remain visual atmosphere behind that layer—they cannot cover a label, action, or click target.',
      },
      {
        title: 'Fungist now remembers where you dock him',
        body: 'Click-hold and drag Fungist within his safe lower-right dock area to move him away from a control. NEO-LIB saves that perch locally. Whenever he flies to chat, an alert, or the Launch button, he returns to the exact spot you chose instead of making you reposition him.',
      },
      {
        title: 'Game Identity returns to the story card',
        body: 'Genre, subgenre, and gameplay tags now sit back inside the top-right of About this game. Description prose now has a strict separate column, so it ends before the identity panel begins and can never flow behind or beneath it. The separate Preview column is reserved for larger game artwork.',
      },
      {
        title: 'Fungist points failed AI help to Feedback',
        body: 'When Fungist cannot reach the configured AI, he no longer responds with an unrelated emotional line. He now tells you plainly, points to the Feedback button at the top of NEO-LIB, and offers a direct Report a bug action that opens the correct report form.',
      },
      {
        title: 'Feedback works without a private relay',
        body: 'A packaged build without the optional private Discord relay no longer exposes technical configuration instructions. NEO-LIB instead opens a prefilled public GitHub report with only the message you chose to write, plus version, theme, and platform details.',
      },
      {
        title: 'Update cards now open real downloads',
        body: 'A pending Steam update in Game Preview or Home is now a working action: clicking it opens Steam’s Downloads page through a dedicated, fixed native route. It cannot be treated as a game launch. If a future launcher does not yet expose a safe queue route, NEO-LIB says so directly instead of appearing to do nothing.',
      },
      {
        title: 'Optimize now knows your Windows version',
        body: 'Speed Up Gaming detects Windows 10 or Windows 11, including the installed release/build. Every gaming card now shows the matching Settings path, and its button opens that exact Windows page. Background capture now goes directly to Game DVR/Captures instead of a generic gaming route, while older Windows builds honestly mark Hardware-accelerated GPU scheduling as unavailable.',
      },
      {
        title: 'A real workspace, not Home everywhere',
        body: 'Home is now Home only. Opening Library automatically restores the game you played most recently (or the first game if you have not played one yet); Tools restores the last utility you opened, or gives an honest “Add programs first” empty state. Wall stays a true Wall until you select a game, then opens its normal Preview.',
      },
      {
        title: 'Wall grows to 10×10 with sharper landscape cards',
        body: 'Wall now scales through 9×9 and 10×10. It prefers each game’s wide header/capsule art before a portrait cover, centers the crop, and uses landscape cards so dense views stay more readable. Image quality is still limited by the source artwork NEO-LIB was given, but it no longer stretches a low-resolution portrait cover across every tile.',
      },
      {
        title: 'Private shelves are easier to unlock safely',
        body: 'A locked category now says exactly what it can unlock—such as “Unlock After Hours (6)”—without exposing its games. The PIN protection and hidden game rows remain unchanged.',
      },
      {
        title: 'Fungist now joins chat and launches',
        body: 'Opening Fungist chat lifts him above the chat header in a ready-to-help pose with a quiet sparkle gesture instead of hiding him behind the panel. A successful deliberate game launch makes him fly toward the Launch button for a short cheer before NEO-LIB rests.',
      },
      {
        title: 'Nine more Fungist voice moments',
        body: 'The supplied “Sure, yeah”, “Why not”, “Easy!”, “Nice, good job”, “All finished”, “You should check this”, support, and hand-off lines are now packaged locally. They have deliberate roles in chat, completion, update attention, and the support action; Settings exposes every line for preview.',
      },
      {
        title: 'The startup trigger itself is gone',
        body: 'The automatic update checker previously appended each library EXE path after PowerShell’s command switch while reading Windows version information. Windows could interpret those paths as commands, matching the reported library-order game launches. Paths are now passed only as inert process data to one fixed encoded reader and cannot be executed by the scan.',
      },
      {
        title: 'A deliberate game-launch handshake',
        body: 'A game now needs a short-lived native authorization created by a trusted press on the actual Launch button immediately before it starts. The isolated native bridge consumes that press once, avoiding unreliable window-level click timing while automatic renderer calls still have no authorization and are rejected. If a press is blocked, NEO-LIB now explains why instead of silently doing nothing.',
      },
      {
        title: 'A traceable startup boundary',
        body: 'NEO-LIB records its own startup plus every allowed or blocked game-launch request in a local diagnostic log. If anything unusual occurs, the exact route can be audited instead of guessed.',
      },
      {
        title: 'Launch safety is checked before packaging',
        body: 'Every renderer and Windows build now verifies the encoded version reader, inert executable-path binding, guarded native bridge, one-time authorization, and visible Launch-button handshake. If one is weakened later, the build stops before an installer is produced.',
      },
      {
        title: 'A safe Categories control centre',
        body: 'Library now has a dedicated Categories menu with a clear on/off shelf switch and a simple manager for adding, editing, or removing groups. Removing a category never removes a game: its games return to Uncategorized with their artwork and history untouched. A guarded bulk action can clear regular categories while Private categories stay protected.',
      },
      {
        title: 'Launcher imports now stop and check first',
        body: 'Every supported launcher import now needs a clear confirmation before NEO-LIB scans it. When it finds games that were imported earlier, a second check shows the existing count and offers only genuinely new titles. If everything is already here, it says so and adds nothing. Launcher detection opens this same Wizard path instead of silently importing in the background.',
      },
      {
        title: 'Theme accents now stay readable',
        body: 'Normal neutral text is now clean and unoutlined. Only small coloured status/accent copy receives a soft dark edge where it needs it. Home has been rebuilt as a calmer graphite workspace: medium-gray room around deeper slate boxes, light-gray regular copy, and blue/gold held back for useful signals, glows, and FX.',
      },
      {
        title: 'More atmosphere, still quiet',
        body: 'Every current theme now has original, low-contrast environment art behind the interface rather than relying only on lines and particles. Each stays behind your games, follows the FX level, gently drifts only outside Calm motion, and disappears entirely while NEO-LIB rests during a game.',
      },
      {
        title: 'Fungist feels more present',
        body: 'Fungist is now larger and his lightweight idle life is noticeably more frequent: quicker irregular blinks, a smoother docked hover, and more smile, curiosity, stretch, sparkle, and greeting moments. The 3D pose family still uses only sprite swaps and transform animation—no video/GIF loop, canvas, or background polling—and everything stops completely in Rest Mode.',
      },
      {
        title: 'Fungist has a real voice palette',
        body: 'Twenty-seven supplied voice lines now cover post-intro welcome, tutorial introduction, favourite news and updates, NEO-LIB updates, PC attention, deliberate game launch, guided actions, task completion, support, and short chat acknowledgements. Settings lets you mute or adjust the voice independently, preview every mapped line, and keeps it quiet during Rest Mode. A shared cooldown prevents overlapping or repetitive chatter.',
      },
      {
        title: 'Fungist now visibly delivers every voice line',
        body: 'A spoken line is no longer just background audio. Every real Fungist recording now carries its exact on-screen quote, a matching happy, thoughtful, concerned, urgent, or celebratory pose/motion, and a readable speech bubble. This follows voice events from alerts, chat, task completions, launch celebrations, support, Settings previews, and the tutorial itself.',
      },
      {
        title: 'Fungist becomes a real library companion',
        body: 'The old circular mascot pod is gone. Fungist now appears as a transparent full character with a floating neon ground pad, live aura, hover sparkles, and action FX. In chat he understands your visible library’s names, genres/tags, ratings, and playtime after you manually send a question. You can type “Launch Forza 5” or “Launch a random action game”; NEO-LIB resolves it locally and still requires a named, guarded Launch confirmation before anything starts.',
      },
      {
        title: 'Cleaner motion and calmer Preview media',
        body: 'Fungist no longer fades transparent as he blinks or changes pose: each swap stays fully opaque while his glow and movement continue. Game Preview now brings back a compact source-owned carousel, limited to two curated images, while the description remains clean uninterrupted prose instead of inserting a long sequence of screenshots between paragraphs.',
      },
      {
        title: 'Fungist’s ground glow stays grounded',
        body: 'The animated neon pad and its centre light are now centred independently from their pulse animation, so the FX stays aligned directly beneath Fungist instead of drifting sideways.',
      },
      {
        title: 'Wall now stays on the Wall',
        body: 'The Wall button previously selected Wall and then immediately reopened the normal Library route, which reset the mode back to Preview. Wall now remains active until you deliberately choose a game tile or return to Library.',
      },
      {
        title: 'Calmer theme samples',
        body: 'Settings theme bars now use one extremely slow 48-second colour drift instead of fast attention-grabbing motion. They remain a useful live sample without overwhelming the rest of Settings.',
      },
      {
        title: 'Theme tiles now use one compact standard',
        body: 'Theme tiles no longer stretch across the entire Settings width. Every tile now uses the same compact width, sized for the longest current theme name plus comfortable breathing room; labels stay fully visible, and a smaller window scrolls the row safely instead of clipping it.',
      },
      {
        title: 'Library rows now show the full title',
        body: 'Single and side-by-side Library rows now use a compact accent-edged title plate at the bottom of the game information block. Long names wrap instead of disappearing into an ellipsis. A small New tag appears only for newly added games and clears after you deliberately open that game from the Library into Preview.',
      },
      {
        title: 'Friends is now Launchers',
        body: 'The permanent rail control is now an honest Launchers hub: one click to open detected Steam, Battle.net, Epic, EA app, or Ubisoft Connect normally. It never presents a friends list or reads account, friend, or chat data. Steam opens its normal client surface rather than the Friends page.',
      },
      {
        title: 'Category arrows now follow their text',
        body: 'The category expand/collapse arrow now uses the exact Category text size you selected. Its surrounding click target grows or shrinks proportionally, keeping it comfortable to use without looking oversized.',
      },
      {
        title: 'Mascot quiet mode with a clear way back',
        body: 'Turning off Show NEO-LIB mascot now also mutes every Fungist voice line as one clear quiet mode. Settings immediately explains that you can restore Fungist in Settings → NEO-LIB Mascot and remembers your earlier voice preference for when he returns. The companion switches now share one aligned rail even when a label wraps.',
      },
      {
        title: 'The Library now shares the theme atmosphere',
        body: 'The left Library gets a deliberately faint, slow-moving copy of the active theme art in addition to its own accent wash. It stays visibly separate from Home, follows the FX level, and remains absent while NEO-LIB rests during a game.',
      },
      {
        title: 'Anime becomes a finished 2D world',
        body: 'The Anime backdrop now uses an original rendered moonlit shrine-and-cherry-blossom scene with a calm, dark centre for the launcher UI. The earlier manga/SVG outline overlay is gone completely, leaving the finished illustration and gentle petals instead.',
      },
      {
        title: 'Special themes gain their own personality',
        body: 'Anime now joins Industrial and the renamed Magical theme in the Special group. Settings has one Special theme decoration slider: Anime receives sparse drifting petals, Industrial gets subtle machinery cogs/rivets, and Magical gets spell arcs with small star sparks. Set it to 0% for a clean colour-only theme; every decoration disappears with FX and Rest Mode.',
      },
      {
        title: 'Rest Mode is easier to trust',
        body: 'Optimize now explains that NEO-LIB can appear in the resource list while you browse. When you launch a tracked game, Rest Mode automatically pauses effects, animations, sound, monitoring, launcher/news/social checks, and other non-essential background work—so you do not need to close NEO-LIB just because it appears in a snapshot.',
      },
      {
        title: 'A steadier tutorial and calmer top bar',
        body: 'The live tutorial no longer keeps reapplying the Preview destination while settings save, removing its Preview flicker. Feedback, Discord, and Coffee also now share one restrained, theme-aware title-bar action style instead of competing colours.',
      },
      {
        title: 'A safe welcome after boot',
        body: 'Once the visual intro has completely left, Fungist gives one brief friendly welcome using his raised-hand pose and a slightly larger motion, then returns to his dock. The greeting is renderer-only: it cannot start a game, scan updates, open a link, or touch a launcher, and genuine health/news alerts always take priority.',
      },
      {
        title: 'A smarter, calmer Library',
        body: 'Category headers now use a clear solid expand/collapse arrow. Sort can preserve your manual drag order or organize the visible scope by Alphabetical, Date Added, My Rating, Most Played, or Last Played. The new Wall view removes the permanent Preview for a cover-and-name grid: adjust from 3×3 to 10×10 and click any game to open its normal Preview. Locked Private titles remain hidden.',
      },
      {
        title: 'Preview descriptions are easier to enjoy',
        body: 'Game Preview is now a centered, more-solid reading surface rather than two competing translucent columns. The separate screenshot carousel is retired: when a title already has verified screenshots, NEO-LIB uses them as subtle visual breaks inside longer descriptions. The animated theme remains visible around the panel edges, and NEO-LIB never uses a random image search or invented artwork for your games.',
      },
      {
        title: 'Refresh is now deliberate maintenance',
        body: 'Refresh now distinguishes missing or older metadata from a full metadata re-check. Both show the affected count before anything starts, keep manual edits safe, and show compact progress while they work. Tidy Up remains the separate place to diagnose duplicates and repair issues.',
      },
      {
        title: 'Auto-sort now shows its work',
        body: 'Auto-sort now offers a small review plan before it creates a shelf. It needs three direct identity matches, avoids loose Adventure and Simulation grouping, lets you disable a proposed shelf, exclude a specific game match, choose which incomplete games receive enrichment, deliberately reuse an existing matching category or create an Auto shelf, and undo its last category assignment transaction.',
      },
    ],
    fixes: [
      'Local-data safety groundwork: library, settings and playtime saves now pass through one versioned storage system. It keeps a last-known-good backup, serializes overlapping saves, preserves private/custom fields and refuses to overwrite unreadable or newer data. Packaged migration testing is still pending.',
      'Internal maintenance: launcher detection has been separated from the main application file, with automated checks protecting the existing import behaviour. No changes to saved libraries or game launching.',
      'Special-theme navigation artwork rebuilt using direct images on each Home, Library, Wall and Tools button: cherry branches for Anime, machinery for Industrial, magic for Magical. The decoration slider controls the artwork; opaque centres protect text. Visual acceptance of this testing build remains pending.',
      {
        title: 'FX no longer fog over controls',
        body: 'The permanent window-edge glow was incorrectly layered above the entire launcher. It did not steal clicks, but it could visually wash over buttons, labels, and controls. It now sits on the background FX plane behind NEO-LIB’s foreground interface.',
      },
      {
        title: 'Library regular type is genuinely lighter',
        body: 'The normal Library font setting now uses a true regular 400 weight instead of a semi-bold 500. Game names and category labels remain clean and readable; Fat remains the intentional heavy option.',
      },
      {
        title: 'Special illustrations now sit on a real visible layer',
        body: 'Anime, Industrial, and Magical decoration artwork now has an explicit full-screen, UI-safe composition layer instead of relying on an unpositioned ambient wrapper. The images are larger and more visible at normal FX levels, while the existing Special-decoration slider, FX 0, and Rest Mode still remove them cleanly.',
      },
      {
        title: 'Cleaner release source',
        body: 'Generated build logs and one unreferenced duplicate mascot sleep asset no longer appear in release source. Required active mascot artwork, voice clips, theme art, and launch-safety scripts remain packaged with NEO-LIB.',
      },
      {
        title: 'Cleaner Mascot sound settings',
        body: 'The redundant Fungist synthesized-soundscape preview has been removed from Settings. Global UI Sounds and Sound Pack remain in Sounds; Fungist’s own voice toggle, volume, and mapped-line preview remain together as the single companion-audio control.',
      },
      {
        title: 'Theme art is visible at normal FX levels',
        body: 'The new background environments were technically present but graded too softly under the interface. Their normal-level opacity and grading are now strong enough to be seen as artwork while remaining beneath UI and disappearing in Rest Mode.',
      },
      {
        title: 'Update evidence stays with the right game',
        body: 'Home and Preview now cache only the exact game request, so a library-wide check cannot place one game’s update result on another game. NEO-LIB reads more nearby game-owned version/config/manifest formats, ranks saved and official sources above generic web discovery, records the evidence route, and lets Home target unresolved games with Resolve checks. If a source is blocked or unreachable, that game stays visibly unresolved instead of quietly looking clean.',
      },
      {
        title: 'No more launcher update flood',
        body: 'A confirmed Steam manifest result is now authoritative: a current launcher game cannot also be rechecked against a loose public patch page and incorrectly surfaced as an update. Games imported from another supported launcher are recorded as launcher-managed until their own pending-download adapter can verify a result; that limitation is shown in the evidence ledger, never turned into an update warning. Standalone and repack installs stay on their separate local-versus-public comparison route, even when their metadata came from Steam.',
      },
      {
        title: 'Update checks wait for startup to finish',
        body: 'Home and the library-wide update cache now wait 35 seconds before their automatic check. Windows executable-resource inspection also refuses to run during the first 30 seconds, never receives a game path as PowerShell command text, and overlapping warm-up requests share one scan.',
      },
      {
        title: 'Fungist no longer sleeps for a game helper',
        body: 'Launcher imports now reject converters, assistants, importers, editors, benchmarks, diagnostics, and similar helper EXEs when selecting the playable target. Existing launcher entries with a legacy helper target are repaired from stable launcher identity evidence, and Rest Mode ignores the helper immediately instead of hiding Fungist.',
      },
      {
        title: 'Startup bulk-launch protection',
        body: 'NEO-LIB now blocks executable starts during its first 15 seconds, requires a fresh native click/key action, allows only one start from that action, prevents a second NEO-LIB instance, rejects rapid repeats across windows, and blocks game-launch links from the generic external-link bridge. The boot intro fully consumes its pointer input. This recovery release must pass the no-click startup check before it is published.',
      },
      {
        title: 'Startup and window-boundary corrections',
        body: 'The intro sequence is now one-shot, so normal startup re-renders cannot restart its timer and leave the final frame hanging. Tutorial opens only after the intro has fully left; Fungist’s greeting waits until the tutorial is closed, so voice never plays beneath the boot screen. Tutorial cards, core draggable panels, metadata windows, News, Stats, Visuals, and category menus now clamp to the visible app viewport and scroll internally when space is tight. Retired legacy FX switches can no longer silently disable modern Effects/particle layers after an upgrade.',
      },
      {
        title: 'Balanced game tags',
        body: 'Genre labels now migrate to a compact gameplay-first tag set. Low-value storefront features such as Steam Cloud, Trading Cards, and controller-support badges are removed from the preview, while sparse non-Steam sources receive useful tags from their already-confirmed subgenres and playstyle. This does not change Library categories.',
      },
      {
        title: 'Balanced visual motion is smooth again',
        body: 'Balanced no longer lowers apparent frame fluidity through hard animation stepping. It remains smooth while reducing expensive particle, bloom, edge-glow, and soft-blur layers; Calm applies the stronger saving. Normal menus and button feedback are unaffected.',
      },
      {
        title: 'Home update results stay put',
        body: 'Opening a listed update in Game Preview no longer makes Home come back empty. NEO-LIB keeps the last completed update result locally and changes it only when a newer completed detection has evidence to replace it.',
      },
      {
        title: 'Dark themes have more breathing room',
        body: 'Synthwave, Midnight, Ocean, Crimson, Anime, Magical, and Industrial keep their established accent colours, but near-black backgrounds and boxes now use layered charcoal, navy, graphite, or wine-gray surfaces. The themes remain dark while bright neon reads as a highlight rather than the whole screen.',
      },
    ],
  },
  {
    version: '1.7.3',
    title: 'PC Power-Up · smarter updates · a more helpful library',
    major: [
      {
        title: 'Meet Fungist, your NEO-LIB companion',
        body: 'Fungist is now properly alive without becoming a resource drain: a gentle docked hover, blink, smile, shocked, and sleep poses; soft sparkles for ordinary attention; a neon-trail flight and red firework halo for major PC attention; plus green/yellow/red status glows and a cheerful completion pose. Alerts now have sensible per-type cooldowns, a “Why am I seeing this?” explanation, and a real action-complete response. Right-click Fungist for a short Inbox of shown notices plus Quick Settings. Every reaction type—PC use, favourite news/updates, NEO-LIB updates, completion, and idle naps—can be turned on or off in Settings. His AI model is shown as Current in the same place, with a safe allow-list ready for more connected models later.',
      },
      {
        title: 'Optimize Center',
        body: 'A new animated Optimize action beside CPU/RAM gives you a clear Speed Up Gaming view: top CPU and memory users, GPU activity where Windows exposes it, and practical Game Mode, GPU scheduling, capture, power-plan, and restart guidance.',
      },
      {
        title: 'Safe Junk Review',
        body: 'Review temporary files, crash reports, logs, and forgotten nearby installers before anything changes. Every item opens its folder first, requires inspection and two confirmations, then moves safely to the Windows Recycle Bin.',
      },
      {
        title: 'Hardware & graphics in Tools',
        body: 'NEO-LIB can detect your graphics adapter on first launch and add GPU-Z, CPU-Z, plus the right NVIDIA, AMD, Intel, or Windows graphics shortcut. Missing utilities can be located or installed only after you choose to do so.',
      },
      {
        title: 'Smarter game updates',
        body: 'Update checks now warm in a light background queue after startup and launches. They combine trustworthy launcher data with bounded local version, readme, changelog, config, and Battle.net .build.info clues, then try known official pages and a small automatic web discovery pass before surfacing a verified newer release above Preview news.',
      },
      {
        title: 'A richer, more personal library',
        body: 'Meaningful play sessions can ask for a precise one-decimal rating, Preview news has more artwork, provider tags stay alongside broad genres, and NEO-LIB can rest even when a tracked game is started from its original launcher.',
      },
    ],
    fixes: [
      {
        title: 'Storage Control is now inspectable',
        body: 'Every measured game folder is now available in a scrollable list with its exact path, file count, mod-content split, partial-scan status, and an Open folder action. Before measuring, NEO-LIB rejects missing targets, folders entered as executables, known launcher links, and suspicious shared-library roots—with a visible reason instead of inventing a huge game size. Reveal in folder now gives useful feedback and opens the containing folder if a configured executable has moved.',
      },
      {
        title: 'Choose how smoothly ambient FX move',
        body: 'Effects intensity and the new global Full / Balanced / Calm motion-rate slider now live together under FX. A clear performance tip explains that lowering Effects intensity removes visual layers, while lowering motion rate keeps your chosen particles, art, and scene layers but makes decorative motion advance less often. Either—or both—can improve performance without affecting menus or normal button feedback.',
      },
      {
        title: 'Startup launch safety',
        body: 'NEO-LIB now requires a short-lived native authorization from the actual Launch button, then permits an executable game start only after a fresh click/key action. It keeps a startup settling window, prevents duplicate app instances, rejects rapid repeats across NEO-LIB windows, and blocks game-launch protocols from the generic external-link bridge. The boot intro fully consumes its own pointer input, so skipping it cannot activate a game card underneath. Startup itself plus every allowed or blocked request is recorded locally for an exact support audit. The experimental post-intro Fungist greeting remains held for this recovery build.',
      },
      {
        title: 'Home and Library polish',
        body: 'The first game can sit neatly against the Library header, category Backdrops scale with label size, and a first-ever window opens at a comfortable 75% width by 90% height while later launches remember your size.',
      },
      {
        title: 'Cleaner visual choices',
        body: 'The new Mid Home theme joins refined Generic Gray, Generic Blue, Midnight, Industrial, Modern, Daybreak, and Mint Garden treatments. Friends is roomier and easier to read, too.',
      },
      {
        title: 'Safer in the background',
        body: 'Protected Windows and NEO-LIB processes cannot be closed from Optimize, no hidden system tweaks are applied, and Rest Mode never activates just because a launcher is idle.',
      },
      {
        title: 'NVIDIA and Visuals corrections',
        body: 'Store-installed NVIDIA Control Panel/NVIDIA App can now be found through Windows Start-app registration instead of falling back too early to Graphics Settings. The Home theme is calmer gray, and Category Backdrops now hug their text more closely as the size slider changes.',
      },
      {
        title: 'No more false “up to date” labels',
        body: 'A missing explicit latest version now remains “needs stronger evidence” rather than being silently recorded as current. The update card explains the automatic checks already attempted instead of asking you to manually fill every game page first.',
      },
      {
        title: 'Optimize Center stability and lighter monitoring',
        body: 'Safe Junk Review now completes once and holds its results instead of restarting after every summary update. The Game Ready footer samples on a calmer 15-second cadence, while the external-launch path probe runs every 30 seconds rather than repeatedly waking Windows management tools.',
      },
      {
        title: 'A larger Home and dependable AI fallback',
        body: 'Home now gives its news, artwork, titles, and spacing more room to breathe, with pane controls moved clear of headings. Gemini metadata now uses one current 2.5 Flash route with validated JSON, visible errors, and a Settings connection test instead of silent, inconsistent fallback calls.',
      },
      {
        title: 'New NEO-LIB icon, everywhere',
        body: 'The new neon power artwork now drives the app window, taskbar, installer, desktop and Start shortcuts. Windows uses one stable NEO-LIB identity and receives a safe Explorer refresh after upgrade, while the notification area gets its own crisp transparent mark instead of a blank fallback.',
      },
      {
        title: 'Fungist and Home test corrections',
        body: 'Fungist’s packaged pose files now resolve correctly inside the Windows app instead of falling back to image text. His chat clearly shows whether a Gemini key is ready and directs you to Settings when it is not. It is now a proper local scrollable conversation: your message clears as it sends, both sides remain in history, the last small context travels with the next request, and Clear removes that local history. Fungist answers as a cheerful mystical Oracle—short and direct by default, deeper only when asked. The refreshed live tutorial now tours the real Library, Preview, Tools, Visuals, Home, Game Ready, and companion surfaces. Settings now calls this area NEO-LIB Mascot and has a visual Fungist picker ready for future companions; its visible Show NEO-LIB mascot switch always restores the companion, and opening full settings from Fungist also keeps him enabled. Fungist sits safely above Friends. The Home theme uses deeper neutral-gray panels, darker blue/gold accents, and a soft dark edge on light or coloured text—including the Game Ready, CPU, and RAM status colours—for far better readability. Category and fixed interface labels now wrap cleanly at word boundaries instead of cutting off their final words with an ellipsis.',
      },
      {
        title: 'Battle.net metadata that keeps searching',
        body: 'Battle.net imports now translate short Windows display names into their proper Blizzard identity before fetching—so a known title does not get handed to a random store search first. Weak Steam, GOG, and itch.io matches are rejected instead of ending the automatic search. If the first title clue still fails, NEO-LIB tries safe local executable, folder, and nearby readme title hints, then public sources and your optional Gemini key. When text is confirmed but art is missing, NEO-LIB reads one public product page for its available hero, cover, background, and gallery images. It never invents game artwork or touches launcher/account data.',
      },
      {
        title: 'Vibrant Home, lively Fungist, and a safer flat Library',
        body: 'Home now has a richer gray, blue, and gold balance with a stronger dark text edge. Fungist gets livelier lightweight idle blinks, smiles, and a clean transparent sleep pose. The guided Visuals panel now opens and closes directly, ending its old tutorial flicker, and the tutorial mascot no longer covers Next. The Library now offers a Categories / Flat List switch; a locked Private category remains visible and protected, while its games never enter the flat list.',
      },
      {
        title: 'Independent update comparison',
        body: 'When a trusted public patch page shows a newer version but an independent install does not expose its own local version, NEO-LIB now raises an amber comparison-needed card in Home and Preview. Open Patch History to compare safely. It is intentionally not labelled a confirmed update or “up to date.”',
      },
      {
        title: 'Fungist breathes while resting',
        body: 'Sleep is no longer a frozen pose: Fungist now has a slow transform-only breathing loop, quiet aura pulse, and drifting zZz. It stays light, avoids GIF/video decoding, and is fully silent in NEO-LIB Rest Mode.',
      },
      {
        title: 'Genre Intelligence v2',
        body: 'A broad label such as Action no longer counts as a completed game identity. NEO-LIB now keeps more direct Steam community tags, remaps existing evidence through a richer exact-match taxonomy, and only derives transparent tag combinations such as Sandbox + Building → Sandbox Builder or Roguelike + Dungeon Crawler → Roguelike Dungeon Crawler. Auto-sort and Tidy Up can run an approval-first Enrich source tags pass; it never mines loose description wording or alters your Library categories.',
      },
      {
        title: 'Better local update evidence',
        body: 'When a standalone game has no readable version in its own bounded files, NEO-LIB can now read the Windows executable version resource as a local clue. It may raise a public patch for comparison, but never treats that weak clue alone as proof that a game is current or definitely needs an update.',
      },
    ],
  },
  {
    version: '1.7.2',
    title: 'Released This Week · safer Steam matching · a cleaner Home and theme collection',
    items: [
      '**GPU setup assistant** — first desktop launch reads the ordinary Windows graphics-adapter list, then adds GPU-Z, CPU-Z, and a detected NVIDIA/AMD/Intel control-centre shortcut under Hardware & graphics in Tools. If a vendor centre is not installed locally, NEO-LIB uses Windows Graphics Settings instead; it never changes drivers, GPU settings, or the registry.**',
      '**Managed GPU-Z / CPU-Z** — a missing utility appears muted with Set up required. Select it for a compact Locate or Install menu. Locate validates the selected executable; Install begins only after your click, uses the official TechPowerUp/CPUID source, keeps GPU-Z portable inside NEO-LIB’s managed tools area, and opens CPU-Z’s visible official installer without silent flags.**',
      '**Optimize Center** — a new bottom-right Optimize action beside CPU/RAM opens two animated power-up tools and remembers their latest results. Speed Up Gaming shows top CPU/memory users, GPU activity and responsible programs when Windows exposes them, plus Game Mode, GPU scheduling, capture, power-plan, and restart checks with honest pros and trade-offs. Protected Windows/NEO-LIB processes cannot be closed, and settings open in Windows rather than receiving hidden tweaks.**',
      '**Safe Junk Review** — scan only known Windows temp/crash locations and folders beside configured games for reviewable caches, logs, dumps, and large old installers/archives. Every exact file links to its folder and must be marked inspected. Two confirmations are required before it moves to the Windows Recycle Bin; NEO-LIB never recursively deletes a folder or silently sweeps a drive.**',
      '**Post-play rating + Preview news art** — a meaningful session can gently request a precise one-decimal private rating, with snooze and never-ask choices. Preview news now uses the article image when supplied, then falls back to existing game hero, background, screenshot, or cover artwork.**',
      '**Rating System v2** — existing personal ratings reset once so the new one-decimal scale begins fairly. Stars now fill dynamically, so a 3.5 score is visibly three-and-a-half stars.**',
      '**Richer independent update checks** — Refresh now looks for an explicit local version in a game’s nearby Version / Changelog / Readme files, then safely compares it with an official public page or saved watch page. Games that lack enough evidence say exactly what is missing instead of being silently treated as up to date.**',
      '**Background update scan** — shortly after startup and when you launch a game, NEO-LIB safely warms update evidence for your eligible library in a small queue. It checks launcher manifests, saved versions, executable/folder clues, and bounded nearby Version / Changelog / Readme / Config files. A verified newer version now blinks in a dedicated preview bar directly above game news.**',
      '**Update checklist and precision pass** — conclusive checks are recorded locally as current, pending, available, or needs-evidence, so updated games naturally leave Home and Preview alerts. The Library’s first-game gap can now reach a clean zero, category Backdrops scale with label size, and a first-ever window opens at 75% width by 90% usable height while later launches retain your own size.**',
      '**External-launch Rest Mode** — NEO-LIB now rests for a tracked library game launched directly through Steam, Battle.net, Epic, or another client. It matches only ordinary Windows process paths against your local library, never assumes an idle launcher is a game, and never injects, overlays, reads game memory, or accesses launcher credentials.**',
      '**Fixed: Storage Control** — non-file launcher targets no longer point several entries at the same working folder. Shared install folders are measured once, completed results remain when returning to Home, and up to three configured game folders are measured at a time. NEO-LIB never scans an entire drive.**',
      '**New Mid theme: Home** — a welcoming light-gray workspace with crisp black and white structure, light-blue edge lighting/effects, and a softly layered warm-yellow/gray comfort pattern.**',
      '**New quick-start tutorial + hover help** — first run now gives a brief, current path through importing, Hidden privacy, Home, game controls, customization, and Rest Mode. Hold over described controls for one second to see a clear, theme-aware explanation.**',
      '**Battle.net metadata enrichment** — known Blizzard titles use their official public Battle.net product page before generic metadata sources, improving descriptions, artwork, and direct game tags without account access.**',
      '**More useful game identity** — the preview now retains direct provider tags such as Third-Person Shooter, Action Roguelike, Co-op, and Multiplayer alongside the broad core genre.**',
      '**Home interaction pass** — Top 5 Played is now a fixed centred Home feature with hide/restore support; Library Health is an independent detailed panel; and Home pane reordering previews the live landing position with an active glow, dimmed neighbours, and an insertion line.**',
      '**Recommendation and Friends polish** — What should I play? now gives larger cards and clearer personal reasons. Friends is roomier, easier to read, and slightly more solid against the current theme. Generic Gray and Generic Blue now live in Mid, with a lighter Generic Blue.**',
      '**Released This Week** — Home now has a dedicated, rearrangeable pane for notable games launched in the past seven days. Each card shows artwork, title, Steam source, official release date, and a clear reason it earned its place.',
      '**A quality filter instead of a release dump** — NEO-LIB verifies the actual store release date and only includes full games showing meaningful early player, review, or launch-reach signals. Small low-visibility uploads are intentionally excluded.',
      '**Transparent and refreshable** — the pane explains the inclusion criteria, uses a six-hour cache to stay light on services, and offers a manual Refresh button. Selecting a title opens its official store page; NEO-LIB never accesses an account for this feed.',
      '**Fixed: delisted Steam games cannot be fuzzy-replaced.** Steam imports now use their exact local Steam app ID as the source of truth. If a game is still in your library but no longer appears in public Store search, NEO-LIB preserves Steam’s manifest title and ID instead of attaching an unrelated match.',
      '**Home cleanup** — My Best Games is now your top five by personal rating, with decimal ratings available from the preview stars. Library Health is a compact, clickable status blob; Top 5 is clearly labelled as playtime; Recent Sessions is chronological; and the expanded, scrollable Gaming Chronicle better tells your library story.',
      '**Theme cleanup** — added the neutral Special themes Generic Gray and Generic Blue. Midnight is now moonlit navy with sharp star-yellow highlights; Industrial leans into danger yellow and neon orange; Modern becomes graphite, blue, white, and restrained dark red; Daybreak becomes a warm sunrise while Mint Garden remains green and organic. Coffee now stays readable in every light theme.',
      '**Shell polish** — Friends moves to the far right of the permanent sponsor rail, while Tools keeps its useful name but now uses a clear utilities icon rather than a settings-like wrench.',
      '**Genre Intelligence — foundation** — refreshed metadata now builds a separate, exact-match profile for core genres, subgenres, playstyle, perspective, and themes while retaining raw provider data. Steam can combine official categories with cached, rate-limited community tags. Auto-sort now recommends at most six evidence-backed collections and never scans descriptions for loose genre words. Your own Library categories are never touched.',
      '**Review what is new** — add-from-match and metadata refresh now show the approval popup before writing. Freshly detected fields, including the structured game identity, are green and labelled **NEW**. Genres controls whether that identity is applied.',
      '**Wizard identity review** — every folder-scan match now shows the detected core genres, subgenres, playstyle, perspective, and themes in a green **NEW** panel before you accept it. This saves the identity data only; your Library categories stay yours.',
      '**Preview-pane refinement** — genres now have their own theme-responsive vertical identity card. Supporting actions are a tidy menu beside Launch, while developer, publisher, release, score, and website are presented as a calm game-details list.',
      '**Released This Week fallback** — major releases always take priority. On a quiet week with no qualifying major launch, Home now shows clearly-labelled, verified semi-major releases instead of an empty pane.',
      '**Library identity repair queue** — Tidy Up now walks through every game with no identity, tracks repaired/skipped progress, and finds clickable title clues from the EXE, nearby folders, and bounded README title fields. Every match still goes through the green **NEW** approval screen before saving.',
      '**Update Intelligence · Steam foundation** — Home and the selected-game preview now show concrete pending Steam downloads and remaining size from the local launcher manifest. Open Steam Downloads with one click; NEO-LIB never alters the queue or guesses from ambiguous state flags.',
      '**Independent-game update watch** — Customize can now remember an installed version and a public official, itch.io, or forum update page. Only explicit higher Version/Build/vX.Y labels trigger an alert, and NEO-LIB links to the source without downloading or installing anything.',
      '**In-app patch history** — independent-game alerts now open a read-only version timeline inside NEO-LIB, including detected dates and clear “After yours” markers, before handing off to the full chosen source.',
      '**Native GOG import** — the Wizard now discovers installed GOG games through their Windows registry records, finds a bounded likely game executable, preserves the GOG ID, and creates the correct launcher category without signing into an account.',
      '**Native EA/Origin import** — the Wizard now reads installed EA App and legacy Origin game records locally, preserves product/version identity, selects a bounded likely executable, deduplicates results, and creates the proper EA category.',
      '**Native Ubisoft Connect import** — the Wizard now reads Ubisoft’s local installed-game records, preserves product identity and native launch routing, uses bounded executable discovery, and creates the proper Ubisoft category.',
      '**Native Battle.net import** — the Wizard now reads verified Blizzard installation records, excludes the Battle.net desktop client, preserves product/version identity, uses bounded executable discovery, and creates the proper Battle.net category.',
      '**Native Riot import** — the Wizard now reads Riot’s bounded local product metadata, excludes the Riot Client itself, preserves product/version and configured executable identity, deduplicates results, and creates the Riot category.',
      '**Native Xbox/Game Pass import** — the Wizard now reads bounded XboxGames installation roots and each title’s MicrosoftGame.config, preserving Store/configured-executable identity and creating the Xbox category without sweeping unrelated Store apps.',
      '**Native Rockstar import** — the Wizard now reads verified Rockstar installation records, excludes the launcher, Social Club, and support components, preserves product/version identity, and creates the Rockstar category.',
      '**Native itch.io import** — the Wizard can now read only the install locations configured by the itch desktop app and recognise completed games through their own receipt marker. It never opens itch’s live catalog database, copies credentials, or scans unrelated folders; folder-derived names still go through the normal approval-first metadata flow.',
      '**Launcher import path audit** — first-time detection and the Wizard now route every supported launcher through its real adapter, preserve its own source/product/version fields, and prefer the adapter’s verified game executable instead of a generic install folder.',
      '**Launcher identity stays honest** — Home and launcher filters now cover every supported client and use the actual launcher field, so a standalone or repack game cannot become “Steam” merely because Steam supplied its artwork or metadata.',
      '**One-click dismissal** — standard dialogs, metadata review, Customize, Tidy Up, the source picker, and What’s New now close with one click on the dimmed area outside them; Escape and close buttons still work.',
    ],
  },
  {
    version: '1.7.1',
    title: 'Home intelligence — safe save backups, play suggestions, storage, and your Chronicle',
    items: [
      '**Library Health** — Home now gives your library a colour-coded health score with a visual progress bar, highlighting missing art, missing details, missing launch targets, and possible duplicate names. Review issues opens Tidy Up directly.',
      '**More visual Home** — news cards are larger and easier to read, use Steam game artwork where available, and Top 5 now includes game cover art alongside platform and playtime.',
      '**Arrange Home your way** — drag each Home pane by its left grip to reorder it. The hover control hides a pane, and the Home header lists hidden panes so you can restore them later. News now opens in NEO-LIB first with a clear “Read full story” link, and My Best Games shows your top ten personal ratings alongside Metacritic where available.',
      '**Cleaner library shell** — Friends now lives as a substantial button at the bottom of a selected game’s preview pane. Coffee joins Discord in the title bar; Settings follows Visuals in Library controls; Refresh/Tidy is grouped with Auto-sort; and the sponsored rail is centred, permanent, slightly taller, and no longer overlaps or duplicates Coffee.',
      '**Smarter Game Ready thresholds** — yellow now starts at 65% usage and red at 85%, avoiding warnings caused by normal desktop multitasking. The Library scroll area also reserves space so its last games are never trapped behind the footer.',
      '**Rest Mode while gaming** — enabled by default for games launched through NEO-LIB. While the game is open, NEO-LIB pauses ambience, animations, UI sounds, local health polling, launcher scans, news/deal checks, and social refreshes. The Game Ready footer changes to “NEO-LIB RESTING” with the game name, then everything resumes automatically when it closes. You can turn this off in Settings.',
      '**Save Game Folder** — every game now has a Save games button and a right-click shortcut. Pick its save folder, open it, search a chosen drive or folder for possible older save locations, and review every result before selecting it.',
      '**Safe local save backups** — create backups inside NEO-LIB\'s own app-data folder and view their date, file count, size, and location. Recovery never overwrites a non-empty live save folder: it stops and offers a separate “NEOLIB Restored” folder for manual review instead.',
      '**What should I play?** — Home now surfaces timely, personal reasons to return: a game with fresh patch notes, a highly rated game you have not touched in a while, or an unplayed recent addition.',
      '**Storage Control Centre** — a user-triggered, read-only Home scan measures installed game folders and recognised mod folders, then highlights the biggest games. NEO-LIB never silently crawls your drives.',
      '**Gaming Chronicle** — Home now keeps a private timeline of games added, played, rated, and updated. It is built from your local library, not a social feed.',
      '**Launch Doctor** — after two immediate failures or very short launches within ten minutes, NEO-LIB opens a guided diagnostic. It checks the configured executable, lists plausible nearby executables for review, and explains what to check; it never changes files automatically or guesses that antivirus is at fault.',
      '**More distinct theme ambience** — the shared floating sparkle layer is now reinterpreted per theme: Midnight star dust, Ocean bubbles, Crimson embers, Gaming pixels, Mint pollen, Daybreak rays, Anime ink flecks, Modern dust, Colorful prism motes, and Industrial metal sparks. All still obey each theme’s Effects intensity dial.',
      '**Three new sound chimes** — Aurora (soft northern-light chord), Ember (warm bell), and Harbor (gentle sonar chime) join the selectable sound packs in Settings.',
      '**Three new Visuals textures** — Weave, Brushed, and Stardust extend the library background texture collection. Brushed replaces the earlier Topography tile with a seamless material finish.',
      '**Theme polish** — Anime now has an original manga line-art character in its distant background and a pink-forward/violet palette. Pro is now **Industrial**: graphite, safety yellow, burnt orange, moving safety lights and metal sparks, with no CRT scanlines.',
      '**Fixed: Category marker None** — selecting None now removes both the dot and the coloured backdrop, leaving the category text cleanly on its own.',
      '**Fixed: Library Health review** — health now recognises descriptions from every metadata field and Review issues lists the affected games (missing details, art, or launch target) instead of opening an empty duplicate-only screen.',
      '**Automatic common-save check** — opening Save Game Folder now safely checks standard Documents, Saved Games, AppData, game-folder, and Steam Cloud mirror locations. It never guesses or changes your live folder; you choose any detected candidate yourself.',
      '**Cleaner Visuals controls** — the popover is now grouped into Object sizes, Text & category, FX, and Layout. Quick presets are gone so custom tuning stays in control. Icon position is a Left / Right / None slider; category marker is a Dot / Backdrop / None slider. Backdrop strength scales with Category glow, topping out at a translucent 65%.',
    ],
  },
  {
    version: '1.7.0',
    title: 'Friends Hub — your game clients, one elegant launch point',
    items: [
      '**Friends Hub in the title bar** — a compact, theme-aware Friends button opens a frosted-glass panel from the top-right of NEO-LIB.',
      '**Live launcher status** — see whether Steam, Battle.net, Epic, EA app, and Ubisoft Connect are running, refreshed safely in the background.',
      '**Reliable setup and recovery** — Friends scans when you open it and now distinguishes Running, Installed but not running, Not detected, and a saved path that needs attention. You can rescan at any time or locate a custom client executable once; NEO-LIB remembers that local choice.',
      '**Theme artwork pass** — Anime now has an original, transparent manga-inspired illustration layer (moon, shrine gate, distant city and speed-line panels) behind the UI. Gaming gains a soft esports-arena backdrop, while Modern gets calm editorial geometry and grain. All three respect the existing per-theme Effects intensity setting.',
      '**Every theme now has its own illustrated signature** — Synthwave gets a sun and mountain horizon, Vaporwave Day gets clouds and palms, Midnight has constellations, Ocean a jellyfish, Crimson a thorned rose, Mint botanical branches, Daybreak architecture, Colorful stars, and Pro industrial geometry. Every layer stays in the distant background and is original artwork.',
      '**Cleaner navigation and creation controls** — Settings, feedback, and Discord now sit neatly beside the version in the title bar, freeing the Library / Tools / News / Stats tabs to stay readable. The sidebar now uses one compact `+ Add` menu with Add game and Add category choices.',
      '**Responsive sidebar labels** — navigation and action labels now shrink smoothly as the library sidebar narrows, collapse fully to icons before becoming unreadable, and scale back in as you expand it.',
      '**Game Ready footer** — the Library now has a full-width, bottom-edge status overlay. It keeps game rows behind its glass surface, shows CPU and RAM health at a glance, pulses amber/red for warnings, and expands upward with local tips when clicked. It reflows taller on narrow windows rather than cutting text off.',
      '**Home Hub replaces floating News and Stats** — Home now owns the full right pane when no game is selected, with a date-sorted, scrollable News rail; Today / This week / This month activity filters; warm play summaries; Top 5; and cover-led recent activity showing platform, last-played date, and added date. Selecting a game always returns to its normal detail page.',
      '**Playtime lives in Home now** — Sync hours opens the full Steam import preview from the Home activity card. Top 5 also has an All time view that ranks every platform together by tracked playtime.',
      '**Quieter bottom deck** — the multi-bucket activity deck and large featured banner are gone. Deals now use one compact, clearly-labelled sponsored footer rail; its All deals button still opens the full list.',
      '**Safe native handoff** — each platform has an Open action that hands you back to its own client. NEO-LIB does not read credentials, cookies, friend lists, or private chats.',
      '**Ready for future approved integrations** — the panel is a privacy-first social launcher; any future friend-presence integration must be official and opt-in.',
    ],
  },
  {
    version: '1.6.6',
    title: 'Feedback finally works in the compiled .exe — via a signed Cloudflare Worker relay',
    items: [
      '**Cloudflare Worker relay shipped AND deployed** (`desktop-app/cloudflare-relay/`) — live at `neo-lib-feedback-relay.kennethnordsveen.workers.dev`. The shipped `.exe` no longer needs a Discord webhook baked in at all — the app POSTs a HMAC-SHA256-signed payload to the Worker, which holds the real webhook as a server-side secret, rate-limits to 8 requests/hour/IP, and reshapes every payload before forwarding. Even a fully decompiled binary only yields the relay URL + a signing key, never posting power over the channel directly. End-to-end tested: signed request → Discord 204, bad/missing signature → 401.',
      '**`FeedbackModal.jsx`** now prefers `VITE_FEEDBACK_RELAY_URL` + `VITE_FEEDBACK_RELAY_KEY`; the old `VITE_FEEDBACK_WEBHOOK_URL` direct-POST path is kept only as a local-dev convenience fallback.',
      '**CI (`build-windows.yml`)** now writes the relay URL + key (from `NEOLIB_FEEDBACK_RELAY_URL` / `NEOLIB_FEEDBACK_RELAY_KEY` GitHub secrets) into `.env` right before the Vite renderer build, so every CI-built `.exe` ships with a working feedback button. See `cloudflare-relay/README.md` for one-time setup.',
    ],
  },
  {
    version: '1.6.5',
    title: 'Webhook re-rotated · News is English-only · Gold ring & category glow scale with text size · 3 new textures · ACTUALLY vertical theme picker',
    items: [
      '**🔒 Webhook rotated again.** The Discord channel was getting spammed a second time — old channel deleted, brand-new webhook wired in via `.env` only. Never hardcoded.',
      '**News feed is English-only now.** Steam\'s `GetNewsForApp` has no working language filter, so publishers\' non-English translations of the same announcement (e.g. a Russian Witcher 3 post) were slipping through. Items whose title/snippet are dominated by a non-Latin script (Cyrillic, CJK, Arabic, Hebrew, Thai, etc.) are now filtered out before they reach the panel.',
      '**Gold 5-star ring now scales with your name text size.** It used to be a fixed inset:0 ring sized to the whole row, so at very small text it visually bled into the row above/below. It now shrinks inward as `nameTextSize` drops below its baseline.',
      '**Category glow does the same trick.** The halo/bloom behind category names was fixed-px regardless of the "Category text size" slider — now every glow dimension (and the color dot\'s glow) scales with it, so small text no longer washes into neighbouring categories.',
      '**3 new background textures**: Scanlines, Circuit, Chevron — alongside Grain / Grid / Diagonal / Hex / Dots.',
      '**The vertical theme picker, for real this time.** v1.6.4\'s changelog claimed this landed — it didn\'t; the code still rendered a horizontal wrapping grid. Now it\'s genuinely 4 columns left → right (Bright · Mid · Dark · Special), themes stacked vertically inside each column. Swatches are ~20% shorter; label text size unchanged.',
    ],
  },
  {
    version: '1.6.4',
    title: 'Fixed: hide-genre toggle now works · Toolbar chrome darker · Column-switcher in Visuals · Launcher dropdown · Vertical theme picker · 5-star gold shimmer · Better sci-fi sound · Range-aware Most Played · Webhook secured',
    items: [
      '**Fixed the "hide genre strip under game names" toggle for real.** The Visuals popover was flipping the setting fine, but the prop was never actually forwarded from `Section` into `GameRow` — so nothing changed on screen. One-line fix, third time was the charm. Genre chips now hide/show instantly.',
      '**Toolbar chrome darker** so the tab pills (Library / Tools / News / Stats / Settings / Feedback) and the row-2 buttons read as chrome instead of blending with the game rows underneath.',
      '**Background texture no longer draws over hero banners / preview screenshots.** Moved from a full-viewport `mix-blend-mode: overlay` layer to a `background-image` INSIDE the sidebar body only. Main pane content stays pristine.',
      '**Column-switcher moved into the Visuals popover** (Layout section). Row-2 toolbar is one button lighter as a result.',
      '**Launcher filter is now a compact dropdown** — the six pills (All / Steam / Epic / EA / GOG / Other) collapsed into "▾ All launchers". Same functionality, way less clutter.',
      '**"+ New" renamed to "+ Category"** so its purpose is unambiguous next to "+ Add Game".',
      '**Theme picker restructured** to vertical layout, groups ordered Bright → Middle → Dark → Special. Special group is now the last thing you see (as it should be — it\'s the "wildcard" category).',
      '**5-star favourites now sport a subtle animated gold shimmer border** — a slowly-rotating conic highlight that says "this is a top pick" without screaming for attention. Uses `@property --gold-a` for smooth 360° rotation; graceful fallback for older browsers.',
      '**Sci-fi sound pack rebuilt** — the barely-audible bandpass filter sweep is gone. Replaced with a "warp punch": FM chirp descending zap on hover, ascending warp-drive engage with noise burst on launch. Now actually punches through your desk speakers.',
      '**"Most played · This week/Month/Year" ranks correctly now.** Steam only stores lifetime totals, so we now snapshot per-appid playtime daily into `playtime-history.json` and compute deltas at render time. The header "tracked" hours also reflects the range, not a mystery number.',
      '**🔒 Security:** Rotated the compromised Discord feedback webhook. Removed the hardcoded fallback URL from source — CI-built .exe releases now show "not configured" until a proper signed relay is set up. Local dev + hand-built releases read from `desktop-app/.env`.',
    ],
  },
  {
    version: '1.6.3',
    title: 'Fixed: phantom Steam hours on non-Steam games · Toolbar aligned · Bigger themes · Textures actually visible',
    items: [
      '**🔴 Fixed: Hellclock / Solarpunk (and other non-Steam games) getting 500+ phantom hours after a Steam import.** localconfig.vdf was being treated as an ownership signal — but Steam writes entries there for demos, playtests, and launcher shortcuts too. Only `sharedconfig.vdf` and installed `appmanifest_*.acf` files count now. The import also now double-checks ownership at apply time, so even "Select all" can no longer bulldoze a local/pirated copy with Steam hours.',
      '**Background textures now actually cover the library pane.** The texture layer used to sit behind the frosted sidebar/main panels and get almost fully hidden. It now paints on top at `mix-blend-mode: overlay`, so patterns are visible across the whole app. Opacity slider bumped to 0–100%.',
      '**Toolbar aligned & icons enlarged.** Feedback pill now matches the Library/Tools/News/Stats/Settings row height perfectly. Tab icons and sidebar buttons are ~20% larger. Settings tab still shows the cog wheel.',
      '**Renamed "Add" → "Add Game"** so the button label is unambiguous.',
      '**Moved Playtime toolkit out of the Visuals menu** — it now lives exclusively in the Stats panel via "Import hours". Visual dials stay with visual dials.',
      '**Special themes turned up to eleven** — Colorful now has a slow-rotating conic prism aura, hue-drift, and a denser twinkle field. Pro gains hazard-chevron march, brushed-metal sheen, and corner emergency pulses. Reads as truly "special" now.',
      '**Theme picker fonts readable again** — swatches enlarged, labels bumped to 11.5px, grid changed from 6-columns to 4/5 so each button has room to breathe.',
    ],
  },
  {
    version: '1.6.2',
    title: 'Fixed: Steam hours coming back after Reset · Select-all bulk button',
    items: [
      '**🔴 Fixed: after Reset, Steam hours never came back.** Bulk "Reset all" was stamping every game with `playtimeManual: true` — which then locked them out of every future Steam import. Bulk resets now explicitly clear `playtimeManual`, so subsequent "Select all Steam-owned" + Apply actually pulls Steam values in again.',
      '**Fixed:** "Select all Steam-owned" and the per-row Apply also no longer refuse to override a `playtimeManual` game when you\'ve explicitly checked its box. Your intent wins.',
      '**New: proper "✓ Select all" bulk button** in gradient accent. Marks every row for apply in one click — Steam-owned rows pull Steam hours, others get their current value written back cleanly. Companion "Deselect all" button too.',
      '**Renamed** the previous button to "✓ Select Steam-owned only" so the two are unambiguous.',
    ],
  },
  {
    version: '1.6.1',
    title: 'Ownership detection rewrite · Bulk playtime actions · Modal fixes · Feedback works in CI builds',
    items: [
      '**Fixed: Steam ownership detection.** The v1.6.0 parser used a non-greedy regex that broke on nested cloud/autocloud blocks inside game entries in `localconfig.vdf`, so most games came back as "unowned". Also, only the main Steam install\'s `steamapps/` was scanned for `appmanifest_*.acf` — games installed on secondary drives (like Icarus on a D:\\ library) were completely missed. Now uses proper brace-matched parsing AND walks `libraryfolders.vdf` to scan every Steam library folder on every drive.',
      '**Fixed: import preview modal.** Checkboxes were disabled for "unowned" rows so you couldn\'t apply anything. Refresh buttons were passive. Both work now on every row.',
      '**New bulk actions in the import modal** — "✓ Select all Steam-owned" · "⚠ Zero all unowned" · "💥 Reset all to 0" · "🔄 Re-fetch all from Steam". One click cleans up years of corrupted values.',
      '**New: Playtime toolkit shortcut** in the Visuals menu — opens the import modal from outside the Stats panel so you can find it.',
      '**Fixed: Feedback pill in shipped .exe builds.** The webhook URL was gitignored so CI-built releases showed "not configured". Added a hardcoded fallback URL alongside the env variable; feedback now sends from any build.',
      '**Debug info** — the import modal header now shows a subtle "(?)" hover-tooltip with source counts (sharedconfig / localconfig / manifests / library folders) so you can see exactly what NEO-LIB detected.',
    ],
  },
  {
    version: '1.6.0',
    title: 'Playtime import preview · True Steam ownership · Manual override · Safer reset',
    items: [
      '**True Steam ownership** — NEO-LIB now derives ownership from **Steam\'s own signals** for the currently signed-in account only: `sharedconfig.vdf` (tagged/owned appids) + `localconfig.vdf` (played appids) + installed `appmanifest_*.acf` files. Games with an `appid` in metadata but NOT in that ownership list (pirated repacks, manually-added exes, games from other Steam accounts on the same machine) are treated as local-only and get no Steam merge and no `[STEAM]` chip.',
      '**Playtime import preview modal** — every import (from Stats panel or right-click "Re-import from Steam") now opens a scrollable preview showing the signed-in account name, every game with its current vs Steam hours, an ownership badge, per-row toggle, per-row refresh, and per-row **manual override**. Nothing is written until you click Apply.',
      '**Manual playtime override** — click any game\'s hour cell in the preview modal, type your own number in minutes. The game gets tagged `[MANUAL]` and is skipped by all future Steam imports so you\'re never overwritten again.',
      '**Only signed-in Steam account is imported** — reads `loginusers.vdf` → `MostRecent=1`. Multi-account shared machines no longer bleed playtime across users.',
      '**Safer Reset playtime** — right-click Reset now shows the exact current hours, explains Steam records are never touched, and requires typing `RESET` for values > 100 hours. Also clears the `playtimeManual` flag.',
      '**`[MANUAL]` source chip** — appears beside game names anywhere playtime is shown when the user has manually overridden it.',
    ],
  },
  {
    version: '1.5.0',
    title: 'Feedback pill · Rate this update · Playtime source tags · Reset & Re-import playtime',
    items: [
      '**Feedback / Bug / Suggestion pill** — a very visible neon "Feedback" pill next to Stats & Settings, plus three shortcut buttons (🐛 Bug · 💡 Idea · 💬 Say hi) inside the Visuals menu. All post straight to a Discord webhook — no signup, no email, just type and send. Your app version, theme, and platform are auto-attached so bug reports come pre-diagnosed.',
      '**Rate this update** — a small three-emoji reaction (😍 😐 😕) at the bottom of every "What\'s new" changelog modal. One tap fires to the same Discord webhook.',
      '**Playtime source tags** — Steam-imported hours now show a small `[STEAM]` chip beside the game name in the Sidebar and the Stats ranking. GOG / itch / Epic / EA / Ubisoft tags too. Locally-tracked games show no tag, so you can instantly tell "did this hour count come from an import or from my sessions?".',
      '**Reset playtime** — right-click any game → "Reset playtime to 0". Wipes local tracking; Steam imports may re-populate on next Stats-panel open.',
      '**Re-import from Steam** — right-click any Steam game → "Re-import from Steam" pulls the latest `localconfig.vdf` playtime for that appid and overwrites the local value.',
      '**.env-configured Discord endpoint** — the webhook URL lives in `desktop-app/.env` (gitignored) as `VITE_FEEDBACK_WEBHOOK_URL`, baked at build time. A `.env.example` is committed as a template for forks.',
    ],
  },
  {
    version: '1.4.0',
    title: '5-star ratings · Startup intro · News alerts · Background textures · Playtime unit fix',
    items: [
      '**Star ratings** — click stars at the top of the game preview to rate 1-5. Games rated 5⭐ get a subtle warm-gold gradient wash behind their name in the library. Rating is preview-only, never clutters the sidebar.',
      '**Sidebar reshuffle** — Settings moved next to Stats in the top TabPill row; cog-wheel button removed from the mid toolbar. Sliders renamed to **Visuals** (wider, more prominent pill).',
      '**Background textures** — 5 built-in patterns (Grain / Grid / Diagonal / Hex / Dots) with a transparency dial, both inside the Visuals popover. Adds subtle depth behind the library.',
      '**Startup intro** — 3-second synthwave logo reveal with a WebAudio-synthesized "hook" jingle on every boot. Skippable by clicking anywhere. Muted if UI sounds are off.',
      '**Watched-game news alerts** — for favorited (pinned) OR 5⭐-rated games, NEO-LIB polls news once per hour and pops a center-screen alert with soft chime when something new lands. Click outside to dismiss, or hit "Read news" to open the article.',
      '**"This Week" showcase now = most played** — regardless of the current showcase mode, the This Week bucket sorts by playtime desc so you always see what you\'re currently sinking hours into.',
      '**Hours badges on tiles** — This Week and This Month showcase tiles show a small gradient hours-played badge in the top-right corner.',
      '**Fixed:** playtime numbers. The `playtime` field is now consistently stored in **MINUTES** across the entire app. `formatPlaytime()` was interpreting values as seconds while everyone else stored minutes → wildly inflated readouts. Game-exit tracking also fixed to convert seconds → minutes on write.',
      '**Fixed:** News modal now dismisses on click-outside.',
      '**Fixed:** Category-dot toggle in Visuals now also affects the category header itself. When hidden, a colored backdrop stripe replaces the dot so the category identity signal stays visible.',
      '**Fixed:** Drag-and-drop reorder in Uncategorized. Now uses an explicit `__uncat__` sentinel in the drag-data so the reorder-vs-move check no longer relies on the null/empty-string edge case.',
      '**Compact theme picker** — grid tightened to 6/7 columns, tile ~50% smaller. Fits everything without scrolling.',
      '**Settings > Visual effects** — collapsed to a redirect hint; all controls now live in the sidebar Visuals popover, arranged in a compact CSS-columns masonry.',
    ],
  },
  {
    version: '1.3.1',
    title: 'Compact theme picker · Gradient theme swatches · Sidebar row reshuffle',
    items: [
      '**Compact theme picker** — the Settings > Theme grid is now a tight 4/5-column tile layout with icon-first swatches and labels below. Roughly half the vertical space, no info lost.',
      '**Gradient theme swatches** — each theme button now shows a real linear-gradient of the theme\'s surface + accent + accent-2 colors instead of a flat pink dot. Now you can eyeball each theme\'s mood before switching.',
      '**Sidebar row reshuffle** — the launcher filter row (All / Steam / Epic / EA / GOG / Other) moved **below** the Add / Wizard / Settings toolbar. Auto-sort and New category buttons joined the same row on the right side. One less strip of vertical space wasted.',
    ],
  },
  {
    version: '1.3.0',
    title: 'Theme park rebalanced · Real Steam playtime · Sub-cat toggle fixed',
    items: [
      '**Themes rebalanced — less pink, more variety.** Vaporwave Day → vivid purple + teal daylight canvas. Daybreak → deep teal on warm paper. Gaming → Twitch-style vivid purple + electric blue. Anime → sorcerer purple + electric blue + neon green (kept the JJK Gojo vibe). Synthwave & Colorful still have their signature pinks; the other five now cover purple, teal, blue, black, orange more evenly.',
      '**Real Steam playtime import** — Stats panel now reads `userdata/<steamid>/config/localconfig.vdf` on open and merges Playtime + LastPlayed for every appid, across every Steam account on the machine. Auto-runs on open (5-min cached), manual re-import button available.',
      '**Stats ranking now shows game icons** — Steam capsule / user cover / initials fallback beside every entry, plus per-client color dot and last-played date.',
      '**Sub-cat toggle bug fixed** — the "hide sub cat" switch also plumbs through the 2-column layout (`SectionWrap`) now, so it takes effect in every sidebar mode.',
      '**Non-Steam games no longer misattributed to Steam** — Stats client detection is now `source > appid > website > local`, so a manual itch game that accidentally picked up an appid won\'t get bucketed under Steam.',
      '**Colorful theme** — carbon-black base, blue balance behind the library, pink kept but no longer dominant.',
      '**Pro theme** — saturated hot-orange primary, marine-blue accent-2, darker gray surfaces.',
    ],
  },
  {
    version: '1.2.9',
    title: 'Stats tab · 2 Special themes · Text-size slider · Subcat toggle · 3 new sound packs',
    items: [
      '**New: Stats tab** in the top toolbar — shows every launcher/client you have imports from (Steam, GOG, itch, EA, Ubisoft, Epic, Battle.net…), your most-played ranking filtered by This week / month / year / all time, total hours, and a Link Discord button. Not a social profile — just numbers.',
      '**Two Special themes** — `Colorful` (pink / blue / carbon-black / textured-white with sparkles + shooting stars + bloom) and `Pro` (light/dark industrial grays with dark-orange edge glow, brushed-metal texture, and a subtle sweeping scanline). Both spawn 1.5× particles even at Medium.',
      '**Sidebar tint** — per-theme accent wash behind the library so contrast stays readable on light-font vs dark-font themes.',
      '**Text-size slider** independent of icon size — dial the game name font from 9 → 22px without changing the row height.',
      '**Sub-category strip toggle** — the "Action, RPG" genre badges under each game can now be turned off separately from the category dot.',
      '**News popup anchors next to News button** instead of the far right; opens in ~140ms with no darken/blur.',
      '**Three new sound packs** — `Crystal` (bell-like glass ping), `Cyberpunk` (glitchy square + noise burst), `Bubble` (soft plop).',
    ],
  },
  {
    version: '1.2.8',
    title: 'Tidy Up bug fix · Sliders portal · Every theme animated · Draggable news · 2-col Settings',
    items: [
      '**CRITICAL FIX** — Tidy Up "remove duplicates" no longer wipes out your Steam library. The over-eager Rule 3 (matched every game sharing `Steam\\steamapps\\common\\`) has been dropped; only same-exe and same-name rules remain. Clusters larger than 6 games are discarded as safety.',
      'Sliders popover is now **portaled to document.body** — always floats above the game preview instead of hiding behind screenshots. Also fully opaque so it reads clearly over any background.',
      '**Every theme now animates** — particles, sakura, edge glow all scale with the effects slider on synthwave, midnight, ocean, crimson, anime, mint, gaming and modern themes. Future themes automatically get particles too.',
      'The "Latest news" pill on selected games is now impossible to miss — animated border pulse, diagonal shimmer sweep every 5s, thicker 1.5px accent border, bigger blinking dot.',
      'News popup is now **draggable** by its header (grip cursor + drag from the title row). No backdrop overlay — clicks outside the popup work normally.',
      'Settings modal is now **2 columns** (masonry via CSS columns) — theme picker stays wide at the top, everything else tiles into a compact grid. No more endless scrolling.',
    ],
  },
  {
    version: '1.2.7',
    title: 'Category dot fixed · Effects moved · Time-bucketed showcase · Snappier news',
    items: [
      'Bug fix: Category dot toggle now hides BOTH the tiny dots next to game meta AND the colored circle next to each category header.',
      'Library settings popover z-bumped to z-[70] so it overlays the game preview instead of hiding behind screenshots.',
      'The Effects intensity slider moved from Settings → to the sidebar Sliders menu (where all the visual dials live).',
      'Effects levels beefed up dramatically: Max now spawns 64 particles, 88 sakura petals, drifting radial blobs, and a pulsing accent-color edge glow around the entire viewport.',
      'The "Latest news" pill on selected games is now full-width with a big blinking dot, LIVE label, gradient tint and a proper "Read full" button — click it or expand for the snippet.',
      'News popup is now snappier — slides in from the top-right in 140ms with NO dark backdrop and NO blur. Feels like a native notification tray.',
      'News tab now pulses with an unread badge when there are new items you haven\'t seen since last opening the tab.',
      'Showcase strip below the preview is now smaller and horizontally bucketed into **This week** (big tiles), **This month** (medium), and **Long ago** (compact icons with hover-tooltips) — so recent-first is spatially obvious.',
    ],
  },
  {
    version: '1.2.6',
    title: 'Live news pill · Ubisoft deals · Frosted panels · Per-theme effects · Toolbar refresh',
    items: [
      'New: every selected game now shows a small pulsing "Latest news" pill above its description. Click to expand a preview, click "Read full" to open the source.',
      'New: Deals bar now pulls **Ubisoft Store** offers alongside Steam, Epic, GOG, IG and Fanatical. Every deal card carries a platform badge (STEAM / EPIC / GOG / UBI / FAN / IG).',
      'Visual: primary panels (sidebar, About, gallery, showcase cards, deals bar) now use frosted glass — the animated theme background shows through, killing the "stack of opaque bricks" feel.',
      'Visual: Library / Tools / News tab bar redesigned as a proper toolbar — frosted band, bigger icons in rounded tiles, gradient underline separating it from the tree.',
      'Effects intensity slider now remembers a **different level per theme** — dial Synthwave to Max, Modern to Low, and NEO-LIB will restore each level when you swap themes.',
      'Small: extra breathing room between the About and gallery panels; softer inner highlights on all glass surfaces.',
    ],
  },
  {
    version: '1.2.5',
    title: 'Installer fix · Deals expanded · News as floating popup · Effects dial',
    items: [
      'Bug fix: Ticking "Run NEO-LIB after install" in the installer now actually launches the app. The flaky MUI finish-page checkbox was replaced with a robust custom NSIS hook that always fires post-install.',
      'Deals bar now pulls from **GOG** discounts (public catalog, up to 12 items at 40%+ off) and **Fanatical** star deal (covers many EA / Ubisoft titles).',
      'Platform badges — every deal card now shows a small colored badge (STEAM / EPIC / GOG / IG / FAN) on its image so you can see the source at a glance.',
      '"All N" pill is punchier — animated pulse, accent gradient background, flame icon. Impossible to miss.',
      'News is now a floating popup instead of a full pane — backdrop blurs and darkens the app, focus lands on the feed. Scrolls properly. Close with Esc / X / click-outside.',
      'New "Effects intensity" slider in Settings → Visual effects. Single dial, 5 stages: None → Low → Medium → High → Max. Scales particles, sakura, glow, and grid brightness together.',
      'Revenue linkage audit — all wrapped deal URLs route through Instant Gaming (direct 3% commission), Awin, or Skimlinks catch-all. Skimlinks JS is auto-injected on boot so every anchor click gets tracked.',
    ],
  },
  {
    version: '1.2.4',
    title: 'Build IDs, itch devlogs & GOG patch notes',
    items: [
      'New: Every Steam game card now shows "Updated N days ago · Build 12345 · X GB on disk" — read live from the local appmanifest_<appid>.acf file, cached 5 min.',
      'New: News tab now aggregates three sources: Steam announcements, itch.io devlog RSS, and GOG patch notes (from api.gog.com changelog).',
      'itch devlogs are pulled from <game>/devlog.rss for any game whose website is a *.itch.io page.',
      'GOG changelogs are date-parsed from the HTML blob; only sections with a valid date within the last 14 days are surfaced.',
      'Source badges + per-source feed counts + toggles for itch / GOG (added to the existing Official / Community / Third-party toggles).',
      'Footer note now counts games that have no Steam / itch / GOG source so users know what\'s left out.',
    ],
  },
  {
    version: '1.2.3',
    title: 'Steam News, live feed',
    items: [
      'New: The News tab is live — pulls announcements, patch notes and press coverage from Steam for every Steam game in your library.',
      'Only surfaces items from the last 14 days so the feed stays fresh (no ancient noise).',
      'Feed filter toggles — flip Official / Community / Third-party posts on or off; live counts next to each toggle.',
      'Per-item cards show the game capsule, "time ago" stamp, snippet preview, and open the post in your browser on click.',
      'Cached for 30 minutes in the Electron process; hit Refresh to force a re-fetch.',
      'Non-Steam games (GOG, itch, standalone) show a "coming soon" footer note — GOG / itch feeds are next.',
    ],
  },
  {
    version: '1.2.2',
    title: 'Fixes + Tidy up + News tab',
    items: [
      'Bug fix: Custom .exe picker in the Customize panel now actually saves the picked path (was silently no-oping due to a return-shape mismatch).',
      'Bug fix: "Category dot" toggle now really toggles just the dots — before it hid the whole meta line.',
      'Dynamic glow slider — smoother 0-300% range with a bright white core kick above ~120%. Max glow is now unmissable.',
      'Auto-scroll while dragging games — hover near the top or bottom of the tree and the sidebar scrolls with you.',
      'Refresh button is now a menu: Refresh (unchanged) + Tidy up (new).',
      'New: Tidy up — finds duplicate games (same exe, same normalized name, or multiple .exes sharing a folder tree) and shows them side-by-side so you can pick which one to keep.',
      'New: "News" tab (placeholder) — future home for Steam / GOG / itch patch notes on the last 14 days of your library.',
    ],
  },
  {
    version: '1.2.1',
    title: 'Community access',
    items: [
      'New "Discord" button in the title bar — one click to join the NEO-LIB community for bug reports, feature suggestions, and update news.',
      'Same Discord button mirrored in Settings → About so it\'s reachable from there too.',
    ],
  },
  {
    version: '1.2.0',
    title: 'Unified multi-source fetch picker',
    items: [
      'Brand new "Find metadata" picker — single window with editable query, big "Auto fetch" button, plus dedicated buttons for Steam, GOG, itch.io, DLsite, VNDB, Ryuugames, F95Zone, Google/DDG, and Ask AI.',
      'Smart query seeding — when you open the picker, NEO-LIB auto-fills the query from the exe name + parent folder (strips version tags, x64, repack noise).',
      'Results carousel — every source returns up to 8-10 candidates, browse left/right with arrows. "1 / 5" counter, preview card with cover + year + snippet.',
      'New F95Zone source (via DDG site-search) — finally findable adult-game threads.',
      'Re-fetch info on the game detail page now opens this picker (was Troubleshoot).',
      '"Try again" on the Accept preview also opens this picker — clean up unknown games quickly.',
    ],
  },
  {
    version: '1.1.9',
    title: 'CI fix: native Discord IPC',
    items: [
      'Build pipeline fix — replaced the discord-rpc npm package (whose Windows postinstall was breaking CI) with a native ~80-line IPC client using only Node\'s built-in net module. Zero new dependencies.',
      'Bumped CI runner to Node 22 to silence the Node 20 deprecation warning.',
      'No user-facing changes from v1.1.8 — same Customize button, same Discord status feature.',
    ],
  },
  {
    version: '1.1.8',
    title: 'Customize button + Discord status',
    items: [
      'New eye-catching "Customize" button on every game detail page — opens a single panel for custom cover, icon, hero, background, screenshots, description, and a custom .exe path or launch arguments.',
      'Discord Rich Presence — when you launch a game through NEO-LIB, your Discord status reads "Playing <game> · via NEO-LIB". Toggleable in Settings → App behaviour. Needs Discord desktop running.',
    ],
  },
  {
    version: '1.1.7',
    title: 'Themes, layout & window memory',
    items: [
      'Two new "Middle" themes — Gaming (dark blue + pink) and Modern (dark orange + light blue) — grouped in their own niche between Dark and Bright.',
      'Window now opens at 75% of your native screen by default and remembers any resize / move between sessions.',
      'New library slider: "Gap between header & first game" — pull games right under the category header or push them further away.',
      'Steam (and other launcher) popup no longer reappears once you already have games from that launcher imported — only NEW installs trigger a silent toast.',
    ],
  },
  {
    version: '1.1.6',
    title: 'Windows CI hardening',
    items: [
      'Build pipeline hardened: explicit Vite step, disabled code-signing on Windows runner, verbose electron-builder logs, and dist verification before zipping.',
      'No app behavior changes — purely a release-engineering fix so the .exe always reaches the Release page.',
    ],
  },
  {
    version: '1.1.5',
    title: 'UI polish & visibility',
    items: [
      'Current app version is now visible in the title bar (no need to dig into Settings).',
      'Update-available pill in the title bar gently pulses so you never miss a new release.',
      'Settings tooltips redesigned — bigger, white card with dark text, positioned below the cursor so it never overlaps your reading.',
      'Modal backdrop blur softened — opens feel less heavy.',
    ],
  },
  {
    version: '1.1.4',
    title: 'Tray mode + Featured banner',
    items: [
      'Close-to-tray — toggle in Settings → App behaviour. The X button hides NEO-LIB to the system tray (next to the clock) instead of quitting. Right-click the tray icon to fully quit.',
      'Featured deal banner — a slim sponsored card above the deals bar that rotates through Instant Gaming hot deals. Dismissible separately; re-enable in Settings → Deals.',
      'Steam-deal supply expanded earlier (15 entries, ≥20% off) carried over.',
    ],
  },
  {
    version: '1.1.3',
    title: 'More deals, still subtle',
    items: [
      'Instant Gaming hot deals now appear in the rotation — routes through your affiliate code (the paying source).',
      'Steam specials expanded from 8 to 15 entries, threshold lowered to 20% off.',
      'New "All N" pill in the deals bar — opens a tidy popover with every current deal at a glance. Hidden until you click it.',
    ],
  },
  {
    version: '1.1.2',
    title: 'What\u2019s new toast + small polish',
    items: [
      'New: this very modal — pops once after each update so you actually see what changed.',
      'Updated About copy and version badges across the app.',
    ],
  },
  {
    version: '1.1.1',
    title: 'Polish & QoL',
    items: [
      'Wizard Deep Scan toggle (Fast 5-deep / Deep 10-deep) — finds nested games Fast Scan missed.',
      'Selective metadata accept — pick exactly which fields (image, description, genres\u2026) replace existing ones.',
      'Drop a folder onto the window \u2192 Wizard auto-runs the scan, no extra click.',
      'Per-game ambient backdrop toggle (Settings \u2192 Visual effects).',
      'New bright "Mint Garden" theme; themes grouped Dark/Bright in Settings.',
      'Modal backdrop close is now double-click \u2014 no more accidental dismissals.',
      'UI sound effects are volume-normalized via a dynamics compressor.',
    ],
  },
  {
    version: '1.1.0',
    title: 'Major release',
    items: [
      'Accept-before-add metadata preview modal.',
      'Manual Edit Metadata form with local image pickers.',
      'Drag-drop .exe / .lnk / folders onto the app to add games.',
      'GitHub Releases auto-update pill in the title bar.',
      'Affiliate-tagged deals strip (Instant Gaming, Awin Humble/Fanatical/Superbox).',
    ],
  },
];

// Keep the exhaustive development ledger above for traceability, while the
// player-facing modal uses concise curated release entries.
export const CHANGELOG = [
  V1813_CHANGELOG,
  V1812_CHANGELOG,
  V1811_CHANGELOG,
  V1810_CHANGELOG,
  V189_CHANGELOG,
  V188_CHANGELOG,
  V187_CHANGELOG,
  V186_CHANGELOG,
  V185_CHANGELOG,
  V184_CHANGELOG,
  V183_CHANGELOG,
  V182_CHANGELOG,
  V181_CHANGELOG,
  V179_CHANGELOG,
  V178_CHANGELOG,
  V177_CHANGELOG,
  ...ARCHIVE_CHANGELOG.filter((entry) => ![V179_CHANGELOG.version, V178_CHANGELOG.version, V177_CHANGELOG.version].includes(entry.version)),
];

export function getChangesSince(lastSeen) {
  // Return entries strictly newer than lastSeen. If lastSeen is empty/falsy
  // we return only the newest entry so the modal stays bite-sized.
  if (!lastSeen) return CHANGELOG.slice(0, 1);
  const idx = CHANGELOG.findIndex((c) => c.version === String(lastSeen).replace(/^v/i, ''));
  if (idx === -1) return CHANGELOG.slice(0, 1);
  return CHANGELOG.slice(0, idx);
}
