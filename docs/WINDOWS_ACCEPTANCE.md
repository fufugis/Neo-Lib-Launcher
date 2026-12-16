# NEO-LIB v1.8.13 Windows acceptance record

[Release notes](../NEWS_CHANGELOG.md) · [Previous records](archive/README.md)

## Build and publication

- [x] Source checks confirm native commands have one registration and request/response contracts.
- [x] The production renderer builds and isolated interaction checks pass.
- [x] The Windows workflow builds the installer and portable ZIP and inspects both.
- [x] The latest release has matching notes and four complete assets. The live checker offered v1.8.13 to v1.8.12 and returned no update for v1.8.13.

## Verified public downloads on 17 December 2026

[Windows run 49934033963](https://github.com/fufugis/Neo-Lib-Launcher/actions/runs/49934033963) built [v1.8.13](https://github.com/fufugis/Neo-Lib-Launcher/releases/tag/v1.8.13) from `3d4aa7c`. Build ID `C134A2E2AFB5`. The stable links returned the following files. Both matched the inspection report and published checksums.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| NEO-LIB-Setup.exe | 244444208 | `EB8C15D89731CFA4ABD55B60316544A872F14D5E1F44AEC358B16649ED7314C1` |
| NEO-LIB-windows-portable.zip | 277364311 | `FA9AFEFD7D368BFDF12595A9D724CC23A9DD25B8996D0D41ACA21807EE4B887C` |

The installer and portable ZIP contained identical application archives. The renderer extracted from the public installer opened the ten matching notes with v1.8.13 selected and saved the acknowledgement in a simulated v1.8.12 session. The installer itself was not run.

## Installed Windows checks

Record results separately from tests with sample games and temporary profiles.

- [ ] Upgrade a copy of a v1.8.12 profile. Confirm saved games and settings remain and the new notes open first.
- [ ] Control Center gear opens on the first click and search jumps to the right setting.
- [ ] Delayed hover text remains entirely inside every screen edge.
- [ ] Launch World of Warcraft from Battle.net. Verify detection, elapsed time and session end.
- [ ] Re-fetch game details without overwriting protected artwork or saved edits.
- [ ] Check Lounge cover framing, themes and filter navigation with a controller.
- [ ] Check mascot placement, launch sequences, reduced motion and rest mode.
- [ ] Confirm a known fully updated installed Steam game has no false update.
- [ ] With a genuine queued or active Steam download, verify its status and Open downloads.
