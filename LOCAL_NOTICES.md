# Third-Party Notices

## Prism standalone visual identity (2026-12-08)

The faceted Prism icon in `standalone/Brand.cs`, its SVG counterpart under
`standalone/assets`, and the custom native dashboard controls are original
project additions under the combined project's GPL-3.0-only terms. Icon PNG
and ICO variants are generated from code; they do not contain a third-party
brand logo or copied artwork. The 10 ICO sizes span 16–256 px.

## Standalone Windows development build (2026-12-08)

`standalone/` adds a Prism-owned loopback CDP loader and incremental numeric
usage scanner. These components do not embed or execute Codex Tweaks or
CodexBar code. They reuse the existing Prism renderer under this project's
GPL-3.0-only terms and retain its upstream notices.

The Windows packaged-app activation interface uses standard Windows COM
identifiers. The earlier local Prism launcher and the Codex Tweaks startup
behavior informed compatibility checks; no Tweaks binaries are bundled.

The portable Windows x64 artifact bundles the official Node.js v24.14.0
runtime, with SHA256 checked against the Node release manifest. Its complete
license, including third-party dependency notices, is retained in
`standalone/NODE-LICENSE.txt` and `runtime/LICENSE.txt` in the portable folder.
The source build script records the runtime checksum in `BUILD-INFO.json`.

## Codex Tweaks documentation screenshots

The two Windows manager examples in `docs/images/tweaks-windows-*.png` are
unmodified public screenshots from codex-tweaks/codex-tweaks v3.5.12,
commit `6f7d7499685519267e39a331a7849953530c73b8`.
Copyright (c) 2026 cr-zhichen. MIT licensed; the complete notice and original
source links are retained in [docs/images/README.md](docs/images/README.md).

## Lucide 0.468.0

ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

## Obsidian Prism Derivation

Version 0.1 used Obsidian Prism by RMvdesi only as a design reference.
Version 0.2 includes adapted palette values, material styles, optical-field
mathematics, and spring-motion code from that project. Version 0.3 additionally
adapts its wave propagation solver and pointer-driven skimmer/disturbance
behavior. The combined port is
distributed under GPL-3.0-only; see LICENSE, NOTICE, THIRD_PARTY_NOTICES.md,
and PORTING.md for the upstream attribution and source mapping.
Prism for Codex is an independent, unofficial port and is not affiliated with
the upstream author or OpenAI.

## Agy Powertools Derivation

Version 0.4 adapts the rounded-perimeter composer beam shader and sidebar
animation vocabulary from Agy Powertools 2.19.19, by WhiteBr1ck and contributors.
Snapshot: `7f4d57b961cbc7ee41c8802a4d47a0f10fdb6737`.
Sources: `lib/native-ui.js` and `lib/native-sidebar-monitor.js`.
The beam shader retains the upstream palette, phase and rounded perimeter
math, with corrected smoothstep ordering, independent canvas ownership,
reduced-motion support, bounded resolution and lifecycle cleanup.
Sidebar effects are an adapted CSS implementation, not a pixel-identical port.
The loaded-message search/export implementation is independent.

The original MIT notice is preserved in [LICENSE-AGY](./LICENSE-AGY) and
`src/power-beam.js`. The combined distribution remains GPL-3.0-only.

Version 0.5 adds an independently implemented Agy-inspired statistics overview
in `src/usage-dashboard.js` and `.css`, informed by `lib/native-panels.js`.
It does not copy the Antigravity telemetry backend. The fixed read-only
CodexBar adapter parses existing schema-6 data and uses the user's existing
local price cache; no CodexBar source code or data is redistributed.

## New-Chat Usage Overview

Version 0.7 independently implements an inline new-chat usage overview inspired
by the upstream welcome panel. It shares the existing sanitized CodexBar
aggregation logic, does not copy an Antigravity telemetry backend, and does not
invent missing session, message or quota metrics. No new dependencies or
network destinations are introduced.

## Alcy Random Wallpaper Integration

Version 0.6 adds an independently implemented, user-triggered integration with
栗次元 (Alcy), `https://t.alcy.cc/`. It requests the service's category JSON
endpoint and validated static images on the same HTTPS origin. It does not
copy service source code, bundle wallpapers, load remote executable code or add
npm dependencies. Supported category keys are `pc`, `fj`, `moe`, `ys`, `miku`
and `mp` (mixed orientations).

The service is contacted only when the user requests a random wallpaper, not
on activation or a timer. It receives the request and IP address, but no
cookies, chat, account information or local-file uploads. Downloads are bounded
to 25 seconds, 20 MiB and 60 million image pixels, with static raster validation.
Images are kept in the user's local IndexedDB; a preceding local wallpaper is
preserved separately for restoration. Cancellation or failure does not replace
the current wallpaper.

Third-party images retain their respective rights. The code's GPL-3.0-only
license does not grant rights to images supplied by the service. This package
does not claim affiliation with or endorsement by Alcy or image rights holders.
The integration requires the normal trust review of the new Node revision;
Node permission grants full code execution as the current user. Direct-file
preview does not support random downloads; HTTP preview and the authorized
Codex backend use separate local storage contexts.
