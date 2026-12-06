# Prism for Codex — Start Here

Prism adds optical themes, glass surfaces, local/random wallpapers, task lighting, loaded-message tools, and optional local usage dashboards to the **Codex desktop app**.

**Codex Tweaks is required.** It connects to Codex, builds and loads Prism, and manages the Node backend's authorization. This is a third-party Tweaks package, not a standalone application or a Codex plugin-marketplace extension.

![Prism running in Codex on Windows with a wallpaper, glass surfaces, and inline usage](../images/windows-live-usage.png)

*Owner-provided live Windows screenshot. The overview has **7 days / 7 天** selected and reports an incomplete cache scan, so its collected totals are partial. Costs are reference estimates. Wallpaper artwork retains its original rights.*

## New user? Follow this route

1. **[Install on Windows](Installation.md)** — download the correct files, import the ZIP, connect, enable, and authorize. Every stage includes an expected result.
2. **[Daily Use and Startup](Daily-Use.md)** — reopen Codex with Prism, keep Tweaks in the tray, and make your first theme/wallpaper changes.
3. **[Using Prism](Usage.md)** — find each button and use themes, images, effects, search/export, and configuration backup.
4. **[Usage Statistics](Usage-Statistics.md)** — optional CodexBar setup and Today/model filters.

The normal ZIP installation uses Tweaks' interface and does not require terminal commands or Git. Node.js is required; CodexBar is optional. The current UI is mainly Simplified Chinese, so the English guides include the corresponding Chinese labels.

![Prism appearance panel, isolated simulated workspace](../images/settings.png)

## Choose a guide

| You want to… | Open |
| --- | --- |
| Install from ZIP or Git; update/remove Prism | [Installation](Installation.md) |
| Avoid unnecessary reconnect/rebuild steps | [Daily Use and Startup](Daily-Use.md) |
| Set a wallpaper or find an action | [Usage and label glossary](Usage.md) |
| Randomize with Alcy or return to a previous picture | [Wallpapers and History](Wallpapers.md) |
| Check features and boundaries | [Features](Features.md) |
| Read Today usage or fix old/missing totals | [Usage Statistics](Usage-Statistics.md) |
| Understand Tweaks, standalone support, safety, or speed | [Frequently Asked Questions](FAQ.md) |
| Review permissions and stored data | [Privacy and Permissions](Privacy-and-Permissions.md) |
| Fix missing buttons, build errors, or effects | [Troubleshooting](Troubleshooting.md) |
| Build or contribute | [Development](Development.md) |

## What a successful installation looks like

Check three separate things: **Tweaks Overview is connected**, **`ct-prism-local` is active and authorized**, and **Prism's controls respond in the actual Codex window**. An active package badge alone is not enough. [The final installation step](Installation.md#6-confirm-it-works-in-codex) shows the controls.

## Version and compatibility

- Documented package: **0.8.1 prerelease**; stable ID **`ct-prism-local`**; Tweaks API **v3**.
- Reference setup: Windows, Codex desktop package **26.1201.5006.0**, Tweaks **3.5.12**, Node.js **24.14.0**, optional Win-CodexBar **0.70.0**.
- Newer host releases may change the interface; cross-version and macOS/Linux support are not assumed. The Windows CodexBar adapter is platform-specific.
- Owner-provided live screenshots show one Windows installation. The separately labeled synthetic previews and browser regression checks demonstrate the isolated renderer. Neither establishes compatibility with every Codex version. See the [validation record](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/VALIDATION.md).

## Screenshot sources and upstream credits

Screenshots are labeled by source. The two owner-provided live Windows captures show the installed interface, third-party wallpaper, and the local cache totals visible in that window; the screenshots were supplied for publication, while source cache files are not included. The generated isolated previews use simulated conversations, synthetic usage data, and locally generated pictures. The two Tweaks manager screenshots are credited public upstream examples; their package rows are not Prism. See [image provenance and licensing](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/images/README.md).

This unofficial downstream port builds on **[Obsidian Prism by RMvdesi](https://github.com/RMvdesi/obsidian-prism)** and selected **[Agy Powertools components](https://github.com/WhiteBr1ck/agy-powertools)**. The combined code is **GPL-3.0-only**, with upstream attribution retained. It is not an official release of OpenAI or either upstream project.
