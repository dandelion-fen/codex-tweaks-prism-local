/*
 * Derived from Obsidian Prism prism-rim-canvas.js, Copyright (C) 2026 RMvdesi.
 * Source: https://github.com/RMvdesi/obsidian-prism
 * Commit: f9294d6bb617ed45a1830b441ac5e1ca2795d6b7. GPL-3.0-only; see NOTICE.
 * Modified 2026-12-06: isolated spectral rim and composer reflection renderer;
 * parent-owned geometry, bounded buffers, on-demand frames and explicit cleanup.
 */

import { prefersReducedMotion } from "./motion.js";

const PALETTES = {
  default: {
    dark: [[0, "rgba(255,255,255,.96)"], [.24, "#4285F4"], [.5, "#9B72CB"], [.74, "#EA4335"], [.92, "#FBBC04"], [1, "rgba(251,188,4,0)"]],
    light: [[.56, "#C8DDF5"], [.76, "#D6D0F2"], [.85, "rgba(214,208,242,0)"], [1, "rgba(214,208,242,0)"]],
  },
  warm: {
    dark: [[0, "rgba(255,246,238,.95)"], [.26, "#F6BD60"], [.54, "#F0A37E"], [.82, "#D97757"], [1, "rgba(217,119,87,0)"]],
    light: [[.56, "#F3DAC4"], [.76, "#F0CFD3"], [.85, "rgba(240,207,211,0)"], [1, "rgba(240,207,211,0)"]],
  },
  cobalt: {
    dark: [[0, "rgba(240,249,255,.96)"], [.26, "#7CE2FF"], [.56, "#4285F4"], [.86, "#1B49B2"], [1, "rgba(27,73,178,0)"]],
    light: [[.56, "#C5E2F5"], [.76, "#C8D5F5"], [.85, "rgba(200,213,245,0)"], [1, "rgba(200,213,245,0)"]],
  },
  iris: {
    dark: [[0, "rgba(245,243,255,.95)"], [.26, "#DDD6FE"], [.56, "#A58AF8"], [.86, "#6D28D9"], [1, "rgba(109,40,217,0)"]],
    light: [[.56, "#DCD2F5"], [.76, "#ECD2EE"], [.85, "rgba(236,210,238,0)"], [1, "rgba(236,210,238,0)"]],
  },
  amber: {
    dark: [[0, "rgba(255,251,235,.95)"], [.26, "#FDE68A"], [.56, "#F2B84B"], [.86, "#D97706"], [1, "rgba(217,119,6,0)"]],
    light: [[.56, "#F3E4BC"], [.76, "#F2D8BF"], [.85, "rgba(242,216,191,0)"], [1, "rgba(242,216,191,0)"]],
  },
  mono: {
    dark: [[0, "rgba(248,250,252,.92)"], [.28, "#E2E8F0"], [.6, "#94A3B8"], [.88, "#64748B"], [1, "rgba(100,116,139,0)"]],
    light: [[.56, "#DCE2EA"], [.76, "#CFD7E2"], [.85, "rgba(207,215,226,0)"], [1, "rgba(207,215,226,0)"]],
  },
};
const LIGHT_HEAD = [[0, "rgba(255,255,255,.98)"], [.35, "rgba(255,255,255,.92)"]];
const MAX_PIXELS = 2 * 1024 * 1024;
const MAX_SIDE = 4096;
const finite = value => typeof value === "number" && Number.isFinite(value);
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

function toneOf(accent) {
  if (Object.hasOwn(PALETTES, accent)) return accent;
  return ["#d97757", "#c25934", "alabaster"].includes(accent) ? "warm" : "default";
}

function gradient(ctx, x, y, radius, stops) {
  const result = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [position, color] of stops) result.addColorStop(position, color);
  return result;
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, width, height, r);
  else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }
}

function reflection(ctx, point, size, scale, dark, intensity) {
  if (size.width * size.height > 120000) return;
  const outside = Math.hypot(Math.max(-point.x, point.x - size.width, 0), Math.max(-point.y, point.y - size.height, 0));
  const alpha = intensity * Math.max(0, 1 - outside / 42) * (dark ? 1 : .36);
  if (alpha <= .01) return;
  const x = (point.x + 3.2) * scale, y = (point.y + 4.2) * scale;
  const cx = x + 2 * scale, cy = y + 3 * scale, r = 26 * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient(ctx, cx, cy, r, dark
    ? [[0, "rgba(248,252,255,.135)"], [.45, "rgba(216,232,252,.05)"], [1, "rgba(200,220,250,0)"]]
    : [[0, "rgba(255,255,255,.18)"], [.45, "rgba(218,226,240,.05)"], [1, "rgba(232,238,248,0)"]]);
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  const points = [0, 0, 0, 13.8, 3.6, 10.5, 6.1, 15.6, 8, 14.7, 5.5, 9.6, 10.1, 9.6];
  function ghost(offset, factor, gx, gy, stops) {
    const s = factor * scale;
    ctx.save();
    ctx.translate(x + offset * scale, y + offset * scale);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i] * s, points[i + 1] * s);
    ctx.closePath();
    ctx.fillStyle = ctx.createLinearGradient(0, 0, gx * s, gy * s);
    for (const [position, color] of stops) ctx.fillStyle.addColorStop(position, color);
    ctx.fill();
    ctx.restore();
  }
  ghost(-.55, 1.18, 8, 16, dark
    ? [[0, "rgba(232,242,255,.055)"], [.55, "rgba(204,224,248,.024)"], [1, "rgba(180,205,238,0)"]]
    : [[0, "rgba(232,238,248,.08)"], [.55, "rgba(218,226,240,.03)"], [1, "rgba(218,226,240,0)"]]);
  ghost(0, 1.04, 7, 15, dark
    ? [[0, "rgba(252,254,255,.115)"], [.45, "rgba(222,235,252,.048)"], [1, "rgba(190,210,240,.006)"]]
    : [[0, "rgba(255,255,255,.18)"], [.45, "rgba(232,238,248,.05)"], [1, "rgba(218,226,240,0)"]]);
  ctx.restore();
}

// The caller owns CSS placement, local pointer coordinates and the canvas node.
export function createRimLight(canvas) {
  const doc = canvas.ownerDocument, view = doc?.defaultView;
  const media = view?.matchMedia?.("(prefers-reduced-motion: reduce)");
  const settings = { enabled: false, motion: true, dark: true, intensity: .65, accent: "default", radius: 10 };
  const removers = [];
  let disposed = false, focused = true, frame = null, context = null;
  let pointer = null, rendered = null, frames = 0, renderer = "not-initialized", scale = 1;
  canvas.hidden = true;

  function listen(target, name, callback) {
    target?.addEventListener?.(name, callback);
    removers.push(() => target?.removeEventListener?.(name, callback));
  }

  function stop() {
    if (frame !== null) view?.cancelAnimationFrame?.(frame);
    frame = null;
    if (rendered && context) context.clearRect(0, 0, canvas.width, canvas.height);
    rendered = null;
    canvas.hidden = true;
  }

  function allowed() {
    return !disposed && settings.enabled && settings.motion && settings.intensity > .001
      && !prefersReducedMotion(doc) && !doc?.hidden && focused;
  }

  function dimensions() {
    const rect = canvas.getBoundingClientRect?.();
    const width = canvas.clientWidth || rect?.width || 0;
    const height = canvas.clientHeight || rect?.height || 0;
    return finite(width) && finite(height) && width > 0 && height > 0 ? { width, height } : null;
  }

  function render() {
    frame = null;
    if (!allowed() || !pointer) return stop();
    canvas.hidden = false;
    const size = dimensions();
    if (!size) return stop();
    const outside = Math.hypot(Math.max(-pointer.x, pointer.x - size.width, 0), Math.max(-pointer.y, pointer.y - size.height, 0));
    if (outside > (settings.dark ? 280 : 155)) {
      pointer = null;
      return stop();
    }
    if (!context && renderer !== "unavailable") {
      try { context = canvas.getContext("2d"); } catch { context = null; }
      renderer = context ? "canvas2d" : "unavailable";
    }
    if (!context) return stop();
    const nativeScale = finite(view?.devicePixelRatio) && view.devicePixelRatio > 0 ? view.devicePixelRatio : 1;
    scale = Math.min(nativeScale, 1.5, MAX_SIDE / Math.max(size.width, size.height), Math.sqrt(MAX_PIXELS / (size.width * size.height)));
    const width = Math.max(1, Math.floor(size.width * scale)), height = Math.max(1, Math.floor(size.height * scale));
    const signature = `${width}|${height}|${settings.dark}|${settings.intensity}|${settings.accent}|${settings.radius}|${scale}`;
    if (rendered && signature === rendered.signature && Math.abs(pointer.x - rendered.x) < .5 && Math.abs(pointer.y - rendered.y) < .5) return;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = context, x = pointer.x * scale, y = pointer.y * scale, dark = settings.dark;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    try {
      const corner = settings.radius * scale;
      roundedRect(ctx, 0, 0, width, height, corner);
      ctx.clip();
      ctx.globalAlpha = settings.intensity;
      ctx.fillStyle = gradient(ctx, x, y, (dark ? 210 : 120) * scale, dark
        ? [[0, "rgba(238,245,255,.068)"], [.42, "rgba(206,224,250,.026)"], [.8, "rgba(180,202,238,.006)"], [1, "rgba(180,202,238,0)"]]
        : [[0, "rgba(255,255,255,.11)"], [.46, "rgba(218,226,240,.032)"], [.85, "rgba(218,226,240,0)"], [1, "rgba(218,226,240,0)"]]);
      const glowRadius = (dark ? 210 : 120) * scale;
      ctx.fillRect(x - glowRadius, y - glowRadius, glowRadius * 2, glowRadius * 2);
      reflection(ctx, pointer, size, scale, dark, settings.intensity);
    } finally { ctx.restore(); }
    ctx.save();
    try {
      const inset = .75 * scale, palette = PALETTES[toneOf(settings.accent)];
      roundedRect(ctx, inset, inset, Math.max(0, width - 2 * inset), Math.max(0, height - 2 * inset), settings.radius * scale);
      ctx.globalAlpha = dark ? settings.intensity : Math.min(.4, settings.intensity * .36);
      ctx.lineWidth = (dark ? 1.45 : 1.15) * scale;
      ctx.strokeStyle = gradient(ctx, x, y, (dark ? 240 : 118) * scale, dark ? palette.dark : LIGHT_HEAD.concat(palette.light));
      ctx.stroke();
    } finally { ctx.restore(); }
    rendered = { signature, x: pointer.x, y: pointer.y };
    frames++;
  }

  function schedule() {
    if (!allowed() || !pointer) return stop();
    if (frame !== null || renderer === "unavailable") return;
    if (view?.requestAnimationFrame) frame = view.requestAnimationFrame(render);
    else render();
  }

  function invalidate() { rendered = null; schedule(); }
  listen(doc, "visibilitychange", () => { if (doc.hidden) { pointer = null; stop(); } else invalidate(); });
  listen(view, "blur", () => { focused = false; pointer = null; stop(); });
  listen(view, "focus", () => { focused = true; invalidate(); });
  listen(view, "resize", invalidate);
  listen(media, "change", () => { if (prefersReducedMotion(doc)) { pointer = null; stop(); } else invalidate(); });
  const resizeObserver = view?.ResizeObserver ? new view.ResizeObserver(invalidate) : null;
  resizeObserver?.observe(canvas);
  const preferenceObserver = view?.MutationObserver ? new view.MutationObserver(() => {
    if (prefersReducedMotion(doc)) { pointer = null; stop(); } else invalidate();
  }) : null;
  if (doc?.documentElement) preferenceObserver?.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-reduced-motion"] });

  return {
    update(next = {}) {
      if (disposed || !next || typeof next !== "object") return;
      for (const key of ["enabled", "motion", "dark"]) if (typeof next[key] === "boolean") settings[key] = next[key];
      if (finite(next.intensity)) settings.intensity = clamp(next.intensity, 0, 1);
      if (finite(next.radius)) settings.radius = clamp(next.radius, 0, 256);
      if (typeof next.accent === "string") settings.accent = next.accent.toLowerCase();
      if (!allowed()) pointer = null;
      invalidate();
    },
    setPointer(next) {
      if (disposed || !next || !finite(next.x) || !finite(next.y)) return;
      if (!allowed()) return;
      pointer = { x: next.x, y: next.y };
      schedule();
    },
    clearPointer() { pointer = null; stop(); },
    getStatus() {
      return { enabled: settings.enabled, running: frame !== null, pointerActive: Boolean(pointer), renderer,
        frames, pixelWidth: canvas.width, pixelHeight: canvas.height, dpr: scale,
        reducedMotion: prefersReducedMotion(doc), disposed };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      pointer = null;
      stop();
      resizeObserver?.disconnect();
      preferenceObserver?.disconnect();
      for (const remove of removers) remove();
      canvas.width = canvas.height = 0;
      context = null;
    },
  };
}
