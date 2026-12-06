import test from "node:test";
import assert from "node:assert/strict";
import { BEAM_PADDING, BEAM_PALETTES, beamGeometry, beamBoundaryPoint, resolveBeamPalette, createPowerBeam } from "./power-beam.js";

function fixture({ rendererAvailable = true, hiddenDimensions = true, gl = null } = {}) {
  const listeners = new Map(), queued = new Map(), observed = new Set(), contexts = [];
  let clock = 100, id = 0, fills = 0, strokes = 0;
  const events = prefix => ({
    addEventListener(name, callback) { listeners.set(`${prefix}:${name}`, callback); },
    removeEventListener(name) { listeners.delete(`${prefix}:${name}`); },
  });
  const media = { ...events("media"), matches: false };
  const context = {
    setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {},
    beginPath() {}, roundRect() {}, clip() {}, moveTo() {}, lineTo() {}, drawImage() {},
    createRadialGradient() { return { addColorStop() {} }; },
    fillRect() { fills++; }, stroke() { strokes++; },
  };
  const view = {
    ...events("view"), devicePixelRatio: 2.5, matchMedia: () => media,
    requestAnimationFrame(callback) { queued.set(++id, callback); return id; },
    cancelAnimationFrame(token) { queued.delete(token); },
    ResizeObserver: class { constructor(callback) { this.callback = callback; } observe() { observed.add(this); } disconnect() { observed.delete(this); } },
    MutationObserver: class { constructor(callback) { this.callback = callback; } observe() { observed.add(this); } disconnect() { observed.delete(this); } },
  };
  const surface = { ...events("surface"), width: 300, height: 150, getContext: type => type === "webgl2" ? gl : null };
  const doc = { ...events("doc"), hidden: false, defaultView: view,
    hasFocus: () => true, documentElement: { dataset: {} }, createElement: () => surface };
  const canvas = {
    ...events("canvas"), ownerDocument: doc, hidden: false, width: 300, height: 150,
    cssWidth: 612, cssHeight: 132,
    get clientWidth() { return hiddenDimensions && this.hidden ? 0 : this.cssWidth; },
    get clientHeight() { return hiddenDimensions && this.hidden ? 0 : this.cssHeight; },
    getContext(type) { contexts.push(type); return rendererAvailable ? context : null; },
  };
  return {
    canvas, doc, view, surface, media, listeners, queued, observed, contexts,
    get fills() { return fills; }, get strokes() { return strokes; },
    dispatch(name) { listeners.get(name)?.({ preventDefault() {} }); },
    frame(delta = 16) { clock += delta; const next = queued.entries().next().value; if (next) { queued.delete(next[0]); next[1](clock); } },
  };
}

test("beam palette preserves upstream colors and bounds custom accents", () => {
  assert.equal(BEAM_PADDING, 6);
  assert.equal(BEAM_PALETTES.gemini.length, 6);
  assert.deepEqual(BEAM_PALETTES.neon[0], [0, .84, .98, 1]);
  assert.deepEqual(resolveBeamPalette("invalid"), BEAM_PALETTES.gemini);
  assert.deepEqual(resolveBeamPalette("accent", "#ff8000")[1], [1, 128 / 255, 0, 1]);
  assert.deepEqual(resolveBeamPalette("accent", "#f00;url(x)"), resolveBeamPalette("accent"));
  for (const color of resolveBeamPalette("accent", "#ffffff")) {
    for (const component of color) assert(component >= 0 && component <= 1);
  }
});

test("rounded boundary is continuous, closed and constrained to its true perimeter", () => {
  const geometry = beamGeometry(612, 132, 20);
  assert.equal(geometry.w, 600); assert.equal(geometry.h, 120);
  assert.deepEqual(beamBoundaryPoint(0, geometry), [300, 0]);
  assert.deepEqual(beamBoundaryPoint(1, geometry), beamBoundaryPoint(0, geometry));
  assert.deepEqual(beamBoundaryPoint(-.3, geometry), beamBoundaryPoint(.7, geometry));
  const tolerance = geometry.length / 1000 * 1.02;
  let last = beamBoundaryPoint(0, geometry);
  for (let i = 1; i <= 1000; i++) {
    const point = beamBoundaryPoint(i / 1000, geometry);
    assert(Math.hypot(point[0] - last[0], point[1] - last[1]) <= tolerance);
    const qx = Math.abs(point[0]) - (geometry.hx - geometry.r);
    const qy = Math.abs(point[1]) - (geometry.hy - geometry.r);
    const signedDistance = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - geometry.r;
    assert(Math.abs(signedDistance) < .000001);
    last = point;
  }
  assert.equal(beamGeometry(10, 5).length, 0);
  assert.deepEqual(beamBoundaryPoint(NaN, beamGeometry(Infinity, -5)), [0, 0]);
});

test("idle beam creates no context, reveals a hidden canvas before sizing and fades fully to rest", () => {
  const f = fixture(), beam = createPowerBeam(f.canvas);
  assert.equal(f.canvas.hidden, true);
  assert.equal(f.contexts.length, 0); assert.equal(f.queued.size, 0);
  beam.update({ active: true });
  assert.equal(f.canvas.hidden, false);
  assert.equal(beam.getStatus().renderer, "canvas2d"); assert.equal(f.queued.size, 1);
  for (let i = 0; i < 25; i++) f.frame();
  assert.equal(beam.getStatus().fade, 1);
  assert(f.fills > 0 && f.strokes > 0);
  assert.equal(f.canvas.width, 1224); assert.equal(f.canvas.height, 264);
  beam.update({ active: false });
  for (let i = 0; i < 45; i++) f.frame();
  assert.equal(beam.getStatus().fade, 0); assert.equal(f.canvas.hidden, true); assert.equal(f.queued.size, 0);
  const count = beam.getStatus().frames;
  f.frame(); assert.equal(beam.getStatus().frames, count);
  beam.dispose(); beam.dispose();
  assert.equal(f.listeners.size, 0); assert.equal(f.observed.size, 0);
  beam.update({ active: true }); assert.equal(f.queued.size, 0);
});

test("reduced motion uses one static draw and respects native choice over OS preference", () => {
  const f = fixture(), beam = createPowerBeam(f.canvas);
  f.media.matches = true;
  beam.update({ active: true });
  assert.equal(f.queued.size, 0); assert.equal(beam.getStatus().frames, 1);
  assert.equal(beam.getStatus().fade, 1);
  f.doc.documentElement.dataset.reducedMotion = "false";
  beam.update({ speed: 10, palette: "neon" });
  assert.equal(f.queued.size, 1); assert.equal(beam.getStatus().speed, 2);
  beam.update({ motion: false });
  assert.equal(f.queued.size, 0); assert.equal(beam.getStatus().reducedMotion, true);
  beam.update({ active: false });
  assert.equal(f.canvas.hidden, true); assert.equal(f.queued.size, 0);
  beam.dispose();
});

test("focus, visibility and size changes pause without advancing suspended time", () => {
  const f = fixture(), beam = createPowerBeam(f.canvas);
  beam.update({ active: true }); f.frame();
  const before = beam.getStatus().phase;
  f.dispatch("view:blur"); assert.equal(f.queued.size, 0);
  f.frame(60000); assert.equal(beam.getStatus().phase, before);
  f.dispatch("view:focus"); assert.equal(f.queued.size, 1); f.frame();
  assert(Math.abs(beam.getStatus().phase - before) < .01);
  f.doc.hidden = true; f.dispatch("doc:visibilitychange"); assert.equal(f.queued.size, 0);
  f.doc.hidden = false; f.dispatch("doc:visibilitychange"); assert.equal(f.queued.size, 1);
  f.canvas.cssWidth = 0; beam.update({}); assert.equal(f.queued.size, 0);
  f.canvas.cssWidth = 10000; f.canvas.cssHeight = 10000; beam.update({}); f.frame();
  assert(f.canvas.width <= 4096 && f.canvas.height <= 4096);
  assert(f.canvas.width * f.canvas.height <= 4198401);
  beam.dispose();
});

test("unavailable canvas does not schedule frames or repeatedly retry initialization", () => {
  const f = fixture({ rendererAvailable: false }), beam = createPowerBeam(f.canvas);
  beam.update({ active: true });
  assert.equal(beam.getStatus().renderer, "unavailable");
  assert.equal(f.canvas.hidden, true); assert.equal(f.queued.size, 0);
  beam.update({ active: true });
  assert.equal(f.contexts.length, 1);
  beam.dispose(); assert.equal(f.listeners.size, 0);
});

test("failed WebGL compile releases partial resources and uses the 2D fallback", () => {
  const deleted = [];
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3,
    createShader: type => ({ type }), shaderSource() {}, compileShader() {}, getShaderParameter: () => false,
    deleteShader: shader => deleted.push(shader),
    getExtension: () => ({ loseContext() { deleted.push("context"); } }),
  };
  const f = fixture({ gl }), beam = createPowerBeam(f.canvas);
  beam.update({ active: true, motion: false });
  assert.equal(beam.getStatus().renderer, "canvas2d");
  assert.equal(deleted.length, 2); assert(f.strokes > 0);
  beam.dispose();
});
