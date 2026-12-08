# Prism for Codex

**Themes, glass surfaces, wallpapers, task effects, conversation tools, and local usage dashboards for the Codex desktop app.**

**[Download the Windows standalone preview](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.9.0-alpha.1) · [Standalone installation guide](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Standalone) · [中文快速开始](standalone/快速开始.md) · [Wiki](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki)**

## One application: Prism Standalone

**0.9.0-alpha.1 is a Windows x64 standalone preview.** It includes its own Codex loader, tray application, bundled Node runtime, and native local token collector. **You do not need to install or run Codex Tweaks or CodexBar, install Node.js, or run npm.** Codex itself must already be installed and signed in.

| Build | How it runs | Usage data |
| --- | --- | --- |
| **0.9.0-alpha.1 standalone** | Extract the portable ZIP and open **Prism.exe** | Prism scans native local Codex usage events |
| [0.8.1 legacy Tweaks package](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.8.1) | Install the package in Codex Tweaks; keep Tweaks connected | Reads an existing compatible Windows CodexBar schema-6 cache |

These are separate installation paths. Keep only one loader active at a time. The old release remains available for rollback; the root `package.json` retains its 0.8.1 Tweaks manifest for that compatibility path. The standalone app and portable artifact are versioned separately as **0.9.0-alpha.1**.

![Standalone native usage overview in an isolated preview](docs/images/standalone-native-usage.png)

*The standalone renderer captured in an isolated test page with synthetic usage, including a Today filter. No private chat, real usage index, or API credentials are included. The layout and controls are implemented UI; this image is not a live-account screenshot.*

## Install the standalone preview

1. Download **[Prism-Standalone-0.9.0-alpha.1-win-x64.zip](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/download/v0.9.0-alpha.1/Prism-Standalone-0.9.0-alpha.1-win-x64.zip)** from Releases. Its checksum file is published alongside it.
2. Extract **the entire ZIP** into a permanent folder. Keep `Prism.exe`, `app/`, and `runtime/` together. **Do not import this portable ZIP into Tweaks.**
3. If you have the old setup, exit **Codex Tweaks** from its tray menu. CodexBar can be closed. Keep their installation/settings if you want a rollback.
4. Open **Prism.exe**. If Codex is closed, Prism attempts to launch it with its own local connection. If Codex is already running without a usable connection, save your work, exit Codex completely, and click **启动 / 连接 Codex**. Prism does not force-close an active chat.
5. Find the palette, chart, shuffle/history, and pause controls in Codex. The standalone window can close to the tray; use **退出 Prism** to stop its background process.

**Expected result:** Prism reports connected and its controls respond in Codex. Daily use is simply opening **Prism.exe**. There is no daily install, compile, or separate CodexBar scan.

The reference setup is **Windows x64, Codex 26.1201.5006.0**. Both the initial migration through the old local port and a later newer Codex process connected on Prism's **9346** port were verified on this machine. This alpha is unsigned and has not been validated on every Codex version, Windows ARM64, macOS, or Linux. See [validation and limits](docs/STANDALONE-VALIDATION.md).

## What it adds

- **Four themes:** Obsidian Dark, Warm Charcoal, Daylight Crystal, and Warm Alabaster, plus automatic light/dark mode.
- **Glass and optical effects:** adjustable opacity/blur, faceted materials, glyph fields, pointer wakes, click ripples, and a spectral composer edge.
- **Task effects:** composer beams and sidebar sweep/pulse based on visible native activity indicators.
- **Wallpapers:** local PNG/JPEG/WebP and user-requested random static images from **[栗次元 / Alcy](https://t.alcy.cc/)**.
- **Wallpaper history:** click shuffle for a new picture; hover or use the adjacent arrow for saved thumbnails; click one to restore offline. Up to **30 distinct pictures / 64 MiB**, with the original local image backed up separately.
- **Native usage:** Today/date/model filters, token totals, cached-input share, daily trends, a heatmap, and optional local reference prices.
- **Conversation tools:** literal search, jump, and Markdown export of messages already loaded in the page.
- **Configuration:** automatic local settings persistence, import/export, defaults, pause, and tray controls.

The UI is mainly Simplified Chinese. [Using Prism](docs/wiki/Usage.md) maps current labels to English.

![Saved wallpaper history in the earlier live Windows renderer](docs/images/windows-live-wallpaper-history.png)

*Owner-supplied live capture from the earlier 0.8.1 setup; the wallpaper/history UI is retained by the standalone renderer. Its adjacent statistics show a partial seven-day CodexBar cache and reference estimates, rather than the new native collector. Wallpaper and thumbnail artwork retain their original rights.*

## Usage statistics without CodexBar

Prism scans token-count events and model metadata under `CODEX_HOME/sessions` and `CODEX_HOME/archived_sessions`, falling back to `~/.codex`. It refreshes on startup, explicit refresh, and every **30 seconds** while Prism is running. Newer modified logs are prioritized; large histories are scanned in bounded passes.

- Only usage that Codex has written to its local logs can appear. A running response may not yet have a recorded usage event.
- Incremental offsets and numeric cumulative counters avoid rereading unchanged logs and repeated snapshots. Forked copied history is deduplicated.
- Missing baselines, malformed relevant rows, unfinished writes, or inaccessible files are disclosed. Unknown Today/model records stay `--` rather than becoming an invented zero.
- The private index lives in `%LOCALAPPDATA%/Prism for Codex/Standalone/usage-v1.json`. It stores numeric usage, model names, offsets, and hashed identifiers. Chat text, prompts, tool arguments, account credentials and raw paths are not retained in it.
- A source log's deletion removes its contribution on a later scan. The index is not an immutable usage archive.
- Only sanitized day/model totals reach the renderer.

Reference prices are optional. Prism can migrate an existing local numeric price catalog once into its own `pricing.json`; this does not launch or subsequently require CodexBar. New users can enter rates through the file opened by **价格与数据目录**. Unknown rates display `--`. There is no automatic pricing download in this alpha. Costs are estimates, not API relay invoices, balances, or account quota. See [native statistics and prices](docs/wiki/Standalone.md#native-usage-and-reference-prices).

## Daily use, migration, and recovery

- **Open Prism.exe first.** Leave Prism in the tray while using its enhancements.
- **Existing settings and wallpapers:** the renderer reuses the same Codex origin and storage keys. Existing state was retained in the live test; preview/browser profiles have separate storage.
- **Stop:** use **停止视觉增强** to remove the injected UI while the collector remains available, or **退出 Prism** to stop the standalone background process.
- **Resume:** use **启动 / 连接 Codex**.
- **Update:** exit Prism, extract the new portable folder, and open the new executable. This alpha has no self-updater.
- **Rollback:** exit standalone Prism, then reopen the legacy Tweaks setup. Do not run both loaders at once.
- **No connection:** check for a Codex process left in the tray, stop Tweaks, and retry. The loader validates the listener's process ownership and accepts only loopback connections.

The portable folder includes English `START-HERE.md`, `快速开始.md`, and corresponding source in `source/`. The standalone guide explains every control and the first-launch states.

## Documentation

- **[Standalone installation and daily use](docs/wiki/Standalone.md)**
- [Controls and label glossary](docs/wiki/Usage.md)
- [Wallpapers, Alcy, and history](docs/wiki/Wallpapers.md)
- [Usage statistics: native and legacy](docs/wiki/Usage-Statistics.md)
- [Features and limits](docs/wiki/Features.md)
- [Privacy, permissions, and source access](docs/wiki/Privacy-and-Permissions.md)
- [Troubleshooting](docs/wiki/Troubleshooting.md)
- [Legacy 0.8.1 Tweaks installation](docs/wiki/Installation.md)
- [Standalone validation](docs/STANDALONE-VALIDATION.md) and [earlier validation](docs/VALIDATION.md)

Images identify their sources: isolated synthetic previews, owner-supplied older live captures, and separately credited public Tweaks manager examples. See [image provenance](docs/images/README.md).

## Build from source

On Windows x64 with official **Node 24.14.0**, npm, and the Windows .NET Framework C# compiler:

```sh
npm ci --include=dev --ignore-scripts
npm test
npm run test:standalone
npm run build:preview
npm run build:standalone
npm run test:standalone-browser
```

The build verifies the exact bundled Node binary against the published upstream SHA256 and includes its complete license. Browser tests require Chrome and run in a separate test profile. The root `.npmrc` keeps dev dependencies out of the legacy Tweaks runtime; source builds explicitly include them. Build output goes to `dist/Prism-Standalone-0.9.0-alpha.1-win-x64/`.

Do not rebuild over a running portable executable. Set `PRISM_STANDALONE_OUT` to a separate output directory, or stop that copy first. Local usage indexes, logs, accounts, API keys, and test profiles are excluded from the portable artifact.

## Permissions and credits

The standalone application executes local code as your Windows user and connects to the local Codex page through DevTools. Its bridge exposes numeric usage and fixed wallpaper operations, not arbitrary file reads or commands. It does not patch Codex installation files or change account login/API settings. Raw local log bytes are read for token metadata; message bodies are discarded, not stored or uploaded. See [Privacy and Permissions](docs/wiki/Privacy-and-Permissions.md).

New random wallpaper requests contact `https://t.alcy.cc/`; the service sees the request and IP address. Restoring saved history is offline. The project makes no model-response speedup or general safety guarantee.

This is an independent, unofficial port based on **[Obsidian Prism by RMvdesi](https://github.com/RMvdesi/obsidian-prism)**, with selected **[Agy Powertools](https://github.com/WhiteBr1ck/agy-powertools)** effects. Lucide supplies icons. Codex Tweaks remains the host for the legacy release; the standalone loader and collector do not bundle or run Tweaks or CodexBar.

The combined Prism source is **[GPL-3.0-only](LICENSE)**. Preserve [NOTICE](NOTICE), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [LOCAL_NOTICES.md](LOCAL_NOTICES.md), and upstream attribution. Node and wallpaper artwork retain their own licenses. This project is not affiliated with OpenAI or an official release of its upstream projects.
