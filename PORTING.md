# Visual Port Record

Modified 2026-12-06. Non-official Codex derivative of Obsidian Prism by RMvdesi.

Upstream snapshot: `f9294d6bb617ed45a1830b441ac5e1ca2795d6b7`.

## Source Mapping

| Upstream | Codex Port | Adaptation |
| --- | --- | --- |
| `style.css` palette blocks | `src/config.js` | Exact core background/sidebar/card/text/accent values for four presets |
| `style.css` Smoked Obsidian tokens | `src/prism-materials.css` | Sheen, specular edge, shadow and graphite keycaps; native Codex selectors |
| `vendor/prism-dock` material/layout vocabulary | `src/index.js`, `src/prism-materials.css` | Independent centered control panel; original three-tab local workflow retained |
| `motion-engine.js` spring solver | `src/motion.js` | Pure ESM solver, owned animation handles, no upstream globals |
| `ripple-core.js` hash/noise/fbm/horizon/glyph mathematics | `src/optics.js` | Dedicated WebGL2 canvas, 2D fallback, bounded buffer, visibility/reduced-motion lifecycle |
| `ripple-core.js` wave solver and `home-ripple-host.js` pointer interaction | `src/wave-field.js`, `src/optics.js` | Pointer-follow aura, movement skimmer wakes and background click disturbances; local settings for enablement and strength |
| `prism-rim-canvas.js` | `src/rim-light.js` | Original spectrum, clipped glass light and double pointer reflection; currently main composer only |
| `home-ripple-host.js` idle behavior | `src/optics.js` | Fade pointer after 750ms, clear at 1200ms, stop RAF once waves settle; optional continuous ambient mode |
| Agy `lib/native-ui.js` | `src/power-beam.js` | Rounded-perimeter shader, palettes and speed; detached WebGL2 with 2D fallback and reduced-motion static state |
| Agy `lib/native-sidebar-monitor.js` | `src/power-tools.css`, `src/surface-effects.js` | Simplified CSS sweep and pulse modes, verified native state adapter and scroll clipping |
| Independent implementation | `src/conversation-tools.js` | Loaded DOM messages only; literal search, temporary navigation highlight, Markdown export |
| Agy usage overview layout | `src/usage-dashboard.js`, `src/usage-dashboard.css` | Independent Agy-inspired aggregate view, bounded filters, trends, heatmap and model table; no copied telemetry backend |
| Prism welcome usage overview | `src/usage-home.js`, `src/usage-home.css`, `src/home-usage-host.js`, `src/usage-summary.js` | Independent inline new-chat view sharing sanitized aggregates with the detailed dashboard; native composer preserved |
| CodexBar schema 6 | `src/usage-data.js`, `src/usage-provider.js`, `src/node.js` | Fixed read-only cache adapter, inclusive input/cached input/output/reasoning semantics; sanitized aggregate RPC |
| None; 0.1 local implementation | `src/storage.js` | Preserved raster validation and IndexedDB wallpaper storage |
| Independent integration in 0.6.0 | `src/random-wallpaper.js`, `src/random-wallpaper-client.js`, `src/node.js`, `src/storage.js` | User-triggered Alcy static-image download, fixed-origin validation, cancellable RPC and atomic local-wallpaper backup |

## Real Host Contract

Selectors were checked read-only against locally installed Codex 26.1201.5006.0 renderer assets, not guessed from the preview.

- Sidebar: `.app-shell-left-panel .sidebar-item[aria-current=page]`
- Shell: `[data-app-shell-main-surface=default]`, `[data-app-shell-tab-controller]`
- Input: `[data-composer-surface-variant]`, `[data-composer-body]`, `[data-composer-leading-controls]`
- New-chat composer: `[data-codex-composer-root][data-composer-placement="home"]`; legacy utility/input home markers are compatibility fallbacks, not the current primary contract
- User bubble: `[data-user-message-bubble]`; never style the entire attachment-bearing author wrapper as a bubble
- Code: `pre` below native message/turn wrappers; retain existing syntax spans
- Palette aliases: native `--app-color-*`, `--color-text*`, `--color-surface*`, `--color-border*`; active CSS only

No private Codex module import, message mutation, model command interception, or security/permission UI replacement is used.

The Agy baseline is version 2.19.19 at commit
`7f4d57b961cbc7ee41c8802a4d47a0f10fdb6737`. Its MIT notice is retained in
`LICENSE-AGY`. The integration does not import account management, proxies,
SSH/WSL bridges, CDP, installers, external agents or a statistics collector.

Version 0.5.0 adds a declared Node backend to read the existing CodexBar
aggregate and price cache only. This is not an Antigravity backend port or a
new collector. Tweaks must explicitly trust the new package revision before
activation; source installation alone is not successful host activation.

Version 0.6.0 extends the declared Node backend with user-triggered random
wallpaper downloads. The new revision must be compiled and explicitly trusted
through the normal Tweaks UI even when an earlier revision was authorized.
The development source checkout and the installed package directory
`%LOCALAPPDATA%\Codex Tweaks\Tweaks\packages\codex-tweaks-prism-local`
remain independent; editing one does not synchronize the other. This document
does not establish that the new code is active in the live Codex renderer.

Version 0.7.0 inserts its own statistics section immediately before the native
home composer root, inside its existing layout wrapper. It does not insert
into the toolbar, move the composer, or modify host classes/styles. Hidden,
inactive and transcript-bearing surfaces are excluded. Once mounted, layout
and typing mutations do not reread the cache. Leaving home removes the view
and cancels its pending result; re-entry reads a fresh snapshot. On viewports
at most 640 CSS pixels wide, the existing package dock moves into the section
footer and returns to the package root on departure or disposal. No new Node
methods, network destinations or dependencies are introduced. Recompilation
and normal trust review of this source revision are still required.

Native `[data-sidebar-indicator]` values `working`, `approval` and `input`
drive working/waiting decorations. `error` is recognized but has no running
beam; all other or missing values are idle. A composer only follows the
currently visible `[aria-current="page"]` conversation row, never another
running conversation. Hidden or scroll-clipped rows cannot create overlays.
Partially clipped rows retain full geometry and are cropped to the visible
intersection. A partially clipped composer is left undecorated.

`data-message-author-role`, `data-message-id`, `data-response-body`,
`data-user-message-bubble`, and `data-local-conversation-final-assistant`
were verified read-only in the installed renderer assets. The optional loaded
message tools read only mounted, non-hidden user/assistant text when their
panel is opened, searched or refreshed; they exclude tools and attachments.
Only explicit export creates a local download. Search and export are not a
full-history or persistent chat database integration.

## Pointer Interaction in 0.3.0

The pointer-follow aura, moving wake and click ripple are drawn in the transparent
optical canvas over the wallpaper. They do not transform or sample the user's
wallpaper image. The wave solver retains the upstream propagation, damping,
skimmer and disturbance mathematics; pointer coordinates and foreground targets
are adapted to the Codex host rather than copying Antigravity event handlers.

The interaction has a separate `pointerEffects` switch and `pointerStrength`
value (0-100, default 75). Existing version-1 settings retain their values while
receiving these defaults. Pointer interaction obeys disabled/paused state and
reduced-motion preferences. Pointer positions are transient and never stored
or transmitted.

## Not Equivalent to a Complete Antigravity Port

This version ports the appearance layer. It does not provide the upstream model periodic table, a 512K usage vial, translator, companions, Antigravity command integrations, or video wallpaper. Existing Codex usage software is left untouched. These features cannot be represented as working merely by copying their visual controls.

The settings panel is an adapted implementation, not a pixel-identical copy of the upstream dock. Native Codex layout remains native. Exact palette values and transported visual algorithms are verifiable; complete visual equivalence has not been claimed. The comprehensive two-project feature matrix and remaining visual gaps are in [FEATURE-AUDIT.md](./FEATURE-AUDIT.md).

## Acceptance Evidence

Automated tests exercise the isolated native-selector fixture under `preview/`, not the live application. The workspace chat fixture is fictional. Since 0.5.0, the HTTP preview's statistics API reads real local sanitized CodexBar daily/model aggregates; automated metric assertions replace that API with clearly named test fixtures.

### New-Chat Overview 0.7.0 (2026-12-06)

The new overview loads automatically on the welcome page and retains the
detailed statistics dialog. It shows six supported aggregate metrics,
overview/model views, 7/30/all date filters and a 364-day heatmap. Missing
prices remain unknown; positive costs below one cent show `<$0.01`. Session,
message and quota metrics are not fabricated from token aggregates.

- 116 unit tests passed, including ten shared normalization, date-range and
  aggregation checks. Cached input is included once, and future data is excluded.
- Four component browser groups passed: truthful fixtures, filters, focus,
  currency boundaries, long model names, dark/light and narrow layouts,
  unavailable/error states, cancellation and idempotent disposal.
- Four host-adapter groups passed: current and legacy home markers, one read
  per entry, native input, hidden/inactive/transcript exclusion, reinjection
  and cleanup.
- Six full integration groups passed: lazy conversation behavior, home entry,
  detailed modal coexistence, route-departure cancellation, late results,
  stop/start and direct `?home=1`. A narrow-screen assertion confirms the dock
  is below the heatmap and returns to its original root on departure; download
  busy state and cancellation remain available after dock relocation.
- Existing browser (10), targeted regression (5), Powertools (7) and detailed
  usage (5) groups passed, for 27 additional regression groups.
- Direct-file/HTTP preview and all eight random-wallpaper groups passed;
  no new external requests or runtime errors were observed in those fixtures.

Desktop dark/light and 390-by-844 screenshots in
`tests/artifacts/home-0.7/` were visually inspected. These remain isolated
preview evidence, not proof that 0.7.0 is authorized or rendered in live Codex.
The current app's composer markup was inspected read-only; actual live
rendering awaits normal package compilation and user authorization.

### Random Wallpaper 0.6.0 (2026-12-06)

The toolbar shuffle button uses the saved category; the Background tab provides
category selection, download, cancellation and local restore. Supported category
keys are `pc`, `fj`, `moe`, `ys`, `miku` and `mp` (mixed orientations).
Neither activation nor category selection downloads an image. There is no
automatic timer, rotation or startup fetch.

The Node provider requests `https://t.alcy.cc/json?<category>` and accepts image
URLs only at `https://t.alcy.cc/pic/<category>/<file>`. No additional CDN is used.
Redirect destinations are validated at each hop. The service sees the request
and IP address, but receives no cookies, chat, account information or local
files. No remote executable code is loaded. Network work has a 25-second
deadline; streamed responses are bounded, and raster signatures and dimensions
are checked against a 20 MiB and 60-million-pixel image limit. The Renderer then
decodes and resizes accepted PNG/JPEG/WebP images with the existing pipeline.
This integration adds no npm dependencies. Node authorization still grants
full code execution as the current user, not a resource-limited permission.

An IndexedDB transaction preserves the preceding local wallpaper when saving a
random image. Further random replacements leave that local backup intact.
Restore reinstates it; failures or cancellation retain the current background.
Version 0.6.0 did not have random-image history, and removing the current image retains the
local restore copy. Existing appearance settings and the statistics adapter
are preserved. Direct-file preview cannot download random images; HTTP preview
uses a same-origin local endpoint. File-preview, HTTP-preview and live Codex
storage remain separate.

Version 0.6.0 validation completed on 2026-12-06:

- 106 unit tests passed, including fixed-origin download validation, bounded
  responses, raster dimensions, RPC cancellation and category migration.
- Eight random-wallpaper browser groups passed: no startup/category requests,
  repeated replacement, local backup, error retention, cancellation, disposal,
  reload persistence, mobile controls and direct-file limitations. Screenshots
  in `tests/artifacts/random-0.6/` were visually inspected.
- Focused storage tests passed for legacy records, atomic local backup,
  cancelled transactions, deletion and restoration.
- Preview API checks passed for method, origin, body and category restrictions;
  two incomplete HTTP bodies were closed at the 30-second deadline and both
  request slots were released.
- Existing browser, regression, storage-lifecycle, visual-port, pointer-effects,
  Powertools, preview-entry and usage suites all passed.
- A real `fj` request through the HTTP preview downloaded, decoded and stored
  an Alcy image at 1200 by 670 pixels (235176 bytes after browser processing).
  Pixel checks confirmed rendered content; no page errors were observed.

These are source, service and isolated-preview results. Live Codex activation
still requires normal recompilation and user authorization of this revision.
Earlier version results below are retained as historical records.

### Usage Dashboard 0.5.0 (2026-12-06)

The Node adapter accepts no renderer-supplied file paths, reads only the fixed
CodexBar aggregate and pricing JSON files, rejects symlinks, bounds reads and
returns no source rows or paths. Source schema semantics were checked against
Win-CodexBar commit `1c6af90936d77ca423e5f2f433c3c7d6e5a11b8d`, including
`cost_scanner/codex/cache_days.rs` and `core/cost_pricing/codex.rs`.
Input includes cached input; reasoning is a subset of output, not requests.
Cost uses standard-context local prices and is explicitly a reference estimate.

77 unit tests pass, including 9 parser/provider checks and 2 manifest/RPC checks. The dedicated usage
integration suite covers the real sanitized API, origin/host/method guards,
fixture totals, model/date filters, unknown prices, empty/incomplete/error
states, focus, disposal during reads, mobile sizing and in-memory file import.
Screenshots in `tests/artifacts/usage-0.5/` were inspected in dark/light desktop
and light mobile modes. The direct-file/HTTP Chrome preview suite also passes.
These are isolated browser results, not proof of authorization or rendering in
the live Codex application. Existing wallpaper/configuration are untouched.

### Direct-File Preview Repair (2026-12-06)

The preview previously used root-relative assets and an ES module entry, so
opening `preview/index.html` directly produced an unstyled page. Assets now use
relative paths and the preview build emits a deferred, self-contained IIFE.
The HTTP server redirects its root to `/preview/index.html`, retaining query
parameters. Optional sample-image loading is asynchronous, is skipped for
`file:` pages, and cannot stop activation if the sample is unavailable.

`tests/preview-entry.cjs` passed in both local Chrome and Microsoft Edge at
1440-by-1000 and 390-by-844 viewports over both file and HTTP URLs. Checks
covered stylesheet loading, nonblank optical canvas pixels, all three settings
tabs, theme changes, user-selected wallpaper and settings persistence after
reload, pause/resume, cleanup, HTTP redirects, and sample-image failure.
There were no unexpected requests, broken resources, or page runtime errors.
Desktop and narrow screenshots were visually inspected in
`tests/artifacts/preview-entry/`.

The existing 66 unit tests and all browser, regression, storage-lifecycle,
visual-port, Powertools, and pointer suites were rerun and passed. This repair
changes preview/build/test/documentation files only; the package Renderer,
installed package, saved user data, and existing 0.4.0 release archive are
unchanged. Browser-local file, HTTP, and real Codex storage remain separate.
Direct-file storage was verified in Chrome and Edge, not every browser.

Version 0.4.0 was validated on 2026-12-06: 66 unit tests, 10 browser
scenarios, 5 regression groups, 3 storage-lifecycle checks, 5 visual-port
groups, and 7 Powertools integration groups passed. The pointer suite passed
in WebGL2, forced Canvas2D and a narrow viewport, including idle freeze/wake,
750-1200ms pointer fade and the opt-in continuous ambient setting.

Powertools integration checks covered real canvas pixels, working/waiting
state transitions in the isolated fixture, conservative unknown-state
handling, scroll clipping, native input behavior, preference persistence,
static reduced-motion borders, blur suspension, literal message search,
actual Markdown downloads, temporary navigation highlighting and cleanup.
No unexpected network requests or JavaScript errors were observed in these
fixtures. Screenshots in `tests/artifacts/power-0.4/` were visually inspected
for desktop dark/light modes and narrow settings. Separate beam checks also
covered WebGL context-loss fallback, mobile DPR and fade-to-idle.

Message limits cover 500 messages, 100000 text characters per message,
2000000 text characters total, a shared 30000-node traversal budget,
4096-character links, 200000 Markdown characters per message and 4000000
characters per export including framing. Limits disclose truncation and
preserve complete code fences when falling back to plain text.

Screenshots are under `tests/artifacts/port-0.2/`: all four workspace themes, all four settings themes and the mobile settings view. `tests/artifacts/optics-dark.png` checks the optical field alone.

Version 0.3.0 was validated on 2026-12-06: 29 unit tests, 10 browser scenarios,
5 focused regression groups, 3 storage-lifecycle checks, and 5 visual-port
groups passed. The new `tests/pointer-effects.cjs` also passed in WebGL2 and
forced Canvas2D modes, plus a 390-by-844 viewport. Pixel checks confirmed
upper-screen pointer light and click-wave rendering independently of the aura.
Checks covered real movement-wave injection, native button/input behavior,
interaction toggles, reduced motion, blur/focus, document visibility,
WebGL context loss/restoration, and disposal. The Canvas2D test guards against
glyph alpha leaking into subsequent wave-cell fills. No runtime errors or
external requests were observed in this pointer fixture.
The full-package browser suite also verified persistence of the pointer
switch and strength control across a reload.

Pointer screenshots are under `tests/artifacts/pointer-0.3/` and were visually
inspected for desktop WebGL2, desktop Canvas2D, and the narrow viewport. These
are isolated optical fixtures, not screenshots or acceptance of live Codex.
The wave solver was additionally compared against the pinned upstream source:
a seeded 200-by-60 grid over 120 mixed-interaction frames matched each float.

Version 0.2.0 was validated on 2026-12-06: 21 unit tests, 9 browser scenarios, 5 visual-port groups,
5 regression groups, and 3 storage-lifecycle checks. Independent checks also
covered WebGL context loss/restoration, hidden-window pause/resume, native
reduced-motion precedence, keyboard focus, and idempotent cleanup. These are
source and isolated-preview results, not live Codex acceptance. This historical
0.2.0 result is retained separately from the current 0.3.0 verification above.

Real Codex acceptance still requires the user to compile and enable `ct-prism-local` in the package manager, with `ct-custom-background` disabled, then inspect the actual workbench. Do not rewrite active manifests or trust records to simulate this step.

## Distribution

### Today filtering and cache freshness — 0.7.1 (2026-12-06)

Renderer-only update: the home and detail views add a calendar-day Today range
using the cache timezone, while retaining model filtering and the previous
default ranges. Missing Today/model rows remain unavailable rather than being
presented as a measured zero; real zero rows are preserved. Shared status logic
shows incomplete scans, stale/previous-day timestamps, and missing Today data
together, with a visible home cache timestamp and scan-versus-reread guidance.
The package still reads fixed aggregates and does not start a scanner. No Node
methods, permissions, destinations, or dependencies were added. Tests use fixed
clock/timezone and synthetic aggregates; private diagnostic caches are excluded.

### Initial public documentation preparation — 2026-12-06

A separate source-only publishing checkout adds an English README/Wiki, synthetic
documentation screenshots, a pinned Playwright development dependency, public npm
registry URLs in the lockfile, source-validation CI, and an allowlisted release
archive script. Personal source paths are generalized in this record. The Node
permission explanation is translated to English without expanding implementation
access. Existing production behavior, package ID, version, legal notices, and
upstream attribution are retained. The development source's public caption-overlay
backing adaptation is included. Live connection recovery remains a separate check.

Preserve `LICENSE`, `LICENSE-AGY`, `NOTICE`, `THIRD_PARTY_NOTICES.md`, `LOCAL_NOTICES.md`, this record and complete corresponding source. Never include `.reference`, `.backups`, `.git`, private screenshots, or `node_modules` in the release archive. Keep the original author credit visible in settings.


### Random wallpaper history — 0.8.0 (2026-12-06)

The downstream adds an independent local history controller and IndexedDB image/thumbnail index (`wallpaper-history.js`, `wallpaper-history.css`, `wallpaper-history-data.js`, `storage.js`). It is not an Alcy server-side account/history API or an upstream Agy component. Hover/arrow/keyboard/touch opening shows saved records; clicking shuffle still requests one new Alcy static image. Choosing a history item restores cached bytes offline.

History is bounded to 30 distinct processed-image SHA-256 IDs and 64 MiB of history image/thumbnail bytes. Oldest metadata and blobs are evicted together. Current picture and original local-picture backup remain separate. Storage commits, cancellation, quota rollback, old-current-image preservation, and disposal are exercised in real browser IndexedDB tests; prior overwritten random pictures cannot be reconstructed. No new remote hosts, npm dependencies, or CodexBar access are added. See `docs/VALIDATION.md` for checks and `docs/wiki/Wallpapers.md` for provider attribution and use.
