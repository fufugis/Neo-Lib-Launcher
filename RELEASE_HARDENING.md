# Release hardening checklist

## Current release

Review the [release notes](NEWS_CHANGELOG.md) and [Windows checks](docs/WINDOWS_ACCEPTANCE.md).
Earlier [records](docs/archive/README.md) remain available for comparison.

## Automated source gate

The Windows workflow accepts exact `vX.Y.Z` tags matching the application version.
The notes at that tag must match the newest in-app entry. Each release uses the
same installer name, `NEO-LIB-Setup.exe`, for the website and update prompt.

GitHub Actions builds the renderer, checks the production interface, packages the
installer and portable ZIP, then runs `npm run inspect:release`. The inspector
checks build identity, required assets, configuration and credentials. It records
relative paths and SHA-256 digests. Verify the two downloads, the inspection report
and the checksum file before making the draft public.

- Run `npm run prebuild:renderer` from `desktop-app`.
- Confirm the release-hardening check reports aligned versions, valid package
  entry points/assets, resolvable local modules, one top-level declaration per
  runtime file, no retired helpers and a present ownership map.
- Confirm Settings → About shows the expected short build ID, architecture label,
  revision and build time. Electron Builder must report the same renderer ID; its
  `beforePack` hook must refuse a missing or stale `dist-renderer`.
- Run `git diff --check` and review every changed file.
- Create a source archive and record its SHA-256 checksum.

## Required Windows acceptance

- Run `npm run build:release` in an unrestricted Windows session. It builds one
  renderer generation, creates the installer and zipped portable folder through
  the same path used by GitHub, then runs candidate inspection. Its guarded
  driver removes the temporary renderer `.env` even if compilation fails.
- Start once with a clean disposable AppData directory, finish onboarding, add a
  harmless fixture, restart and confirm it persists.
- Upgrade a copied older profile and confirm its exact pre-migration `.bak`,
  library, settings, playtime, private categories and custom fields.
- Exercise launcher import cancellation, metadata refresh cancellation, News,
  Home storage and update scans; no operation may remain an endless spinner.
- Verify launch authorization, duplicate-instance protection, game exit detection
  and automatic low-use recovery with a harmless executable fixture.
- Inspect ordinary/private Home, Library, Wall and Preview states at normal and
  reduced widths, keyboard focus, reduced motion and every theme family.

## Performance record

Use the same release build, Windows account and representative library for each
comparison. Record machine/Windows version and library size alongside:

- cold start: click to usable Library/Home;
- idle: NEO-LIB CPU and working-set RAM after five untouched minutes;
- Library: time to show and scroll a representative large category;
- low-use mode: CPU and working-set RAM before a game, while resting and two
  minutes after the game exits.

No target is invented before a trustworthy baseline exists. Record raw results
and compare with the previous known-good build on the same machine.

## Rollback

1. Stop the candidate before changing user data further.
2. Keep the failed AppData folder as evidence; do not overwrite it with a clean run.
3. Restore the previous source/build archive identified by its recorded checksum.
4. For a migration failure, restore the exact document `.bak` created before
   migration, then reopen only with the previous known-good build.
5. Record which acceptance step failed and do not label the candidate release-ready.
