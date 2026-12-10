# Visual Port Record

Modified 2026-12-06. Non-official Codex derivative of Obsidian Prism by RMvdesi.

Upstream snapshot: `f9294d6bb617ed45a1830b441ac5e1ca2795d6b7`.

## Source Mapping

| Upstream | Codex Port | Adaptation |
| --- | --- | --- |
| `style.css` palette blocks | `src/config.js` | Exact core background/sidebar/card/text/accent values for four presets |
| `style.css` Smoked Obsidian tokens | `src/prism-materials.css` | Sheen, specular edge, shadow and graphite keycaps; native Codex selectors |
| `vendor/prism-dock` material/layout vocabulary | `src/index.js`, `src/prism-materials.css` | Independent centered control panel; original three-tab local workflow retained |
| `motion-engine.js` spring solver | `src/motion.js` | Pure ESM solver, owned animation handles, no upstream globals |
| `ripple-core.js` hash/noise/fbm/horizon/glyph mathematics | `src/optics.js` | Dedicated WebGL2 canvas, 2D fallback, bounded buffer, visibility/reduced-motion lifecycle |
| `ripple-core.js` wave solver and `home-ripple-host.js` pointer interaction | `src/wave-field.js`, `src/optics.js` | Pointer-follow aura, movement skimmer wakes and background click disturbances; local settings for enablement and strength |
| `prism-rim-canvas.js` | `src/rim-light.js` | Original spectrum, clipped glass light and double pointer reflection; currently main composer only |
| `home-ripple-host.js` idle behavior | `src/optics.js` | Fade pointer after 750ms, clear at 1200ms, stop RAF once waves settle; optional continuous ambient mode |
| Agy `lib/native-ui.js` | `src/power-beam.js` | Rounded-perimeter shader, palettes and speed; detached WebGL2 with 2D fallback and reduced-motion static state |
| Agy `lib/native-sidebar-monitor.js` | `src/power-tools.css`, `src/surface-effects.js` | Simplified CSS sweep and pulse modes, verified native state adapter and scroll clipping |
| Independent implementation | `src/conversation-tools.js` | Loaded DOM messages only; literal search, temporary navigation highlight, Markdown export |
| Agy usage overview layout | `src/usage-dashboard.js`, `src/usage-dashboard.css` | Independent Agy-inspired aggregate view, bounded filters, trends, heatmap and model table; no copied telemetry backend |
| Prism welcome usage overview | `src/usage-home.js`, `src/usage-home.css`, `src/home-usage-host.js`, `src/usage-summary.js` | Independent inline new-chat view sharing sanitized aggregates with the detailed dashboard; native composer preserved |
| Independent aggregate compatibility reader | `src/usage-data.js`, `src/usage-provider.js`, `src/node.js` | Fixed read-only cache adapter, inclusive input/cached input/output/reasoning semantics; sanitized aggregate RPC |
| None; 0.1 local implementation | `src/storage.js` | Preserved raster validation and IndexedDB wallpaper storage |
| Independent integration in 0.6.0 | `src/random-wallpaper.js`, `src/random-wallpaper-client.js`, `src/node.js`, `src/storage.js` | User-triggered Alcy static-image download, fixed-origin validation, cancellable RPC and atomic local-wallpaper backup |

## Current Prism application

### Pixel companion adaptation — 2026-12-10

The cat/Clawd parts and palette subset in **src/mascot-art.js** derive from Obsidian Prism **dual-mascot-rig.js** at **f7568cea57672d0d51dcee96d4f2e52b4a87601e** (RMvdesi, with the credited 0DNANCY pixel foundation). The art file records the modified date and GPL-3.0-only attribution. This is a small local compositor, not the complete upstream rig.

**src/mascots.js**, **mascot-layout.js** and **mascots.css** implement the independent Codex attachment, top-rail group drag/keyboard control, input-event reaction, configuration persistence and power lifecycle. They reuse Prism's existing visible native activity adapter and reduced-motion policy. No upstream Antigravity host/global modules, multi-species ecosystem, remote assets or new runtime dependencies are imported.

Prism adds its own native Windows control window, original application icon, bundled runtime, verified loopback connection, incremental token collector and official reference-price snapshot under standalone/. The shared renderer supplies themes, effects, wallpapers/history, message tools and daily/model statistics.

The current native collector is independent of the aggregate compatibility reader listed above. It retains numeric/hashed indexes and exposes day/model summaries. Settings and image storage remain in the Codex origin.

## Attribution and distribution

Preserve LICENSE, LICENSE-AGY, LICENSE-MIT-0.1, NOTICE, THIRD_PARTY_NOTICES.md and LOCAL_NOTICES.md. They retain original author credits and component terms. Keep the existing visible source credit in the application settings. The combined project remains GPL-3.0-only; complete corresponding source accompanies distributions.

Detailed historical development records remain in Git history. Current validation is in docs/STANDALONE-VALIDATION.md. Private logs, indexes, accounts, API keys, test profiles and local backups must remain outside source and release archives.
