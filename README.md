# Prism for Codex

**A standalone Windows companion for Codex Desktop: themes, glass effects, Alcy wallpaper history, conversation tools and local usage statistics.**

**Current version: 0.9.0-alpha.4 · Windows x64 preview**

**[Download alpha.4](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.9.0-alpha.4) · [Installation guide](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Standalone) · [中文快速开始](standalone/快速开始.md) · [Wiki](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki)**

Prism includes its own loader, tray application, Node runtime and native local token collector. **Install Codex, then download and open Prism. No Codex Tweaks, CodexBar, separate Node installation, npm, or Git is required to use the portable build.** Codex keeps its existing sign-in/API configuration.

![Prism alpha.4 control window](docs/images/standalone-control-center.png)

*The real native window rendered with synthetic example counts. The blue-purple Prism icon is shared by the EXE, tray and shortcuts. No private usage or conversation is shown.*

## Install in five steps

1. Download **[Prism-Standalone-0.9.0-alpha.4-win-x64.zip](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/download/v0.9.0-alpha.4/Prism-Standalone-0.9.0-alpha.4-win-x64.zip)**. The release includes a SHA256 checksum.
2. Extract **the entire ZIP** into a permanent folder. Keep **Prism.exe**, **app/** and **runtime/** together. Run the extracted EXE; do not import this portable ZIP into Tweaks.
3. Exit any older Prism using **退出 Prism**. The window X only hides it in the tray. If migrating from Tweaks, exit Tweaks from its tray too. Keep existing settings and pictures.
4. Open **Prism.exe**. If Codex is closed, Prism attempts to launch and connect. If Codex already has a verified local connection, it can reuse it. If Codex is running without a usable connection, save work and fully exit Codex before clicking **连接 Codex**. Prism does not force-close an active chat.
5. Confirm **0.9.0-alpha.4** in the control window, **已连接 Codex**, and working palette/chart/shuffle controls inside Codex.

**Upgrading:** replace desktop, Start-menu and pinned shortcuts with links to the new EXE. An old shortcut can keep launching alpha.1/alpha.2 even after you downloaded the new ZIP. Check the version in the control window and usage dialog. No daily compilation or installation is required.

## What changed in alpha.4

- **Redesigned native dashboard:** dark title bar, separate connection/Today/collection cards, shortcuts, collapsible activity, drag/resize/maximize, and a new multiresolution Prism icon.
- **Historical costs stay visible:** known subtotals survive unpriced models. The detailed panel lists daily token totals and reference costs, with date/model filters and 30 recorded dates per page.
- **Official reference prices included:** six exact model IDs use a verified OpenAI Standard / short-context snapshot dated **2026-12-08**, without importing another application's catalog.
- **Version/source visibility:** the usage dialog shows the loaded build and price verification date. Import notifications no longer overwrite connection status.
- **Independent operation:** its loader, bundled runtime and native usage collector run without Tweaks or CodexBar.

![Daily history and partial reference costs](docs/images/standalone-history-costs.png)

*Synthetic browser regression capture of the implemented alpha.4 statistics UI. It demonstrates known, partial, unknown and zero costs; these are not real-account amounts.*

## Features

| Feature | How to use it |
| --- | --- |
| Four themes and automatic mode | Palette → **外观**; adjust materials, opacity, blur and accents |
| Glass, optics and task lighting | Appearance/More settings; pointer wakes, click ripples, composer rim and visible activity effects |
| Local wallpapers | **背景 → 选择图片**; PNG/JPEG/WebP, fit, position, dimming and blur |
| [栗次元 / Alcy](https://t.alcy.cc/) random wallpaper | Click shuffle for a new static image |
| Offline wallpaper history | Hover over shuffle or click its arrow; choose a saved thumbnail to restore |
| Native local usage | Chart → **Prism 用量统计**; Today/7/30/90/all dates and model filters |
| Historical reference fees | **每日用量与参考费用**; newer dates first, **较早记录** for earlier pages |
| Conversation tools | **更多**; search, jump and Markdown export of messages already loaded in the page |
| Configuration and tray | Settings save locally; import/export, defaults, pause and exit |

Wallpaper history retains up to **30 distinct pictures / 64 MiB**, with the original local image backed up separately. Requesting a new Alcy wallpaper contacts its service; browsing/restoring saved history is offline. See [Wallpapers](docs/wiki/Wallpapers.md). The current UI is mainly Simplified Chinese; the English [control glossary](docs/wiki/Usage.md) maps the labels.

## Usage and official reference costs

Prism scans token-count events and model metadata in **CODEX_HOME/sessions** and **archived_sessions**, defaulting to **~/.codex**. It scans on startup, refresh and every **30 seconds**. Large histories resume in bounded passes; repeated cumulative snapshots and forked copied history are deduplicated.

The embedded **2026-12-08** price snapshot covers these exact IDs:

**gpt-6.2-astra, gpt-6.2-sol, gpt-6-astra, gpt-6.1-sol, gpt-5.6-sol and gpt-5.5.**

These use verified **[OpenAI Standard / short-context prices](https://developers.openai.com/api/docs/pricing)** before any old imported local rates. The [price record](docs/OFFICIAL-REFERENCE-PRICES.md) includes units and source links. Other models can use optional local rates in **pricing.json**, opened through **数据目录**.

- A mixed selection shows **已知参考费用**; unpriced usage is explicitly excluded.
- Fully unknown prices show **--**; a known zero cost shows **$0.00**.
- **codex-auto-review** has no verified public standalone price in this snapshot. It remains listed as unpriced and does not hide other known costs.
- Historical token totals are estimated with the current reference snapshot. They do not reconstruct historical tariffs, actual speed tiers, long-context premiums, cache writes, tools or relay invoices.
- The snapshot is bundled and does not automatically fetch new prices. Prism needs no API key or CodexBar process for these calculations.
- Counts appear after Codex persists usage events. Missing baselines, malformed rows, unfinished writes and inaccessible files remain disclosed; refreshing cannot reconstruct missing history.

The private numeric index is **%LOCALAPPDATA%/Prism for Codex/Standalone/usage-v1.json**. It stores numeric usage, model names, offsets and hashed identifiers. Chat bodies, prompts, tool arguments, keys and raw paths are not retained in it or sent to the statistics UI. Source-log deletion removes its contribution on a later scan; this is not an immutable usage archive.

## Daily controls

| Label | Action |
| --- | --- |
| **连接 Codex / 重新连接** | Start or reconnect the independent loader |
| **暂停增强 / 恢复增强** | Remove/restore the Codex enhancement while keeping the collector |
| **刷新** | Scan local token events now |
| **数据目录** | Open the private numeric index and optional local prices |
| **导入参考价** | Supplement other models using an existing local numeric price catalog |
| **活动记录** | Expand/collapse recent activity |
| **使用说明** | Open the bundled guide |
| **退出 Prism** | Stop Prism and remove its enhancement; keep Codex running |

Closing the window keeps Prism in the tray. Existing Codex settings and wallpaper storage are reused; do not clear Codex site data to update.

## Guides and validation

- [Standalone setup, upgrade and recovery](docs/wiki/Standalone.md)
- [Daily use](docs/wiki/Daily-Use.md), [controls](docs/wiki/Usage.md), [statistics and prices](docs/wiki/Usage-Statistics.md)
- [Troubleshooting](docs/wiki/Troubleshooting.md), [FAQ](docs/wiki/FAQ.md), [privacy](docs/wiki/Privacy-and-Permissions.md)
- [Release notes](docs/RELEASE_NOTES-0.9.0-alpha.4.md), [changelog](CHANGELOG.md), [validation](docs/STANDALONE-VALIDATION.md)

**Validated:** 126 shared + 12 standalone unit tests, historical-cost/Today/home/detail browser regressions, independent CDP injection/RPC/reload/cleanup and native layout checks at 100/125/150/200%. Alpha.4 was also verified in the actual reference Codex installation on **127.0.0.1:9346**, with a numeric estimate and historical daily cost rows. Reference host: **Windows x64, Codex 26.1201.5006.0**. This remains an unsigned preview; other Codex builds, ARM64, macOS and Linux are not established by that check.

## Build from source

Use Windows x64, the verified official **Node 24.14.0** binary and the Windows .NET Framework C# compiler:

```sh
npm ci --include=dev --ignore-scripts
npm test
npm run test:standalone
npm run build:preview
npm run test:usage-history-cost
npm run build:standalone
npm run test:standalone-browser
```

Output: **dist/Prism-Standalone-0.9.0-alpha.4-win-x64/**. The build verifies the bundled Node binary's upstream SHA256 and includes its license and corresponding source. Browser tests use an isolated Chrome profile. The development checkout's **.npmrc** requires **--include=dev** for development dependencies.

Do not rebuild over a running EXE. Set **PRISM_STANDALONE_OUT** to another output directory or stop that copy. **npm run package:release** builds a corresponding-source ZIP, not the portable executable; use the standalone build for the runnable folder.

## Historical versions

The main branch, guides and current release use **alpha.4 standalone**. [0.8.1 and its Tweaks instructions](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.8.1) remain available for rollback. Old tags retain their original code. The optional Tweaks compatibility metadata and adapter are retained for existing source consumers; they are not the current installation route. Keep one loader active at a time.

## Permissions and credits

The application runs local code as your Windows user and connects to the local Codex page through DevTools. Its bridge exposes numeric usage and fixed wallpaper operations. It does not patch Codex installation files or change account/API settings. Raw log bytes are read locally for token metadata; message bodies are discarded. See [Privacy and Permissions](docs/wiki/Privacy-and-Permissions.md).

This unofficial downstream project adapts **[Obsidian Prism / RMvdesi](https://github.com/RMvdesi/obsidian-prism)** and selected **[Agy Powertools](https://github.com/WhiteBr1ck/agy-powertools)** effects. Lucide supplies interface icons; the native Prism application icon is original. The combined source is **[GPL-3.0-only](LICENSE)**. Preserve [NOTICE](NOTICE), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [LOCAL_NOTICES.md](LOCAL_NOTICES.md). Node, wallpapers and other components keep their own licenses. [Image provenance](docs/images/README.md) distinguishes synthetic previews, owner-supplied earlier captures and upstream examples. This is not an official OpenAI or upstream release.
