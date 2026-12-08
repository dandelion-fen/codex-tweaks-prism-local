# Prism for Codex 0.9.0-alpha.4 — Standalone Windows preview

This release supersedes alpha.1 as the recommended download and includes the locally developed alpha.2–alpha.4 improvements. **No Tweaks, CodexBar, separate Node installation, npm or Git is needed to run it.**

## Download and start

Download **Prism-Standalone-0.9.0-alpha.4-win-x64.zip** and its SHA256 checksum. Extract the entire folder and open **Prism.exe**, keeping **app/** and **runtime/** beside it. The portable ZIP includes the runtime, legal notices, English/Chinese guides and complete corresponding source.

**Upgrade:** exit the old Prism through **退出 Prism**; X only hides it in the tray. Open the new EXE and update all desktop, Start-menu and pinned shortcuts. Confirm **0.9.0-alpha.4** in the native window and usage dialog. Existing themes, wallpaper history, numeric index and local price files are preserved. An existing verified Codex connection can be reused.

## Included changes

- New native dark dashboard, card layout, custom title bar, collapsible activity and an original multiresolution Prism icon used by EXE/tray/shortcuts.
- Separate connection status and price notifications; duplicate activity suppression; Today/input/output/collection metadata.
- Known historical cost subtotals remain visible with unpriced models. Daily usage/cost table supports date/model filters, newest-first records and pagination.
- Embedded **2026-12-08** official **Standard / short-context** prices for six exact IDs: gpt-6.2-astra, gpt-6.2-sol, gpt-6-astra, gpt-6.1-sol, gpt-5.6-sol and gpt-5.5.
- Price-source/date and loaded build shown in statistics. Official resolution preserves existing local catalogs.
- Current README/Wiki/screenshots/download links and source metadata now use alpha.4. Old release tags remain available.

Unknown IDs such as **codex-auto-review** are separately unpriced; no model rate is invented. Historical usage uses current reference prices, not actual historical tariffs, speed tiers, long-context/cache-write/tool fees or relay invoices. The price snapshot is bundled, not automatically fetched.

## Verification

- **126 shared + 12 standalone unit tests passed.**
- Historical-cost, Today, homepage/detail, source/import and standalone injection/RPC/reload/cleanup browser checks passed.
- Native render/state checks at **100%, 125%, 150%, 200%** passed.
- **Alpha.4 was verified in the actual reference Windows Codex installation** on its own loopback port 9346, displaying an estimate and historical daily cost rows.
- Official Node **24.14.0** binary checksum verified; complete source and licenses included. Private logs, indexes, credentials and test profiles excluded.

This remains an **unsigned Windows x64 alpha**. Reference Codex build: **26.1201.5006.0**. Other builds, Windows ARM64, macOS and Linux require separate validation. Earlier incomplete cumulative baselines remain explicitly partial.

**[Installation](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Standalone) · [Usage and prices](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Usage-Statistics) · [Validation](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/STANDALONE-VALIDATION.md) · [Changelog](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/CHANGELOG.md)**
