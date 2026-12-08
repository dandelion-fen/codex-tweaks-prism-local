# Frequently Asked Questions

## What is Codex Tweaks, and which version needs it?

**Current Prism is an independent Windows application.** It supplies its own loader, runtime, native collector and tray controls. Tweaks is a separate third-party package manager used by the archived 0.8.1 release.

The **legacy Prism 0.8.1** package requires Tweaks to remain running and connected. **Standalone 0.9.0-alpha.4** has its own loader and tray application, so it does not install or run Tweaks. Neither build is installed through Codex's plugin marketplace. See [Standalone](Standalone.md) or [legacy installation](Installation.md).

## Can Prism run without Tweaks?

**Yes: use the Windows x64 0.9.0-alpha.4 portable build.** It bundles Prism.exe, its own loader/background bridge, native usage collection and a Node runtime. Extract the complete ZIP and open Prism.exe. It does not merely auto-start Tweaks. The old 0.8.1 package still uses the separate Tweaks path. See [Standalone installation](Standalone.md).

## Must I press Restart and connect every time?

In standalone mode, open Prism.exe and use **连接 Codex / 重新连接**. If an existing Codex process has no local connection, save work and quit it completely before reconnecting. In legacy mode, open Tweaks first or use **Overview → Open Codex**. No daily reinstall/rebuild is required in either path. [Daily Use](Daily-Use.md) covers the different tray and connection states.

## Does Tweaks make Prism safer or faster?

Tweaks provides package versions, explicit Node authorization, enable/disable controls, and build failure recovery. These are useful controls, not proof that a package is safe. Page code can access page content; authorized Node code can execute with your user permissions. Review the source/revision and [Privacy and Permissions](Privacy-and-Permissions.md).

It does not accelerate model responses. Background management and animated effects consume resources. The independent loader has no measured comparison establishing it as faster or safer.

## Is this the full Obsidian Prism and Agy Powertools combined?

It is a **partial downstream port and adaptation**. Obsidian Prism contributes palettes, materials, optics, waves, motion, and spectral-rim foundations. Selected Agy Powertools effects contribute task beams and sidebar visual vocabulary; its panel layout informed the statistics UI. The CodexBar adapter and Codex-specific message tools are independently implemented.

It does not bring the complete Antigravity account/proxy/SSH/WSL or telemetry systems. See [Features](Features.md) and the repository's [source mapping](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/PORTING.md). The combined port is GPL-3.0-only, with upstream notices preserved.

## Do I need CodexBar or an API key?

**Standalone 0.9.0-alpha.4 needs neither CodexBar nor an API key in Prism.** It scans native local token events itself and includes six verified official Standard reference price entries. Other models can use optional local rates. The old 0.8.1 Tweaks package requires a compatible Windows CodexBar schema-6 cache for token totals. Existing Codex sign-in/API setup remains handled by Codex.

Missing cache data shows unavailable or `--`. Prices are reference estimates, not your relay invoice or account balance. See [Usage Statistics](Usage-Statistics.md).

## Why did I keep opening an old version?

Downloading a new portable ZIP does not stop the old process or rewrite every shortcut. Click **退出 Prism**, point desktop, Start-menu and pinned links to the new EXE, and check **0.9.0-alpha.4** in both the control window and usage dialog. The window X only hides it to the tray.

## Why are historical reference costs partial?

The current version keeps known costs visible and lists unpriced IDs. The six built-in entries use official Standard / short-context rates verified 2026-12-08. Internal IDs such as **codex-auto-review** remain unpriced without a verified public rate. The daily history table and date/model filters show earlier recorded costs. See [Usage Statistics](Usage-Statistics.md).

## Why is the interface Chinese when this guide is English?

Prism's current control labels are primarily Simplified Chinese. The [Usage glossary](Usage.md#toolbar-and-label-glossary) pairs them with English meanings. Changing Tweaks' language changes the host manager's labels, not every Prism control. A complete English Prism UI has not been implemented.

## Does it support macOS or Linux?

The standalone portable build targets **Windows x64**, with the documented reference Codex version. ARM64, macOS and Linux have not been validated. Tweaks has its own platform support for the legacy path; that does not establish standalone Prism compatibility on another platform.

## Will my settings survive updates?

Prism stores settings and pictures in the app's local browser storage. Normal source updates in the same app context retain them, but export your settings and keep original images before replacing customized source. The JSON export does not include picture pixels. Preview and real Codex storage are separate.

## Where do random wallpapers come from, and can I go back?

They come from **[栗次元 / Alcy](https://t.alcy.cc/)**. Both the standalone renderer and legacy 0.8.1 support hover/arrow access to saved thumbnails and offline click-to-restore. Clicking shuffle directly requests a new image. Records retain up to 30 distinct pictures / 64 MiB, with oldest entries removed at the limit. Older overwritten pictures from versions without history cannot be recovered. See [Wallpapers and History](Wallpapers.md).

## Does the message export back up my entire conversation history?

No. It exports the loaded, visible user/assistant message bodies within its limits. It does not read disk chat logs, unloaded history, attachments, or hidden tool outputs. Any truncation is disclosed.
