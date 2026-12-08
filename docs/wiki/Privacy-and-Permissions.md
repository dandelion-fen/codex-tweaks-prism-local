# Privacy, Permissions, and Licensing

## Standalone 0.9.0-alpha.4

The standalone executable and bundled Node runtime run as your Windows user. Its own loopback DevTools connection can control the local Codex page; the connector verifies the installed Codex executable and listener ownership. It refuses to attach to a non-loopback listener or to run alongside Tweaks. It does not patch Codex app files, change login/API settings, or read API-key configuration.

Native statistics read raw bytes under `CODEX_HOME/sessions` and `archived_sessions` (default `~/.codex`) to extract timestamp/model/token metadata. Message text, instructions, tool arguments, keys and raw paths are not retained in the private index or sent to the renderer. The index contains numeric usage, model names, hashed identifiers and offsets under `%LOCALAPPDATA%/Prism for Codex/Standalone`. Only day/model totals cross the renderer bridge.

Prism scans at startup, manual refresh and every 30 seconds. It may read an existing local numeric price catalog once to migrate valid rates into its own `pricing.json`; this does not launch or subsequently require CodexBar. There is no automatic pricing download. Removing a log removes its contribution on a later scan. Do not upload the private index or raw logs to issues.

The standalone bridge exposes usage totals and the same fixed Alcy wallpaper operations, not general filesystem or shell access. Wallpaper/configuration storage remains in Codex's origin. New random wallpapers contact Alcy; existing cached history restores offline. Those image-validation/storage/attribution limits below are shared by both builds. See [Standalone](Standalone.md).

The official reference price snapshot is bundled and performs no network request or account lookup. Existing local price files are preserved. Other unverified model IDs remain separately unpriced.

## Legacy 0.8.1 Tweaks backend

The Node trust and fixed CodexBar cache adapter described below apply to the legacy package, not the standalone collector.

## Review Node trust before enabling

Prism declares a Node backend for fixed CodexBar reads and explicit random-image downloads. **Tweaks' Node authorization grants full code execution as the current user.** It is not an operating-system sandbox restricted to the resources described below. Review the source and the exact revision you enable.

Source or build changes can require renewed trust. Use the normal Tweaks permission prompt. Do not modify authorization files or enable automatic trust just to bypass review.

## What the current implementation accesses

| Component | Access |
| --- | --- |
| Renderer | Owned appearance elements/styles, host theme/activity indicators, local pointer input for effects |
| Message tools | Loaded visible user/assistant DOM bodies, only when those tools are opened; export is a user-requested local download |
| Statistics Node adapter | Two fixed read-only CodexBar cache paths; sanitized daily/model aggregates and reference prices |
| Random-image Node adapter | Fixed HTTPS metadata endpoint and validated same-origin raster-image paths, on a user request |
| Preview server | Loopback-only static preview assets plus explicit local usage/image API endpoints |

The Node statistics implementation does not read raw chat logs, credentials, accounts, or SQLite databases. Pointer coordinates are used for local animation and are not retained or uploaded.

## Local storage

- Small settings: localStorage key `codex-tweaks:prism-local:v1`.
- Current picture, preserved local-restore picture, and bounded random-wallpaper history: the app origin's IndexedDB. History retains up to 30 distinct full pictures plus thumbnails within 64 MiB; current/local-backup slots are separate. Names, categories, save times, and image-byte SHA-256 IDs are local metadata. Oldest history entries are evicted at the limit.
- Usage snapshots: panel memory; not copied into another cache.
- Search text and message copies: not persisted by the message tools.
- Configuration export: settings only; no image bytes.

Direct-file preview, HTTP preview, and the actual Codex app use independent storage. Deleting a source folder is not the same as clearing app-origin browser storage. Disable the package to remove effects; keep original images and exported settings if you need an external backup.

## Network behavior

There is no startup wallpaper request or timer-based rotation. Clicking random wallpaper contacts:

```text
https://t.alcy.cc/json?<category>
https://t.alcy.cc/pic/<category>/<validated-image>
```

The service receives the request and IP address. The integration does not send cookies, chat content, account data, or local image uploads. Redirects are checked; remote executable scripts, fonts, styles, and arbitrary caller-supplied URLs are not loaded. Images must pass byte, format, dimension, and timeout limits.

The provider is **[栗次元 / Alcy](https://t.alcy.cc/)**. History browsing uses locally generated thumbnails, and selecting a history record restores its cached bytes; neither action sends an image request to the service. Configuration export excludes the history and pictures. See [Wallpapers and History](Wallpapers.md).

Opening an attribution link is a separate browser navigation initiated by the user. Installing dependencies or checking Git updates also involves the normal package-manager/Git network operations outside the runtime image flow.

## Licensing and attribution

The combined port is **GPL-3.0-only**, derived from [Obsidian Prism by RMvdesi](https://github.com/RMvdesi/obsidian-prism), with MIT-licensed Agy Powertools components and Lucide icons. Preserve the complete legal files and visible upstream credits when redistributing or modifying it. The code is an independent downstream port and must not be described as an official upstream or OpenAI release.

Repository files `LICENSE`, `NOTICE`, `THIRD_PARTY_NOTICES.md`, `LOCAL_NOTICES.md`, `LICENSE-AGY`, and `LICENSE-MIT-0.1` contain the full notices and terms. Complete corresponding source and build scripts accompany source and release archives.

Wallpaper images supplied by third parties retain their own rights. GPL licensing of the code grants no license to redistribute Alcy images or Windows wallpapers. Generated preview screenshots use a synthetic workspace and locally generated pictures. Separately captioned owner-provided live Windows screenshots were supplied for documentation and show third-party wallpaper, the visible project name, and local cached usage totals; source cache files and chat logs are not included. Their wallpaper artwork retains its original rights. See [image sources and licensing](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/images/README.md).
