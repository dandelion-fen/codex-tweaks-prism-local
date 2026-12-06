# Prism for Codex 0.8.1 — Runtime dependency installation

This patch addresses a Windows failure during Tweaks' separate Node-start dependency installation:

```text
EPERM: operation not permitted, rmdir '.../node_modules/playwright/lib/...'
```

The package now includes **`.npmrc` with `omit=dev`**, so live installation omits Playwright and preview/test tooling. The runtime still installs Lucide; Tweaks builds with its own pinned npx compiler. The development checkout uses `npm ci --include=dev --ignore-scripts`. Dependency versions and 0.8.0 wallpaper-history behavior are unchanged.

The new integration check exercises the pre-build npm install, external compiler, second Node-start npm install, absence of development packages, and compiled Node RPC startup. On the reference Windows machine, isolating the old dependency tree and reinstalling runtime dependencies succeeded without elevation. This reduces unnecessary directory cleanup; it does not guarantee that unrelated file locks or system access problems can never occur.

**First install:** import `Prism-for-Codex-0.8.1.zip` into Codex Tweaks, or use **Specific tag → v0.8.1**. Tweaks API v3 remains required.

**Existing local install:** back up its source, copy `src`, `package.json`, `package-lock.json`, and **`.npmrc`** from the extracted release into the existing package directory, then build once and review the normal current-revision Node prompt. Tweaks 3.5.12 rejects a duplicate ZIP import. For a damaged dependency tree, move only the installed package's `node_modules` into a private backup outside that source folder before rebuilding.

See [Installation and updates](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Installation), [EPERM recovery](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Troubleshooting#node-dependency-install-fails-with-eperm--rmdir--playwright), and [Wallpaper history](https://github.com/dandelion-fen/codex-tweaks-prism-local/wiki/Wallpapers).

No new Node methods, network hosts, dependencies, or permissions are introduced. Wallpapers, random history, local-image backup, and saved settings remain in the existing app-origin storage. Authorization is still reviewed through Tweaks; no trust/install markers are fabricated.
