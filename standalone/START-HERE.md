# Prism for Codex — Standalone Windows Preview

Version **0.9.0-alpha.4**, Windows x64. This local build adds verified official Standard reference prices without requiring an imported catalog. It retains the alpha.3 daily historical costs, redesigned alpha.2 window/icon and independent loader/collector from alpha.1. The legacy 0.8.1 Tweaks package remains available separately.

## Redesigned control window

The home window shows connection, Today tokens, input/output totals, local collection state and last update in separate cards. **连接 Codex / 重新连接**, **暂停增强 / 恢复增强**, and **刷新** are the primary controls. **数据目录**, **导入参考价** and **使用说明** are shortcut cards. **活动记录** expands recent unique events; unchanged periodic scans no longer flood the activity list. Price-import notifications do not replace the connection state. The custom title bar supports dragging, resizing, maximize/restore, minimize, and close-to-tray; **退出 Prism** exits completely.

The EXE, tray and shortcut share a code-drawn Prism icon with 16–256 px variants. Native layout/render checks cover 100%, 125%, 150% and 200% logical scales. Stop an older Prism instance before launching this version; the single-instance mutex intentionally prevents overlapping collectors/loaders.

## Start / 启动

1. Extract the entire folder to a permanent writable location. Keep `Prism.exe`, `app/`, and `runtime/` together.
2. Quit **Codex Tweaks** from its tray menu. CodexBar is not needed. Keep the old packages and settings as a rollback option.
3. Open **Prism.exe**. Prism uses its bundled Node runtime; no npm, Node installation, Tweaks, or CodexBar installation is required.
4. If Codex is closed, Prism starts it with a loopback-only debugging connection. If Codex is already running with no connection, save your work and exit Codex completely, then click **连接 Codex**. Prism never kills an active chat.
5. Use the existing palette, chart, shuffle/history, and pause buttons inside Codex. The control window can close to the tray. Exit Prism from its window/tray to stop enhancement without closing Codex.

首次迁移请从托盘退出 Tweaks，再打开 Prism。旧连接 9335 可以在确认属于本机 Codex 后临时复用；干净启动使用 Prism 自己的 9346 端口。Prism 不会启动 Tweaks 或 CodexBar。

## Features

The existing themes, glass effects, optical field, task lighting, local wallpapers, Alcy random downloads/history, loaded-message tools and configuration import/export run in the actual Codex window. Existing renderer settings and IndexedDB wallpapers normally remain available because the same Codex origin and storage keys are used; preview/browser contexts are separate. Do not clear Codex site data to migrate.

**Native usage** scans `%CODEX_HOME%/sessions` and `archived_sessions`, or `~/.codex` when CODEX_HOME is unset. It processes token-count events and model metadata, not account/quota APIs. It scans on start, on refresh, and every **30 seconds** while Prism is running. The newest modified logs are prioritized; the first large history scan can span several passes. Counts update when Codex actually writes usage events, not during every streamed token.

Prism keeps a private incremental index under `%LOCALAPPDATA%/Prism for Codex/Standalone/usage-v1.json`. The index stores hashed source/session identifiers, offsets, model names and numeric usage; no chat text, prompts, tool arguments, keys or raw paths. Only day/model totals reach the renderer. Fork copies and repeated cumulative totals are deduplicated. Deleting source logs removes their contributions on a later scan, so export a private backup if you need to retain those statistics. Logs with missing baselines, malformed token rows, incomplete writes or unsupported layouts are disclosed as incomplete.

## Reference prices / 参考费用

Open the chart icon **Prism 用量统计** inside Codex (or **打开详细用量统计** on the new-chat overview). Set **日期范围** to **最近 7 天 / 最近 30 天 / 最近 90 天 / 全部记录**. **每日用量与参考费用** lists recorded dates newest first, with totals and per-day reference costs. More than 30 recorded dates are paginated; **较早记录** opens earlier dates. The model filter applies to both the range total and daily rows. The compact homepage overview also supports **7 天 / 30 天 / 全部**.

Token statistics work without a price table. If some rows lack a price, the card displays **已知参考费用** and explicitly excludes unpriced usage; individual partial day/model sums are marked **已知部分**. A fully unpriced selection displays `--`, whereas a known zero cost displays `$0.00`. Missing prices no longer hide other known costs in the same historical range. The current local catalog is applied to collected historical tokens; historical price changes and actual invoices are not reconstructed.

Prism embeds a manually verified **2026-12-08** price snapshot for `gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6-astra`, `gpt-6.1-sol`, `gpt-5.6-sol` and `gpt-5.5`. These exact IDs use the official **Standard / short-context** input, cached-input and output rates before any existing local rates. The detailed usage page shows the verification date and a link to [OpenAI pricing](https://developers.openai.com/api/docs/pricing). Model-page sources for GPT-5.5 and GPT-5.6 Sol are recorded in `standalone/official-prices.js`.

No live price fetch, API key or CodexBar installation is needed for those models. Historical usage is recalculated from existing collected tokens. This estimate does not infer actual speed tiers, long-context requests, cache writes, tools, regional processing or historical tariff changes from daily token aggregates. `codex-auto-review` has no verified public standalone price in this snapshot; it remains unpriced and does not hide known costs.

Other exact model IDs may use existing local reference rates. On the first run with an empty Prism price table, Prism tries to migrate an existing local reference catalog once. You can also click **导入参考价** in Prism, or run `Import-Existing-Prices.ps1`. This optional operation copies model IDs and numeric rates into Prism's own `pricing.json`; it does not start or require CodexBar afterward. Existing price files are preserved by the built-in official-price resolver.

For new installations, open **数据目录** and edit `pricing.json`:

```json
{"version":1,"models":{"YOUR-MODEL":{"input":2,"cache_read":0.2,"output":10}}}
```

Values are **example USD rates per million tokens**, not a price claim. Enter rates for other exact model IDs; the six verified models above always use the bundled official reference rates in this build. Cached input is included in input; reasoning is included in output. Local reference estimates are not provider invoices and can differ with historical, relay, tier or long-context pricing. There is no automatic pricing download in this preview.

When upgrading, exit the running Prism via **退出 Prism** before opening the new EXE. The window X only hides it in the tray. Check the version in the control window and usage dialog. Older Start-menu/pinned shortcuts may still launch an older folder even if a desktop shortcut was updated; point them at the new EXE. A desktop `Codex + Prism` shortcut from the old Tweaks setup can be retargeted to the standalone EXE after backing it up.

## Connection and permissions

Prism's own Windows connector checks the installed Codex executable and the debug listener's owning process before connecting. It refuses to attach to a non-loopback listener or to run alongside Tweaks. It does not patch Codex application files, read API-key settings, or bypass account login or application permissions. The loopback DevTools connection can control the local Codex page; use a trusted build and keep the listener local. This is an unofficial application and is not supported or endorsed by OpenAI.

The renderer bridge exposes only usage totals and the existing Alcy wallpaper operations. Chat messages and local pictures are not uploaded. Requesting a new Alcy wallpaper contacts `https://t.alcy.cc/`; browsing/restoring cached history does not. Remote page navigation and subframes are not granted the bridge.

## Build from complete source

Corresponding source is included in `source/`. On Windows x64, with the verified official Node 24.14.0 binary, run `npm ci --include=dev --ignore-scripts`, `node --test standalone/*.test.js`, and `node scripts/build-standalone.cjs`. The repository's existing tests still apply. Complete Node license text and upstream notices are included. The launcher source uses Windows .NET Framework; the bundled runtime's checksums are recorded in `BUILD-INFO.json`.

The combined Prism code remains GPL-3.0-only with the existing upstream credits. Node and other third-party components retain their own licenses. The reference Windows Codex build was checked first through its existing connection and later through a new Codex process on Prism's port 9346, with the standalone renderer loaded and Tweaks/CodexBar stopped. This establishes that setup, not every host version or startup condition; isolated browser checks alone do not prove compatibility.
