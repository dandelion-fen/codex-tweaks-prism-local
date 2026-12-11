import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONFIG, normalizeConfig } from "./config.js";
import { dockPlacement, dockFraction, titlebarSafeTop } from "./dock-layout.js";

test("toolbar settings migrate, import and reject invalid positions without losing appearance", () => {
  const old = normalizeConfig({ theme: "warm", positionX: 32, mascotStack: "cat-on-clawd" });
  assert.equal(old.dockX, null); assert.equal(old.dockY, null); assert.equal(old.dockCollapsed, false);
  const configured = normalizeConfig({ ...old, dockX: 200, dockY: -10, dockCollapsed: true });
  assert.equal(configured.dockX, 100); assert.equal(configured.dockY, 0); assert.equal(configured.dockCollapsed, true);
  assert.equal(configured.theme, "warm"); assert.equal(configured.positionX, 32); assert.equal(configured.mascotStack, "cat-on-clawd");
  for (const value of ["false", "30", null, {}, [], NaN, Infinity, true]) {
    const invalid = normalizeConfig({ dockX: value, dockY: value });
    assert.equal(invalid.dockX, null); assert.equal(invalid.dockY, null);
  }
  assert.equal(normalizeConfig({ dockCollapsed: "false" }).dockCollapsed, DEFAULT_CONFIG.dockCollapsed);
});

test("toolbar positions stay on screen after collapse, expansion, resize and native overlay changes", () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 240 }]) {
    for (const size of [{ width: 240, height: 42 }, { width: 42, height: 42 }]) for (const safeTop of [8, 44]) {
      for (const x of [-80, 0, 50, 100, 300]) for (const y of [-20, 0, 50, 100, 800]) {
        const placed = dockPlacement(viewport, size, { x, y }, safeTop);
        assert(placed.left >= 8); assert(placed.top >= safeTop);
        assert(placed.left + size.width <= viewport.width - 8 + .001);
        assert(placed.top + size.height <= viewport.height - 8 + .001);
        const normalized = dockFraction(viewport, size, placed, safeTop);
        assert.deepEqual(normalized, { x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) });
      }
    }
  }
});

test("native titlebar geometry reserves space and unavailable or malformed APIs fail safely", () => {
  const view = rect => ({ innerHeight: 900, navigator: { windowControlsOverlay: { visible: true, getTitlebarAreaRect: () => rect } } });
  assert.equal(titlebarSafeTop(view({ y: 0, height: 36 })), 44);
  assert.equal(titlebarSafeTop(view({ y: 12, height: 32 })), 52);
  assert.equal(titlebarSafeTop({ innerHeight: 900 }), 8);
  for (const rect of [{ y: -1, height: 36 }, { y: 0, height: 600 }, { y: 0, height: NaN }, { height: 36 }]) assert.equal(titlebarSafeTop(view(rect)), 8);
  assert.equal(titlebarSafeTop({ innerHeight: 900, navigator: { windowControlsOverlay: { visible: true, getTitlebarAreaRect() { throw Error(); } } } }), 8);
});
