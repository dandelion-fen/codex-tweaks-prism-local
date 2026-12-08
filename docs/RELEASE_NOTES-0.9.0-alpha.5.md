# Prism 0.9.0-alpha.5 — Windows preview

Prism is a portable companion for Codex Desktop with a native control window, themes, wallpaper history, conversation tools and local token/reference-cost statistics.

## Install

Download **Prism-Standalone-0.9.0-alpha.5-win-x64.zip** and its SHA256 checksum. Extract the entire folder and open **Prism.exe**, keeping **app/** and **runtime/** beside it. Codex must already be installed with its normal sign-in/API configuration.

For an update, click **退出 Prism** in the running instance, open the new EXE and update all shortcuts. The window X only hides it in the tray. Check **0.9.0-alpha.5** in the native window and statistics dialog.

## This update

- Prism-focused README, Wiki, installation, FAQ, troubleshooting, issue templates and release descriptions.
- Updated English/Chinese guides inside the portable folder.
- Prism-only statistics-panel branding and clearer application status messages.
- Removed obsolete manager setup pages and screenshots from current documentation.
- Preserved themes, wallpaper history, local settings, numeric usage and official reference-price behavior.

Prism includes six official Standard / short-context reference entries verified **2026-12-08**. Historical known costs remain visible beside separately unpriced IDs. Fees are reference estimates, not invoices; the snapshot is bundled and does not automatically fetch new prices.

## Verification and scope

The update repeats the **126 shared + 12 native unit tests**, focused usage/history browser regressions, renderer injection/RPC/reload/cleanup and native layout checks. The alpha.4 implementation's actual reference connection and historical costs were previously verified; alpha.5 preserves that behavior while updating presentation.

This remains an **unsigned Windows x64 alpha**. Reference Codex build: **26.1201.5006.0**. Other builds and platforms need separate acceptance. The portable ZIP includes the runtime, legal notices and corresponding source; private logs, indexes and credentials are excluded.

**[Install Prism](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Installation) · [Daily use](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Daily-Use) · [Statistics](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Usage-Statistics)**
