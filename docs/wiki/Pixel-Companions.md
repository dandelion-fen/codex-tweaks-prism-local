# Pixel Companions — Little Cat and Clawd

**Available in Prism 0.9.0-alpha.6.** The purple cat and orange Clawd sit on the upper edge of the Codex composer. They are included in Prism; download the current portable build and reconnect once. They require no separate extension, image download or API key.

**Use the current release:** alpha.7 fixed an alpha.6 narrow-home collision with the wallpaper-history arrow. Companions move away from the visible Prism toolbar and hide temporarily if there is no free rail space.

![Pixel companions above the Codex composer](../images/pixel-companions-closeup.png)

*Implemented alpha.6 renderer in the isolated synthetic Codex preview. Click-to-pet hearts are visible. This is an automated browser capture, not a live-client acceptance screenshot.*

## Turn them on and choose a companion

1. Open the palette button **Prism Local 外观**.
2. Stay on **Appearance / 外观** and find **Pixel companions / 像素小伙伴** near the top of the middle column.
3. Keep **Show pixel companions / 显示像素小伙伴** on. Choose **伙伴组合**: **小喵 + 小蟹** for both, **只显示小喵** for the cat, or **只显示小蟹** for Clawd.
4. Set **伙伴像素大小** from 2–4 px per sprite cell. The default is 3 px. Adjust **伙伴在输入框上沿的位置** to place the group from left to right.
5. Close the settings. The companions return above the visible composer; settings save automatically.

They are enabled by default, including when upgrading an existing configuration. Your theme, wallpaper and other existing choices are retained. Turning **显示像素小伙伴** off hides both immediately; no restart or rebuild is required.

## Pet, move and type

| Action | Result |
| --- | --- |
| Click either companion, or focus it and press Enter/Space | A short happy pose and pixel heart |
| Drag either companion horizontally | Move the whole group along the composer rail; release to save the position |
| Focus a companion and press Left/Right | Move the group in 5% steps |
| Home / End while a companion has keyboard focus | Move to the left/right end of the rail |
| Type normally in Codex | Brief typing/paw reaction; Prism does not read or retain the text for this feature |
| Leave it idle for about 30 seconds | Resting pose; its animation timer stops until interaction wakes it |

The gaze follows the pointer horizontally. A recognized visible native **working** indicator adds a small work animation; unknown or hidden activity is treated conservatively. This is a decorative reaction, not a new telemetry source.

Turn **允许抚摸和拖动** off for a purely decorative display. The companions then ignore pointer hits and leave the keyboard tab order. Dragging is limited to the top rail, so the group stays within the composer. On very narrow composers Prism reduces the pixel size and may show only the cat.

## Motion, visibility and recovery

- **轻量动态效果** off, the native Codex reduced-motion choice or your system reduced-motion preference leaves a static companion image.
- Background/blurred windows suspend companion animation. Hidden pages, pause and fully clipped or missing composers hide the group.
- Settings dialogs and menus temporarily hide the companions. They return after those surfaces close.
- The group follows the recognized main/new-chat composer when navigating, scrolling or resizing. It does not replace Codex input, send, attachment or model controls.

If nothing appears, confirm **alpha.8** in the Prism window and statistics dialog, close settings/menus, restore visual effects and check **显示像素小伙伴**. Older running builds do not acquire the feature simply because a new ZIP was extracted. Exit the old Prism through **退出 Prism**, open the new EXE and correct old shortcuts. A future Codex layout change can require an updated adapter.

## Source and local behavior

The bundled pixel parts and palettes are adapted from [Obsidian Prism by RMvdesi](https://github.com/RMvdesi/obsidian-prism/blob/f7568cea57672d0d51dcee96d4f2e52b4a87601e/dual-mascot-rig.js), retaining its GPL-3.0-only attribution and the credited 0DNANCY pixel foundation. The Codex positioning, bounded group drag, persistence, input-event response and animation lifecycle are implemented locally in Prism for Codex.

This compact adaptation includes the cat and Clawd; it does not import the upstream multi-species ecosystem, stacking physics or other Antigravity host modules. It downloads no assets or scripts, reads no input values or chat text, and makes no API requests. Its few preferences use the existing configuration store and participate in normal settings import/export.
