import test from "node:test";
import assert from "node:assert/strict";
import { createRimLight } from "./rim-light.js";

function fixture({ width = 480, height = 120, dpr = 1, available = true, nativeMotion } = {}) {
  const targets = [], observers = [], gradients = [], strokes = [], paths = [];
  const queued = new Map();
  let nextFrame = 0, contexts = 0, clears = 0, fills = 0;
  function events() {
    const listeners = new Map();
    targets.push(listeners);
    return {
      addEventListener(name, callback) {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name).add(callback);
      },
      removeEventListener(name, callback) { listeners.get(name)?.delete(callback); },
      emit(name) { for (const callback of listeners.get(name) || []) callback(); },
    };
  }
  function makeGradient(kind, args) {
    const value = { kind, args, stops: [], addColorStop(position, color) { this.stops.push([position, color]); } };
    gradients.push(value);
    return value;
  }
  const stack = [];
  const context = {
    globalAlpha: 1,
    save() { stack.push({ globalAlpha: this.globalAlpha, fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth }); },
    restore() { Object.assign(this, stack.pop()); },
    clearRect() { clears++; },
    beginPath() {}, closePath() {}, moveTo() {}, arcTo() {}, lineTo() {}, clip() {}, translate() {},
    roundRect(...args) { paths.push(args); },
    createRadialGradient(...args) { return makeGradient("radial", args); },
    createLinearGradient(...args) { return makeGradient("linear", args); },
    fillRect() { fills++; }, fill() { fills++; },
    stroke() { strokes.push({ alpha: this.globalAlpha, width: this.lineWidth, gradient: this.strokeStyle }); },
  };
  const media = { ...events(), matches: false };
  const view = {
    ...events(), devicePixelRatio: dpr, matchMedia: () => media,
    requestAnimationFrame(callback) { const id = ++nextFrame; queued.set(id, callback); return id; },
    cancelAnimationFrame(id) { queued.delete(id); },
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; this.active = false; observers.push(this); }
      observe() { this.active = true; }
      disconnect() { this.active = false; }
    },
    MutationObserver: class {
      constructor(callback) { this.callback = callback; this.active = false; observers.push(this); }
      observe() { this.active = true; }
      disconnect() { this.active = false; }
    },
  };
  const doc = { ...events(), defaultView: view, hidden: false, documentElement: { dataset: {} } };
  if (nativeMotion !== undefined) doc.documentElement.dataset.reducedMotion = nativeMotion;
  const canvas = {
    ownerDocument: doc, hidden: false, width: 300, height: 150,
    get clientWidth() { return this.hidden ? 0 : width; },
    get clientHeight() { return this.hidden ? 0 : height; },
    getBoundingClientRect() { return { width: this.clientWidth, height: this.clientHeight }; },
    getContext(kind) { assert.equal(kind, "2d"); contexts++; return available ? context : null; },
  };
  return {
    canvas, doc, view, media, context, observers, gradients, strokes, paths,
    get contexts() { return contexts; }, get clears() { return clears; }, get fills() { return fills; },
    get pending() { return queued.size; },
    get listeners() { return targets.reduce((count, map) => count + [...map.values()].reduce((sum, set) => sum + set.size, 0), 0); },
    resize(w, h) { width = w; height = h; },
    flush() { const callbacks = [...queued.values()]; queued.clear(); for (const callback of callbacks) callback(); },
  };
}

test("rim is lazy and coalesces pointer changes without an idle animation loop", () => {
  const env = fixture(), rim = createRimLight(env.canvas);
  assert.equal(env.canvas.hidden, true);
  assert.equal(env.contexts, 0);
  rim.setPointer({ x: 20, y: 20 });
  assert.equal(env.pending, 0);
  rim.update({ enabled: true });
  assert.equal(env.contexts, 0);
  rim.setPointer({ x: 20, y: 20 });
  rim.setPointer({ x: 40, y: 40 });
  assert.equal(env.pending, 1);
  env.flush();
  assert.equal(env.contexts, 1);
  assert.equal(rim.getStatus().frames, 1);
  assert.equal(env.pending, 0);
  assert.equal(rim.getStatus().running, false);
  assert.equal(env.canvas.hidden, false);
  assert.deepEqual(env.strokes[0].gradient.args, [40, 40, 0, 40, 40, 240]);
  rim.setPointer({ x: 40.25, y: 40.25 });
  env.flush();
  assert.equal(rim.getStatus().frames, 1);
  rim.dispose();
});

test("spectral stroke retains upstream stops and small composers get both ghost reflections", () => {
  const env = fixture(), rim = createRimLight(env.canvas);
  rim.update({ enabled: true, intensity: .8, radius: 16 });
  rim.setPointer({ x: 60, y: 60 });
  env.flush();
  assert.deepEqual(env.strokes[0].gradient.stops, [
    [0, "rgba(255,255,255,.96)"], [.24, "#4285F4"], [.5, "#9B72CB"],
    [.74, "#EA4335"], [.92, "#FBBC04"], [1, "rgba(251,188,4,0)"],
  ]);
  assert.equal(env.strokes[0].alpha, .8);
  assert.equal(env.strokes[0].width, 1.45);
  assert.equal(env.gradients.filter(item => item.kind === "linear").length, 2);
  assert.equal(env.paths.at(-1).at(-1), 16);
  assert.equal(env.context.globalAlpha, 1);
  rim.dispose();
});

test("light palettes keep the original white lead-in and attenuate border intensity", () => {
  const env = fixture(), rim = createRimLight(env.canvas);
  rim.update({ enabled: true, dark: false, intensity: 1, accent: "warm" });
  rim.setPointer({ x: 20, y: 20 });
  env.flush();
  assert.deepEqual(env.strokes[0].gradient.stops.slice(0, 3), [
    [0, "rgba(255,255,255,.98)"], [.35, "rgba(255,255,255,.92)"], [.56, "#F3DAC4"],
  ]);
  assert.equal(env.strokes[0].alpha, .36);
  assert.equal(env.strokes[0].width, 1.15);
  assert.equal(env.strokes[0].gradient.args.at(-1), 118);
  rim.dispose();
});

test("known custom accents map to the original warm spectrum and unknown values stay safe", () => {
  const env = fixture(), rim = createRimLight(env.canvas);
  rim.update({ enabled: true, accent: "#D97757" });
  rim.setPointer({ x: 20, y: 20 });
  env.flush();
  assert.equal(env.strokes.at(-1).gradient.stops[1][1], "#F6BD60");
  rim.update({ accent: "url(https://example.com/asset)" });
  env.flush();
  assert.equal(env.strokes.at(-1).gradient.stops[1][1], "#4285F4");
  rim.dispose();
});

test("off-canvas pointer clears the layer and nonfinite input is ignored", () => {
  const env = fixture(), rim = createRimLight(env.canvas);
  rim.update({ enabled: true });
  rim.setPointer({ x: 20, y: 20 });
  env.flush();
  rim.setPointer({ x: NaN, y: 0 });
  assert.equal(env.pending, 0);
  rim.setPointer({ x: -281, y: 0 });
  env.flush();
  assert.equal(env.canvas.hidden, true);
  assert.equal(rim.getStatus().pointerActive, false);
  assert.equal(env.pending, 0);
  rim.dispose();
});

test("large canvases cap the pixel budget and omit composer ghost reflections", () => {
  const env = fixture({ width: 12000, height: 4000, dpr: 4 }), rim = createRimLight(env.canvas);
  rim.update({ enabled: true });
  rim.setPointer({ x: 400, y: 10 });
  env.flush();
  assert(env.canvas.width <= 4096);
  assert(env.canvas.height <= 4096);
  assert(env.canvas.width * env.canvas.height <= 2 * 1024 * 1024);
  assert(rim.getStatus().dpr <= 1.5);
  assert.equal(env.gradients.filter(item => item.kind === "linear").length, 0);
  rim.dispose();
});

test("DPR is capped at 1.5 and settings reject nonfinite numeric values", () => {
  const env = fixture({ dpr: 3 }), rim = createRimLight(env.canvas);
  rim.update({ enabled: true, intensity: .5, radius: 10 });
  rim.update({ intensity: NaN, radius: Infinity, enabled: "true" });
  rim.setPointer({ x: 20, y: 20 });
  env.flush();
  assert.equal(rim.getStatus().dpr, 1.5);
  assert.equal(env.canvas.width, 720);
  assert.equal(env.strokes[0].alpha, .5);
  assert.equal(env.paths.at(-1).at(-1), 15);
  rim.dispose();
});

test("reduced motion cancels a queued frame and native preferences override the OS", () => {
  const env = fixture({ nativeMotion: "false" }), rim = createRimLight(env.canvas);
  env.media.matches = true;
  rim.update({ enabled: true });
  rim.setPointer({ x: 20, y: 20 });
  assert.equal(env.pending, 1);
  env.doc.documentElement.dataset.reducedMotion = "true";
  env.observers[1].callback();
  assert.equal(env.pending, 0);
  assert.equal(env.canvas.hidden, true);
  assert.equal(env.contexts, 0);
  rim.dispose();
});

test("visibility, blur, motion and explicit disable clear the layer", () => {
  const env = fixture(), rim = createRimLight(env.canvas);
  function light() {
    rim.update({ enabled: true, motion: true });
    rim.setPointer({ x: 20, y: 20 });
    env.flush();
    assert.equal(env.canvas.hidden, false);
  }
  light();
  env.doc.hidden = true;
  env.doc.emit("visibilitychange");
  assert.equal(env.canvas.hidden, true);
  env.doc.hidden = false;
  env.doc.emit("visibilitychange");
  assert.equal(env.pending, 0);
  light();
  env.view.emit("blur");
  assert.equal(env.canvas.hidden, true);
  env.view.emit("focus");
  light();
  rim.update({ motion: false });
  assert.equal(env.canvas.hidden, true);
  light();
  rim.update({ enabled: false });
  assert.equal(env.canvas.hidden, true);
  assert.equal(env.pending, 0);
  rim.dispose();
});

test("failed canvas initialization does not retry on each pointer event", () => {
  const env = fixture({ available: false }), rim = createRimLight(env.canvas);
  rim.update({ enabled: true });
  rim.setPointer({ x: 20, y: 20 });
  env.flush();
  rim.setPointer({ x: 40, y: 40 });
  assert.equal(env.contexts, 1);
  assert.equal(env.pending, 0);
  assert.equal(env.canvas.hidden, true);
  assert.equal(rim.getStatus().renderer, "unavailable");
  rim.dispose();
});

test("dispose removes every listener and observer and cancels pending work", () => {
  const env = fixture(), rim = createRimLight(env.canvas);
  rim.update({ enabled: true });
  rim.setPointer({ x: 20, y: 20 });
  assert(env.listeners > 0);
  assert.equal(env.pending, 1);
  rim.dispose();
  rim.dispose();
  assert.equal(env.listeners, 0);
  assert(env.observers.every(observer => !observer.active));
  assert.equal(env.pending, 0);
  assert.equal(env.canvas.width, 0);
  assert.equal(env.canvas.height, 0);
  rim.update({ enabled: true });
  rim.setPointer({ x: 30, y: 30 });
  assert.equal(env.pending, 0);
});
