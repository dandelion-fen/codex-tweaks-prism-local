# Prism 0.9.0-alpha.8 — Update button and automatic restart

The native control window and tray now include **检查更新**. Prism checks public release metadata once after startup. When a newer complete Windows release is available, the button shows **更新至 VERSION**. Download, install and restart require your confirmation.

## First installation

Download **Prism-Standalone-0.9.0-alpha.8-win-x64.zip** and its SHA256 checksum, extract the entire folder, exit the older Prism through **退出 Prism**, then open the new EXE and correct old shortcuts once. Alpha.4–alpha.7 cannot acquire an updater button without this initial upgrade.

From alpha.8 onward the in-app updater keeps the installed executable path. Settings, wallpaper history, the local numeric usage index and prices stay in their existing stores.

## Update flow

- Public GitHub stable/prerelease version comparison; no downgrade or incomplete release offer.
- Explicit native confirmation, bounded download, GitHub asset digest and adjacent checksum verification.
- Validated extraction, embedded version/runtime verification, prepared payload and retained old-folder backup.
- Connected-page activity guard defers the restart when recognized visible work/approval/input indicators are active.
- Confirmed installation closes Prism, restarts the exact installed Codex package, switches the portable folder and starts/reconnects new Prism.
- New-startup acknowledgement; failed replacement/startup attempts restore and reopen the previous version.
- Update state/progress stays separate from connection/price/Today statistics.

Finish tasks and save drafts before confirming. The visible activity guard cannot establish that every hidden task or editor is idle. After the graceful close interval, the confirmed restart may stop remaining processes from the verified Codex package path. No unrelated application or API configuration is changed.

## Verification

130 shared + 20 standalone unit tests, companion/history/cost regressions, standalone injection/RPC/busy-state/reload/cleanup and native render/state checks. Isolated Windows tests cover actual dummy-process exit/stop/start, in-place replacement, acknowledgement and rollback, plus malformed archive rejection. They do not restart the user's actual Codex.

The build remains an unsigned Windows x64 preview. Updates require GitHub connectivity, a writable portable directory and space for staging/backup. The bundled official reference-price snapshot remains dated 2026-12-08.

**[Update tutorial](https://github.com/dandelion-fen/prism-for-codex/wiki/Updates) · [Installation](https://github.com/dandelion-fen/prism-for-codex/wiki/Standalone)**
