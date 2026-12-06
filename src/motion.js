/*
 * Derived from Obsidian Prism motion-engine.js, Copyright (C) 2026 RMvdesi.
 * Source: https://github.com/RMvdesi/obsidian-prism
 * Commit: f9294d6bb617ed45a1830b441ac5e1ca2795d6b7. GPL-3.0-only; see NOTICE.
 * Modified 2026-12-06: pure ESM spring solver and scoped Codex entrance adapter.
 */

export const SPRING_PRESETS = Object.freeze({
  snappy: Object.freeze({ stiffness: 420, damping: 30, mass: 0.9 }),
  bouncy: Object.freeze({ stiffness: 380, damping: 20, mass: 1 }),
  default: Object.freeze({ stiffness: 380, damping: 26, mass: 1 }),
  gentle: Object.freeze({ stiffness: 260, damping: 26, mass: 1.05 }),
  micro: Object.freeze({ stiffness: 440, damping: 24, mass: 0.85 }),
  indicator: Object.freeze({ stiffness: 430, damping: 32, mass: 0.9 }),
});

const cache = new Map();
const finite = (value, fallback) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

export function springLinear(options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const preset = SPRING_PRESETS[typeof options === "string" ? options : opts.preset] || SPRING_PRESETS.default;
  const k = clamp(finite(opts.stiffness, preset.stiffness), 20, 3000);
  const c = clamp(finite(opts.damping, preset.damping), 1, 400);
  const m = clamp(finite(opts.mass, preset.mass), 0.05, 20);
  const velocity = clamp(finite(opts.velocity, 0), -50, 50);
  const delta = clamp(finite(opts.restDelta, 0.001), 0.0001, 0.05);
  const speed = clamp(finite(opts.restSpeed, 0.001), 0.0001, 0.05);
  const count = Math.round(clamp(finite(opts.sampleCount, 40), 12, 96));
  const key = `${k}|${c}|${m}|${velocity}|${delta}|${speed}|${count}`;
  if (cache.has(key)) return cache.get(key);

  const w0 = Math.sqrt(k / m), zeta = c / (2 * Math.sqrt(k * m));
  let position, derivative;
  if (zeta < 1 - 1e-5) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta), b = (velocity - zeta * w0) / wd;
    position = t => t <= 0 ? 0 : 1 + Math.exp(-zeta * w0 * t) * (-Math.cos(wd * t) + b * Math.sin(wd * t));
    derivative = t => t <= 0 ? velocity : Math.exp(-zeta * w0 * t) *
      (-zeta * w0 * (-Math.cos(wd * t) + b * Math.sin(wd * t)) + wd * Math.sin(wd * t) + b * wd * Math.cos(wd * t));
  } else if (zeta > 1 + 1e-5) {
    const g = w0 * Math.sqrt(zeta * zeta - 1), r1 = -zeta * w0 + g, r2 = -zeta * w0 - g;
    const c1 = (velocity + r2) / (2 * g), c2 = -1 - c1;
    position = t => t <= 0 ? 0 : 1 + c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
    derivative = t => t <= 0 ? velocity : c1 * r1 * Math.exp(r1 * t) + c2 * r2 * Math.exp(r2 * t);
  } else {
    const b = velocity - w0;
    position = t => t <= 0 ? 0 : 1 + Math.exp(-w0 * t) * (-1 + b * t);
    derivative = t => t <= 0 ? velocity : Math.exp(-w0 * t) * (-w0 * (-1 + b * t) + b);
  }
  const step = 1 / 240;
  let end = 0.08;
  for (let t = step; t <= 3.6; t += step) {
    if (Math.abs(1 - position(t)) > delta || Math.abs(derivative(t)) > speed) end = t;
  }
  const seconds = clamp(end + step, 0.08, 3.6);
  const samples = Array.from({ length: count }, (_, index) =>
    index === 0 ? 0 : index === count - 1 ? 1 : +position(index / (count - 1) * seconds).toFixed(4));
  const result = Object.freeze({
    easing: `linear(${samples.join(", ")})`, durationMs: Math.round(seconds * 1000),
    samples: Object.freeze(samples), solveAt: position,
  });
  if (cache.size >= 64) cache.delete(cache.keys().next().value);
  cache.set(key, result);
  return result;
}

export function prefersReducedMotion(doc) {
  const nativeChoice = doc?.documentElement?.dataset?.reducedMotion;
  if (nativeChoice != null) return nativeChoice === "true";
  return Boolean(doc?.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

export function animateEntrance(element, { enabled = true, level = "standard" } = {}) {
  const view = element?.ownerDocument?.defaultView;
  const reduced = prefersReducedMotion(element?.ownerDocument);
  if (!enabled || level === "off" || reduced || !element?.animate) return { cancel() {} };
  const subtle = level === "subtle";
  const curve = springLinear(subtle ? "gentle" : level === "ultra" ? "bouncy" : "snappy");
  const easing = view?.CSS?.supports?.("animation-timing-function", curve.easing)
    ? curve.easing : "cubic-bezier(0.22, 1.25, 0.36, 1)";
  const animation = element.animate([
    { opacity: 0, transform: `translate3d(${subtle ? 10 : 24}px,0,0) scale(${subtle ? 0.998 : 0.985})` },
    { opacity: 1, transform: "translate3d(0,0,0) scale(1)" },
  ], { duration: subtle ? 180 : Math.min(curve.durationMs, 750), easing, fill: "none" });
  animation.finished?.catch?.(() => {});
  return { cancel() { animation.cancel(); } };
}
