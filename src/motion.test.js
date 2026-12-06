import test from "node:test";
import assert from "node:assert/strict";
import { springLinear, SPRING_PRESETS, animateEntrance, prefersReducedMotion } from "./motion.js";

test("upstream spring presets produce deterministic finite curves", () => {
  for (const preset of Object.keys(SPRING_PRESETS)) {
    const curve = springLinear(preset);
    assert.equal(curve.samples.length, 40);
    assert.equal(curve.samples[0], 0);
    assert.equal(curve.samples.at(-1), 1);
    assert(curve.durationMs >= 80 && curve.durationMs <= 3600);
    assert(curve.samples.every(value => Number.isFinite(value) && value > -1 && value < 2));
    assert.strictEqual(springLinear(preset), curve);
    assert(Object.isFrozen(curve.samples));
    assert(Math.abs(curve.solveAt(6) - 1) < 0.01);
  }
  assert(springLinear("bouncy").samples.some(value => value > 1));
});

test("critical and overdamped springs remain finite and settle", () => {
  for (const damping of [40, 100]) {
    const curve = springLinear({ stiffness: 400, damping, mass: 1, sampleCount: 96 });
    assert.equal(curve.samples.length, 96);
    assert(curve.samples.every(value => Number.isFinite(value)));
    assert(Math.abs(curve.solveAt(10) - 1) < 0.001);
  }
});

test("invalid spring inputs cannot propagate nonfinite values", () => {
  const curve = springLinear({ stiffness: NaN, damping: Infinity, mass: -Infinity, sampleCount: NaN, velocity: "4" });
  assert.deepEqual(curve.samples, springLinear("default").samples);
  assert.equal(springLinear({ sampleCount: 0 }).samples.length, 12);
  assert.equal(springLinear({ sampleCount: 10000 }).samples.length, 96);
  assert.doesNotThrow(() => springLinear(null));
});

test("entrance respects disabled and reduced motion without touching the host", () => {
  let calls = 0;
  const node = { animate() { calls++; return { cancel() {} }; }, ownerDocument: { defaultView: { matchMedia: () => ({ matches: true }) } } };
  animateEntrance(node, { enabled: false }).cancel();
  animateEntrance(node, { enabled: true }).cancel();
  animateEntrance(null).cancel();
  assert.equal(calls, 0);
});

test("native Codex motion preference overrides the OS fallback", () => {
  const doc = {documentElement: {dataset: {}}, defaultView: {matchMedia: () => ({matches: true})}};
  assert.equal(prefersReducedMotion(doc), true);
  doc.documentElement.dataset.reducedMotion = "false";
  assert.equal(prefersReducedMotion(doc), false);
  doc.defaultView.matchMedia = () => ({matches: false});
  doc.documentElement.dataset.reducedMotion = "true";
  assert.equal(prefersReducedMotion(doc), true);
  delete doc.documentElement.dataset.reducedMotion;
  assert.equal(prefersReducedMotion(doc), false);
});
