# Usage Statistics: Standalone Native Collection and Legacy CodexBar

## Standalone 0.9.0-alpha.1: Prism collects its own data

**CodexBar is not required.** Prism reads native local Codex token-count events and model metadata, using incremental offsets, repeated-cumulative-snapshot checks and fork-history deduplication. It scans on startup, a manual refresh, and every **30 seconds** while Prism runs. Large histories resume in bounded passes; recent modified logs take priority.

Select **Today / 今天** and all models to inspect the local calendar day. Counts appear after Codex persists usage events, not on every streamed token. Missing baselines, invalid rows, partial writes and unreadable files remain disclosed; absent usage is not assumed to be zero.

![Standalone native collector and Today filter, synthetic usage](../images/standalone-native-usage.png)

*Isolated standalone renderer capture with synthetic aggregates. The native-source label distinguishes this view from the legacy cache adapter below.*

The private incremental index is `%LOCALAPPDATA%/Prism for Codex/Standalone/usage-v1.json`. It retains numeric usage, model names, hashed IDs and offsets, not message content or raw paths. Only sanitized day/model totals reach the UI. Removing source logs removes their contributions on a later scan; this is not a permanent archive.

Reference prices live in Prism's own `pricing.json`. First run can migrate an existing compatible numeric catalog without running CodexBar; the control window also has **导入已有参考价**. New users may edit the file opened by **价格与数据目录**. Unknown prices remain `--`; the alpha does not download prices automatically. Costs are reference estimates, not provider bills or balances.

See [Standalone usage and pricing](Standalone.md#native-usage-and-reference-prices) for roots, timing, fields, privacy and limitations.

## Legacy 0.8.1: read an existing CodexBar cache

**Everything below describes the legacy Tweaks package**, which does not include the new scanner. Its refresh behavior and source paths differ from the standalone application.

Prism displays **existing local aggregates**. It is not a collector, account quota service, or substitute for CodexBar.

## First setup on Windows

This step is optional. Skip it if you only want themes, wallpapers, and visual effects.

1. Install [Win-CodexBar 0.70.0](https://github.com/nesszer/Win-CodexBar/releases/tag/v0.70.0), the reference version used with this adapter. Choose **`CodexBar-0.70.0-Setup.exe`** for the usual installed setup; the portable app and CLI-only ZIP have different installation paths.
2. Open CodexBar from the Start menu or tray, and follow its [provider setup guide](https://github.com/nesszer/Win-CodexBar#first-run) for Codex. Its account/quota setup is managed by CodexBar, not Prism. Generate or refresh its **local token/cost history** so the cache below exists. If you need an explicit native scan, see [cache recovery](#missing-stale-or-incomplete-data).
3. In Codex, open Prism's **bar chart** button. Select **Today / 今天** and **All models** initially, then press refresh to reread the cache.
4. Check the cache-update timestamp and any incomplete/stale warning before interpreting totals. Token rows can be available even if reference prices are missing.

**Expected result:** Prism shows collected token totals for the selected date/model, or an explicit missing/partial-data state. A missing Today row displays `--`; it is not replaced with a demonstration value or assumed to mean zero.

To check whether the cache exists without opening its contents, paste `%LOCALAPPDATA%\CodexBar\cost-usage` into the Windows File Explorer address bar and look for `codex-v1.json`. Do not upload that file to a public issue.

## Data source

The production Node adapter targets these fixed Windows files:

```text
%LOCALAPPDATA%\CodexBar\cost-usage\codex-v1.json
%LOCALAPPDATA%\CodexBar\model-pricing\models-dev-v1.json
```

The usage parser supports the existing **schema-6** CodexBar cache. Win-CodexBar 0.70.0 is the reference setup. Install/use a compatible CodexBar separately and refresh its usage cache first. The optional pricing file can be absent; token totals can still be shown.

The adapter rejects symlink redirection, bounds file sizes, opens files read-only, and returns sanitized day/model aggregates rather than source rows, account identifiers, or filesystem paths. It does not start a scanner or modify either cache. macOS cache discovery is not implemented.

## Inline new-chat panel

Entering a recognized new-chat welcome page mounts the overview above the native composer. It provides Today, recent 7-day, 30-day, or all-data ranges; model filtering; overview/model views; and the last 364 days in a heatmap. The default remains 7 days.

The six headline measures cover total tokens, input/output, active days, cached-input share, the most used model, and reference cost. Entering an existing conversation removes the inline panel; the separate detailed-dashboard button remains available.

![Live Windows inline usage overview showing a seven-day range and incomplete cache warning](../images/windows-live-usage.png)

*Owner-provided live Windows screenshot. **7 days / 7 天** is selected, rather than **Today / 今天**. The orange **缓存扫描尚未完成** notice means the displayed totals cover collected data only; the refresh timestamp does not make an incomplete scan complete. Refresh the local scan in CodexBar first, then reread it in Prism. The shown cost is a reference estimate. Wallpaper artwork retains its original rights.*

The detailed-dashboard and Today images below are separately labeled synthetic previews. The live package never fills missing user data with demonstration values.

## Detailed dashboard

Open the chart button or the statistics entry in **More**. The detailed view offers Today/7/30/90-day/all date ranges, model filters, totals, daily trends, a yearly heatmap, and model breakdowns. The default remains 30 days. Reads occur on home entry, dashboard open, or explicit refresh; there is no background polling.

![Detailed statistics preview with synthetic sample aggregates](../images/usage-dashboard.png)

## Today versus cumulative usage

Starting in **0.7.1**, select **Today / 今天** in either view to isolate the current calendar day in the **cache's timezone** (for example, Asia/Shanghai). It is not the UTC date or a rolling 24-hour interval. The model filter still applies. The home heatmap continues to show the last 364 days for context; the detailed charts follow the selected range.

The headline reads **Today tokens / 今日 Token** when Today is selected. Other detailed ranges are labeled **Selected-range tokens / 所选范围 Token**, avoiding confusion with a lifetime total. With no collected Today/model rows, values are `--`; an explicit zero row is still displayed as `0`. Absence of a record is not proof of no use.

![Today filter in the detailed view, synthetic data](../images/usage-today.png)

## Interpreting the numbers

- **Input includes cached input.** Do not add cached input to input a second time.
- **Total = input + output.** Reasoning tokens are a subset of output, not a request count.
- **Cache share = cached input / input**, when defined.
- **Cost is a reference estimate** using matching local standard-context model prices. Historical prices, long-context pricing, relay discounts, and actual invoices may differ.
- A nonzero reference cost below one cent can display as `<$0.01`; unknown pricing remains `--`.
- No reliable source exists here for request counts, TTFT, output speed, live context size, session/message counts, or account quota. Such fields remain unavailable rather than inferred.

## Missing, stale, or incomplete data

The UI distinguishes an unavailable cache, invalid/error state, incomplete scan, empty data, stale cache, missing Today rows, and absent pricing. Warnings are combined: an incomplete scan no longer hides an old-cache warning. A scan from the previous local day is disclosed even before 24 hours have elapsed. Unknown/future timestamps cannot be presented as fresh. The home panel displays the cache-update timestamp directly.

**Prism's refresh button only rereads the existing cache. It does not run CodexBar's scanner.** Account quota/API refresh and local token-history scanning are separate paths. A third-party API relay may prevent ChatGPT quota queries while local token scanning remains usable.

To recover missing current-day data:

1. Refresh the **local token/cost history** in CodexBar. Confirm that its cache timestamp moves to today.
2. On a Windows installation with the bundled CodexBar CLI, an explicit local-only scan can also be run from your terminal:

   ```powershell
   & "$env:LOCALAPPDATA\Programs\CodexBar\codexbar-cli.exe" cost --provider codex --period all --provider-native-only
   ```

   Adjust the executable path for your installation. This is CodexBar's own scan, not a new Prism backend permission or an API bill query. Large histories can remain marked incomplete; partial totals are not final totals.
3. Refresh the Prism panel and select **Today / 今天**. Check the cache timestamp, scan status, and chosen model before interpreting the result.

Do not alter aggregate JSON by hand to fabricate a day. For troubleshooting, preserve a private backup if needed, and never upload the cache or raw session logs to a public issue. Changing Prism appearance settings cannot refresh the source cache.

For HTTP development previews, usage is read through the local loopback service. Direct-file preview cannot read disk automatically; its optional cache import processes a user-selected file in memory. Those preview contexts are separate from Codex, and imported snapshots are not persistent or bundled in releases.
