# Prism 0.9.0-alpha.9 — Head stacking and seasonal companions

The cat and Clawd now move independently. Lift one onto the other's head and release when the target glows to stack them. Drag the base to carry both; drag the rider away to separate them. Both stack orders and resolved positions save locally and survive reloads.

Open **外观 → 像素小伙伴** for **伙伴叠放** and **季节装饰**. Left/Right and Home/End move a focused companion; Up/Down stack and separate. Interrupted drags restore the previous arrangement. Placement still yields to the toolbar and respects composer bounds/headroom.

**跟随季节** uses local calendar months (Northern Hemisphere): winter December–February, spring March–May, summer June–August, autumn September–November. Choose another season manually or turn decoration off. Winter adds snowfall, a composer-top snow ridge, snow caps/scarves and a Clawd hat. Spring has flowers/petals, summer sprouts/fireflies and autumn leaves. Reduced motion keeps static decoration; blur, idle sleep, hidden pages, pause and teardown suspend animation. No new network or input-text access is introduced.

## Install or update

Download **Prism-Standalone-0.9.0-alpha.9-win-x64.zip** and its SHA256 checksum. Extract the entire folder, fully exit older Prism, open the new EXE and keep **app/** and **runtime/** alongside it. Alpha.8 users can also use **检查更新** and confirm update/restart when work is saved. The in-app update retains the existing portable installation path.

The bundled runtime and complete corresponding source remain included. Settings, wallpaper history, local numeric usage index and reference-price catalog remain in existing stores. The official reference-price snapshot remains dated 2026-12-08. This is an unsigned Windows x64 alpha.

## Verification

Unit regressions cover configuration migration/import validation, both tower orders, geometry/headroom/collision safety, head-drop boundaries and all calendar months. Browser regressions exercise real pointer dragging, target feedback, carry/dismount, cancellation, reload persistence, seasons, reduced motion and lifecycle cleanup without external requests. Native/standalone and existing wallpaper/usage regressions are recorded in the validation report.

**[Companion tutorial](https://github.com/dandelion-fen/prism-for-codex/wiki/Pixel-Companions) · [Installation](https://github.com/dandelion-fen/prism-for-codex/wiki/Standalone) · [Updates](https://github.com/dandelion-fen/prism-for-codex/wiki/Updates)**
