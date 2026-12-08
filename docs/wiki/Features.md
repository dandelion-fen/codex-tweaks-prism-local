# Features and Limits

| Area | Available | Scope / limitation |
| --- | --- | --- |
| Standalone loader | Prism.exe, tray controls, bundled runtime and own local Codex bridge | Windows x64 alpha; keep Tweaks stopped; validate each Codex build |
| Native dashboard | Dark card layout, custom title bar, activity toggle, version label and original Prism icon | X hides to tray; exit fully before upgrading |
| Reference costs | Six verified official Standard entries, partial known subtotals and daily cost history | Current-price reference estimate; unsupported IDs remain unpriced |
| Native collection | Incremental local token events, 30-second/start/manual scans and fork deduplication | Standalone only; missing historic baselines remain partial; no account or billing API |
| Palettes | Four upstream-derived palettes plus automatic mode | Native host structure and fonts differ from Antigravity; no pixel-identical claim |
| Materials | Facets, glass, highlights, graphite controls, configurable opacity/blur | Selectors can require updates after a Codex release |
| Optical field | Glyph/refraction field, pointer aura, wakes, click ripples | Dedicated local canvas; bounded rendering and 2D fallback |
| Spectral edge | Composer rim, local glass light, pointer reflection | Main composer only; not every window edge |
| Motion | Upstream-derived spring curves, pause/idle/visibility behavior | Reduced motion and reduced transparency are respected |
| Task beams | Composer perimeter and sidebar sweep/pulse; five palettes | Reads verified visible activity indicators; no guessed invisible state |
| Local wallpaper | PNG/JPEG/WebP; position, fit, opacity, blur, dimming | Static images only; bounded file/pixel size |
| Random wallpaper | User-requested [Alcy](https://t.alcy.cc/) download; six categories, cancel, restore local | Network only on request; third-party availability and rights apply |
| Random history | Hover/arrow expansion, persistent thumbnails, click to restore offline | Recent 30 distinct pictures / 64 MiB; oldest evicted, original local image backed up separately |
| Inline usage | New-chat overview, six metrics, Today/model/date filters, 364-day heatmap | Standalone uses native collection; legacy 0.8.1 reads CodexBar; yearly heatmap stays historical when Today is selected |
| Detailed usage | Today/date/model filters, daily token/cost table with pagination, trends, heatmap, model table and cache ratio | No request timing, account quota, or provider-bill data; no zero is invented for a missing Today record |
| Message tools | Literal search, jump, Markdown export | Currently loaded visible user/assistant messages only |
| Configuration | Local persistence, import/export, defaults, pause | Configuration export does not include wallpaper pixels |

## Deliberately absent capabilities

This release does not add account switching, quota automation, proxy/SSH/WSL management, a context-capacity bottle, model period tables, thought translation, pixel companions, video/GIF wallpapers, remote fonts/scripts, or Antigravity file/browser commands.

It does not replace Codex's send, attachment, permission, branch, or model-selection workflows. It does not provide hidden request-level data or fabricate missing session/message/request counts.

## Version history

- **0.1:** original local appearance package.
- **0.2:** upstream-derived Prism palettes, materials, optics, and motion under GPL-3.0-only.
- **0.3:** wave propagation and pointer interaction.
- **0.4:** spectral composer edge, task beams, and loaded-message tools.
- **0.5:** authorized Node adapter and detailed CodexBar aggregate dashboard.
- **0.6:** explicit random wallpaper request/cancellation and local restore copy.
- **0.7:** inline new-chat statistics and shared aggregation. The publishing source also includes a public window-controls-overlay backing adaptation.
- **0.7.1:** calendar-day Today filtering in both views, combined stale/incomplete/missing-today notices, visible home cache timestamp, and scan-versus-reread guidance. No new backend access.
- **0.8.0:** persistent bounded Alcy image history, hover/arrow/keyboard/touch access, offline restoration, legacy-current-image preservation, and explicit provider documentation.
- **0.8.1:** omit development-only dependencies from live Tweaks installs; verify separate build/Node-start installation and document Windows `EPERM` recovery.
- **0.9.0-alpha.1:** independent Windows loader/tray/runtime and native collection.
- **0.9.0-alpha.2:** redesigned native control window and Prism application icon.
- **0.9.0-alpha.3:** known historical subtotals and daily reference-cost rows.
- **0.9.0-alpha.4 (current):** verified official Standard price snapshot, visible build/source/date and updated standalone-first publication.

For source-by-source attribution and earlier validation notes, see `PORTING.md`, `NOTICE`, and `LOCAL_NOTICES.md` in the main repository. Historical preview tests are separate from live-client acceptance.
