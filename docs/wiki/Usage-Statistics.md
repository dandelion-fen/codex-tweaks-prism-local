# Usage Statistics and CodexBar

Prism displays **existing local aggregates**. It is not a collector, account quota service, or substitute for CodexBar.

## Data source

The production Node adapter targets these fixed Windows files:

```text
%LOCALAPPDATA%\CodexBar\cost-usage\codex-v1.json
%LOCALAPPDATA%\CodexBar\model-pricing\models-dev-v1.json
```

The usage parser supports the existing **schema-6** CodexBar cache. Win-CodexBar 0.70.0 is the reference setup. Install/use a compatible CodexBar separately and refresh its usage cache first. The optional pricing file can be absent; token totals can still be shown.

The adapter rejects symlink redirection, bounds file sizes, opens files read-only, and returns sanitized day/model aggregates rather than source rows, account identifiers, or filesystem paths. It does not start a scanner or modify either cache. macOS cache discovery is not implemented.

## Inline new-chat panel

Entering a recognized new-chat welcome page mounts the overview above the native composer. It provides recent 7-day, 30-day, or all-data ranges; model filtering; overview/model views; and the last 364 days in a heatmap.

The six headline measures cover total tokens, input/output, active days, cached-input share, the most used model, and reference cost. Entering an existing conversation removes the inline panel; the separate detailed-dashboard button remains available.

![Inline overview with synthetic sample aggregates](../images/home-usage.png)

*The example numbers in this documentation screenshot are synthetic fixtures. The live package never fills missing user data with those fixtures.*

## Detailed dashboard

Open the chart button or the statistics entry in **More**. The detailed view offers date/model filters, totals, daily trends, a yearly heatmap, and model breakdowns. Reads occur on home entry, dashboard open, or explicit refresh; there is no background polling.

![Detailed statistics preview with synthetic sample aggregates](../images/usage-dashboard.png)

## Interpreting the numbers

- **Input includes cached input.** Do not add cached input to input a second time.
- **Total = input + output.** Reasoning tokens are a subset of output, not a request count.
- **Cache share = cached input / input**, when defined.
- **Cost is a reference estimate** using matching local standard-context model prices. Historical prices, long-context pricing, relay discounts, and actual invoices may differ.
- A nonzero reference cost below one cent can display as `<$0.01`; unknown pricing remains `--`.
- No reliable source exists here for request counts, TTFT, output speed, live context size, session/message counts, or account quota. Such fields remain unavailable rather than inferred.

## Missing, stale, or incomplete data

The UI distinguishes an unavailable cache, invalid/error state, incomplete scan, empty data, stale cache, and absent pricing. Refresh CodexBar first, confirm the expected cache paths, then refresh Prism. Changing Prism settings does not trigger a cache scan.

For HTTP development previews, usage is read through the local loopback service. Direct-file preview cannot read disk automatically; its optional cache import processes a user-selected file in memory. Those preview contexts are separate from Codex, and imported snapshots are not persistent or bundled in releases.
