# Daily Use and Startup

## Standalone 0.9.0-alpha.1

Open **Prism.exe**. It owns the loader and local usage collector; no Tweaks or CodexBar process is needed. If Codex is fully closed it attempts a launch; if Codex lacks a usable local connection, save work and quit Codex completely before reconnecting through Prism. Closing Prism's window keeps it in the tray; **退出 Prism** removes enhancement and stops its background process while Codex continues running. Native usage scans on start/refresh and every 30 seconds. See [Standalone](Standalone.md) for all startup states, update steps and rollback.

## Legacy 0.8.1 Tweaks startup

The remaining instructions on this page apply to the legacy package.

Once installation is complete, you do not need to reinstall or rebuild Prism every time you open Codex. Keep Prism enabled in Tweaks and use the startup sequence below.

## Open Codex with Prism

| What is running? | What to do | What you should see |
| --- | --- | --- |
| Both Codex and Tweaks are fully closed | Open **Codex Tweaks** first; it can launch Codex with the required connection | Overview becomes green/connected, then Prism's controls appear |
| Tweaks is already in the tray and Codex is closed | Open Tweaks from its tray icon and choose **Overview → Open Codex / 打开 Codex** | Codex opens with the local connection and the enabled package loads |
| Codex is already connected | Use Codex normally and keep Tweaks running | Prism remains available; no restart or rebuild is needed |
| Codex was opened normally and Tweaks says it must restart | Save ongoing work, then choose **Restart and connect / 重启并连接** | Codex relaunches and Tweaks connects |

Closing a Codex window can leave the application in the system tray. If a fresh launch is needed, use Codex's **Quit/Exit** action rather than assuming the window's X button ended the process. Save ongoing work before a restart.

Tweaks only performs its initial automatic Codex launch once per backend session. If you closed Codex while leaving Tweaks running, use **Open Codex** for the next launch rather than waiting for it to reopen by itself.

![Connected Tweaks Overview and the Open Codex action](../images/tweaks-windows-overview.png)

*Public Tweaks upstream screenshot. A connected status is required in addition to an active Prism package. [Image credits](https://github.com/dandelion-fen/codex-tweaks-prism-local/blob/main/docs/images/README.md).*

## Can I close the Tweaks window?

On the reference Windows version, closing the Tweaks window normally leaves it running in the notification area when its tray feature is working. You can reopen it from the tray. **Exit/Quit from Tweaks' tray menu stops the manager**; keep it running while using Prism so it can manage the connection and background services. If tray initialization fails, closing the window can exit the app instead.

This release does not install Windows login startup or a system-wide replacement for the normal Codex shortcut. A desktop shortcut to Tweaks is a convenient entry point; it still starts Tweaks. Prism 0.8.1 has no independent `.exe` or standalone loader.

## Your first three changes

### 1. Choose a theme

Open the **palette** button, select **Appearance / 外观**, and choose a preset. **Automatic / 跟随系统** follows the host's light/dark appearance. Changes save automatically; no Save button or restart is required.

### 2. Add your own wallpaper

Open **Background / 背景 → Choose image / 选择图片**, then select a local PNG, JPEG, or WebP image. Leave **Show background image / 显示背景图片** on. Start with **Cover / 填满窗口** and adjust **Background dimming / 底色遮罩** until text is readable.

![Background controls with a generated local demonstration picture](../images/settings-background.png)

*Isolated Prism preview with a generated sample image. You supply your own picture in the live app.*

Close and reopen the panel to verify the picture is retained. If the image is hard to see, reduce dimming/conversation opacity gradually. See [Wallpaper troubleshooting](Troubleshooting.md#wallpaper-stays-unchanged).

For a random picture from **[栗次元 / Alcy](https://t.alcy.cc/)**, click the toolbar shuffle. To return to an earlier random image, **hover over shuffle or press its arrow**, then select a thumbnail. Browsing and restoration use the local history without another download. See [Wallpapers and History](Wallpapers.md).

### 3. Explore the tools

Open **More / 更多** for composer/sidebar task lighting, loaded-message search/export, and configuration backup. Scroll inside the middle column to reach the tools and configuration further down. Or press the toolbar's **bar chart** for statistics. Themes and local pictures work without CodexBar; token totals require its compatible local cache.

![Top of the More tab with usage, task effects, and loaded-message search](../images/settings-more.png)

## Pause, stop, or restore

| Goal | Action |
| --- | --- |
| Quickly pause/resume the visual treatment | Toolbar **pause/play** button |
| Change a setting back | Reopen the relevant tab; changes save automatically |
| Reset appearance while preserving pictures | **More → Restore defaults / 恢复默认外观** |
| Stop the complete Prism package/backend | Turn **`ct-prism-local`** off in Tweaks |
| Turn off all Tweaks enhancements | Turn off **Enable interface enhancements** in Tweaks Overview |
| Return to `ct-custom-background` | Disable Prism first, then enable the old background package |

Pause is a visual toggle, not an uninstall or a way to stop the full backend. Exporting configuration saves settings JSON, not the wallpaper itself. Keep your original images for backup.

## For a lighter appearance

Start by turning off **Continuous ambient field / 持续环境波场** if enabled. In **Appearance**, lower optical intensity, turn off pointer/rim effects, or disable **Light motion / 轻量动态效果**. In **More**, turn off composer and sidebar beams if desired. Use pause to compare responsiveness on your own machine.

Tweaks and Prism customize the local interface; they do not accelerate the model's response or API relay. No performance comparison with a standalone Prism loader has been established.

Continue with [Usage](Usage.md), [Usage Statistics](Usage-Statistics.md), or [Frequently Asked Questions](FAQ.md).
