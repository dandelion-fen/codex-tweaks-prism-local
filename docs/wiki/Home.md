# Prism for Codex — Start Here

**Prism Standalone 0.9.0-alpha.1** brings themes, glass effects, wallpapers, conversation tools and native local usage statistics into one Windows application. **The standalone build runs without Codex Tweaks or CodexBar.**

**[Download the standalone preview](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.9.0-alpha.1) · [Install and use it](Standalone.md) · [Legacy Tweaks installation](Installation.md)**

![Standalone native usage panel in an isolated workspace](../images/standalone-native-usage.png)

*Isolated renderer capture with synthetic usage. The standalone loader was separately verified in the actual Windows Codex app; the image itself contains no real-account data.*

## Choose your build

| Build | Required applications | Installation |
| --- | --- | --- |
| **0.9.0-alpha.1 standalone, Windows x64** | Codex; Prism bundles its own runtime | Extract the portable ZIP and open Prism.exe |
| **0.8.1 legacy Tweaks package** | Codex, Tweaks, Node.js; compatible CodexBar cache for optional statistics | Install the named legacy ZIP in Tweaks |

Do not run both loaders together. The standalone ZIP is not a Tweaks package. The current controls are mainly Simplified Chinese; English guides include corresponding labels. Old releases and migration settings are retained for rollback.

## New user route

1. **[Standalone setup](Standalone.md)** — download, extract, connect, use the tray, update or roll back.
2. **[Using Prism](Usage.md)** — appearance, wallpaper, search/export and configuration controls.
3. **[Wallpapers and History](Wallpapers.md)** — Alcy categories and offline restoration.
4. **[Usage Statistics](Usage-Statistics.md)** — native collection versus the legacy cache adapter.
5. **[Troubleshooting](Troubleshooting.md)** and **[FAQ](FAQ.md)** — common connection and usage questions.

## What success looks like

**Standalone:** Prism.exe is running; its own connector is connected to Codex; palette/chart/shuffle/history controls appear and respond. Its native collector scans on startup, refresh and every 30 seconds. No Tweaks or CodexBar process is needed.

**Legacy 0.8.1:** Tweaks is connected; the package is active and Node-authorized; its controls respond. That old path reads CodexBar caches and does not scan logs.

## Guides

| You want to… | Read |
| --- | --- |
| Install/use the independent application | [Standalone](Standalone.md) |
| Keep or recover the old Tweaks setup | [Legacy Installation](Installation.md) |
| Compare startup paths | [Daily Use](Daily-Use.md) |
| Find settings and button labels | [Usage](Usage.md) |
| Return to a previous wallpaper | [Wallpapers](Wallpapers.md) |
| Check supported features | [Features](Features.md) |
| Understand access and local data | [Privacy and Permissions](Privacy-and-Permissions.md) |
| Build from source | [Development](Development.md) |

## Version and validation

The standalone remains an **unsigned Windows x64 alpha**. Reference Codex build: **26.1201.5006.0**. The existing migration connection and a later new Codex process on Prism's **9346** loopback port were checked with the standalone renderer active. 135 unit tests and isolated browser injection/reload/cleanup passed.

This establishes that reference installation, not every Codex version or platform. Earlier historical logs with missing cumulative baselines remain explicitly incomplete. See the [standalone validation](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/STANDALONE-VALIDATION.md) and [legacy validation](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/VALIDATION.md).

## Images and upstream credits

The standalone panel image uses synthetic usage. Two separately labeled owner-supplied live images show the earlier 0.8.1 Windows setup, its partial local cache totals and third-party wallpaper. Public Tweaks manager examples remain credited as legacy documentation. See [image sources](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/images/README.md).

This unofficial project builds on **[Obsidian Prism / RMvdesi](https://github.com/RMvdesi/obsidian-prism)** and selected **[Agy Powertools](https://github.com/WhiteBr1ck/agy-powertools)** effects. Prism is **GPL-3.0-only**, with upstream notices retained. Node and wallpaper artwork keep their separate licenses. This is not an official OpenAI or upstream release.
