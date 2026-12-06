# Prism for Codex Wiki

Prism is a local appearance and workflow package for the **Codex desktop app**. **Codex Tweaks is required**: it establishes a local connection to Codex, compiles the package, manages trust, and loads the renderer and Node backend.

This independent port builds on **Obsidian Prism by RMvdesi** and selected **Agy Powertools** components. It is distributed under GPL-3.0-only and is not an official OpenAI or upstream release.

## Start here

| Goal | Read |
| --- | --- |
| Install Prism for the first time | [Installation](Installation.md) |
| Find and use the buttons | [Usage](Usage.md) |
| Understand all available effects | [Features](Features.md) |
| Configure token dashboards | [Usage Statistics](Usage-Statistics.md) |
| Review Node access and stored data | [Privacy and Permissions](Privacy-and-Permissions.md) |
| Fix missing buttons or data | [Troubleshooting](Troubleshooting.md) |
| Build, test, and contribute | [Development](Development.md) |

## How the pieces fit together

```text
Codex Tweaks
  ├─ connects to the local Codex desktop process
  ├─ compiles/enables ct-prism-local and manages Node trust
  └─ loads Prism into the Codex page
       ├─ Renderer: appearance, wallpaper storage, controls, message tools
       └─ Node: fixed CodexBar cache reads; user-requested Alcy downloads
```

The package manager's activation status and the Codex connection are separate. Always confirm **Connected to Codex** in Tweaks Overview. Then check that the actual Codex window has Prism's palette/chart/shuffle/pause controls.

## Compatibility and release status

- Package version: **0.7.1**; stable package ID: **`ct-prism-local`**; Tweaks API: **v3**.
- Reference environment: Windows, Codex desktop package 26.1201.5006.0, Codex Tweaks 3.5.12, Node.js 24.14.0, Win-CodexBar 0.70.0.
- The development preview and regression tests run separately from Codex. They do not certify every live Codex version.
- The Windows CodexBar cache adapter is platform-specific; macOS usage integration is not implemented or validated.
- The current control labels are primarily Simplified Chinese. English documentation includes a label glossary.
- A user-provided Windows screenshot now confirms that the usage dashboard rendered in the live client. Version 0.7.1's Today/cache-status changes have isolated-browser regression coverage; they still require installing the update for a live-client check. This is not a compatibility claim for every host version.

## Images in this Wiki

Screenshots are generated from a local **simulated workspace** with synthetic conversation text and sample aggregate data. They illustrate the implemented UI, not a live Codex account or a successful connection to a particular client build. No Windows wallpaper, remote Alcy image, private conversation, or real usage cache is bundled in these images.

![Dark workspace preview](../images/workspace-dark.png)

![New-chat usage preview with synthetic data](../images/home-usage.png)
