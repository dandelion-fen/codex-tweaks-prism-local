# Historical reference costs — 0.9.0-alpha.3

Historical tokens were present in the native index. A mix of priced and unpriced models made the entire range's reference cost display `--`, although the aggregator had retained the known numeric subtotal. Today could still show a cost because its selected rows all had prices.

The shared summary now carries pricing coverage and numeric totals at range, model and day levels. Homepage and detail cards retain known reference costs and label them as partial when needed. Daily and model rows distinguish a partial subtotal, entirely unknown pricing and a known zero. Unknown models are not assigned fabricated rates or silently counted as free.

The detailed usage dialog adds a newest-first daily token/cost table. Its date and model filters match the totals. At most 30 recorded dates render per page, with earlier/newer controls; absent dates are not fabricated as zero-cost rows. Narrow windows keep date, token and cost columns visible. Existing history data, collector schema, local prices and wallpaper storage are unchanged. Current local rates estimate past usage; this is not historical rate-versioning or billing.

Regression coverage includes mixed historical prices, fully unknown prices, real zero prices, Today and historical ranges, model filtering, pagination, narrow windows and cleanup. Fixtures use synthetic data and make no network requests. Run `npm run test:usage-history-cost` for the focused UI regression.

Validation passed: 126 shared unit tests, the focused historical-cost browser regression, homepage component and Today regressions, the existing detailed usage/import regression, standalone injection/RPC/reload/cleanup, and native dashboard layout/state checks. The new executable is a local alpha.3 build; deploying its files does not hot-replace a running alpha.2 host.
