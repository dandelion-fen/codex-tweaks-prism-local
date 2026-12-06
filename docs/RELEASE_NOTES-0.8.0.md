# Prism for Codex 0.8.0 — Alcy wallpaper history

Previously, random wallpaper changes kept only the current random picture and the original local-picture backup. This prerelease adds a persistent recent-history panel so you can return to earlier random results.

- **Click shuffle:** download one random image from [栗次元 / Alcy](https://t.alcy.cc/).
- **Hover shuffle or click its arrow:** expand locally saved thumbnails. Keyboard users can focus shuffle and press Arrow Down; touch users can tap the arrow.
- **Choose a thumbnail:** restore that wallpaper offline. The original local-picture backup remains separate.
- **Background → Random records / 随机记录:** opens the same panel from settings.

History retains up to **30 distinct pictures / 64 MiB** of full-image and thumbnail bytes. The earliest records are evicted at the limit. Records persist through normal app reloads in the same storage context; settings JSON exports do not contain pictures/history. On upgrade, only the old current random image can be retained; earlier overwritten pictures cannot be recovered.

![Synthetic wallpaper history example](https://raw.githubusercontent.com/dandelion-fen/codex-tweaks-prism-local/v0.8.0/docs/images/wallpaper-history.png)

The image above uses locally generated fixtures, not redistributed Alcy artwork or private chat data. Alcy is a separate third-party service; new downloads disclose your request and IP address to it. Browsing/restoring history makes no image-service request. There are no new remote hosts or runtime dependencies.

## Install or update

**Codex Tweaks API v3 is required and must remain running/connected.** For a first installation, import `Prism-for-Codex-0.8.0.zip` in **Tweaks → Packages → Install local package**, or install this repository using **Specific tag → v0.8.0**. Build if required, enable `ct-prism-local`, and review the normal Node authorization prompt for the current revision. Keep `ct-custom-background` disabled while using Prism.

Existing local installation? Tweaks 3.5.12 rejects duplicate ZIP imports. Back up its source, copy the extracted release's `src`, `package.json`, and `package-lock.json` into the existing local package directory, then use Tweaks' normal update/build action and review the current-revision Node prompt. Follow the full [update instructions](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Installation#update-an-existing-installation).

Follow the illustrated [Installation guide](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Installation), [Daily startup guide](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Daily-Use), and [Wallpapers and History guide](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Wallpapers).

This source/release update does not automatically replace an installed Tweaks copy. Windows is the reference environment; isolated browser tests do not certify every Codex host version. See [Validation](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/v0.8.0/docs/VALIDATION.md) for the exact checked behavior.
