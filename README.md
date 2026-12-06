# Prism for Codex

Optical themes, glass surfaces, wallpapers, task lighting, and local usage dashboards for the **Codex desktop app**, loaded through **[Codex Tweaks](https://github.com/codex-tweaks/codex-tweaks)**.

This is a Codex Tweaks API v3 package, not a standalone app or an OpenAI plugin-marketplace extension. Codex Tweaks must be running and connected to Codex for Prism to appear.

An independent, unofficial port built upon [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) by **RMvdesi**, with selected effects adapted from Agy Powertools. Distributed under **GPL-3.0-only**. It is not an official release of either upstream project and is not affiliated with OpenAI.

![Prism dark workspace in the isolated preview](docs/images/workspace-dark.png)

*Isolated preview with synthetic conversation text. Documentation images do not show a real user's chats, account, or usage.*

**[Wiki](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki) · [Releases](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases) · [Issues](https://github.com/dandelion-fen/codex-tweaks-prism-local/issues)**

## What it adds

- **Four palettes:** Obsidian Dark, Warm Charcoal, Daylight Crystal, and Warm Alabaster, plus automatic light/dark selection.
- **Materials and light:** faceted glass, adjustable opacity and blur, optical glyphs, pointer wakes, click ripples, and a spectral composer edge.
- **Task effects:** composer beams and sidebar sweep/pulse effects driven by visible native activity indicators.
- **Wallpapers:** local PNG/JPEG/WebP images, placement and dimming controls, plus explicitly requested Alcy random images with a restore-local option.
- **Usage views:** an inline new-chat overview and a detailed dashboard with a **Today** filter, token totals, cache ratios, trends, a heatmap, model filters, and reference costs from existing CodexBar caches. Missing today data is distinguished from a recorded zero.
- **Conversation tools:** literal search, jump-to-message, and Markdown export of messages already loaded in the page.
- **Control center:** appearance/background/more tabs, pause/resume, and configuration import/export.

See the [feature guide](docs/wiki/Features.md) for scope and limits. The current UI labels are primarily Simplified Chinese; the English [usage guide](docs/wiki/Usage.md) maps the controls.

## Install with Codex Tweaks

1. Install the [Codex desktop app](https://developers.openai.com/codex/app/) and [Codex Tweaks](https://github.com/codex-tweaks/codex-tweaks/releases). The reference environment is Windows, Codex Tweaks **3.5.12**, and Node.js **24**; Node, npm/npx, and Git must be discoverable by Tweaks.
2. In **Codex Tweaks → Overview / 概览**, connect to Codex. If it is already running without a local connection, save ongoing work and use **Restart and connect / 重启并连接**. Confirm **Connected to Codex / 已连接 Codex**.
3. In **Packages / 功能包**, select **Install from Git / 从 Git 安装**, paste `https://github.com/dandelion-fen/codex-tweaks-prism-local.git`, and select a published tag when available. Alternatively, import the source ZIP through **Install local package / 安装本地包**.
4. Locate the package ID **`ct-prism-local`**. Turn off `ct-custom-background` if installed, then compile and enable Prism. Review the stated Node permissions and approve the **current revision** through Tweaks' normal prompt.
5. Return to Codex. The **palette** button opens the control center; the **bar chart** opens usage; **shuffle** requests one random wallpaper; **pause/play** toggles visual effects.

**“Activated” in the package list does not prove that a Codex page is connected or that Prism has rendered.** If no buttons appear, check the Overview connection first. The [installation guide](docs/wiki/Installation.md) and [troubleshooting guide](docs/wiki/Troubleshooting.md) cover this case in detail.

## Documentation and screenshots

The [Wiki source](docs/wiki/Home.md) is versioned with the code. It covers:

- [Installation and updates](docs/wiki/Installation.md)
- [Using the controls](docs/wiki/Usage.md)
- [Features and limitations](docs/wiki/Features.md)
- [Usage statistics and CodexBar](docs/wiki/Usage-Statistics.md)
- [Permissions, data, and licensing](docs/wiki/Privacy-and-Permissions.md)
- [Troubleshooting](docs/wiki/Troubleshooting.md)
- [Development and testing](docs/wiki/Development.md)

**Version 0.7.1:** both usage views offer **Today / 今天**, based on the cache timezone. Stale/incomplete caches and missing current-day records are disclosed together. Refresh rereads the cache; refresh CodexBar's local scan first if today's records are missing. See [cache recovery](docs/wiki/Usage-Statistics.md#missing-stale-or-incomplete-data).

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
npm ci --ignore-scripts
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
