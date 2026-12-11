# Prism for Codex — Start Here

**Current: Prism Standalone 0.9.0-alpha.10 · Windows x64 preview**

**[Download alpha.10](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.10) · [Install and connect](Standalone.md) · [Daily use](Daily-Use.md)**

Prism combines themes, glass, wallpapers/history, conversation tools and local usage statistics in one independent application. **The runtime is bundled: extract the folder and open Prism.exe.** Install and sign in to Codex normally, then extract the full Prism portable ZIP and open **Prism.exe**.

[![Prism in the actual Windows Codex workspace](../images/windows-live-prism-overview-preview.webp)](../images/windows-live-prism-overview.png)

*Owner-supplied alpha.4 capture, provided on 2026-12-08. The seven-day overview contains real partial usage and known reference-cost estimates. Current guides/downloads use alpha.10, so some earlier labels differ. Wallpaper rights remain with their owners. See the [live screenshot gallery](Screenshots.md) for all three captures.*

## New user route

1. [Standalone](Standalone.md): download, extract, connect and check **0.9.0-alpha.10**.
2. [Daily Use](Daily-Use.md): tray behavior, pause, update and old shortcuts.
3. [Usage](Usage.md): appearance, wallpaper and conversation controls.
4. [Usage Statistics](Usage-Statistics.md): native collection, historical daily costs and official reference prices.
5. [Wallpapers](Wallpapers.md): Alcy downloads and offline history restoration.
6. [Troubleshooting](Troubleshooting.md), [FAQ](FAQ.md) and [Privacy](Privacy-and-Permissions.md).

## Included in the current version

- Draggable toolbar with a minimized Prism entry, persistent position/state, keyboard movement and reset. The extra gray native-caption backing was removed. See [Toolbar](Toolbar.md).

- **检查更新** in the native window and tray: startup check, explicit install/restart confirmation and an in-place update with old-folder backup. See [Updates](Updates.md).

- Purple pixel cat and orange Clawd: click to pet, drag individually, stack/carry/unstack, select seasonal decorations and choose either/both under **外观 → 像素小伙伴**. See [Pixel Companions](Pixel-Companions.md).

- Redesigned dark control window, separate connection/usage cards and an original Prism icon.
- Independent loader, bundled runtime and native collection on start/refresh/every 30 seconds.
- Historical daily cost table; known subtotals remain visible when another model is unpriced.
- Six verified OpenAI Standard price entries, dated **2026-12-08**, with source/date and build labels in the usage dialog.
- Four themes, optical/task effects, local wallpaper, Alcy shuffle/history and loaded-message tools.

![Historical daily costs, synthetic example](../images/standalone-history-costs.png)

*Implemented UI using synthetic model names and amounts. Partial, unknown and known-zero costs are distinguished.*

## Verify your installation

The control window and detailed usage dialog must show **0.9.0-alpha.10**. Prism should report **已连接 Codex**, and the Codex palette/chart/shuffle controls should respond. A downloaded new ZIP does not replace a running old instance. Exit Prism completely and update desktop, Start-menu and pinned shortcuts to the new EXE.

The current validation includes **150 unit tests** and companion/browser regressions. Native layouts have checks at 100/125/150/200%. The alpha.4 live-host verification remains an earlier reference; the alpha.10 companion feature is checked in an isolated synthetic Codex workspace. See [validation](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/STANDALONE-VALIDATION.md).

The build is an unsigned Windows x64 alpha. Other host versions and platforms need separate validation.

## License

Prism is GPL-3.0-only. See the repository notices for contributor credits and component licenses. [Image provenance](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/images/README.md) records synthetic and owner-supplied captures. Wallpaper rights remain separate.
