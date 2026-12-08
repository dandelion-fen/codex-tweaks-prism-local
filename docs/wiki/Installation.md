# Install Prism for Codex

**Current: Prism 0.9.0-alpha.5 · Windows x64 preview**

Prism is a desktop companion with its own control window, loader, bundled runtime and local usage collector. Install Codex and complete its normal sign-in/API setup first.

## Download

Open the [current release](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.9.0-alpha.5) and download **Prism-Standalone-0.9.0-alpha.5-win-x64.zip**. A SHA256 checksum is provided alongside it.

Extract the **entire folder** into a permanent location. Keep **Prism.exe**, **app/** and **runtime/** together. No terminal command or separate runtime installation is needed for the portable application.

## Start

1. If another Prism instance is running, click **退出 Prism** in its window or tray.
2. Open the extracted **Prism.exe**.
3. If Codex is closed, Prism attempts to launch and connect to it. An existing verified local connection can be reused.
4. If Codex is running without a usable local connection, save work and fully exit Codex before clicking **连接 Codex**.
5. Check **0.9.0-alpha.5**, **已连接 Codex**, and working palette/chart/shuffle controls in Codex.

![Prism control window](../images/standalone-control-center.png)

*Implemented native UI with synthetic example counts.*

## Update

Exit Prism completely; X only hides it in the tray. Extract the new version and update every desktop, Start-menu and pinned shortcut to its EXE. Check the version in the control window and usage dialog.

Keep Codex browser storage to preserve settings and wallpapers. Prism's numeric index and optional local prices are stored separately under **%LOCALAPPDATA%/Prism for Codex/Standalone/**.

Continue with [the full setup guide](Standalone.md), [daily use](Daily-Use.md) or [troubleshooting](Troubleshooting.md).
