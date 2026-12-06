# Validation Record

## 0.8.1 — Runtime dependency install (2026-12-06)

- The package-local `.npmrc` sets `omit=dev`; development and CI commands explicitly include dev dependencies.
- A clean temporary runtime install passed the Tweaks-style build/install/start sequence: `npm ci --ignore-scripts`, pinned npx renderer and external-packages Node builds, a second `npm ci` with lifecycle scripts enabled, then compiled Node RPC activation. Lucide was present; Playwright, playwright-core, and the local esbuild dev package were absent.
- On the reference Windows install, the old dependency tree was moved into a private backup outside the package directory. Two subsequent runtime-only `npm ci` operations succeeded without elevation. The isolated compiled Node module registered all three expected RPC methods.
- The installed source was updated to 0.8.1 and built through Tweaks' own `initialize` / `buildPackage` / `getState` RPC workflow. It returned `buildDisposition: current` and `node.status: pendingAuthorization`. No authorization, install-marker, or active-build record was manually modified.
- The cause of the specific transient Windows file lock is not established by `EPERM` alone. This patch removes unnecessary dev-dependency reinstall work; it is not a guarantee against all filesystem locks. Live injection/backend startup after current-revision authorization still requires user confirmation.

## 0.8.0 — Alcy wallpaper history (2026-12-06)

| Check | Result |
| --- | --- |
| Node unit tests | 125 passed; new hash deduplication, item/byte eviction, and malformed-index tests |
| Preview build | Passed |
| `test:history` | Passed: no request on empty/history open, direct-click download, hover transfer, offline restore, separate local backup, keyboard focus/Escape/outside close, reload persistence/current marker, duplicate suppression, quota rollback, abort preservation, real IndexedDB 30-record/blob eviction, narrow/light/new-chat/settings placement, disposal, old-current-image migration, and touch access |
| Existing random wallpaper browser suite | All eight groups passed, including failures, cancellation, disposal, persistence, mobile restore, and direct-file fallback |
| Existing random storage suite | Passed: local fallback/backup, remove, mid-transaction cancellation, reload; updated to use a secure loopback test origin and decodable PNG fixtures |
| Existing home integration suite | Passed: new-chat docking, native input, detailed view, narrow busy/cancel controls, routing and cleanup |
| Live Alcy service | One explicit scenery request passed metadata/static-image validation: WebP, 989326 bytes; no image bytes or remote artwork included in repository/docs |
| Documentation captures | Eleven synthetic screenshots generated with zero external requests, real usage-cache reads, or page errors; new history panel inspected |

The history is implemented in the renderer's existing IndexedDB, without new remote hosts, dependencies, or background scans. This revision changes the manifest's version/description and needs the normal Tweaks current-revision authorization review when installed. Publishing the release does not update an installed copy or establish live Codex injection. The original local-image backup is retained separately; records overwritten before history existed cannot be reconstructed.

## Illustrated onboarding documentation — 2026-12-06

- Reworked README and Windows installation into a ZIP-first path with download choices, six expected-result checkpoints, bilingual labels, and a Git alternative pinned to the prerelease tag.
- Added Daily Use and FAQ pages; expanded appearance/wallpaper/message-tool recipes, optional CodexBar setup, and symptom-first troubleshooting.
- Preview build and screenshot generation passed: ten synthetic Prism captures, including a generated local wallpaper, with no real cache requests, external requests, or page errors. The three new captures were visually inspected; the seven existing published captures are retained.
- Two unmodified public Tweaks screenshots are pinned to its v3.5.12 source commit; byte hashes and the full retained MIT notice were checked.
- Local documentation validation passed: 18 Markdown files, 102 relative links/anchors, 20 image references, and no credential/private-path pattern findings. The documented CodexBar CLI options were checked against the installed 0.70.0 help.

This is a documentation and capture-tool update. Runtime behavior and package permissions remain those of 0.7.1. The existing release tag and ZIP are preserved; the latest illustrated guides are published on the main branch and Wiki. These checks do not claim a fresh installation or live injection test on another computer.

## 0.7.1 — Today and cache status (2026-12-06)

| Check | Result |
| --- | --- |
| Node unit tests | 122 passed, including Shanghai/US UTC boundaries, DST, previous-day/expired/unknown timestamps, combined warnings, missing-day and real-zero cases |
| Preview build | Passed |
| `test:usage-today` | Passed: both Today controls, model/date totals, no filter-triggered reads, local-calendar day, stale/incomplete notices, unavailable-versus-zero, narrow home layout, cleanup and no external requests |
| Existing detailed-usage suite | Passed: fixed read-only API protections, filters, cost limits, desktop/mobile, empty/error/partial states and direct-file import |
| Existing home component and integration suites | Passed: filtering, focus, model/date ranges, host placement, native input, narrow dock and lifecycle cleanup |
| Documentation generation | Seven synthetic captures; no real cache reads or external requests; Today and missing-data states visually inspected |

The current update changes renderer filtering/status only. It does not start a CodexBar scan, change Node permissions, or include any user's cache/session data. A provided live-client screenshot establishes that the previous dashboard rendered; the new Today controls still require the user to install 0.7.1 through Tweaks for live validation.

Remote CI for each commit is available from the repository's Actions page. The 0.7.0 runs below passed previously; 0.7.1 must be assessed against its own pushed commit.

## 0.7.0 — Initial publication

Checked on 2026-12-06 in a separate publishing checkout using Node.js 24.14.0, npm, local Chrome, and Playwright 1.62.1.

| Check | Result |
| --- | --- |
| Clean dependency install with scripts disabled | Passed |
| Existing Node unit tests | 116 passed, 0 failed |
| Preview build | Passed |
| New-chat integration suite | Passed: lazy conversation reads; home placement; filters; native input; details coexistence; narrow controls; lifecycle and route cancellation |
| File/HTTP preview entry suite | Passed at 1440×1000 and 390×844: styles, nonblank optics, tabs, local-picture persistence, themes, pause/resume, cleanup, sample failure |
| Documentation screenshot generator | 5 captures; synthetic data; external requests blocked; no page runtime errors |

All five documentation screenshots were visually inspected. The release ZIP passed CRC integrity checking, contains the required source and legal notices, and excludes test artifacts, dependency directories, old archives, personal usage data, and private source-reference/backups. A repository-only sensitive-pattern scan and local Markdown-link check passed. These focused checks are not a general security certification.

These are source and isolated-browser checks. At publication preparation time, the latest live Codex toolbar/connection recovery still requires an actual observation after connecting through Tweaks. A package-manager activation badge is not treated as proof of a rendered toolbar.

GitHub Actions execution can only be confirmed after the repository is pushed. A workflow file being present is not a passing remote CI run.
