# Prism 0.9.0-alpha.10 — Movable toolbar and native caption fix

This release addresses the gray window-control backing reported in [issue #1](https://github.com/dandelion-fen/prism-for-codex/issues/1) and adds toolbar movement/minimization.

- Drag the dedicated left handle to reposition the toolbar; ordinary buttons keep their normal click actions.
- Click the right minus button to minimize; click the remaining Prism icon to expand. The minimized entry is draggable too.
- Positions and minimized state persist. Placement stays within the visible window and below public native-titlebar geometry when available.
- Use arrow keys on the handle/entry to move, Home or a handle double-click to reset, or **更多 → 快捷栏** for reset/minimize settings.
- The narrow new-chat toolbar keeps its existing automatic layout until manually moved. Active wallpaper download cancellation stays available when minimized.
- Remove the old high-z-index opaque gray caption-backing rectangle. Native window button symbols/colors/actions remain Codex/Windows-owned.

Companion stacking, seasonal decorations, wallpaper history, local usage collection, official reference costs and confirmed updates remain available. No new runtime dependency, network request or native window-command permission was added.

## Install or update

Download **Prism-Standalone-0.9.0-alpha.10-win-x64.zip** and its SHA256 checksum. Extract the entire folder, fully exit older Prism using **退出 Prism**, then open the new EXE. Keep **app/** and **runtime/** alongside it. Existing alpha.8+ users can choose **检查更新** and confirm update/restart after saving work. The updater retains the current portable installation path.

This remains an unsigned Windows x64 alpha. Settings and wallpaper/history stores are retained. The official reference-price snapshot remains dated 2026-12-08. Complete corresponding source and runtime licenses are included.

## Validation

138 shared + 20 standalone unit tests cover configuration migration, viewport/titlebar geometry, companions, collector/prices and update logic. Browser regressions exercise actual drag/minimize/restore/cancel/reload, home placement, active-download cancellation, keyboard/reset, multiple pixel densities, synthetic native-caption targets and cleanup. See the [validation report](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/STANDALONE-VALIDATION.md) for what was checked on the actual client versus isolated fixtures.

**[Toolbar tutorial](https://github.com/dandelion-fen/prism-for-codex/wiki/Toolbar) · [Installation](https://github.com/dandelion-fen/prism-for-codex/wiki/Standalone)**
