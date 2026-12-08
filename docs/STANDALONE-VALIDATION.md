# Standalone 0.9.0-alpha.1 validation — 2026-12-08

This record covers the separate Windows x64 standalone build on `codex/standalone`, not a replacement of the published 0.8.1 release.

## Passed

- 125 existing Node unit tests and 10 new native-collector/price tests: inclusive cached input, duplicate cumulative snapshots, model/date changes, restart/incremental offsets, partial JSONL writes, counter resets, inherited fork history, independent sessions, byte-budget continuation, source replacement/deletion, optional prices, invalid counts, cancellation/shared refresh, junction rejection, private-text exclusion, and sanitized one-time price migration without automatic replacement of existing prices.
- Standalone renderer and Node backend bundled successfully; `Prism.exe` compiled with the installed Windows .NET Framework compiler.
- The bundled official Node 24.14.0 x64 binary matched the published SHA256 `63c259c81e5d472b5f11c8d506070130cb04a1ecf84b80377a34ed6ec9048088`. Its complete upstream license is included.
- Independent CDP browser integration passed against an isolated Chrome profile: injection, the real appearance settings dialog, sanitized usage RPC, native-source labels, homepage Today counts, update notification, reload reinjection, disposal and no reinjection after removal. No page errors were recorded.
- On the reference Windows Codex build 26.1201.5006.0, both verified Tweaks processes were stopped. Codex was left running. The standalone executable and its own bundled Node process connected successfully, with one Prism root and its own stylesheet. No Tweaks or CodexBar process was required.
- Actual installed renderer retained its saved settings and active wallpaper. Existing palette, usage and history buttons remained present. The live usage dashboard read the native collector and displayed Today totals and migrated reference prices.
- The existing random-history panel exposed 20 saved records. Restoring its current selection succeeded with **zero requests to Alcy** during the check. No new wallpaper or chat content was exported.
- Native collection examined the user's local native logs using a private incremental index. Real aggregates and the migrated price catalog remain outside the distributable; no raw logs, usage index, account configuration or API keys are bundled.

## Limits still disclosed

- The live test attached to the existing, verified Codex loopback listener on port 9335 after stopping Tweaks. Starting a fully closed Codex through the standalone Windows connector on its new port 9346 is implemented, but was **not tested in this active chat**, to avoid interrupting it. It must not be reported as already validated.
- Some old logs begin with cumulative totals greater than the first visible last-request event. Their missing earlier baseline cannot be reconstructed safely; the collector counts verifiable events and explicitly labels the affected history incomplete. Malformed or oversized relevant metadata/usage rows are also disclosed.
- Prices are optional local reference rates. The alpha can migrate an existing local numeric price catalog, but does not fetch pricing automatically or calculate account balances/provider bills.
- Only Windows x64 and the reference Codex build were exercised. New app builds may require selector/startup adaptations. This is an unsigned development preview, not a stable cross-platform release.

## Reproduce

```sh
npm ci --include=dev --ignore-scripts
npm test
npm run test:standalone
npm run build:preview
npm run build:standalone
npm run test:standalone-browser
```

The build requires the verified official Node 24.14.0 x64 executable and Windows .NET Framework C# compiler. Browser validation uses an isolated profile under ignored test artifacts; these artifacts are excluded from the portable source tree. Runtime dependency applications are limited to Codex itself; Node is bundled and Windows supplies .NET Framework.
