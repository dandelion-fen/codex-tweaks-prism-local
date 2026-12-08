# Daily Use — Prism Standalone 0.9.0-alpha.4

## Start

Open **Prism.exe**, or a shortcut pointing to the current extracted EXE. Leave Prism running while using its enhancements. No Tweaks, CodexBar, daily npm install or compilation is needed.

If Codex is closed, Prism attempts to launch it with a local connection. If Codex is running without a usable connection, save work and fully quit Codex before using **连接 Codex**. An existing verified connection can be reused without restarting Codex.

Check **0.9.0-alpha.4** and **已连接 Codex**. See [Standalone](Standalone.md) for all startup states.

## Use the controls

- Palette → **外观**: choose a theme, opacity, glass and motion.
- **背景 → 选择图片**: choose a local raster wallpaper.
- Shuffle: download one image from [Alcy](https://t.alcy.cc/). Hover or use its arrow to restore saved thumbnails offline.
- Chart → **Prism 用量统计**: Today/date/model filters, official reference costs and daily history.
- **更多**: task effects, loaded-message tools and configuration import/export.

Changes save locally. Configuration export contains settings, not picture pixels or a private usage index. Keep original images for backup.

## Tray, pause and exit

| Goal | Action |
| --- | --- |
| Hide the control window | Click X; it remains in the tray |
| Reopen the window | Double-click the Prism tray icon |
| Pause Codex enhancement | **暂停增强**, then **恢复增强** to resume |
| Rescan recorded usage | **刷新**; automatic scans also run every 30 seconds |
| Fully stop Prism | **退出 Prism** in its window or tray; Codex remains open |

The toolbar's pause button controls visual treatment. The native control window's pause removes/restores the enhancement; the collector remains available until exit.

## Update without reopening an old build

1. Click **退出 Prism**, not only X.
2. Extract the new complete portable folder.
3. Point desktop, Start-menu and pinned shortcuts to the new EXE.
4. Open it and verify the version in both the native window and statistics dialog.

A new ZIP does not update an already-running process. Old **Codex + Prism** launchers can still invoke Tweaks; use the independent EXE for this release. Do not clear Codex browser storage; existing themes and wallpaper history are reused.

The latest release is [alpha.4](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.9.0-alpha.4). There is no self-updater or automatic Windows login-startup installation.

## Recovery and historical setup

For connection, missing costs, old shortcuts or partial history, see [Troubleshooting](Troubleshooting.md) and [Usage Statistics](Usage-Statistics.md).

The [0.8.1 Tweaks release](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.8.1) and [legacy installation guide](Installation.md) remain available for rollback. Exit standalone before starting the old loader.
