# Move and Minimize the Prism Toolbar

**Available in Prism 0.9.0-alpha.10.** The toolbar has a dedicated left drag handle and a right minimize button. The minimized Prism icon remains available for expansion and dragging.

[![Owner-supplied actual toolbar with drag and minimize tooltips](../images/windows-live-prism-toolbar-20261211-preview.webp)](../images/windows-live-prism-toolbar-20261211.png)

*Owner-supplied crop, provided on 2026-12-11. From left: drag handle, appearance, usage, shuffle, history arrow, pause and minimize. The minimized entry is shown separately below in a labeled synthetic capture.*

## Move it

1. Press the toolbar's left handle, **拖动 Prism 快捷栏**.
2. Drag to the desired place inside the window and release. Ordinary tool buttons keep their click actions.
3. Position saves automatically. Normal reloads and restarts retain it. Windows with different sizes map the position to the available space and keep it on screen.

Pointer capture keeps a drag active when the pointer leaves the handle. Cancelling the pointer, losing capture, hiding the page, pressing Escape or leaving the window unfocused during dragging restores the previous saved position. Prism uses the public native-titlebar geometry, where available, to keep manually placed controls below native window buttons.

## Minimize and expand

Click the right minus button, **最小化 Prism 快捷栏**. The toolbar becomes a small Prism palette icon. Click **展开 Prism 快捷栏** to restore the tools. You can also drag this small entry; dragging does not expand it accidentally. Minimized state is saved.

![Minimized toolbar entry](../images/toolbar-minimized.png)

*Isolated synthetic alpha.10 capture.*

While a wallpaper download is running, its cancel button remains beside the minimized entry until the operation finishes. Minimize/move closes an open wallpaper-history popover; history and image records are retained.

## Keyboard, reset and settings

| Action | Result |
| --- | --- |
| Focus the handle or minimized entry, then press arrow keys | Move in small steps within the available area |
| Enter/Space on the minimized entry | Expand the toolbar |
| Home with the handle or entry focused | Restore default automatic placement |
| Double-click the drag handle | Restore default automatic placement |
| **更多 → 快捷栏 → 恢复默认位置** | Reset manual position while retaining the other appearance settings |
| **更多 → 快捷栏 → 最小化快捷栏** | Change minimized state from settings |

Configuration export/import includes placement and minimized state. Defaults use the previous floating position; on narrow new-chat screens the unpositioned toolbar flows below the usage heatmap. A manual move switches it to floating placement. Reset restores automatic behavior. Toolbar controls remain usable while appearance effects are paused so they can be restored.

## Native window controls and issue #1

[Issue #1](https://github.com/dandelion-fen/prism-for-codex/issues/1) reported a gray minimize/maximize/close region that obscured text. The earlier renderer added an opaque gray backing with a near-maximum z-index at the native controls' location. This was confirmed in the local reference client. Alpha.10 removes that element and its CSS; it no longer paints above the host header.

Native symbols, hover colors and minimize/maximize/close actions remain owned by Codex and Windows. The fix does not implement replacement native buttons. Browser tests verify that no Prism caption backing is created, synthetic caption targets/text stay unobscured, and dragged toolbars stay out of verified native-titlebar space. Native colors and layouts can vary across Codex versions and Windows themes; include both versions if reporting a remaining issue.

## Native window button contrast (alpha.11)

Removing the old gray backing did not fix dark native symbols over a dark Prism theme when Codex still used light appearance. **Alpha.11 synchronizes the host appearance mode** for explicit Prism palettes, allowing Codex/Electron to draw its own white symbols for dark themes and dark symbols for light themes. It does not replace native buttons or change their actions.

1. Open **Prism Local 外观 → 外观 → 界面配色**.
2. Leave **窗口按钮随主题适配** enabled (default).
3. Choose **黑曜石 / 暖炭灰** for light native symbols, or **日光水晶 / 暖雪花石** for dark symbols.
4. Disable the option, pause visuals, choose **跟随系统**, or disconnect/exit Prism normally to restore the previous Codex appearance mode.

**Scope:** the synchronization changes Codex's persisted `appearanceTheme` setting while active, affecting other windows too. It snapshots the prior configured/effective mode and restores only when the current mode still matches its last write. A subsequent manual Codex appearance selection is preserved; disable and re-enable the option to hand control back to Prism. The automatic Prism palette leaves the host mode in control.

**Compatibility:** verified on Windows x64, Codex package **26.1201.5006.0**, reporting **Codex Desktop/26.1201.41126**, with the exact tested renderer entry. The adapter uses a version-gated internal host service and accesses only `appearanceTheme`. Other builds, changed bundles or unavailable services retain native behavior; no Codex installation files are modified. A later Codex update may need a new adapter.

**Multiple windows and recovery:** a same-origin Web Lock gives one renderer ownership of the global host setting. Other windows do not overwrite that owner's baseline; differing Prism themes in different windows cannot each have different native symbol colors. A bounded local marker stores only the prior and last-written enum, enabling restoration on the next compatible Prism connection after a renderer reload or forced exit. Immediate restoration is not guaranteed after a crash or forced termination. If Prism cannot reconnect compatibly, use Codex **Settings → Appearance → Theme** to choose **System**, **Light**, or **Dark** manually. Do not clear site data to fix this.

Browser regressions validate setting/Prism interactions and lifecycle using a synthetic host. A live Windows check separately verified native symbol contrast; actual native window actions were not invoked.
