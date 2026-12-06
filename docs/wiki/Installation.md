# Installation and Updates

## Requirements

1. A locally installed Codex desktop application.
2. [Codex Tweaks](https://github.com/codex-tweaks/codex-tweaks/releases), using the **API v3** package system. Version 3.5.12 is the reference host; do not assume every older version is compatible.
3. Node.js with `node`, `npm`, and `npx` discoverable by Tweaks. Node 24 is the reference runtime. Git is required for Git-based installation.
4. Optionally, an existing Windows CodexBar installation with a compatible aggregate cache for usage statistics.

Prism is installed through **Tweaks → Packages**, not the Codex plugin marketplace, npm's global package installer, or an editor extension manager.

## Step 1 — Connect Tweaks to Codex

Open **Codex Tweaks → Overview / 概览**. Enable interface enhancements and wait for **Connected to Codex / 已连接 Codex**.

If Codex is already running without the required local connection, save ongoing work and select **Restart and connect / 重启并连接** in Tweaks. A regular launch from another shortcut may omit the local connection parameters. Merely compiling a package does not enable that connection in an already running process.

Keep the connection local. Do not expose the debugging endpoint through a public interface or port forward.

## Step 2 — Install the package

### From Git (recommended)

1. Open **Packages / 功能包**.
2. Select **Install from Git / 从 Git 安装**.
3. Paste `https://github.com/dandelion-fen/codex-tweaks-prism-local.git`.
4. Select the published `v0.7.1` tag when available. A fixed release tag is preferable to a moving development branch.
5. Confirm that the detected package ID is **`ct-prism-local`**, API version **3**.

Newly discovered packages remain disabled until reviewed and enabled.

### From a ZIP or folder

Download a source archive from the repository's Releases page or clone the repository. In Tweaks choose **Install local package / 安装本地包**, then select the ZIP or package root. The selected directory must contain `package.json` at its root. A ZIP may contain one unambiguous top-level package folder.

The package includes source and license files. It should not include `node_modules`, personal pictures, API credentials, `.git`, backup folders, or private usage caches.

### Existing development copies

The directory being edited and Tweaks' installed package directory may be separate. Editing one does not synchronize the other. Use the directory shown by Tweaks as the source of truth for the package it will compile. Do not repeatedly import old archives over a newer local customization.

## Step 3 — Compile, enable, and review Node trust

1. Disable **`ct-custom-background`** if it is installed. Keep its files/configuration if you want to switch back later.
2. Select Prism's **Compile / 编译**, **Install and compile / 安装并编译**, or **Recompile / 重新编译** action, as named by your Tweaks version.
3. Enable `ct-prism-local`.
4. Read the Node permission explanation and approve the **current code revision** through the normal host prompt.
5. Wait for an activated package state and check the host log for successful Node startup.

Prism 0.5 and later declare a Node entry. Until that exact revision is trusted, Tweaks may block the entire package, including visual buttons. Trust can be invalidated by source, version, manifest, dependency, compiler, or Node bundle changes and by disabling the package. Never edit Tweaks' trust database to suppress a prompt.

## Step 4 — Check the actual Codex window

Expected controls are the palette, bar chart, shuffle, and pause/play buttons. The palette opens the three-tab appearance control center. On a narrow new-chat page, these controls can move into the bottom of the inline usage panel.

Confirm all of the following:

- Tweaks Overview says **Connected to Codex**.
- `ct-prism-local` is compiled, enabled, and trusted at the current revision.
- The real Codex page displays the controls and opens the control center.
- A palette change or pause/resume visibly responds.

An **Activated / 已激活** badge in the package list confirms package state; it does not by itself confirm page injection or rendering.

## Updates

Back up local source modifications before updating. Use Tweaks' update/check/recompile actions, keep the package ID unchanged, and review any renewed Node permission prompt. Wait for the compile to finish before starting another build: concurrent dependency reinstalls can trigger `EBUSY`, `ENOTEMPTY`, or missing-module errors on Windows.

The configuration key and local wallpaper storage are retained across normal source updates. Codex settings, direct-file previews, and HTTP previews have separate browser storage contexts.

## Disable, recover, or uninstall

Turn off Prism in Tweaks to remove its renderer effects and backend. This does not delete its saved configuration or wallpaper storage. To return to `ct-custom-background`, disable Prism first, then enable the old background package.

Configuration export excludes wallpaper pixels. Save your original image separately if you need an external backup. Do not remove the entire Codex data directory as an uninstall or repair step.

Continue with [Usage](Usage.md), or see [Troubleshooting](Troubleshooting.md) if controls are missing.
