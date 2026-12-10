# Prism — Troubleshooting

## Check the running version

The native window and statistics dialog should show **0.9.0-alpha.9**. If an older version appears, click **退出 Prism**, update all desktop/Start-menu/pinned shortcuts and open the current EXE. X only hides the window in the tray.

## Startup and connection

| Symptom | Action |
| --- | --- |
| Missing runtime files | Extract the whole ZIP and keep **Prism.exe**, **app/** and **runtime/** together |
| Another Prism instance is running | Fully exit that instance, then open the current EXE |
| Codex installation not found | Install/open Codex for the same Windows user |
| Codex is open without a usable local connection | Save work, fully quit Codex and reconnect through Prism |
| Port ownership/address check fails | Resolve the specific conflict; Prism accepts only a verified loopback connection |
| Connected but no controls | Check the loaded Prism version and reconnect once; include the Codex version if reporting a failure |
| The window disappeared | Reopen Prism from its tray icon |

Prism does not force-close an active Codex chat. See [Installation](Installation.md) for startup steps.

## Statistics and reference costs

Open **Prism 用量统计** and choose the intended date range and model. Refresh triggers a local scan; automatic scans also run every **30 seconds**.

- A streamed response can be ahead of the persisted usage events.
- Missing Today/model records show **--**, not an assumed zero.
- Historical missing cumulative baselines remain partial. Refresh cannot reconstruct missing events.
- The six bundled official price entries work without an imported catalog.
- Mixed pricing shows **已知参考费用** and excludes separately listed unpriced IDs.
- The **每日用量与参考费用** table contains recorded dates newest first. Use **较早记录** to navigate earlier pages.

If the entire cost remains hidden, first verify the loaded version. See [Usage Statistics](Usage-Statistics.md) for official sources and calculation limits.

## Wallpapers

If a picture does not appear, check **显示背景图片**, pause state, opacity and dimming. Start with a local PNG/JPEG/WebP. A failed or cancelled random request preserves the current picture.

Hover over shuffle or click its arrow to view saved records. Selecting a thumbnail restores its locally stored picture. Cleared browser storage and entries evicted by the history limit cannot be reconstructed by refreshing the service.

## Appearance and task effects

Check pause, reduced-motion settings and effect strength. Task lighting uses recognized visible native activity indicators; hidden/clipped indicators may supply no usable activity state. Scroll inside the settings column to reach controls below the visible area.

## Development builds

Use a separate source checkout and **npm ci --include=dev --ignore-scripts**. Build into a new output directory rather than replacing an EXE while it is running. A Windows file-lock error should be resolved by closing the process using that specific file, not by repeatedly starting concurrent installs.

## Report a problem

Include Windows, Codex and Prism versions, the connection state, reproduction steps and a short relevant error. Remove chat bodies, API keys, account details, personal paths and private usage data from reports. Do not upload raw logs or the numeric index.

See [Privacy](Privacy-and-Permissions.md), [FAQ](FAQ.md) and [Development](Development.md).
