# Changelog

## 0.9.0-alpha.4 — Current standalone release

- Embed verified OpenAI Standard / short-context reference prices for six exact model IDs, dated 2026-12-08. Preserve existing local catalogs; keep unsupported IDs separately unpriced.
- Show loaded version, official price source/date, known cost subtotals and historical daily fees in the usage dialog.
- Publish the redesigned native window and multiresolution Prism icon developed in alpha.2, plus historical-cost fixes from alpha.3.
- Align main-branch metadata, English README/Wiki, screenshots, portable/source packages and release links with alpha.4. Keep older tags for rollback.
- Pass 138 unit tests and focused browser/native checks; verify the actual alpha.4 renderer on the reference Codex connection with numeric historical fees.

## 0.9.0-alpha.3 — Historical daily costs (local development)

- Retain known reference cost subtotals when other selected rows are unpriced; distinguish partial costs, wholly unknown prices and genuine zero estimates.
- Add newest-first daily token/cost rows, model/date filters and bounded pagination. Keep key columns visible in narrow windows.

## 0.9.0-alpha.2 — Native dashboard redesign (local development)

- Replace the old log-oriented window with a dark native dashboard, custom title bar, separate status/usage cards, shortcut tiles and collapsible activity.
- Add an original Prism icon for the EXE, tray and shortcuts; validate 100/125/150/200% logical layouts.
- Keep connection status independent from import notifications and suppress repeated identical activity.

## 0.9.0-alpha.1 — Independent Windows application

- Add Prism.exe with tray controls, its own verified loopback Codex loader, bundled Node runtime and cleanup lifecycle. No Tweaks, CodexBar, separate Node installation or npm is needed to run the portable build.
- Collect native local usage with incremental offsets, recent-file priority, repeated-cumulative/fork-history deduplication and bounded scans on start/refresh/every 30 seconds. Keep numeric/hashed indexes private and expose only day/model aggregates.
- Add optional one-time migration of valid numeric reference prices into Prism's own data directory. Missing prices and incomplete historical baselines remain explicit.
- Reuse existing renderer, local settings, wallpapers/history, task effects and message tools; verify retained state and offline history restoration on the reference installation.
- Pass 135 unit tests and isolated injection/reload/cleanup regression; verify both the existing migration connection and a newer Codex process on standalone port 9346. Retain the unsigned Windows x64 alpha boundary.
- Publish an independent portable ZIP, complete corresponding source, Node/upstream notices, checksum and English/Chinese guides. Keep the legacy 0.8.1 release and root Tweaks manifest as a separate fallback path.

## 0.8.1 — Runtime dependency installation

- Include package-local `.npmrc` with `omit=dev`, keeping Playwright and preview/test tooling out of Tweaks' live dependency tree. The source archive explicitly preserves this file.
- Require `npm ci --include=dev --ignore-scripts` for development checkouts and CI; pinned development versions and all 0.8.0 features remain available.
- Add a clean-runtime integration check for the separate pre-build and Node-start npm installs, pinned npx compiler, missing dev packages, and compiled RPC startup.
- Document Windows `EPERM` recovery, package-only dependency isolation, and the difference between build success and Node runtime success. No privilege escalation, trust-store edits, or new runtime permissions.

## 0.8.0 — Alcy wallpaper history

- Expand local random-wallpaper records when hovering over shuffle, using its adjacent arrow, or pressing Arrow Down; clicking shuffle still downloads one picture.
- Save validated random pictures and local thumbnails, with offline click-to-restore, save times, current-image markers, and keyboard/touch access.
- Retain up to 30 distinct pictures / 64 MiB of history; deduplicate identical processed image bytes and evict oldest metadata/blobs together. Preserve the original local-image backup separately.
- Keep storage changes atomic: failed/cancelled writes leave the current image and history intact. Preserve the old current random picture on first history use; previously overwritten pictures cannot be reconstructed.
- Identify [栗次元 / Alcy](https://t.alcy.cc/) in the README, dedicated wallpaper guide, settings, and history panel; correct `mp` to mobile portrait. No new remote hosts or dependencies.
- Add history unit/browser regressions, synthetic history documentation capture, and a Linux browser CI job. The package manifest's updated reason/version requires the normal current-revision trust review.

## 0.7.1 — Today filtering and cache status

- Add **Today / 今天** to the home overview and detailed usage dashboard, using the cache's local calendar day and retaining model filtering.
- Distinguish missing Today/model records (`--`) from explicit recorded zeros, and label the selected range clearly.
- Combine incomplete-scan, expired-cache, and missing-current-day notices; identify a previous-day scan before 24 hours and disclose unknown timestamps.
- Show the cache timestamp in the home status line and explain that refresh rereads the cache rather than starting a CodexBar scan.
- Document local token-history scan recovery separately from account quota/API refresh, including relay setups.
- Add timezone/DST/zero-data regressions and updated synthetic screenshots. No new backend methods, permissions, dependencies, or automatic scans.

Existing 7-day/home and 30-day/detail defaults remain unchanged. This update is provided through source/releases; it does not automatically replace an installed Tweaks package.

## 0.7.0 — initial public source publication

- Inline new-chat usage overview with date/model filters and a shared sanitized CodexBar aggregation path.
- Preserved four upstream-derived themes, materials, optics, pointer effects, task beams, local/random wallpaper, loaded-message tools, and detailed usage views.
- Public window-controls-overlay caption backing adaptation from the existing development source.
- English README and eight-page Wiki source, a UI-label glossary, connection/trust troubleshooting, and synthetic documentation screenshots.
- Reproducible preview setup with pinned Playwright, source-validation CI, and an allowlisted source release archive.
- English Node permission description. This manifest change requires the normal trust review when installed through Tweaks.

The current app labels remain primarily Simplified Chinese. Live-client connection and appearance acceptance are distinct from the isolated test results. Upstream source mappings and earlier 0.1–0.7 development history are retained in `PORTING.md` and the legal notices.
