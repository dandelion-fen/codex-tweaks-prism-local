# Troubleshooting

## Standalone 0.9.0-alpha.4

Use the [standalone troubleshooting table](Standalone.md#troubleshooting). Extract the complete portable folder, exit Tweaks, open Prism.exe, and check its actual connection plus the Codex toolbar. A running Codex with no local connection must be fully quit after saving work before Prism can relaunch it. Native usage refresh runs Prism's own scan; CodexBar is not required. Missing historical baselines remain partial, and missing prices remain `--`.

### Still seeing alpha.1/alpha.2 or no daily fee table

Click **退出 Prism** in the old window/tray, open the alpha.4 EXE, and check both the native window and statistics dialog show **0.9.0-alpha.4**. Update desktop, Start-menu and pinned shortcuts; an old **Codex + Prism** helper can still invoke Tweaks. Merely extracting a new ZIP or pressing X does not switch the running host.

### Reference fees are missing

Alpha.4 embeds verified official Standard / short-context prices for six exact models, with no price import required. Open **Prism 用量统计**, select all models and a historical range, and inspect **每日用量与参考费用**. Known subtotals remain visible; unsupported models are listed as unpriced. The source and date appear above the daily table. Do not assign arbitrary prices to **codex-auto-review**. See [Usage Statistics](Usage-Statistics.md).

## Legacy 0.8.1 Tweaks package

The symptom table and build/authorization recovery below apply to the legacy package. Do not install the standalone portable ZIP as a Tweaks package.

## Find your symptom

| What you see | First action |
| --- | --- |
| No Prism buttons, although the package is active | Check **Tweaks Overview → Connected** before rebuilding |
| Codex must be restarted / `Codex 需要重启` | Save work and choose **Restart and connect**, not just **Restart Codex UI** |
| Node.js missing | Install Node 24.x with npm/PATH, exit/reopen Tweaks, then rescan |
| Git missing during ZIP installation | Use **Install local package → Choose ZIP file**; Git is optional for that method |
| ZIP has no package / invalid package directory | Choose the named Prism release ZIP, or the folder containing `package.json` |
| Package is absent from the list | Clear the search and select **All / 全部**; check the import error |
| Node authorization required | Review and authorize the current revision through the normal prompt |
| Build failed or still in progress | Let the current operation finish; inspect its error before retrying |
| Tomorrow's startup loses Prism | Follow [Daily Use](Daily-Use.md); start through Tweaks or **Open Codex** |
| Today is `--` or shows yesterday's totals | Check date/model/cache timestamp; refresh CodexBar's local scan first |

## Import says the package is already installed

Tweaks 3.5.12 rejects duplicate package imports, including a newer local ZIP with the same ID. For an existing local installation, back up the source, copy the extracted release's `src`, `package.json`, `package-lock.json`, and `.npmrc` into the existing package directory, then use Tweaks' normal update/build and authorization actions. Follow [Update an existing installation](Installation.md#update-an-existing-installation). Do not delete Codex data or rename the package ID to create a duplicate.

## Node.js or Git is not detected

Install Node.js **24.x** using the [official download page](https://nodejs.org/en/download), including npm and PATH integration. After installation, exit Tweaks from its tray menu and reopen it; a running app may still have its old environment. Return to Packages and rescan. Git is needed only for Git installation; the release ZIP method does not require it.

For an optional diagnostic in a **new** terminal, run `node --version`, `npm --version`, and `npx --version`; Git users can also run `git --version`. A command working in a different terminal does not alone prove the already-running Tweaks process sees that installation.

## Activated in Tweaks, but no Prism buttons

Check the **host connection before rebuilding**:

1. Open **Codex Tweaks → Overview / 概览**.
2. Confirm **Connected to Codex / 已连接 Codex**, not only an activated package badge.
3. If the current Codex process was launched without the local connection parameters, save ongoing work and use **Restart and connect / 重启并连接** in Tweaks.
4. Confirm interface enhancements are enabled, `ct-prism-local` is compiled/enabled, and its current Node revision is authorized.
5. Return to the actual Codex window and check for the palette/chart/shuffle/pause controls. On narrow new-chat windows, check the bottom of the inline usage panel.

The common cause is an ordinary Codex launch without the connection parameters. An installed/active package can coexist with a disconnected Codex process. Use the connection action before considering a reinstall. A preview in a browser is separate from the actual Codex page.

Compiled source, Node startup, a connected host, and rendered controls are distinct checkpoints. A browser preview demonstrates renderer behavior in a simulated page; it does not prove injection into a particular Codex build.

## Node permission prompt returns

A new source/build revision can invalidate trust, and disabling a Node package can revoke it. Review the package ID and reason, then use the normal **Allow current version / 允许当前版本** prompt. Do not edit the trust database. If you cannot accept Node access, leave the package disabled.

## Build fails: `Could not resolve "lucide"`, `EBUSY`, or `ENOTEMPTY`

Let the current build finish before starting another. Concurrent dependency installs were observed causing these errors on Windows. Check that Tweaks detects Node/npm/npx, the package root has both `package.json` and its lockfile, and no other install is changing that package's `node_modules`.

Use Tweaks' normal compile action again after the conflict clears. Preserve your source and lockfile; do not mark Lucide external to hide a missing bundle dependency. For a separate development checkout, use `npm ci --include=dev --ignore-scripts` and rebuild the preview.

## Node dependency install fails with `EPERM ... rmdir ... playwright`

In Tweaks 3.5.12, a successful build and an authorized Node start can execute **separate `npm ci` operations**. Older Prism packages included Playwright and esbuild as development dependencies, which npm also installed into the live package directory. Windows can refuse a directory removal while it is temporarily occupied. The error alone does not prove that you need administrator rights.

**Build once → authorize the current version → wait for Node startup.** Authorization can start its own dependency installation. Pressing Rebuild during that installation can start another clean install against the same `node_modules`, causing `ENOTEMPTY` or `EPERM` even when development dependencies are omitted. The 0.8.1 package configuration reduces unnecessary installation work; it does not add a lock between the host's build and Node-start installers.

An observed recovery had two build attempts fail while the authorized Node install was still running; a third build succeeded after that install finished. The useful checkpoint is **`Node 功能包已启动：ct-prism-local`** in Tweaks' runtime log, followed by an active/responding package. Rebuilding is not a required step after successful authorization, and normal daily use does not require recompilation.

Prism **0.8.1 includes a package-local `.npmrc` with `omit=dev`**. Tweaks installs Lucide as the runtime dependency and obtains its pinned compiler through its own npx build command. Playwright and the preview/test toolchain remain available in development checkouts with `--include=dev`.

To recover an older installation:

1. Stop repeatedly pressing Rebuild or Allow while another operation is running. Let it finish and close any preview/test work you started from the **installed package directory**.
2. Back up the package source and install the 0.8.1 source files **including `.npmrc`**, following [Updates](Installation.md#update-an-existing-installation).
3. If the existing dependency tree is already damaged or cannot be cleaned, exit Tweaks and move **only that package's `node_modules`** into a private backup folder **outside the package source directory**. This directory is regenerable dependencies, not your wallpaper/history/configuration store. Preserve it until recovery succeeds.
4. Reopen Tweaks, build the package once, and review the normal authorization prompt for the current revision. A changed revision legitimately needs a new approval. The extra post-authorization install should now omit Playwright.

If Windows refuses even the rename/move, an active file lock still needs to be released; do not broadly terminate all Node processes, change ACLs, disable antivirus, or modify Tweaks' authorization/install markers. Close the application that holds that directory, then retry. No global npm configuration or elevated install is part of this recovery procedure.

## An old background package is detected

Turn off `ct-custom-background` in Tweaks, then use Prism alone. Prism pauses its own visual effects when it detects the old package's markers; it does not delete old pictures or settings. To switch back, disable Prism first.

## Wallpaper stays unchanged

Confirm a picture is selected, wallpaper display is enabled, opacity/dimming settings are reasonable, and Prism is not paused or in conflict. Start with a local raster file. Random downloads additionally need a trusted Node backend, a reachable Alcy service, and a supported category. Cancelling or failing a request intentionally preserves the current image.

## I cannot find earlier random wallpapers

Update the **installed package** to 0.8.0, then hover over shuffle or click its small history arrow. The same records open in **Background → Random records**. A direct shuffle click downloads a new picture; a thumbnail restores its locally saved image. Check [Wallpapers and History](Wallpapers.md) for the limit and upgrade behavior. Versions before 0.8.0 did not save all previous random pictures; only the current old random picture can be retained on upgrade. Cleared browser storage and records evicted by the bounded cache cannot be recovered by refreshing Alcy.

## Usage shows unavailable or `--`

Refresh CodexBar's own scan and confirm a compatible Windows schema-6 aggregate cache exists. Prism does not start scans. Missing model prices affect reference costs, not valid token counts. Unsupported request/quota/timing fields deliberately stay unavailable. See [Usage Statistics](Usage-Statistics.md).

## Today's usage is absent or the header looks cumulative

Update Prism to **0.7.1** and select **Today / 今天**, either in the home date buttons or the detailed date selector. In older 0.7.0 there was no dedicated Today filter. The selected date/model, rather than all collected history, determines the headline totals.

Check the cache-update time and status. If the source cache ends at yesterday, Prism cannot discover new sessions by refreshing its own panel. Refresh CodexBar's **local token/cost scan**, then reread the panel. A quota/API error with a relay is a different issue from local history scanning. The [Usage Statistics](Usage-Statistics.md#missing-stale-or-incomplete-data) page includes the optional native CLI command.

An incomplete scan can coexist with a stale cache; 0.7.1 displays both warnings. Today's missing record displays `--`, not a fabricated zero. Large histories may remain partial until CodexBar finishes scanning. A real recorded zero is preserved.

## Task lighting does not animate

Check the effect setting, pause state, and reduced-motion preference. A current conversation indicator must be recognized and visible; a folded or clipped sidebar row may provide no verified state. Unknown state is handled conservatively rather than borrowing another conversation's activity.

## Direct HTML preview is blank or cannot fetch data

Run `npm ci --include=dev --ignore-scripts` and `npm run build:preview` before opening `preview/index.html`. Use the HTTP preview for random downloads and automatic local-cache access. The `?sample=1` option is a developer-only local Windows sample path; it is not included in the repository and is not required for Prism.

## Logs and a useful bug report

On Windows, Tweaks' logs are normally under:

```text
%LOCALAPPDATA%\Codex Tweaks\Logs\codex-tweaks.log
%LOCALAPPDATA%\Codex Tweaks\Logs\windows-frontend.log
```

Report Codex/Tweaks/package versions, whether Overview is connected, whether the current Node revision is trusted, the exact action and symptom, and a short relevant error excerpt. Remove keys, private chats, account identifiers, personal paths, and usage details. Use a cropped screenshot if it helps.

Do not delete the Codex data directory or repeatedly force-terminate active work as a repair step. If a new Codex DOM breaks selectors, report the version and isolate the failing package first.

If the question is about Tweaks itself, standalone support, or safety/speed, see the [FAQ](FAQ.md).
