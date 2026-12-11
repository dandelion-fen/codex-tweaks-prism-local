# Prism — Development and Validation

## Source layout

| Path | Purpose |
| --- | --- |
| **standalone/Prism.cs**, **Brand.cs** | Native control window, tray and original Prism icon |
| **standalone/connect-windows.ps1** | Verified local Codex connection |
| **standalone/host.js**, **injector.js**, **cdp.js** | Application lifecycle and renderer bridge |
| **standalone/native-usage.js** | Incremental local token collector |
| **standalone/official-prices.js** | Verified official Standard reference snapshot |
| **src/** | Themes, wallpapers/history, effects, conversation tools and usage UI |
| **preview/** | Isolated simulated workspace |
| **scripts/** | Builds, preview server, packaging and verification |
| **tests/** | Unit/browser regressions |
| **docs/wiki/** | Versioned English guides |
| **docs/images/** | Labeled Prism screenshots and provenance |

## Build

Use Windows x64, official **Node 24.14.0**, locked npm dependencies and the Windows .NET Framework compiler:

```sh
npm ci --include=dev --ignore-scripts
npm test
npm run test:standalone
npm run build:preview
npm run test:native-caption
npm run test:usage-history-cost
npm run build:standalone
npm run test:standalone-browser
```

The build verifies the bundled Node binary's SHA256 and includes its complete license. Browser tests use an isolated Chrome profile. The source checkout's **.npmrc** requires **--include=dev** for development dependencies.

Set **PRISM_STANDALONE_OUT** to a staging directory instead of rebuilding over a running EXE. The browser test reads the same output override.

## Preview and tests

**npm run preview** serves the simulated workspace on loopback. It is separate from the actual Codex installation. Synthetic fixtures do not establish compatibility with every host version.

Focused regressions include **test:usage-today**, **test:usage-history-cost**, **test:history**, **test:usage** and **test:standalone-browser**. Native **--render-preview** generates synthetic 100/125/150/200% layout images without connecting to Codex.

The developer-only **scripts/verify-live-prism.mjs** checks Prism's own widget metadata on a configured local connection. It does not collect chat bodies for publication.

## Documentation and packaging

Inspect generated screenshots before publication and label synthetic data. Keep private usage indexes, logs, accounts, API keys, test profiles and local backups outside source and archives.

**npm run build:standalone** creates the runnable folder. **npm run package:release** creates a corresponding-source ZIP. Distributions must keep app/runtime components together, include complete corresponding source and retain all required licenses/notices.

## Validation boundary

See [validation](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/STANDALONE-VALIDATION.md). Historical costs were verified in the reference Windows Codex installation. Other Codex builds and platforms require separate acceptance. Preserve missing-data states instead of inventing usage, prices or quota.

Contributions should scope styles, maintain cleanup, preserve source attribution and update affected guides.
