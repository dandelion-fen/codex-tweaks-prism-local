import test from "node:test";
import assert from "node:assert/strict";
import { companionLayout, avoidCompanionObstacles } from "./mascot-layout.js";
import { DEFAULT_CONFIG, normalizeConfig } from "./config.js";

test("companions migrate without discarding themes, wallpaper or pause and validate imported settings", () => {
  const migrated = normalizeConfig({ theme: "warm", dim: 23, positionX: 64, paused: true });
  assert.equal(migrated.mascots, true); assert.equal(migrated.mascotMode, "duo");
  assert.equal(migrated.theme, "warm"); assert.equal(migrated.dim, 23);
  assert.equal(migrated.positionX, 64); assert.equal(migrated.paused, true);
  const configured = normalizeConfig({ mascots: false, mascotInteractive: false, mascotMode: "cat", mascotSize: 100, mascotPosition: -2 });
  assert.equal(configured.mascots, false); assert.equal(configured.mascotInteractive, false);
  assert.equal(configured.mascotMode, "cat"); assert.equal(configured.mascotSize, 4); assert.equal(configured.mascotPosition, 0);
  for (const value of ["false", null, "__proto__", [], {}]) {
    const invalid = normalizeConfig({ mascots: value, mascotInteractive: value, mascotMode: value, mascotSize: value, mascotPosition: value });
    for (const key of ["mascots", "mascotInteractive", "mascotMode", "mascotSize", "mascotPosition"]) assert.equal(invalid[key], DEFAULT_CONFIG[key]);
  }
  assert.equal(normalizeConfig({ mascots: 1, mascotInteractive: 0 }).mascots, true);
  assert.equal(normalizeConfig({ mascotInteractive: 0 }).mascotInteractive, true);
});

test("companions remain inside a visible composer rail at all scales, modes and edges", () => {
  const viewport = { width: 1280, height: 900 };
  for (const width of [80, 110, 160, 320, 700]) for (const size of [2, 3, 4]) {
    for (const mode of ["cat", "clawd", "duo"]) for (const position of [-100, 0, 50, 100, 200]) {
      const rect = { left: 200, top: 650, width, height: 180 };
      const layout = companionLayout(rect, viewport, { size, mode, position });
      assert(layout); assert(layout.left >= rect.left + 12);
      assert(layout.left + layout.width <= rect.left + rect.width - 12 + .001);
      assert(layout.top >= 0); assert(layout.scale >= 2 && layout.scale <= 4);
      assert(layout.top + 18 * layout.scale === rect.top);
      assert(layout.kinds.length <= 2);
    }
  }
});

test("missing, clipped and invalid composer geometry hides companions instead of floating in the workspace", () => {
  const viewport = { width: 1000, height: 800 }, rect = { left: 100, top: 600, width: 500, height: 140 };
  for (const invalid of [null, {}, { ...rect, top: 20 }, { ...rect, left: -1 }, { ...rect, width: 950 },
    { ...rect, width: 60 }, { ...rect, height: 400 }, { ...rect, top: NaN }, { ...rect, left: Infinity }]) {
    assert.equal(companionLayout(invalid, viewport), null);
  }
});

test("inline dock targets take precedence over companion placement regardless of stacking contexts", () => {
  const layout = companionLayout({ left: 20, top: 600, width: 340, height: 160 }, { width: 390, height: 844 });
  const dock = { left: 180, right: 350, top: 550, bottom: 590 };
  const moved = avoidCompanionObstacles(layout, [dock]);
  assert(moved); assert(moved.left + moved.width <= dock.left - 6);
  assert.equal(avoidCompanionObstacles(layout, [{ left: 0, right: 390, top: 500, bottom: 650 }]), null);
  assert.deepEqual(avoidCompanionObstacles(layout, [{ left: 0, right: 390, top: 10, bottom: 20 }]), layout);
  assert.deepEqual(avoidCompanionObstacles(layout, []), layout);
});
