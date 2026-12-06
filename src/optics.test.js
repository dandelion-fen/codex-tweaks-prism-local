import test from "node:test";
import assert from "node:assert/strict";
import { createOptics, fieldHash, glyphIndex, parseAccent } from "./optics.js";

test("Prism glyph field is deterministic and remains inside its atlas", () => {
  const values = new Set();
  for (let row = 0; row < 30; row++) {
    for (let column = 0; column < 120; column++) {
      const hash = fieldHash(column, row), index = glyphIndex(column, row, 5);
      assert(hash >= 0 && hash < 1);
      assert.equal(fieldHash(column, row), hash);
      assert(Number.isInteger(index) && index >= 0 && index < 62);
      assert.equal(glyphIndex(column, row, 5), index);
      values.add(index);
    }
  }
  assert.equal(values.size, 62);
  assert.notEqual(glyphIndex(5, 8, 4), glyphIndex(5, 8, 5));
});

test("optics accepts only bounded six-digit accents", () => {
  assert.deepEqual(parseAccent("#ff8000"), [1, 128 / 255, 0]);
  assert.deepEqual(parseAccent("#FFFFFF"), [1, 1, 1]);
  for (const value of [null, "red", "#fff", "#12345g", "#000000;url(x)", {}]) {
    assert.deepEqual(parseAccent(value), parseAccent("#669df6"));
  }
});

test("disabled optics creates no GPU context and unavailable renderers do not spin", () => {
  const listeners = new Map();
  const events = prefix => ({
    addEventListener(name, callback) { listeners.set(`${prefix}:${name}`, callback); },
    removeEventListener(name) { listeners.delete(`${prefix}:${name}`); },
  });
  const media = { matches: false, ...events("media") };
  let requestedFrames = 0, contexts = 0, observed = false;
  const view = {
    ...events("view"), performance: { now: () => 50 }, devicePixelRatio: 1,
    matchMedia: () => media,
    requestAnimationFrame() { requestedFrames++; return requestedFrames; },
    cancelAnimationFrame() {},
    ResizeObserver: class { observe() { observed = true; } disconnect() { observed = false; } },
  };
  const doc = { ...events("doc"), defaultView: view, hidden: false };
  const canvas = {
    ...events("canvas"), ownerDocument: doc, clientWidth: 1440, clientHeight: 900,
    width: 300, height: 150, getContext() { contexts++; return null; },
  };
  const optics = createOptics(canvas);
  assert.equal(contexts, 0);
  assert.equal(canvas.hidden, true);
  assert.equal(optics.getStatus().renderer, "not-initialized");
  optics.update({ enabled: true });
  assert.equal(contexts, 2);
  assert.equal(optics.getStatus().renderer, "unavailable");
  assert.equal(requestedFrames, 0);
  optics.update({ enabled: false });
  assert.equal(canvas.hidden, true);
  optics.dispose();
  optics.dispose();
  assert.equal(observed, false);
  assert.equal(listeners.size, 0);
  optics.update({ enabled: true });
  assert.equal(contexts, 2);
});
