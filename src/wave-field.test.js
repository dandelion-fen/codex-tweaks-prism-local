import test from "node:test";
import assert from "node:assert/strict";
import { createWaveField, WAVE_CELL_WIDTH, WAVE_CELL_HEIGHT } from "./wave-field.js";

const seeded = () => {
  let seed = 731;
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
};
const peak = field => field.height.reduce((value, height) => Math.max(value, Math.abs(height)), 0);
const energy = field => field.height.reduce((value, height) => value + height * height, 0);

test("upstream cell sizes and seeded wave evolution are deterministic", () => {
  assert.equal(WAVE_CELL_WIDTH, 7);
  assert.equal(WAVE_CELL_HEIGHT, 15);
  const a = createWaveField(80, 32, seeded()), b = createWaveField(80, 32, seeded());
  a.disturb(40, 16); b.disturb(40, 16);
  for (let i = 0; i < 25; i++) { a.advance(1 / 60); b.advance(1 / 60); }
  assert.deepEqual(a.height, b.height);
  assert(peak(a) > 0.001);
});

test("press waves propagate outside their source and exceed movement wakes", () => {
  const press = createWaveField(120, 50, seeded()), wake = createWaveField(120, 50, seeded());
  press.disturb(60, 25, {radiusScale: 0.52, amplitudeScale: 1});
  wake.skimmer(60, 25, 1);
  for (let i = 0; i < 8; i++) { press.advance(1 / 60); wake.advance(1 / 60); }
  assert(energy(press) > energy(wake) * 2);
  assert(Math.abs(press.height[25 * 120 + 80]) > 0.00001);
  assert.equal(press.active(), true);
});

test("sustained skimming and presses remain finite and bounded", () => {
  const field = createWaveField(100, 40, seeded());
  for (let i = 0; i < 300; i++) {
    field.skimmer(10 + i % 80, 10 + i % 20, (i % 10) / 9);
    if (i % 40 === 0) field.disturb(50, 20);
    field.advance(1 / 60);
    for (const height of field.height) assert(Number.isFinite(height));
    assert(peak(field) < 4);
  }
});

test("invalid dimensions, coordinates and time cannot poison or allocate an unbounded field", () => {
  for (const dimension of [-1, 0, NaN, Infinity, "30", null]) {
    const field = createWaveField(dimension, 40);
    assert.equal(field.height.length, 0);
    field.disturb(0, 0); field.skimmer(0, 0); field.advance(1);
    assert.equal(field.active(), false);
  }
  assert.equal(createWaveField(10000, 1).height.length, 512);
  assert.equal(createWaveField(1, 10000).height.length, 256);
  const field = createWaveField(40, 20, () => NaN);
  field.disturb(NaN, 1); field.skimmer(1, Infinity);
  assert.equal(field.active(), false);
  field.disturb(20, 10);
  const untouched = field.height.slice();
  for (const delta of [-1, 0, Infinity, NaN, "1"]) field.advance(delta);
  assert.deepEqual(field.height, untouched);
  field.advance(1 / 60);
  assert(peak(field) > 0);
  for (const height of field.height) assert(Number.isFinite(height));
});

test("a long suspended interval advances at most 50 milliseconds", () => {
  const a = createWaveField(60, 24, seeded()), b = createWaveField(60, 24, seeded());
  a.disturb(30, 12); b.disturb(30, 12);
  a.advance(600); b.advance(0.05);
  assert.deepEqual(a.height, b.height);
});

test("isolated ripples settle to rest and can be restarted", () => {
  const field = createWaveField(60, 24, seeded());
  field.disturb(30, 12);
  for (let i = 0; i < 1200 && field.active(); i++) field.advance(1 / 60);
  assert.equal(field.active(), false);
  assert.equal(peak(field), 0);
  field.skimmer(30, 12, 0.5);
  field.advance(0.03);
  assert.equal(field.active(), true);
  assert(peak(field) > 0);
});
