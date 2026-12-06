import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONFIG, THEMES, normalizeConfig, resolvePalette } from "./config.js";

test("automatic follows host brightness and explicit upstream palettes own their appearance", () => {
  for (const theme of Object.keys(THEMES)) {
    for (const dark of [true, false]) {
      const palette = resolvePalette(theme, dark);
      assert.equal(palette.dark, theme === "system" ? dark : THEMES[theme].dark);
      assert.match(palette.base, /^\d+ \d+ \d+$/);
      assert.match(palette.text, /^#[a-f0-9]{6}$/i);
      assert.notEqual(palette, THEMES[theme]);
    }
  }
  assert.equal(resolvePalette("unknown", true).base, THEMES.obsidian.base);
  assert.equal(resolvePalette("unknown", false).base, THEMES.crystal.base);
});

test("invalid or missing input returns a separate default config", () => {
  for (const value of [undefined, null, true, 42, "paper", []]) {
    const result = normalizeConfig(value);
    assert.deepEqual(result, DEFAULT_CONFIG);
    assert.notEqual(result, DEFAULT_CONFIG);
  }
});

test("defaults and theme definitions cannot be mutated", () => {
  assert(Object.isFrozen(DEFAULT_CONFIG));
  assert(Object.isFrozen(THEMES));
  for (const theme of Object.values(THEMES)) assert(Object.isFrozen(theme));
});

test("normalization retains known valid settings and discards unknown keys", () => {
  const result = normalizeConfig({
    version: 99, theme: "forest", accent: "#A1B2C3", surfaceOpacity: 63.5,
    dim: 20, blur: 8, glassBlur: 22, fit: "contain", positionX: 20, positionY: 80,
    motion: false, wallpaperEnabled: false, paused: true, arbitrary: "discard",
  });
  assert.deepEqual(result, {
    ...DEFAULT_CONFIG, version: 1, theme: "obsidian", accent: "#a1b2c3", accentMode: "custom", surfaceOpacity: 63.5,
    dim: 20, blur: 8, glassBlur: 22, fit: "contain", positionX: 20, positionY: 80,
    motion: false, wallpaperEnabled: false, paused: true,
  });
});

test("legacy themes and default green migrate without discarding wallpaper settings", () => {
  assert.equal(normalizeConfig({theme: "graphite"}).theme, "obsidian");
  assert.equal(normalizeConfig({theme: "paper"}).theme, "crystal");
  assert.equal(normalizeConfig({theme: "wine"}).theme, "warm");
  const legacy = normalizeConfig({theme: "forest", accent: "#45b58f", dim: 22, positionY: 64});
  assert.equal(legacy.accentMode, "theme");
  assert.equal(legacy.dim, 22);
  assert.equal(legacy.positionY, 64);
});

test("four upstream core colors are preserved exactly", () => {
  assert.equal(THEMES.obsidian.sidebar, "#09090b");
  assert.equal(THEMES.warm.base, "20 20 19");
  assert.equal(THEMES.crystal.sidebar, "#e8eef6");
  assert.equal(THEMES.alabaster.base, "246 244 238");
});

test("range values clamp to safe minimums and maximums", () => {
  assert.deepEqual(normalizeConfig({ surfaceOpacity: -10, dim: 200, blur: 800, glassBlur: -1, positionX: -2, positionY: 101 }), {
    ...DEFAULT_CONFIG, surfaceOpacity: 0, dim: 100, blur: 40, glassBlur: 0, positionX: 0, positionY: 100,
  });
});

test("nonfinite numbers and numeric strings are not coerced", () => {
  assert.deepEqual(normalizeConfig({ surfaceOpacity: NaN, dim: Infinity, blur: -Infinity, glassBlur: "22", positionX: null, positionY: false }), DEFAULT_CONFIG);
});

test("boolean settings reject truthy strings and numbers", () => {
  assert.deepEqual(normalizeConfig({ motion: "false", wallpaperEnabled: 0, paused: 1, pointerEffects: "false" }), DEFAULT_CONFIG);
});

test("pointer interaction settings migrate without losing prior appearance or wallpaper values", () => {
  const previous = { version: 1, theme: "warm", dim: 23, positionX: 71, wallpaperEnabled: false, motion: false };
  const migrated = normalizeConfig(previous);
  for (const [key, value] of Object.entries(previous)) assert.equal(migrated[key], value);
  assert.equal(migrated.pointerEffects, true);
  assert.equal(migrated.pointerStrength, 75);
  const configured = normalizeConfig({ ...previous, pointerEffects: false, pointerStrength: 42.5 });
  assert.equal(configured.pointerEffects, false);
  assert.equal(configured.pointerStrength, 42.5);
  assert.equal(configured.dim, 23);
});

test("pointer interaction strength is bounded and rejects non-numeric input", () => {
  assert.equal(normalizeConfig({ pointerStrength: -1 }).pointerStrength, 0);
  assert.equal(normalizeConfig({ pointerStrength: 101 }).pointerStrength, 100);
  assert.equal(normalizeConfig({ pointerStrength: 0 }).pointerStrength, 0);
  for (const value of [NaN, Infinity, -Infinity, "75", null, false]) {
    assert.equal(normalizeConfig({ pointerStrength: value }).pointerStrength, 75);
  }
});

test("all theme IDs are accepted, inherited object property names are not", () => {
  for (const theme of Object.keys(THEMES)) assert.equal(normalizeConfig({ theme }).theme, theme);
  for (const theme of ["toString", "constructor", "__proto__", "unknown", 1]) {
    assert.equal(normalizeConfig({ theme }).theme, DEFAULT_CONFIG.theme);
  }
});

test("only six-digit hex colors are accepted", () => {
  for (const accent of ["#fff", "red", "#12345g", "#12345678", "#ffffff; color:red", null, {}]) {
    assert.equal(normalizeConfig({ accent }).accent, DEFAULT_CONFIG.accent);
  }
});

test("fit is limited to the supported layouts", () => {
  for (const fit of ["cover", "contain", "tile"]) assert.equal(normalizeConfig({ fit }).fit, fit);
  assert.equal(normalizeConfig({ fit: "url(evil)" }).fit, DEFAULT_CONFIG.fit);
});

test("normalization does not mutate supplied settings", () => {
  const input = Object.freeze({ theme: "paper", blur: 100, accent: "#ABCDEF" });
  const result = normalizeConfig(input);
  assert.equal(input.blur, 100);
  assert.equal(input.accent, "#ABCDEF");
  assert.equal(result.blur, 40);
});

test("power and rim defaults migrate without losing existing appearance", () => {
  const migrated = normalizeConfig({theme: "warm", dim: 22, pointerStrength: 42, wallpaperEnabled: false});
  assert.equal(migrated.theme, "warm"); assert.equal(migrated.dim, 22);
  assert.equal(migrated.pointerStrength, 42); assert.equal(migrated.wallpaperEnabled, false);
  assert.equal(migrated.continuousAmbient, false); assert.equal(migrated.rimLight, true);
  assert.equal(migrated.rimStrength, 70); assert.equal(migrated.beamSpeed, 100);
  assert.equal(migrated.composerBeam, true); assert.equal(migrated.sidebarBeam, true);
});

test("power configuration validates enums, bounds and booleans", () => {
  for (const beamPalette of ["gemini", "aurora", "colorful", "neon", "accent"]) assert.equal(normalizeConfig({beamPalette}).beamPalette, beamPalette);
  for (const sidebarStyle of ["sweep", "pulse-inner", "pulse-outside"]) assert.equal(normalizeConfig({sidebarStyle}).sidebarStyle, sidebarStyle);
  assert.equal(normalizeConfig({beamSpeed: -1}).beamSpeed, 25);
  assert.equal(normalizeConfig({beamSpeed: 900}).beamSpeed, 200);
  assert.equal(normalizeConfig({rimStrength: -1}).rimStrength, 0);
  assert.equal(normalizeConfig({rimStrength: 900}).rimStrength, 100);
  for (const value of ["constructor", "__proto__", "toString", null, 1]) {
    assert.equal(normalizeConfig({beamPalette: value}).beamPalette, "gemini");
    assert.equal(normalizeConfig({sidebarStyle: value}).sidebarStyle, "sweep");
  }
  for (const key of ["rimLight", "continuousAmbient", "composerBeam", "sidebarBeam"]) {
    assert.equal(normalizeConfig({[key]: "false"})[key], DEFAULT_CONFIG[key]);
    assert.equal(normalizeConfig({[key]: false})[key], false);
  }
});

test("random wallpaper categories are fixed and older configs keep their appearance", () => {
  assert.equal(normalizeConfig({theme: "warm", dim: 27}).randomCategory, "pc");
  assert.equal(normalizeConfig({theme: "warm", dim: 27}).dim, 27);
  for (const randomCategory of ["pc", "fj", "moe", "ys", "miku", "mp"]) {
    assert.equal(normalizeConfig({randomCategory}).randomCategory, randomCategory);
  }
  for (const randomCategory of ["https://example.org", "__proto__", "../pc", 1, null]) {
    assert.equal(normalizeConfig({randomCategory}).randomCategory, "pc");
  }
});
