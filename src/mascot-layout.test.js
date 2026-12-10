import test from "node:test";
import assert from "node:assert/strict";
import { companionLayout, avoidCompanionObstacles, arrangeCompanions, headDropTarget } from "./mascot-layout.js";
import { companionSeason } from "./mascot-season.js";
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

test("independent positions and stack preferences validate without moving existing themes or wallpapers", () => {
  const old = normalizeConfig({ theme: "warm", positionX: 63, mascotPosition: 47 });
  assert.equal(old.mascotCatPosition, null); assert.equal(old.mascotClawdPosition, null);
  assert.equal(old.mascotPosition, 47); assert.equal(old.mascotSeason, "auto"); assert.equal(old.mascotStack, "none");
  const config = normalizeConfig({ ...old, mascotCatPosition: 200, mascotClawdPosition: -6, mascotStack: "cat-on-clawd", mascotSeason: "winter" });
  assert.equal(config.theme, "warm"); assert.equal(config.positionX, 63);
  assert.equal(config.mascotCatPosition, 100); assert.equal(config.mascotClawdPosition, 0);
  assert.equal(config.mascotStack, "cat-on-clawd"); assert.equal(config.mascotSeason, "winter");
  for (const value of ["constructor", "__proto__", {}, [], false, null, NaN, Infinity]) {
    const invalid = normalizeConfig({ mascotCatPosition: value, mascotClawdPosition: value, mascotStack: value, mascotSeason: value });
    assert.equal(invalid.mascotCatPosition, null); assert.equal(invalid.mascotClawdPosition, null);
    assert.equal(invalid.mascotStack, "none"); assert.equal(invalid.mascotSeason, "auto");
  }
});

test("two-way towers align feet to heads, stay within the composer and adapt to all sizes", () => {
  const viewport = { width: 1280, height: 900 }, rect = { left: 200, top: 650, width: 700, height: 180 };
  for (const size of [2, 3, 4]) for (const stack of ["cat-on-clawd", "clawd-on-cat"]) for (const position of [0, 100]) {
    const result = arrangeCompanions(rect, viewport, { size, stack, catPosition: position, clawdPosition: position });
    assert.equal(result.stack, stack);
    const [top, bottom] = stack.split("-on-"), rider = result.members.find(item => item.kind === top), base = result.members.find(item => item.kind === bottom);
    assert.equal(rider.left, base.left);
    assert.equal(rider.top + 18 * size, base.top + (bottom === "cat" ? 7 : 8) * size);
    assert(result.top >= 4); assert(result.left >= rect.left + 12); assert(result.left + result.width <= rect.left + rect.width - 12);
  }
});

test("stacking refuses collisions and clipped headroom, and separate actors never overlap", () => {
  const viewport = { width: 800, height: 600 }, rect = { left: 100, top: 400, width: 500, height: 150 };
  const obstacles = [{ left: 480, right: 600, top: 310, bottom: 400 }];
  const stacked = arrangeCompanions(rect, viewport, { stack: "cat-on-clawd", clawdPosition: 100 }, obstacles);
  assert(stacked); assert(stacked.left + stacked.width <= 474);
  const shallow = arrangeCompanions({ ...rect, top: 65 }, viewport, { stack: "cat-on-clawd" });
  assert(shallow); assert.equal(shallow.stack, "none");
  const separate = arrangeCompanions(rect, viewport, { catPosition: 50, clawdPosition: 50 });
  const [a, b] = separate.members; assert(Math.abs(a.left - b.left) >= a.width + 6);
  assert.equal(arrangeCompanions(rect, viewport, {}, [{ left: 0, right: 800, top: 200, bottom: 450 }]), null);
  assert.equal(arrangeCompanions(rect, viewport, { mode: "cat", stack: "cat-on-clawd" }).stack, "none");
});

test("head drop requires both horizontal overlap and feet near the head", () => {
  const base = { kind: "clawd", left: 300, top: 400 };
  assert(headDropTarget({ left: 305, top: 370 }, base, 3));
  assert(!headDropTarget({ left: 340, top: 370 }, base, 3));
  assert(!headDropTarget({ left: 305, top: 410 }, base, 3));
  assert(!headDropTarget(null, base, 3)); assert(!headDropTarget(base, null, 3));
});

test("season follows the local calendar at boundaries and explicit selections ignore the date", () => {
  for (let month = 0; month < 12; month++) {
    assert.equal(companionSeason("auto", new Date(2026, month, 1)),
      ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"][month]);
  }
  for (const season of ["off", "spring", "summer", "autumn", "winter"]) assert.equal(companionSeason(season, new Date(2026, 6, 1)), season);
});
