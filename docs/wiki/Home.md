# Prism for Codex — Start Here

**Current: Prism Standalone 0.9.0-alpha.4 · Windows x64 preview**

**[Download alpha.4](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.9.0-alpha.4) · [Install and connect](Standalone.md) · [Daily use](Daily-Use.md)**

Prism combines themes, glass, wallpapers/history, conversation tools and local usage statistics in one independent application. **No Codex Tweaks, CodexBar, separate Node installation, npm or Git is needed to run it.** Install and sign in to Codex normally, then extract the full Prism portable ZIP and open **Prism.exe**.

![Alpha.4 native control center](../images/standalone-control-center.png)

*The real native window rendered with synthetic usage. This is not a private-account capture.*

## New user route

1. [Standalone](Standalone.md): download, extract, connect and check **0.9.0-alpha.4**.
2. [Daily Use](Daily-Use.md): tray behavior, pause, update and old shortcuts.
3. [Usage](Usage.md): appearance, wallpaper and conversation controls.
4. [Usage Statistics](Usage-Statistics.md): native collection, historical daily costs and official reference prices.
5. [Wallpapers](Wallpapers.md): Alcy downloads and offline history restoration.
6. [Troubleshooting](Troubleshooting.md), [FAQ](FAQ.md) and [Privacy](Privacy-and-Permissions.md).

## Included in the current version

- Redesigned dark control window, separate connection/usage cards and an original Prism icon.
- Independent loader, bundled runtime and native collection on start/refresh/every 30 seconds.
- Historical daily cost table; known subtotals remain visible when another model is unpriced.
- Six verified OpenAI Standard price entries, dated **2026-12-08**, with source/date and build labels in the usage dialog.
- Four themes, optical/task effects, local wallpaper, Alcy shuffle/history and loaded-message tools.

![Historical daily costs, synthetic example](../images/standalone-history-costs.png)

*Implemented UI using synthetic model names and amounts. Partial, unknown and known-zero costs are distinguished.*

## Verify your installation

The control window and detailed usage dialog must show **0.9.0-alpha.4**. Prism should report **已连接 Codex**, and the Codex palette/chart/shuffle controls should respond. A downloaded new ZIP does not replace a running old instance. Exit Prism completely and update desktop, Start-menu and pinned shortcuts to the new EXE.

The current validation includes **138 unit tests**, browser regressions, native layouts at 100/125/150/200%, and alpha.4 loaded in the actual reference Codex installation with historical costs visible. See [validation](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/STANDALONE-VALIDATION.md).

The build is an unsigned Windows x64 alpha. Other host versions and platforms need separate validation.

## Historical releases and attribution

Current instructions use alpha.4 standalone. [Legacy Tweaks installation](Installation.md) is archived guidance for the **0.8.1 tag**, not the new portable ZIP. Old releases/settings are retained for rollback; keep only one loader active.

This unofficial GPL-3.0-only adaptation builds on [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) and selected [Agy Powertools](https://github.com/WhiteBr1ck/agy-powertools) effects. [Image provenance](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/images/README.md) records synthetic, earlier owner-supplied and upstream captures. Wallpaper rights remain separate.
