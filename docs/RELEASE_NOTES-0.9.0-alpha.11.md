# Prism 0.9.0-alpha.11 — Readable native window buttons

The Windows minimize, maximize/restore and close symbols could remain dark while Prism displayed a dark palette. This release aligns the native host appearance with explicit Prism themes on the verified Codex build.

- **外观 → 界面配色 → 窗口按钮随主题适配** is enabled by default. Dark palettes receive light native symbols; light palettes receive dark native symbols.
- Pause, automatic theme, switch-off and normal disconnect restore the prior Codex appearance mode. A later manual host selection is preserved.
- Rapid changes are serialized. A same-origin lease coordinates windows, and a bounded enum-only marker retains the baseline across reload/forced termination for the next compatible connection.
- The adapter only accesses Codex's `appearanceTheme` setting; it does not patch installation files or replace native window buttons. This persisted host setting affects all Codex windows while managed.

Verified host: Windows x64, Codex package **26.1201.5006.0**, reporting **Codex Desktop/26.1201.41126**, exact tested renderer entry. Unknown or changed builds preserve native behavior; later Codex versions may need an adapter update. A crash/forced termination cannot guarantee immediate restoration: reconnect a compatible Prism, or select the desired mode in Codex Settings → Appearance → Theme.

The draggable/minimized toolbar, companions, seasons, wallpaper history, local usage collection and reference estimates remain available. Existing appearance and wallpaper storage are reused.

Download the complete **Prism-Standalone-0.9.0-alpha.11-win-x64.zip** and its SHA256 file. Existing alpha.8+ users can use the confirmed **检查更新** flow after completing active tasks. This local reference update reuses the already-running Codex connection and does not restart Codex.

Validation: **173 unit tests**, native-caption browser regression, toolbar/companion/history regressions and standalone CDP/RPC/reload/cleanup checks. A live reference client separately verified the native contrast correction. Actual native minimize/maximize/close actions were not invoked during verification. The build remains an unsigned Windows x64 alpha with the verified bundled Node runtime and corresponding source.
