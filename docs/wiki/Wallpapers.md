# Wallpapers, Alcy, and Random History

Prism integrates **[栗次元 / Alcy](https://t.alcy.cc/)** for user-requested random static wallpapers. You can also use your own local image. Alcy is a separate third-party image service; it is not an OpenAI or Prism account service, and it requires no API key in Prism.

The controls and limits below are shared by the **standalone 0.9.0-alpha.1** renderer and **legacy 0.8.1** package. Standalone uses Prism's own background process; it does not require Tweaks or CodexBar. The owner-supplied live image below was captured in the older 0.8.1 setup; its adjacent usage view uses a partial legacy cache.

## Randomize or browse previous images

Starting in **Prism 0.8.0**, the toolbar random button has two interactions:

| Action | Result |
| --- | --- |
| **Click the shuffle icon** | Download one random picture from the selected Alcy category |
| **Hover over shuffle** | Expand your locally saved random-wallpaper records without downloading |
| **Click the small arrow beside shuffle** | Explicitly open the same records, including on touch devices |
| **Focus shuffle and press Arrow Down** | Open records with the keyboard |
| **Click a thumbnail** | Switch back to that saved wallpaper from local storage, without contacting Alcy |
| **Escape, close, or click outside** | Close the records panel |

Hover opens a compact expansion panel near the button. The floating toolbar is usually near the bottom edge, so the panel opens above it when there is space. Move into the panel to inspect the thumbnails. You can also open **Appearance → Background / 背景 → Random records / 随机记录**.

![Live Windows Codex screenshot with expanded Alcy wallpaper history and a selected thumbnail](../images/windows-live-wallpaper-history.png)

*Owner-provided live Windows screenshot: **随机壁纸记录** shows saved thumbnails, timestamps, the current-image marker, and the **栗次元 · t.alcy.cc** credit. The artwork shown in the wallpaper and thumbnails retains its original rights. The adjacent usage overview has **7 days** selected and an incomplete-cache warning; its values are partial cache totals, with reference costs.*

The panel shows a thumbnail, name, saved time, and current-image marker. The newest successful random result is first. Repeated identical image bytes are deduplicated. Selecting a record changes the wallpaper; it does not download a new random result or replace your saved original local picture.

## Choose a category

Open the palette button → **Background / 背景 → Random category / 图片分类**. Choosing a category alone does not make a request. Click shuffle or **Download random wallpaper / 随机换一张** to request one image.

| Code | Category used by Prism |
| --- | --- |
| `pc` | Anime desktop landscape |
| `fj` | Scenery landscape |
| `moe` | Moe desktop landscape |
| `ys` | Genshin Impact landscape |
| `miku` | Hatsune Miku landscape |
| `mp` | Mobile portrait |

These are a selected set of static-image categories, not every endpoint on the Alcy website. Earlier Prism labels called `mp` mixed orientations; 0.8.0 corrects it to mobile portrait to match the service's description. Prism does not load the site's MP4/video endpoints.

## What history saves

- **Locally cached images and thumbnails**, in the current app origin's IndexedDB. Browsing and restoring records work offline, even when the image service is unavailable.
- **Up to 30 distinct recent random images and 64 MiB** of history image/thumbnail bytes. The earliest records are removed when either limit is exceeded. These limits apply to the history; the current-image and original-local backup slots are separate.
- Successful downloads only. A failure, cancellation, storage error, or invalid image does not replace the active wallpaper or add a successful record. Storage writes commit together.
- Records persist through normal app reloads and source updates in the same storage context. Clearing Codex's browser storage can remove them. Configuration JSON export does not include history or image pixels; this is a bounded recent-history cache, not an unlimited photo backup.

**Upgrade limitation:** versions before 0.8.0 did not keep the complete random history. The existing current random image can be retained when you first open the new records or request another random picture. Earlier overwritten pictures cannot be reconstructed. Your last local image backup remains separate.

## Return to your own local picture

In **Background**, select **Restore local image / 恢复本地图片**. Prism preserves the local image that preceded the first random replacement, and later random/history choices do not overwrite it. Select **Choose image / 选择图片** to establish a new local picture. Removing the current picture does not erase the separate local backup or the saved random history.

Local imports accept PNG, JPEG, or WebP up to 20 MiB and 60 million pixels. Stored pictures are resized to a maximum edge of 3840 pixels. Use fit, dimming, and opacity controls to keep text readable; scroll inside the settings column for layout controls below the first screen.

## Network and attribution

The authorized Node backend requests category metadata from `https://t.alcy.cc/json?<category>`, then downloads a validated static image from the same HTTPS service. The service sees the request and IP address. Prism does not upload chats, credentials, or local pictures. There is no automatic startup fetch or timer-based rotation; opening history does not fetch remote thumbnails.

The service credit links to **[t.alcy.cc](https://t.alcy.cc/)** in both the background tab and history panel. Clicking that credit opens the third-party website separately. Image rights remain with their respective owners; this project's GPL code license does not grant redistribution rights to those images. See [Privacy and Permissions](Privacy-and-Permissions.md).

## If something goes wrong

If a new download fails, keep using the current wallpaper or choose a locally cached record. In standalone mode, check the Prism connection and current Codex origin/profile. In legacy mode, update the **installed** Prism package to at least 0.8.0 and complete one successful random change; opening GitHub does not update Tweaks' installed copy. Review renewed Node authorization through the normal Tweaks prompt when using that legacy path.

Direct-file preview can browse/restore records already in that file context but cannot download a new random image; use HTTP preview or the authorized live Codex package. Preview and Codex do not share history. See [Installation](Installation.md) and [Troubleshooting](Troubleshooting.md).
