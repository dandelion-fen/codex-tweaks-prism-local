Prism 0.7.1 adds **Today / 今天** filtering in the home overview and detailed usage dashboard. Today follows the cache timezone, and model filtering remains available. Missing current-day/model records show `--`; explicit recorded zeros remain `0`.

Incomplete-scan, stale-cache, and missing-today notices are displayed together. The home view exposes the cache timestamp, and both views explain that refreshing Prism only rereads the cache. For current data, run CodexBar's local token-history scan first; account quota refresh is a separate operation. The English Wiki includes recovery steps and the optional CodexBar CLI command.

Validation: 122 unit tests; a dedicated Today/UTC-boundary/DST/missing-data regression; existing usage, home-component, and new-chat integration suites; and synthetic documentation captures. The update introduces no backend access, permissions, dependencies, or automatic scans.

Install the attached ZIP using Codex Tweaks, compile/enable `ct-prism-local`, and review the current revision's normal Node trust prompt. A repository update does not replace your currently installed copy automatically. This remains a prerelease; live-client acceptance for the new controls is separate from isolated browser tests.

Based on Obsidian Prism by RMvdesi with selected Agy Powertools components, **GPL-3.0-only**. Complete corresponding source and notices are included. Documentation images use synthetic data; no private cache or session history is published.
