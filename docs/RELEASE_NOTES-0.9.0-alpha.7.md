# Prism 0.9.0-alpha.7 — Pixel companions

Prism now includes a purple pixel cat and orange Clawd above the Codex composer, with artwork adapted from Obsidian Prism by RMvdesi and a new local Codex adapter.

## Install or upgrade

Download **Prism-Standalone-0.9.0-alpha.7-win-x64.zip**, verify the adjacent SHA256 checksum, and extract the complete folder. Keep **Prism.exe**, **app/** and **runtime/** together. Exit the old instance through **退出 Prism**, open the new EXE and update shortcuts. X only hides a running instance to the tray.

Confirm **0.9.0-alpha.7** in the native window and statistics dialog. Existing themes, wallpaper records, local usage index and optional prices are preserved.

## Toolbar collision fix

This release supersedes alpha.6. Cross-platform browser checks exposed an inline-home layout where a companion could intercept the wallpaper-history arrow. The group now avoids visible Prism toolbar bounds and temporarily hides if the rail has no free space. Geometry and actual browser hit-target regressions cover this case.

## Pixel companions

- Enabled by default; choose both companions, only the cat or only Clawd under **外观 → 像素小伙伴**.
- Click-to-pet heart, pointer gaze, typing response, and work animation from recognized visible native indicators.
- Drag either companion to move the whole group along the composer; saved group position, 2–4 px size and keyboard controls.
- Decorative mode disables pointer capture/tab stops. Settings and menus yield temporarily; composer input/send/attachment remain native.
- Resting pose after about 30 idle seconds stops animation work. Blur, visibility, pause, reduced-motion and cleanup are handled.
- Bundled sprites and local preferences; no remote scripts, asset downloads, API keys or new runtime dependency.

README and Wiki include setup, controls, limitations and a small synthetic preview screenshot. Upstream source/commit and modified portions are recorded in PORTING.md and the legal notices.

## Validation and scope

130 shared unit tests and 12 standalone tests cover existing usage/storage behavior plus configuration migration and rail geometry. Companion browser checks cover interactions, persistence, thread/home navigation, narrow layout, native activity, dialog yielding, motion/idle/power states, detach/cleanup, no external requests and no page errors. The standalone build is additionally exercised through its isolated CDP injection/RPC/reload/cleanup regression.

This remains an unsigned Windows x64 preview. Companion acceptance uses an isolated synthetic Codex workspace; an actual running Codex installation must be checked after upgrading. The earlier alpha.4 live-host reference remains historical. The official price snapshot stays dated **2026-12-08**; this feature does not change collection or reference rates.

**[Download and connect](https://github.com/dandelion-fen/prism-for-codex/wiki/Standalone) · [Pixel companion guide](https://github.com/dandelion-fen/prism-for-codex/wiki/Pixel-Companions)**
