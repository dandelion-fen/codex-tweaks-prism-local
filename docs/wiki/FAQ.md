# Frequently Asked Questions

## What is Codex Tweaks, and why is it required?

Codex is the desktop host. **Tweaks is a third-party loader and package manager. Prism is the appearance/tool package it loads.** Tweaks establishes the local connection, builds the package, manages enablement and Node authorization, and supplies the package runtime. Prism adds the themes, wallpapers, optical effects, and dashboards.

Prism 0.8.0 requires Tweaks to remain running and connected. It is not installed through Codex's plugin marketplace. See [Installation](Installation.md).

## Can Prism run without Tweaks?

The current release cannot. A standalone version would need its own loader, background communication, and equivalent lifecycle/authorization handling. Renaming a shortcut or automatically starting Tweaks does not remove that dependency. No standalone Prism installer is provided here.

## Must I press Restart and connect every time?

No. Open Tweaks first when Codex is fully closed, or use **Overview → Open Codex** if Tweaks is already running. The restart action is needed when the existing Codex process lacks the required startup connection. [Daily Use](Daily-Use.md) covers each state, including tray behavior.

## Does Tweaks make Prism safer or faster?

Tweaks provides package versions, explicit Node authorization, enable/disable controls, and build failure recovery. These are useful controls, not proof that a package is safe. Page code can access page content; authorized Node code can execute with your user permissions. Review the source/revision and [Privacy and Permissions](Privacy-and-Permissions.md).

It does not accelerate model responses. Background management and animated effects consume resources. A custom independent loader might have different overhead, but this project has no measured comparison establishing one as faster or safer.

## Is this the full Obsidian Prism and Agy Powertools combined?

It is a **partial downstream port and adaptation**. Obsidian Prism contributes palettes, materials, optics, waves, motion, and spectral-rim foundations. Selected Agy Powertools effects contribute task beams and sidebar visual vocabulary; its panel layout informed the statistics UI. The CodexBar adapter and Codex-specific message tools are independently implemented.

It does not bring the complete Antigravity account/proxy/SSH/WSL or telemetry systems. See [Features](Features.md) and the repository's [source mapping](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/PORTING.md). The combined port is GPL-3.0-only, with upstream notices preserved.

## Do I need CodexBar or an API key?

CodexBar is optional for themes, wallpaper, and visual effects. To show token totals, Prism needs a compatible Windows CodexBar schema-6 aggregate cache. It does not install CodexBar or scan chat logs itself. No API key is entered into Prism. Existing Codex sign-in/API setup is handled by Codex.

Missing cache data shows unavailable or `--`. Prices are reference estimates, not your relay invoice or account balance. See [Usage Statistics](Usage-Statistics.md).

## Why is the interface Chinese when this guide is English?

Prism's current control labels are primarily Simplified Chinese. The [Usage glossary](Usage.md#toolbar-and-label-glossary) pairs them with English meanings. Changing Tweaks' language changes the host manager's labels, not every Prism control. A complete English Prism UI has not been implemented.

## Does it support macOS or Linux?

The onboarding path and production usage adapter are validated against the documented **Windows** reference setup. Tweaks has its own macOS release, but this project does not claim a complete macOS Prism installation or usage integration. Linux desktop support is not validated. Check the host project's platform support before attempting another platform.

## Will my settings survive updates?

Prism stores settings and pictures in the app's local browser storage. Normal source updates in the same app context retain them, but export your settings and keep original images before replacing customized source. The JSON export does not include picture pixels. Preview and real Codex storage are separate.

## Where do random wallpapers come from, and can I go back?

They come from **[栗次元 / Alcy](https://t.alcy.cc/)**. In 0.8.0, hover over the toolbar shuffle or click its adjacent arrow to open saved thumbnails; select one to restore locally without another download. Clicking shuffle directly requests a new image. The records retain up to 30 distinct pictures / 64 MiB, with oldest entries removed at the limit. Older overwritten images from a version that did not save history cannot be recovered. See [Wallpapers and History](Wallpapers.md).

## Does the message export back up my entire conversation history?

No. It exports the loaded, visible user/assistant message bodies within its limits. It does not read disk chat logs, unloaded history, attachments, or hidden tool outputs. Any truncation is disclosed.
