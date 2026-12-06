# Using Prism

## Toolbar and label glossary

| Icon / English meaning | Current UI label | Action |
| --- | --- | --- |
| Palette — appearance | `Prism Local 外观` | Open the appearance control center |
| Bar chart — usage | `Prism 用量统计` | Open the detailed token dashboard |
| Shuffle — wallpaper | `随机换一张背景` | Request one image in the selected category |
| Pause / play | `暂停视觉效果` / `恢复视觉效果` | Pause or restore visual styling and effects |
| Appearance tab | `外观` | Themes, materials, light, motion, and accents |
| Background tab | `背景` | Local picture, random image, positioning, dimming, blur |
| More tab | `更多` | Task effects, message tools, statistics, and configuration |

Controls normally float near the lower right. On a narrow **new-chat** screen they move below the inline usage content. Open a conversation or inspect that panel if the expected floating position is empty. If the entire Prism interface is absent, check the host connection first.

## Choose an appearance

1. Open the palette button and select **Appearance / 外观**.
2. Choose **Automatic**, **Obsidian Dark**, **Warm Charcoal**, **Daylight Crystal**, or **Warm Alabaster**.
3. Adjust the accent, surface opacity, conversation opacity, glass blur, and faceted material settings.
4. In the light/motion section, tune the optical field, pointer effects, pointer strength, rim lighting, and animation level.

Automatic maps the native host brightness to Obsidian Dark or Daylight Crystal. Explicit presets choose Prism's appearance without changing the native Codex theme setting. Native code and popup surfaces can differ between client versions.

Pointer light and ripples are painted above the background image. They do not warp or move the original image. Ambient animation stops when idle by default; continuous ambient motion is an explicit option. Reduced-motion preferences limit or disable animation.

![Appearance control center](../images/settings.png)

## Set a local wallpaper

1. Open **Background / 背景** and choose a local PNG, JPEG, or WebP image.
2. Select cover, contain, or tile, then adjust position, image opacity, dimming, and image blur.
3. Close and reopen the panel to verify that the selection persists.

Input is limited to 20 MiB and 60 million pixels; the longest edge is reduced to 3840 pixels before storage. The picture is stored in the current app origin's IndexedDB, not copied into the source repository or uploaded.

## Request a random wallpaper

Choose a category, then press shuffle or the random-image button. Changing the category alone does not contact the network. There is no startup download or automatic rotation.

| Category | Meaning |
| --- | --- |
| `pc` | Anime landscape |
| `fj` | Scenery |
| `moe` | Moe illustrations |
| `ys` | Genshin Impact |
| `miku` | Hatsune Miku |
| `mp` | Mixed orientations |

Cancel stops the current request. A failed, cancelled, or invalid image does not replace the current wallpaper. The first random replacement preserves the previous local picture; use **Restore local image / 恢复本地图片** to return to it. More random requests do not overwrite that preserved local copy. Removing the current image also does not erase the separate restore-local copy.

Random images require the authorized Node backend in Codex, or the HTTP preview's backend. Direct-file preview supports local pictures but not random downloads. See [Privacy and Permissions](Privacy-and-Permissions.md) for the remote service and image rights.

## Task lighting

Use the **More / 更多** tab to enable the composer beam and sidebar effects, choose one of five beam palettes, select sweep/inner-pulse/outer-pulse styles, and set speed from 0.25× to 2×.

Effects use only recognized **visible native Codex activity indicators**. If the current sidebar row is hidden, clipped, folded away, or has no recognized indicator, Prism conservatively stops the effect. This is not an independent task-status or telemetry service.

## Search and export loaded messages

The message tools in **More** search literal text in loaded, visible user/assistant message bodies. Select a result to jump to and briefly highlight that message. Export downloads those loaded messages as a local Markdown file, preserving common code fences, lists, links, tables, and headings within size limits.

Unloaded history, tool outputs, hidden content, attachment files, and disk chat logs are outside the export. A truncated search/export is disclosed rather than silently claiming a complete conversation backup.

## Save, export, reset, and pause

Small configuration changes save automatically to localStorage. Export produces configuration JSON **without pictures**; import validates known settings. Restore defaults resets appearance settings without deleting stored images. The remove-picture action handles the current background separately.

Pause/resume is a quick visual toggle; it is different from disabling the package in Tweaks. Use Tweaks to stop the entire package/backend. After disabling, Prism removes its owned elements, observers, animation work, and reversible style changes.

For token panels, see [Usage Statistics](Usage-Statistics.md).

## See today's usage

In the home overview choose **Today / 今天** in the date buttons. In the detailed dashboard set **Date range / 日期范围 → Today / 今天**. Both retain model filtering and use the cache's timezone, so Today is a local calendar day rather than a rolling 24-hour window. The existing 7-day/home and 30-day/dashboard defaults are unchanged.

The headline becomes **Today tokens / 今日 Token**. A missing day or model record displays `--`, while an actual recorded zero remains `0`. If the panel warns about an old or incomplete cache, refresh CodexBar's local scan before rereading Prism's cache. The separate quota/account refresh is not the local token scan.
