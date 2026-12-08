# Development and Validation

## Standalone build

`standalone/` contains the independent Windows connector, CDP renderer bridge, native collector, tray application source and corresponding tests. Run `npm run test:standalone`, `npm run build:standalone`, and `npm run test:standalone-browser` after installing the locked development dependencies. The build targets Windows x64 and verifies the official Node 24.14.0 binary before bundling it. A .NET Framework C# compiler builds Prism.exe. Keep the upstream Node license and full source in distributions. Do not rebuild over a currently running portable executable; set `PRISM_STANDALONE_OUT` to a separate directory if needed.

The root package and lockfile now use **0.9.0-alpha.4**, matching the portable artifact. Optional Tweaks compatibility metadata and the old adapter remain for existing source consumers; the current installation route is standalone. See [Standalone](Standalone.md) and the [standalone validation](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/STANDALONE-VALIDATION.md). The legacy adapter and preview source below remain separate from native collection. Test artifacts and real local usage indexes must not enter source or release archives.

## Source layout

```text
package.json / package-lock.json  Current standalone version and locked dependencies
src/index.js                     Renderer activation, controls, and cleanup
src/node.js                      Package-local RPC registration
src/usage-*.js                    Cache parsing, summaries, dashboards
src/optics.js / wave-field.js     Optical rendering and waves
src/power-beam.js                 Adapted task-beam renderer
src/storage.js                   Local images and persistence
src/wallpaper-history*.js/.css    Bounded local records, thumbnails, hover/keyboard UI
preview/                         Isolated simulated Codex workspace
scripts/                         Preview build/server and release tooling
tests/                           Unit and browser regression suites
docs/wiki/                       Versioned English Wiki pages
docs/images/                     Labeled live, synthetic, and upstream screenshots
standalone/                      Independent loader, tray, native collector and tests
```

This repository is the current standalone source checkout. Build a separate portable folder, exit any old Prism instance, then open the new EXE. The archived 0.8.1 tag has the historical Tweaks instructions. Do not modify host build or trust databases.

## Install and build

Use Node.js 24 and npm:

The root `.npmrc` intentionally sets `omit=dev` for Tweaks installs. Include development dependencies explicitly in your **separate development checkout**; otherwise preview tooling and browser suites will not be installed. Do not run preview/tests from the live Tweaks package directory while the host reinstalls its dependencies.

```sh
npm ci --include=dev --ignore-scripts
npm test
npm run build:preview
npm run preview
```

Open `http://127.0.0.1:4387/`. The preview binds loopback only, checks Host/Origin, and exposes only its small static/API allowlist. It does not connect to the Codex account or model API. Its optional usage endpoint reads existing sanitized local aggregates; its random-image endpoint runs only when requested.

Set `PORT` before launch if 4387 is occupied. Browser suites that use an existing server accept `PRISM_PREVIEW_URL` (for example `http://127.0.0.1:4388`). Other integration suites start their own temporary loopback server. Do not terminate an unrelated process just to claim a port.

## Browser tests

Install a local Chrome or Edge browser and the pinned Playwright development dependency. Most existing suites default to the standard Windows Chrome path; set `CHROME_PATH` to your actual executable where needed. To repeat a suite in Edge, set that variable to the Edge executable before running it.

With the HTTP preview running in a separate terminal:

```sh
node tests/browser.cjs
node tests/regression.cjs
node tests/storage-lifecycle.cjs
node tests/visual-port.cjs
node tests/pointer-effects.cjs
node tests/powertools.cjs
```

Self-contained integration suites:

```sh
npm run test:preview
npm run test:usage
npm run test:random
npm run test:history
npm run test:runtime-install
node tests/random-storage.cjs
node tests/random-api.cjs
node tests/home-component.cjs
node tests/home-usage-host.cjs
node tests/home-integration.cjs
npm run test:usage-today
npm run test:usage-history-cost
```

The wallpaper browser suites accept `PRISM_SAMPLE_IMAGE` for a user-supplied local test raster. The original default references a Windows sample picture; no such image is redistributed. Test artifacts are generated under `tests/artifacts/` and are ignored by Git.

`test:runtime-install` creates a temporary runtime fixture, runs the host-style pre-build clean install, builds with the pinned external compiler, repeats the separate Node-start clean install, and starts the compiled RPC module. It verifies that Playwright, playwright-core, and the local esbuild development package stay out of that runtime tree. The CI unit/build job runs this check.

## Documentation screenshots

`npm run docs:screenshots` uses an isolated browser context, a synthetic snapshot, and the simulated preview. It blocks external requests and does not read a real CodexBar cache. It records eleven images: dark/light workspaces, all three settings tabs, the toolbar, generated wallpaper history, and overview/detail usage with Today views. Screenshots retain the actual UI labels; they are not mockups of a translated application.

The current native/dashboard images are produced by the native preview mode and historical-cost regression respectively; see the image provenance record. Always inspect rendered screenshots before publishing. Captures generated by this script must be captioned as simulated previews with synthetic data, not evidence of live-client acceptance. The separately supplied `windows-live-usage.png` and `windows-live-wallpaper-history.png` are owner-provided live Windows captures; the script does not generate or overwrite them. Keep their source captions, incomplete-cache context, and wallpaper-rights notice when reusing them. See [image provenance](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/images/README.md).

## Release archive

Use **npm run build:standalone** for the runnable Windows folder. Set **PRISM_STANDALONE_OUT** to a staging directory so you do not overwrite a running EXE. The alpha.4 release ZIP must include app/runtime, source, full notices and the checksum.


`npm run package:release` packages allowlisted source, legal files, documentation, tests, and built preview assets. It excludes Git metadata, `node_modules`, test artifacts, backups, reference checkouts, existing ZIPs, and environment files. The archive must retain complete corresponding source and modification notices for GPL compliance.

## Validation boundary

`PORTING.md` records historical source mapping and isolated test results. The repository's `docs/VALIDATION.md` records this publication's checks. CI runs unit tests and builds the preview; browser regression and actual Codex checks are separate.

Live acceptance should verify connection, current Node trust, visible controls, local-image persistence, all palettes, reduced motion, narrow windows, statistics cache states, and cleanup after disable. Alpha.4 has been verified on the documented live reference connection with historical costs visible; other host builds still need separate acceptance.

## Contributions

Use existing API v3 lifecycle and RPC boundaries, bundle dependencies locally, scope styles, preserve original attribution, and disclose material permission changes. Keep missing data honest. Include focused validation for behavior changes and update Wiki pages when user-visible workflows change.
