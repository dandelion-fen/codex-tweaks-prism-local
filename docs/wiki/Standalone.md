# Standalone Prism for Codex on Windows

**Version: 0.9.0-alpha.1 · Windows x64 · development preview**

Prism now has its own loader, tray application, bundled runtime and native local token collector. **No Codex Tweaks, CodexBar, separate Node installation, npm, or Git is needed to run the portable build.** You still need the installed Codex desktop app and its normal account/API setup.

## 1. Download and extract

Open the **[0.9.0-alpha.1 release](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/tag/v0.9.0-alpha.1)** and download:

- **`Prism-Standalone-0.9.0-alpha.1-win-x64.zip`** — portable application, bundled runtime, legal notices, English/Chinese guides, and corresponding source.
- **`Prism-Standalone-0.9.0-alpha.1-win-x64.zip.sha256`** — checksum for the exact ZIP.

Extract the whole ZIP to a permanent folder. Inside it, keep `Prism.exe`, `app/`, and `runtime/` together. Do not run the EXE from inside the compressed ZIP, copy it by itself, or import this ZIP into Tweaks.

**Expected result:** you can see `Prism.exe`, `START-HERE.md`, `快速开始.md`, and the two runtime folders.

## 2. First migration from Tweaks

1. Exit **Codex Tweaks** using its tray menu. Closing its window alone may leave it running.
2. CodexBar can be closed. Keep the old packages and settings until you are satisfied with the independent version.
3. Do not delete Codex browser storage. Prism reuses the same settings key and IndexedDB images in the actual Codex origin.
4. Open **Prism.exe**.

The standalone loader checks for a running Tweaks frontend/backend and asks you to exit it before connecting. It does not uninstall or rewrite your old setup.

## 3. Connect Codex

| Current state | Action | Expected result |
| --- | --- | --- |
| Codex is fully closed | Open Prism.exe | Prism attempts to launch Codex with its own loopback connection |
| Codex already has a verified local connection | Click **启动 / 连接 Codex** | Prism attaches and its controls appear |
| Codex is running without a local connection | Save work, quit Codex including its tray process, then click **启动 / 连接 Codex** | Codex starts with a usable connection; your active chat is not force-closed |
| Tweaks is still running | Exit it from the tray, then click **启动 / 连接 Codex** | The standalone loader can take over |
| A port belongs to another program or listens beyond loopback | Resolve that conflict first | Prism refuses that connection rather than attaching to it |

New launches use port **9346**. During migration, an existing **9335** connection can be reused only after checking that its listener belongs to the installed Codex executable and Tweaks is stopped.

**Success is more than a status label:** the palette, usage, shuffle/history and pause controls must appear and respond in Codex. A newer Codex process on port 9346 and the standalone 0.9.0-alpha.1 renderer were verified on the reference machine after the user's reconnect. This is not a promise of compatibility with every host build.

## 4. Control window and daily use

| Label | Meaning |
| --- | --- |
| **启动 / 连接 Codex** | Start/reconnect Codex or resume the visual loader |
| **刷新用量** | Run a native local usage scan now |
| **停止视觉增强** | Remove the injected UI while retaining the standalone collector |
| **价格与数据目录** | Open Prism's own private data folder |
| **导入已有参考价** | Copy valid numeric prices from an existing local reference catalog, if available |
| **使用说明** | Open the bundled English guide |
| **退出 Prism** | Remove the enhancement and stop Prism's background process; leave Codex running |

Open **Prism.exe** for daily use. Closing its control window leaves the app in the system tray; double-click the tray icon to reopen it. The standalone executable also prevents duplicate tray instances.

![Native usage overview in the standalone isolated preview](../images/standalone-native-usage.png)

*Isolated renderer capture with synthetic usage. The native-source label and Today filter are implemented controls, not real account totals.*

Use the same [appearance, wallpaper and conversation controls](Usage.md) as before. No daily package compilation, npm install, or separate CodexBar scan is needed.

## Native usage and reference prices

Prism scans **native Codex usage events** on start, on a manual refresh and every **30 seconds** while running. The roots are `CODEX_HOME/sessions` and `CODEX_HOME/archived_sessions`, or `~/.codex` when CODEX_HOME is unset. The newest modified logs are processed first; large histories resume across bounded passes.

The collector extracts timestamp, model and numeric token-count metadata. It deduplicates repeated cumulative snapshots and copied fork history. Raw log bytes are read locally; message text, instructions, tool arguments, credentials and raw paths are not retained in the numeric index or sent to the renderer. The UI receives day/model aggregates.

- **Today** is the local calendar day in the collector's timezone, not a rolling 24-hour window.
- New usage appears only after Codex writes a usage event. A streaming reply can be ahead of the persisted counts.
- Missing baseline/invalid rows, partial writes and unreadable files remain disclosed; unknown usage is not presented as an invented zero.
- Deleting a source log removes its contribution on a later scan. This index is not a permanent archive.
- Model rates are optional and stored in Prism's own `pricing.json`. First startup can migrate an existing compatible numeric price catalog without launching CodexBar. Missing rates display `--`.
- Rates are USD per million tokens; cached input is included in input, reasoning is included in output. Values are reference estimates, not API relay bills, account balances, quota, or request timing.
- The alpha does not download prices automatically. Open **价格与数据目录** to edit your own rates; the bundled guide includes a clearly labeled example.

## What is stored

```text
%LOCALAPPDATA%/Prism for Codex/Standalone/
  usage-v1.json    private incremental numeric usage index
  pricing.json     optional model reference rates
```

Appearance and pictures remain in Codex's browser storage. Configuration export does not include wallpaper pixels or the private usage index. Do not upload the index or raw logs to a public issue.

Requesting a new Alcy wallpaper contacts the service. Viewing/restoring saved history is offline. See [Wallpapers](Wallpapers.md) and [Privacy and Permissions](Privacy-and-Permissions.md).

## Update, remove, or roll back

**Update:** exit Prism from its tray menu, extract the new portable build, then open its executable. Keep the app's local data if you want to retain the numeric index and prices. This preview has no automatic updater.

**Remove:** exit Prism, then delete only the extracted portable folder. User data and Codex pictures/settings are separate; keep or remove them deliberately.

**Rollback:** exit standalone Prism before starting your previous Tweaks setup. [Legacy 0.8.1 installation](Installation.md) is retained. The standalone release does not remove older releases or uninstall the old tools.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Windows cannot find runtime files | Extract the whole ZIP; keep app/ and runtime/ beside Prism.exe |
| No Codex installation found | Install/open Codex normally for the same Windows user |
| Message asks to exit Tweaks | Quit both its frontend and backend via its normal tray exit |
| Codex is open, but no connection | Save work and quit it completely; reconnect through Prism |
| Connected but no controls | Check for another loader, use stop/resume once, and report exact Codex version if it persists |
| Today is missing | Refresh in Prism, choose Today and all models; check whether Codex has written usage events |
| Historical totals are incomplete | Let pending scans continue; older missing cumulative baselines cannot be reconstructed by refreshing |
| Cost is `--` | Add rates or import an existing numeric price catalog; token totals do not require prices |
| Old pictures are missing | Confirm this is the same Codex origin/profile; preview profiles have separate storage |

## Validation and support boundary

Reference: Windows x64, Codex **26.1201.5006.0**, standalone **0.9.0-alpha.1**. The build remains an unsigned alpha. ARM64/macOS/Linux and other Codex builds are not established by this test.

135 unit tests, isolated CDP injection/reload/cleanup, native Today totals, retained settings/wallpaper, and offline restoration of an existing history item were checked. See the [complete validation record](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/STANDALONE-VALIDATION.md). Report only sanitized error text and versions; avoid sharing chats, indexes or keys.
