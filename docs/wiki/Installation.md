# Install the Legacy 0.8.1 Tweaks Package on Windows

**Looking for the independent application? Use [Standalone installation](Standalone.md).** The 0.9.0-alpha.1 portable build includes its own loader/runtime/collector and does not require Tweaks, CodexBar, or a Node installation. This page preserves the separate **0.8.1 legacy** path for existing users and rollback. Do not import the standalone ZIP into Tweaks.

Follow this page from top to bottom for your first installation. The recommended **ZIP method needs no terminal commands and no Git**. You still need Node.js because Tweaks builds and runs the package locally.

**Release used in this guide: Prism 0.8.1, currently a prerelease.** The reference host is **Codex Tweaks 3.5.12** on Windows. The Prism controls are primarily Simplified Chinese; English and Chinese labels are paired below. You can change Tweaks' own language under **About & Updates / 关于与更新**.

Already installed? Go to [Daily Use](Daily-Use.md) or [Updates](#update-an-existing-installation).

## 1. Download the right files

| Item | Where to get it | What to choose |
| --- | --- | --- |
| Codex desktop app | [OpenAI's desktop app guide](https://learn.chatgpt.com/docs/windows/windows-app) | Install the Windows app and complete its normal sign-in/setup first |
| Codex Tweaks | [Tweaks 3.5.12 release](https://github.com/codex-tweaks/codex-tweaks/releases/tag/v3.5.12) | Most Intel/AMD PCs: `Codex-Tweaks-v3.5.12-windows-Setup-x86_64.exe`; Windows on ARM: the `Setup-arm64.exe` file |
| Node.js | [Official Node.js download page](https://nodejs.org/en/download) | Select **24.x**, Windows, your CPU architecture, and **Windows Installer (.msi)**; keep npm and PATH integration enabled |
| Prism | [Download Prism-for-Codex-0.8.1.zip](https://github.com/dandelion-fen/codex-tweaks-prism-local/releases/download/v0.8.1/Prism-for-Codex-0.8.1.zip) | Keep the ZIP for Step 4; there is no Prism `.exe` installer in this release |
| Git — optional | [Git for Windows](https://git-scm.com/install/windows) | Only needed for the alternative Git installation below |

You can see your architecture under **Windows Settings → System → About → System type**. In GitHub Releases, expand **Assets** if the downloads are collapsed. Tweaks' `.nupkg`, `.json`, `appcast.xml`, and macOS `.dmg` files are not the Windows Setup installer. The named Prism ZIP above is the prepared package archive; GitHub's automatic **Source code (zip)** is a separate source download.

**Expected result:** Codex works on its own, Tweaks and Node.js are installed, and `Prism-for-Codex-0.8.1.zip` is in your Downloads folder. CodexBar is optional; you do not need it to use themes or wallpapers.

## 2. Let Tweaks detect Node.js

1. Open **Codex Tweaks** and select **Packages / 功能包** in the left sidebar.
2. Look for **Node.js … is available / Node.js … 可用** above the package list.
3. If you installed Node while Tweaks was already open, exit Tweaks from its tray menu and reopen it so it receives the new PATH, then select **Rescan / 重新扫描**.
4. For ZIP installation, a missing Git warning is acceptable. For Git installation, Git must also be shown as available.

![Tweaks package page with Node and Git checks and install buttons](../images/tweaks-windows-packages.png)

*Public screenshot from Codex Tweaks upstream, not this user's installation. It illustrates the environment checks and the **Install local package / 安装本地包** and **Install from Git / 从 Git 安装** buttons. Its example package rows are not Prism. In your installation, disable `ct-custom-background` before enabling Prism. [Image source and license](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/images/README.md).*

**Expected result:** Node.js is detected. You do not need to run `npm install`, enable Developer Mode, or compile anything in a terminal for the normal installation.

## 3. Connect Tweaks to Codex

1. Select **Overview / 概览**.
2. Turn on **Enable interface enhancements / 启用界面增强** if it is off.
3. If Codex is fully closed, Tweaks can start it automatically. If Tweaks is already running in the tray, use **Open Codex / 打开 Codex** when offered.
4. If you see **Codex must be restarted / Codex 需要重启**, save current work and choose **Restart and connect / 重启并连接**. This starts Codex with the local connection Prism needs.
5. Wait for a green **Connected to Codex / 已连接 Codex** or **Connected to … windows / 已连接 … 个窗口** status.

![Tweaks Overview showing a connected status and enabled interface enhancements](../images/tweaks-windows-overview.png)

*Upstream example: the green connection card and enabled switch are the important parts. Your window/package counts and paths will differ. This screenshot does not establish that Prism is installed.*

**Expected result:** Overview reports a connected Codex window. **Restart Codex UI / 重启 Codex 界面** only reloads an existing interface; it cannot add a missing startup connection. Use **Restart and connect** for that specific problem.

## 4. Import the Prism ZIP

1. Go to **Packages / 功能包**.
2. Select **Install local package / 安装本地包**, then **Choose ZIP file / 选择 ZIP 文件**.
3. Choose the downloaded **`Prism-for-Codex-0.8.1.zip`**. You can import it directly without extracting it.
4. Wait for validation, dependency download, and build work to finish. Keep an internet connection available for package dependencies. Avoid starting a second installation or build while this one is running.
5. Find **`ct-prism-local`** in the package list. If needed, clear the search and select the **All / 全部** filter.

**Expected result:** a Prism package card appears with package ID **`ct-prism-local`** and source version **0.8.1**. New packages start disabled. If it shows **Build required / 待编译**, continue to Step 5.

If you import an extracted folder instead, choose the package directory that contains **`package.json`**, not its outer Downloads folder. Tweaks copies validated local packages into its managed package area; editing the original download later does not update the installed copy.

## 5. Build, enable, and authorize Prism

1. If **`ct-custom-background`** is installed, switch that package off. Keep its files if you want to return to it later.
2. On **`ct-prism-local`**, use **Build / 编译** or **Install and build / 安装并编译** if required. An already built package may offer **Rebuild / 重新编译**. There is no need to rebuild an already current successful installation.
3. Turn Prism's package switch on.
4. When Tweaks asks for Node authorization, check that the prompt is for Prism and read the access explanation. If you accept it, authorize the **current version** through the normal prompt. The prompt can also appear from a separate authorization button on the package card.
5. Wait for **Active / 已激活** with no pending build or authorization error.

After authorization, allow Tweaks' separate Node dependency installation to finish. Do not start another build during that operation. Check **Runtime Log / 运行日志** for **`Node 功能包已启动：ct-prism-local`** if you need to distinguish backend startup from a successful compilation. Authorization alone does not require another rebuild. See [installation overlap](Troubleshooting.md#node-dependency-install-fails-with-eperm--rmdir--playwright).

**What you authorize:** Node code execution with your current Windows user permissions. This is not a sandbox restricted to the text in the permission prompt. The current Prism implementation reads fixed CodexBar aggregate/price files and downloads Alcy images only when requested. Read [Privacy and Permissions](Privacy-and-Permissions.md) before approving. Without the required authorization, Tweaks can block the entire package, including its visual controls. No API key needs to be entered into Prism.

**Expected result:** Prism is built, enabled, and authorized. This establishes package readiness; the next step checks the actual Codex interface.

## 6. Confirm it works in Codex

1. Switch to the real **Codex window**.
2. Look near the lower-right corner for four buttons: **palette → bar chart → shuffle → pause**. On narrow new-chat pages, look below the inline usage panel instead.
3. Click the **palette**, labelled **`Prism Local 外观`** when hovered or announced by accessibility tools.
4. In **Appearance / 外观**, choose **Obsidian Dark / 黑曜石** or **Daylight Crystal / 日光水晶**. Confirm that the appearance responds, then close the panel.

![Prism's palette, usage, random wallpaper, and pause buttons](../images/toolbar.png)

*Prism toolbar, cropped from the isolated preview. Left to right: appearance, usage, random wallpaper, pause. The full preview below shows the appearance panel; your chats and window layout will differ.*

![Prism appearance panel in the synthetic workspace](../images/settings.png)

**Installation is complete when all three are true:** Tweaks is connected, the current Prism package is active/authorized, and its controls respond in Codex. An active package badge alone is not proof that the page is connected. If the buttons are absent, follow [Missing buttons](Troubleshooting.md#activated-in-tweaks-but-no-prism-buttons).

Next: [Daily Use](Daily-Use.md) explains startup, tray behavior, and a first wallpaper change. [Usage](Usage.md) explains every control.

## Alternative: install from Git

Use this method if you already have Git and want Tweaks to track the repository source. Choose one installation method; do not install a duplicate Prism copy.

1. Confirm both Node.js and Git are detected in **Packages**.
2. Select **Install from Git / 从 Git 安装**.
3. Paste this into **Repository URL**:

   ```text
   https://github.com/dandelion-fen/codex-tweaks-prism-local.git
   ```

4. Under **Version selection**, choose **Specific tag** and enter **`v0.8.1`**. This pins a known package version. Because 0.8.1 is a prerelease, **Latest GitHub Release** may select an older stable release instead.
5. Select **Install**, then follow Steps 5–6 above. Tweaks may build during installation but leaves new packages disabled.

## Update an existing installation

**Tweaks 3.5.12 rejects a second import of the same package ID with “package ct-prism-local is already installed.”** Importing another ZIP is not an in-place update in that host version. Use the matching path below.

### Existing local ZIP or folder installation

1. In Prism **More / 更多**, export configuration and keep original picture files. Back up the entire installed package source before replacing customized code; the host's folder button opens the actual package location.
2. Download the newer named release ZIP, extract it into a separate temporary folder, and open its inner **`codex-tweaks-prism-local`** folder containing `package.json`.
3. In **Tweaks → Packages**, use the **folder icon on `ct-prism-local`** to open the installed source directory. Confirm its `package.json` identifies `ct-prism-local` before copying anything.
4. Copy **`src`**, **`package.json`**, **`package-lock.json`**, and **`.npmrc`** from the extracted release into that existing package directory, replacing the old code/configuration files. The `.npmrc` supplied in 0.8.1 omits development-only dependencies such as Playwright during the live install. Preserve your backup and unrelated files. Do not copy a new package folder *inside* the old package folder. Do not edit host build records or authorization files.
5. Return to Tweaks and let it detect the source change, or rescan. It should show **Source v0.8.1** and an **Update to v0.8.1 / 更新到 v0.8.1** or build action. Click that action **once** and wait for the build to finish.
6. Review the current revision's Node prompt yourself. If you accept it, authorize it, then verify **Active v0.8.1** and the new history arrow in Codex.

This source-copy method uses the host's normal “source changes → build → activate” workflow. It does not alter Codex's installation, local browser storage, or trust database. Do not copy files from a moving development checkout over your installed package unless you intend to use that revision.

### Existing Git-managed installation

Use Tweaks' normal remote check/update/build actions for the reference you selected. A fixed **`v0.8.1` tag stays at 0.8.1**; it does not follow future tags. If your host offers a reference/version change, choose the newer tag there. If it does not, export configuration and source first, then use the host's normal remove/reinstall flow to select the newer tag. Read its deletion confirmation and keep any original pictures/configuration needed for restoration. Do not manually overwrite Git-managed immutable snapshots.

Opening GitHub or pulling a separate development checkout does not update Tweaks' installed copy. Normal source updates retain Prism's settings and stored pictures in the same app storage context; exported settings JSON itself does not contain image bytes. See [Wallpapers and History](Wallpapers.md) for history migration and limits.

## Disable or remove Prism

Switch **`ct-prism-local`** off in Tweaks to remove its runtime effects. To restore the old background package, disable Prism first and then enable that package. Use the host's delete action only after backing up source/configuration you need. Do not delete the whole Codex data directory as an uninstall step.
