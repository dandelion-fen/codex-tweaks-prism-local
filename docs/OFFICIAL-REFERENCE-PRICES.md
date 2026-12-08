# Official Standard reference prices — 0.9.0-alpha.4

The December 8, 2026 investigation found a deployed-version mismatch: the desktop shortcut pointed to alpha.3 while the Start-menu Prism shortcut still pointed to alpha.2. A separate legacy Codex + Prism shortcut invoked the Tweaks launcher. The running alpha.2 host therefore retained the pre-fix all-or-nothing cost display.

The native collector now resolves six exact model IDs against an embedded verified price snapshot before consulting an optional existing local catalog. No network request, API key, account setting or additional app is involved. Existing `pricing.json` remains intact. Unknown IDs, including `codex-auto-review`, are not silently mapped to another model or counted as free. Shared views preserve known subtotals and list unpriced models. The usage dialog now shows its actual loaded build version and the price verification date.

## Snapshot provenance

Checked **2026-12-08**, USD per million text tokens, **Standard / short context**:

| Exact model | Input | Cached input | Output | Source |
| --- | ---: | ---: | ---: | --- |
| gpt-6.2-astra | 8 | 0.4 | 40 | [Official pricing](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en) |
| gpt-6.2-sol | 2 | 0.1 | 10 | [Official pricing](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en) |
| gpt-6-astra | 10 | 1 | 50 | [Official pricing](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en) |
| gpt-6.1-sol | 2 | 0.1 | 10 | [Official pricing](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en) |
| gpt-5.6-sol | 5 | 0.5 | 30 | [Official model page](https://developers.openai.com/api/docs/models/gpt-5.6-sol) |
| gpt-5.5 | 5 | 0.5 | 30 | [Official model page](https://developers.openai.com/api/docs/models/gpt-5.5) |

Historical days use these current reference rates, not reconstructed historical tariffs or invoices. Daily aggregates do not identify per-request long-context premiums, speed tiers, cache-write quantities, tools, regional processing or other charges. See `standalone/official-prices.js` for the editable snapshot and exact-match resolver. This build does not automatically fetch new rates.

Regressions cover historical calculations without a local catalog, official precedence over outdated local rates, preservation of local settings, unknown model IDs, partial historical costs, price-source rendering and the injected renderer's version/date/cost metadata. Switching the active host still requires exiting the older Prism instance; building a new folder alone does not hot-replace it.

## Local verification

After the user exited alpha.2, alpha.4 was started and verified against the actual Codex page on the loopback connection. Its own usage dialog reported alpha.4, displayed an official source/date, a numeric estimate and historical daily cost rows. The verification read only Prism's widget metadata/booleans and did not copy chat text or private usage amounts into the repository. Shared tests (126), standalone tests (12), historical-cost and legacy usage browser regressions, standalone RPC/injection/reload/cleanup and native layout/state checks passed. The local build has not been published as a GitHub release.
