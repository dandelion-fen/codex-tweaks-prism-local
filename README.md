# Prism for Codex

**A standalone Windows companion for Codex Desktop: themes, glass effects, pixel companions, Alcy wallpaper history, conversation tools and local usage statistics.**

**Current version: 0.9.0-alpha.11 · Windows x64 preview**

**[Download alpha.11](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.11) · [Installation guide](https://github.com/dandelion-fen/prism-for-codex/wiki/Standalone) · [中文快速开始](standalone/快速开始.md) · [Wiki](https://github.com/dandelion-fen/prism-for-codex/wiki)**

Prism includes its own loader, tray application, Node runtime and native local token collector. **Install Codex, then extract the Prism portable folder and open Prism.exe. Its runtime is included.** Codex keeps its existing sign-in/API configuration.

*Click the workspace or wallpaper-history image to view the full-resolution original.*

[![Prism running in the Windows Codex workspace](docs/images/windows-live-prism-overview-preview.webp)](docs/images/windows-live-prism-overview.png)

*Owner-supplied live capture from Prism alpha.4, provided on 2026-12-08. It shows a wallpaper, glass surfaces and the seven-day usage overview. The visible amounts are real, partial local statistics and known reference-cost estimates, not a bill. Current installation instructions use alpha.11; earlier panel labels in this capture may differ. Wallpaper artwork retains its original rights.*

## Install in five steps

1. Download **[Prism-Standalone-0.9.0-alpha.11-win-x64.zip](https://github.com/dandelion-fen/prism-for-codex/releases/download/v0.9.0-alpha.11/Prism-Standalone-0.9.0-alpha.11-win-x64.zip)**. The release includes a SHA256 checksum.
2. Extract **the entire ZIP** into a permanent folder. Keep **Prism.exe**, **app/** and **runtime/** together. Run the extracted EXE.
3. Exit any older Prism using **退出 Prism**. The window X only hides it in the tray. Keep existing settings and pictures.
4. Open **Prism.exe**. If Codex is closed, Prism attempts to launch and connect. If Codex already has a verified local connection, it can reuse it. If Codex is running without a usable connection, save work and fully exit Codex before clicking **连接 Codex**. Prism does not force-close an active chat.
5. Confirm **0.9.0-alpha.11** in the control window, **已连接 Codex**, and working palette/chart/shuffle controls inside Codex.

**Upgrading:** replace desktop, Start-menu and pinned shortcuts with links to the new EXE. An old shortcut can keep launching alpha.1/alpha.2 even after you downloaded the new ZIP. Check the version in the control window and usage dialog. No daily compilation or installation is required.

## What Prism includes

- **Draggable, minimizable toolbar:** drag the left handle; use the right minus button to collapse and the remaining Prism icon to expand. Position and state persist. **更多 → 快捷栏** offers reset and minimize controls. Alpha.10 also removes the gray native-caption backing reported in issue #1. See [Toolbar](docs/wiki/Toolbar.md).

- **Update button:** the native window and tray check GitHub releases. You choose whether to download, verify and restart Prism/Codex; later in-app updates retain the installed path with rollback support. [Update tutorial](docs/wiki/Updates.md).

- **Pixel companions:** a purple little cat and orange Clawd above the composer; click to pet, drag each independently, stack either on the other’s head, and carry/unstack them. Seasonal decorations include winter snow. See the [companion guide](docs/wiki/Pixel-Companions.md).

- **Redesigned native dashboard:** dark title bar, separate connection/Today/collection cards, shortcuts, collapsible activity, drag/resize/maximize, and a new multiresolution Prism icon.
- **Historical costs stay visible:** known subtotals survive unpriced models. The detailed panel lists daily token totals and reference costs, with date/model filters and 30 recorded dates per page.
- **Official reference prices included:** six exact model IDs use a verified OpenAI Standard / short-context snapshot dated **2026-12-08**, without importing another application's catalog.
- **Version/source visibility:** the usage dialog shows the loaded build and price verification date. Import notifications no longer overwrite connection status.
- **Independent operation:** Prism manages its loader, runtime and native usage collector in one application.

![Daily history and partial reference costs](docs/images/standalone-history-costs.png)

*Synthetic browser regression capture of the implemented Prism statistics UI. It demonstrates known, partial, unknown and zero costs; these are not real-account amounts.*

## Features

| Feature | How to use it |
| --- | --- |
| Toolbar position and minimize | Drag the handle, collapse/expand, keyboard arrows and Home, or **更多 → 快捷栏** to reset |
| Four themes and automatic mode | Palette → **外观**; adjust materials, opacity, blur and accents |
| Native window button contrast | **外观 → 界面配色 → 窗口按钮随主题适配**; aligns Windows caption symbols with explicit light/dark palettes on the verified host; restores the previous Codex appearance mode on pause/disconnect |
| Glass, optics and task lighting | Appearance/More settings; pointer wakes, click ripples, composer rim and visible activity effects |
| Pixel cat and Clawd | **外观 → 像素小伙伴**; pet, drag independently, stack/carry/unstack; choose season, size, mode or disable |
| Local wallpapers | **背景 → 选择图片**; PNG/JPEG/WebP, fit, position, dimming and blur |
| [栗次元 / Alcy](https://t.alcy.cc/) random wallpaper | Click shuffle for a new static image |
| Offline wallpaper history | Hover over shuffle or click its arrow; choose a saved thumbnail to restore |
| Native local usage | Chart → **Prism 用量统计**; Today/7/30/90/all dates and model filters |
| Historical reference fees | **每日用量与参考费用**; newer dates first, **较早记录** for earlier pages |
| Conversation tools | **更多**; search, jump and Markdown export of messages already loaded in the page |
| Configuration and tray | Settings save locally; import/export, defaults, pause and exit |

Wallpaper history retains up to **30 distinct pictures / 64 MiB**, with the original local image backed up separately. Requesting a new Alcy wallpaper contacts its service; browsing/restoring saved history is offline. See [Wallpapers](docs/wiki/Wallpapers.md). The current UI is mainly Simplified Chinese; the English [control glossary](docs/wiki/Usage.md) maps the labels.

[![Prism saved-wallpaper history in actual use](docs/images/windows-live-prism-wallpaper-history-preview.webp)](docs/images/windows-live-prism-wallpaper-history.png)

*Owner-supplied alpha.4 capture: saved thumbnails, the current-picture marker and the Alcy source credit. The panel reports 29 saved pictures at capture time. The adjacent overview uses a seven-day range and explicitly incomplete historical data. Screenshot inclusion does not relicense the wallpaper or thumbnail artwork.*

## Pixel companions

![Stacked pixel cat and Clawd with winter snowfall](docs/images/pixel-companions-winter-stacked.png)

*Implemented alpha.10 renderer in an isolated synthetic workspace. Head stacking, winter outfits, snow ridge and snowfall are shown; this is not a live-client acceptance capture.*

Open **外观 → 像素小伙伴** to choose the companions, their size and position. Click to pet; drag either independently. Drop it on the other’s head to stack; drag the base to carry both, or drag the rider away to unstack. **伙伴叠放** also offers both orders. **季节装饰** defaults to the local Northern Hemisphere calendar (Dec–Feb winter); choose a season manually or turn it off. Winter adds snowfall, a composer-top snow ridge and warm outfits; spring has flowers/petals, summer sprouts/fireflies and autumn leaves. They react to typing without reading input text, rest after about 30 idle seconds, and respect reduced motion and background suspension. Disable **允许抚摸和拖动** for a decorative display, or **显示像素小伙伴** to hide them. [Full controls and limits](docs/wiki/Pixel-Companions.md).

## Usage and official reference costs

Prism scans token-count events and model metadata in **CODEX_HOME/sessions** and **archived_sessions**, defaulting to **~/.codex**. It scans on startup, refresh and every **30 seconds**. Large histories resume in bounded passes; repeated cumulative snapshots and forked copied history are deduplicated.

The embedded **2026-12-08** price snapshot covers these exact IDs:

**gpt-6.2-astra, gpt-6.2-sol, gpt-6-astra, gpt-6.1-sol, gpt-5.6-sol and gpt-5.5.**

These use verified **[OpenAI Standard / short-context prices](https://developers.openai.com/api/docs/pricing)** before any old imported local rates. The [price record](docs/OFFICIAL-REFERENCE-PRICES.md) includes units and source links. Other models can use optional local rates in **pricing.json**, opened through **数据目录**.

- A mixed selection shows **已知参考费用**; unpriced usage is explicitly excluded.
- Fully unknown prices show **--**; a known zero cost shows **$0.00**.
- **codex-auto-review** has no verified public standalone price in this snapshot. It remains listed as unpriced and does not hide other known costs.
- Historical token totals are estimated with the current reference snapshot. They do not reconstruct historical tariffs, actual speed tiers, long-context premiums, cache writes, tools or relay invoices.
- The snapshot is bundled and does not automatically fetch new prices. Prism calculates these estimates locally without an API key.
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
| **检查更新 / 更新至 VERSION** | Check releases; confirm verified download, in-place update and restart of Prism/Codex |

Closing the window keeps Prism in the tray. Existing Codex settings and wallpaper storage are reused; do not clear Codex site data to update. **Alpha.4–alpha.7 require a one-time manual upgrade to alpha.11 to obtain the updater.** Then use **检查更新** in the native footer/tray. Finish tasks and save drafts before confirming the automatic Prism/Codex restart; the visible activity guard cannot establish that every hidden task is idle. [Verification, backups and recovery](docs/wiki/Updates.md).

![Prism native control window with activity expanded](docs/images/windows-live-prism-control-center.png)

*Owner-supplied crop of the alpha.4 native window, showing its connected state, Today tokens, collection warning and expanded activity. These are real captured values; the warning means historical collection is incomplete. The current download remains alpha.11.*

## Guides and validation

- [Standalone setup, upgrade and recovery](docs/wiki/Standalone.md)
- [Live screenshot gallery](docs/wiki/Screenshots.md)
- [Daily use](docs/wiki/Daily-Use.md), [controls](docs/wiki/Usage.md), [statistics and prices](docs/wiki/Usage-Statistics.md)
- [Troubleshooting](docs/wiki/Troubleshooting.md), [FAQ](docs/wiki/FAQ.md), [privacy](docs/wiki/Privacy-and-Permissions.md)
- [Release notes](docs/RELEASE_NOTES-0.9.0-alpha.11.md), [changelog](CHANGELOG.md), [validation](docs/STANDALONE-VALIDATION.md)

**Validated:** 150 shared + 23 standalone unit tests, native-caption/companion/history/Today browser regressions, independent CDP injection/RPC/reload/cleanup and native layout checks at 100/125/150/200%. Alpha.6 companions are tested in an isolated synthetic Codex workspace. Alpha.4 was previously verified in the actual reference Codex installation on **127.0.0.1:9346**, with a numeric estimate and historical daily cost rows. Reference host: **Windows x64, Codex 26.1201.5006.0**. This remains an unsigned preview; other Codex builds, ARM64, macOS and Linux are not established by that earlier check.

## Build from source

Use Windows x64, the verified official **Node 24.14.0** binary and the Windows .NET Framework C# compiler:

```sh
npm ci --include=dev --ignore-scripts
npm test
npm run test:standalone
npm run build:preview
npm run test:mascots
npm run test:dock
npm run test:usage-history-cost
npm run build:standalone
npm run test:update-windows
npm run test:standalone-browser
```

Output: **dist/Prism-Standalone-0.9.0-alpha.11-win-x64/**. The build verifies the bundled Node binary's upstream SHA256 and includes its license and corresponding source. Browser tests use an isolated Chrome profile. The development checkout's **.npmrc** requires **--include=dev** for development dependencies.

Do not rebuild over a running EXE. Set **PRISM_STANDALONE_OUT** to another output directory or stop that copy. **npm run package:release** builds a corresponding-source ZIP, not the portable executable; use the standalone build for the runnable folder.

## Permissions and credits

The application runs local code as your Windows user and connects to the local Codex page through DevTools. Its bridge exposes numeric usage and fixed wallpaper operations. It does not patch Codex installation files or change account/API settings. Raw log bytes are read locally for token metadata; message bodies are discarded. See [Privacy and Permissions](docs/wiki/Privacy-and-Permissions.md).

Prism is an unofficial application. The combined source is **[GPL-3.0-only](LICENSE)**. Preserve [NOTICE](NOTICE), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [LOCAL_NOTICES.md](LOCAL_NOTICES.md) for original contributor attribution and component terms. Runtime components and wallpaper artwork keep their own licenses. [Image provenance](docs/images/README.md) records synthetic and owner-supplied Prism captures.
