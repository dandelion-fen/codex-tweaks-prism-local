# Prism for Codex

## Standalone development build: 0.9.0-alpha.1

This branch adds an independent **Windows x64 Prism.exe** with its own Codex loader, bundled Node runtime, native local token collection, and tray controls. **The standalone build does not install, launch, or require Codex Tweaks or CodexBar.** It reuses the existing renderer and local wallpaper/settings storage. Close Tweaks before connecting it.

See **[Standalone setup and permissions](standalone/START-HERE.md)** and the **[validation record](docs/STANDALONE-VALIDATION.md)**. The 0.8.1 Tweaks package described below remains available for rollback. The standalone alpha is a separate build, not a change to that published release. Clean-launch behavior on a fresh Codex process is still distinct from attachment to this machine's existing loopback connection.

**Optical themes, glass surfaces, wallpapers, task lighting, and optional local usage dashboards for the Codex desktop app**, loaded through **[Codex Tweaks](https://github.com/codex-tweaks/codex-tweaks)**.

The **0.8.1 release** is a **Codex Tweaks API v3 package**. For that package, Tweaks must remain running and connected for Prism to appear. Install it in **Tweaks → Packages**. The separately built standalone alpha above provides its own launcher; neither build is a Codex plugin-marketplace extension.

**[Start the illustrated installation guide](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Installation) · [Download 0.8.1](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.8.1) · [Daily startup](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Daily-Use) · [Get help](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Troubleshooting)**

An independent, unofficial port built upon [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) by **RMvdesi**, with selected effects adapted from Agy Powertools. Distributed under **GPL-3.0-only**. It is not an official release of either upstream project and is not affiliated with OpenAI.

![Prism running in Codex on Windows with a wallpaper, glass surfaces, and inline usage](docs/images/windows-live-usage.png)

*Live Windows screenshot supplied by the project owner, showing wallpaper, glass surfaces, and the inline usage overview. **7 days / 7 天** is selected and the cache scan is marked incomplete, so the visible totals are partial and costs are reference estimates. Wallpaper artwork retains its original rights.*

**[Wiki](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki) · [Releases](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases) · [Issues](https://github.com/dandelion-fen/codex-tweaks-prism-local/issues)**

## What it adds

- **Four palettes:** Obsidian Dark, Warm Charcoal, Daylight Crystal, and Warm Alabaster, plus automatic light/dark selection.
- **Materials and light:** faceted glass, adjustable opacity and blur, optical glyphs, pointer wakes, click ripples, and a spectral composer edge.
- **Task effects:** composer beams and sidebar sweep/pulse effects driven by visible native activity indicators.
- **Wallpapers:** local PNG/JPEG/WebP images and random static images from **[栗次元 / Alcy (t.alcy.cc)](https://t.alcy.cc/)**, with local restore and persistent thumbnail history.
- **Usage views:** an inline new-chat overview and a detailed dashboard with a **Today** filter, token totals, cache ratios, trends, a heatmap, model filters, and reference costs from existing CodexBar caches. Missing today data is distinguished from a recorded zero.
- **Conversation tools:** literal search, jump-to-message, and Markdown export of messages already loaded in the page.
- **Control center:** appearance/background/more tabs, pause/resume, and configuration import/export.

See the [feature guide](docs/wiki/Features.md) for scope and limits. The current UI labels are primarily Simplified Chinese; the English [usage guide](docs/wiki/Usage.md) maps the controls.

## Before you install

- **Platform:** the illustrated guide targets Windows. Reference setup: Codex desktop **26.1201.5006.0**, Tweaks **3.5.12**, Node.js **24.14.0**. Other Codex builds may need adaptations; macOS/Linux Prism support is not validated.
- **Required:** Codex desktop, Codex Tweaks, and Node.js **24.x** with npm/npx available. Git is only needed for Git installation.
- **Runtime install:** the included `.npmrc` omits development dependencies, so Tweaks does not install Playwright into the live plugin directory. Developers explicitly use `npm ci --include=dev --ignore-scripts` in a separate checkout.
- **Optional:** compatible Windows CodexBar for token statistics. Themes, effects, and local wallpaper do not need it.
- **Release status:** **0.8.1 is a prerelease**. The current Prism UI is mainly Simplified Chinese; the English guide includes matching labels.

## First installation: ZIP method

This path uses the applications' interfaces; you do not need a terminal or Git. The [full guide](docs/wiki/Installation.md) includes download choices, screenshots, and an expected result at every step.

1. Install the [Codex desktop app](https://learn.chatgpt.com/docs/windows/windows-app), [Codex Tweaks 3.5.12](https://github.com/codex-tweaks/codex-tweaks/releases/tag/v3.5.12), and [Node.js](https://nodejs.org/en/download). Choose Node **24.x** and its Windows `.msi` installer. For most Intel/AMD PCs, the Tweaks installer is **`Codex-Tweaks-v3.5.12-windows-Setup-x86_64.exe`**; choose `Setup-arm64.exe` on Windows ARM.
2. Open **Tweaks → Packages / 功能包** and check that Node.js is available. If Node was installed while Tweaks was open, exit/reopen Tweaks and rescan. ZIP installation can proceed without Git.
3. In **Overview / 概览**, turn on interface enhancements. If Codex is closed, Tweaks can launch it; if already running without a connection, save work and use **Restart and connect / 重启并连接**. Wait for green **Connected to Codex / 已连接 Codex** or **Connected to … windows / 已连接 … 个窗口**.
4. Download **[Prism-for-Codex-0.8.1.zip](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/download/v0.8.1/Prism-for-Codex-0.8.1.zip)**. In **Packages → Install local package / 安装本地包 → Choose ZIP file / 选择 ZIP 文件**, select that ZIP without extracting it.
5. Find **`ct-prism-local`**. Disable `ct-custom-background` if present. Let installation finish; use **Build / 编译** if needed, enable Prism, and review/authorize the current Node version through the normal prompt. Wait for **Active / 已激活**.
6. Return to Codex. Open the **palette** button and choose a theme. The toolbar normally sits near the lower-right corner; on narrow new-chat pages, check below the inline usage panel.

![Prism toolbar: appearance, usage, random wallpaper, pause](docs/images/toolbar.png)

*Left to right: appearance, usage, random wallpaper with a history arrow, pause. This is a crop from the synthetic preview.*

**Success means three things:** Tweaks is connected, Prism is active/authorized, and its controls respond in Codex. **Active alone is not a connection check.** If there are no buttons, start with [Missing buttons](docs/wiki/Troubleshooting.md#activated-in-tweaks-but-no-prism-buttons).

Prefer Git? In **Install from Git**, use `https://github.com/dandelion-fen/codex-tweaks-prism-local.git`, choose **Specific tag**, and enter **`v0.8.1`**. See the [Git alternative](docs/wiki/Installation.md#alternative-install-from-git). A fixed tag stays at that version; it does not automatically follow future tags.

## Open it tomorrow

Open **Codex Tweaks first** when Codex is fully closed. If Tweaks is already running in the tray, use **Overview → Open Codex / 打开 Codex**. Keep Tweaks running; on the reference Windows version you can normally close its window to the tray.

You do not need to reinstall or rebuild each day. **Restart and connect** is for an existing Codex process that lacks the startup connection. The normal Codex icon can launch without those parameters. See [Daily Use and Startup](docs/wiki/Daily-Use.md) for the complete state-by-state instructions.

## Make your first changes

- **Theme:** palette → **Appearance / 外观** → select a preset. Changes save automatically.
- **Your picture:** palette → **Background / 背景 → Choose image / 选择图片**. Start with Cover, then adjust dimming for readable text.
- **Effects and tools:** palette → **More / 更多** for task beams, loaded-message search/export, and configuration backup.
- **Today's tokens:** bar chart → **Date range / 日期范围 → Today / 今天**. Compatible local CodexBar data is required.

![Background tab with a generated sample local image](docs/images/settings-background.png)

*Isolated preview with a generated picture. See [Usage](docs/wiki/Usage.md) for the button glossary and detailed recipes.*

## Alcy random wallpapers and your history

Prism integrates **[栗次元 / Alcy](https://t.alcy.cc/)** for six static-image categories. **Click shuffle** to request one new picture; **hover over it or click the adjacent arrow** to expand locally saved records. Select a thumbnail to return to an earlier wallpaper **without downloading it again**. The same records are available in **Background / 背景 → Random records / 随机记录**.

![Live Windows screenshot with expanded Alcy wallpaper history, saved thumbnails, and the current selection](docs/images/windows-live-wallpaper-history.png)

*Live Windows screenshot supplied by the project owner. **随机壁纸记录** shows saved thumbnails, timestamps, the current-image marker, and the **栗次元 · t.alcy.cc** credit. Wallpaper and thumbnail artwork retains its original rights. The adjacent usage overview shows partial seven-day cache totals and reference costs, with an incomplete-scan warning.*

History persists locally and retains up to **30 distinct images / 64 MiB**, evicting the earliest records at the limit. Your original local-image backup is kept separately. Upgrading can retain the old current random image, but overwritten pictures from versions without history cannot be recovered. [Wallpapers, Alcy, and Random History](docs/wiki/Wallpapers.md) covers the controls, storage, categories, and service attribution.

## Documentation and screenshots

The [Wiki source](docs/wiki/Home.md) is versioned with the code. It covers:

- [Installation and updates](docs/wiki/Installation.md)
- [Daily use and startup](docs/wiki/Daily-Use.md)
- [Using the controls](docs/wiki/Usage.md)
- [Alcy wallpapers and random history](docs/wiki/Wallpapers.md)
- [Features and limitations](docs/wiki/Features.md)
- [Usage statistics and CodexBar](docs/wiki/Usage-Statistics.md)
- [Frequently asked questions](docs/wiki/FAQ.md)
- [Permissions, data, and licensing](docs/wiki/Privacy-and-Permissions.md)
- [Troubleshooting](docs/wiki/Troubleshooting.md)
- [Development and testing](docs/wiki/Development.md)

**Version 0.8.1:** both usage views offer **Today / 今天**, based on the cache timezone. Stale/incomplete caches and missing current-day records are disclosed together. Refresh rereads the cache; refresh CodexBar's local scan first if today's records are missing. See [cache recovery](docs/wiki/Usage-Statistics.md#missing-stale-or-incomplete-data).

Screenshots identify their sources: owner-provided live Windows captures in this README and the Wiki, generated isolated previews with synthetic conversations/usage and locally generated pictures, and credited public Tweaks manager examples. The live captures show partial local cache totals and third-party wallpaper whose rights remain separate from the code. See [image provenance and licensing](docs/images/README.md).

![Appearance settings in the isolated preview](docs/images/settings.png)

## Optional usage statistics

Visual customization does not require a CodexBar cache. Statistics require an existing compatible **Windows CodexBar schema-6 aggregate cache**:

```text
%LOCALAPPDATA%\CodexBar\cost-usage\codex-v1.json
%LOCALAPPDATA%\CodexBar\model-pricing\models-dev-v1.json
```

Prism reads these fixed files through its authorized Node backend. It does not install CodexBar, start a scanner, or replace your statistics application. Cached input is already part of input tokens; input + output = total. Costs are local reference estimates, not provider bills. Missing data is disclosed, not replaced with demo metrics.

## Preview and development

```sh
npm ci --include=dev --ignore-scripts
npm test
npm run build:preview
npm run preview
```

Open `http://127.0.0.1:4387/`. This is a simulated workspace, separate from the live Codex app. Its settings and images do not migrate automatically into Codex. After building, `preview/index.html` also works as a local file, with the limitations documented in the Wiki.

The core test/build commands are portable; browser suites additionally require Chrome/Edge and Playwright. The production statistics adapter currently targets Windows. See [Development](docs/wiki/Development.md) for exact commands and the validation record.

## Permissions and recovery

The Node authorization grants **full code execution as your user**. The current implementation reads only the fixed CodexBar aggregate/price files and downloads Alcy images only when you request one. Random-image requests go to `https://t.alcy.cc`; that service sees the request and IP address. No chat or local image is uploaded by this integration. Review [Privacy and Permissions](docs/wiki/Privacy-and-Permissions.md) before enabling.

Disable Prism in Tweaks to remove its effects. Saved configuration and wallpapers remain in the application's local browser storage. Re-enable the old background package only after disabling Prism.

## Credits and license

- **Obsidian Prism — RMvdesi:** [source](https://github.com/RMvdesi/obsidian-prism), baseline `f9294d6bb617ed45a1830b441ac5e1ca2795d6b7`.
- **Agy Powertools — WhiteBr1ck and contributors:** adapted task-lighting components; MIT notice in [LICENSE-AGY](LICENSE-AGY).
- **Lucide 0.468.0:** icons; notice in [LOCAL_NOTICES.md](LOCAL_NOTICES.md).
- **Codex Tweaks:** the host that connects to Codex and loads the package.

The combined port is licensed under [GPL-3.0-only](LICENSE). Preserve [NOTICE](NOTICE), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [LOCAL_NOTICES.md](LOCAL_NOTICES.md), and visible upstream attribution. Modification history and source mappings are in [PORTING.md](PORTING.md). Third-party wallpaper rights are separate from the code license.
