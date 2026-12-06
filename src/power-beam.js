/*
 * Rounded-perimeter shader and palettes adapted from agy-powertools,
 * lib/native-ui.js, commit 7f4d57b961cbc7ee41c8802a4d47a0f10fdb6737.
 * Copyright (c) 2026 WhiteBr1ck and contributors. MIT License.
 * Modified 2026-12-06: standalone Codex canvas renderer, WebGL2, Canvas2D
 * fallback, bounded surfaces, defined smoothstep and accessible lifecycle.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

import { prefersReducedMotion } from "./motion.js";

export const BEAM_PADDING = 6;
export const BEAM_PALETTES = Object.freeze(Object.fromEntries(Object.entries({
  gemini: [[.26, .52, .96, 1], [.61, .45, .80, 1], [.92, .26, .21, 1], [.98, .55, .20, 1], [.98, .74, .02, 1], [.20, .66, .33, 1]],
  aurora: [[.16, .88, .62, 1], [.15, .74, .98, 1], [.46, .38, .98, 1], [.86, .44, .98, 1]],
  colorful: [[.20, .82, .44, 1], [.18, .58, .95, 1], [.68, .34, .95, 1], [.98, .34, .64, 1], [.98, .62, .22, 1]],
  neon: [[0, .84, .98, 1], [.28, .40, 1, 1], [.82, .20, .98, 1], [.98, .20, .58, 1]],
}).map(([name, colors]) => [name, Object.freeze(colors.map(color => Object.freeze(color)))])));

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const finite = (value, fallback) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const fract = value => value - Math.floor(value);
const ARC = .34;

export function resolveBeamPalette(name, accent = "#4285f4") {
  if (name !== "accent") return BEAM_PALETTES[name] || BEAM_PALETTES.gemini;
  const hex = typeof accent === "string" && /^#[\da-f]{6}$/i.test(accent) ? accent : "#4285f4";
  const rgb = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
  const high = rgb.map(value => Math.min(1, value * 1.18 + .12));
  return [[...rgb, .32], [...rgb, 1], [...high, 1], [...rgb, .32]];
}

export function beamGeometry(width, height, radius = 20) {
  const w = Math.max(0, finite(width, 0) - BEAM_PADDING * 2);
  const h = Math.max(0, finite(height, 0) - BEAM_PADDING * 2);
  const hx = w / 2, hy = h / 2;
  const r = clamp(finite(radius, 20), 0, Math.min(hx, hy));
  const ix = hx - r, iy = hy - r, quarter = Math.PI * r / 2;
  return { w, h, hx, hy, r, ix, iy, quarter, length: 4 * ix + 4 * iy + 4 * quarter };
}

// Phase starts at the right edge midpoint and travels clockwise in CSS space.
export function beamBoundaryPoint(phase, geometry) {
  const { hx, hy, r, ix, iy, quarter, length } = geometry;
  if (!(length > 0)) return [0, 0];
  let s = fract(finite(phase, 0)) * length;
  if (s < iy) return [hx, s]; s -= iy;
  if (s < quarter) { const a = s / r; return [ix + r * Math.cos(a), iy + r * Math.sin(a)]; } s -= quarter;
  if (s < 2 * ix) return [ix - s, hy]; s -= 2 * ix;
  if (s < quarter) { const a = Math.PI / 2 + s / r; return [-ix + r * Math.cos(a), iy + r * Math.sin(a)]; } s -= quarter;
  if (s < 2 * iy) return [-hx, iy - s]; s -= 2 * iy;
  if (s < quarter) { const a = Math.PI + s / r; return [-ix + r * Math.cos(a), -iy + r * Math.sin(a)]; } s -= quarter;
  if (s < 2 * ix) return [-ix + s, -hy]; s -= 2 * ix;
  if (s < quarter) { const a = Math.PI * 1.5 + s / r; return [ix + r * Math.cos(a), -iy + r * Math.sin(a)]; } s -= quarter;
  return [hx, -iy + s];
}

const VERTEX_SOURCE = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FRAGMENT_SOURCE = `#version 300 es
precision highp float;
const float PI = 3.14159265359;
uniform vec2 u_res;
uniform vec2 u_scale;
uniform vec2 u_size;
uniform float u_pad;
uniform float u_radius;
uniform float u_phase;
uniform float u_arc;
uniform float u_glow;
uniform float u_intensity;
uniform float u_fade;
uniform float u_dark;
uniform vec4 u_colors[8];
uniform int u_count;
out vec4 outColor;
float sdRoundedBox(vec2 p, vec2 hs, float r) {
  vec2 q = abs(p) - (hs - r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
float perimeterParam(vec2 p, vec2 hs, float r) {
  vec2 ih = max(hs - r, vec2(0.0));
  float q = PI * r * 0.5;
  float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
  float baseBL = ih.y + q + 2.0 * ih.x;
  float baseL = baseBL + q;
  float baseTL = baseL + 2.0 * ih.y;
  float baseTR = baseTL + q + 2.0 * ih.x;
  vec2 ap = abs(p);
  float s;
  if (ap.x > ih.x && ap.y > ih.y) {
    vec2 v = ap - ih;
    float ang = atan(v.y, v.x);
    if (p.x >= 0.0 && p.y >= 0.0) s = ih.y + r * ang;
    else if (p.x < 0.0 && p.y >= 0.0) s = baseBL + r * (PI * 0.5 - ang);
    else if (p.x < 0.0) s = baseTL + r * ang;
    else s = baseTR + r * (PI * 0.5 - ang);
  } else if ((hs.x - ap.x) < (hs.y - ap.y)) {
    if (p.x >= 0.0) s = p.y >= 0.0 ? p.y : L + p.y;
    else s = baseL + (ih.y - p.y);
  } else {
    if (p.y >= 0.0) s = ih.y + q + (ih.x - p.x);
    else s = baseTL + q + (p.x + ih.x);
  }
  return fract(s / max(L, 0.001));
}
vec4 samplePalette(float t) {
  if (u_count <= 1) return u_colors[0];
  float x = clamp(t, 0.0, 1.0) * float(u_count - 1);
  int i = min(int(floor(x)), u_count - 2);
  return mix(u_colors[i], u_colors[i + 1], x - float(i));
}
vec2 boundaryPoint(float s, vec2 hs, float r) {
  vec2 ih = max(hs - r, vec2(0.0));
  float q = PI * r * 0.5;
  float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
  float rr = max(r, 0.001);
  s = s - L * floor(s / max(L, 0.001));
  float l = ih.y;
  if (s < l) return vec2(hs.x, s); s -= l;
  l = q; if (s < l) { float a = s / rr; return vec2(ih.x, ih.y) + r * vec2(cos(a), sin(a)); } s -= l;
  l = 2.0 * ih.x; if (s < l) return vec2(ih.x - s, hs.y); s -= l;
  l = q; if (s < l) { float a = PI * 0.5 + s / rr; return vec2(-ih.x, ih.y) + r * vec2(cos(a), sin(a)); } s -= l;
  l = 2.0 * ih.y; if (s < l) return vec2(-hs.x, ih.y - s); s -= l;
  l = q; if (s < l) { float a = PI + s / rr; return vec2(-ih.x, -ih.y) + r * vec2(cos(a), sin(a)); } s -= l;
  l = 2.0 * ih.x; if (s < l) return vec2(-ih.x + s, -hs.y); s -= l;
  l = q; if (s < l) { float a = PI * 1.5 + s / rr; return vec2(ih.x, -ih.y) + r * vec2(cos(a), sin(a)); } s -= l;
  return vec2(hs.x, -ih.y + s);
}
vec4 orbitGlowBlobs(vec2 p, float distIn, vec2 hs, float r, float sigmaBase) {
  vec2 ih = max(hs - r, vec2(0.0));
  float L = 4.0 * ih.x + 4.0 * ih.y + 2.0 * PI * r;
  float delta = u_arc * L / 48.0;
  float sigma = max(sigmaBase, 0.72 * delta);
  if (distIn > 3.0 * sigma) return vec4(0.0);
  float inv2s2 = 0.5 / (sigma * sigma);
  float norm = delta / (sigma * 2.50663);
  vec4 acc = vec4(0.0);
  for (int k = 0; k < 48; k++) {
    float t = (float(k) + 0.5) / 48.0;
    float sp = fract(1.0 - u_arc + t * u_arc + u_phase);
    vec2 dv = p - boundaryPoint(sp * L, hs, r);
    float g = exp(-dot(dv, dv) * inv2s2);
    if (g < 0.003) continue;
    float bell = pow(sin(PI * t), 1.6);
    vec4 c4 = samplePalette(t);
    float v = g * norm * bell * clamp(c4.a, 0.0, 1.0);
    acc += vec4(c4.rgb * v, v);
  }
  return acc;
}
void main() {
  if (u_fade <= 0.001) { outColor = vec4(0.0); return; }
  vec2 pos = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_scale;
  vec2 hs = u_size * 0.5;
  float r = min(u_radius, min(hs.x, hs.y));
  vec2 p = pos - (vec2(u_pad) + hs);
  float sd = sdRoundedBox(p, hs, r);
  if (sd > u_pad) { outColor = vec4(0.0); return; }
  float distIn = max(0.0, -sd);
  float outsideMask = 1.0 - smoothstep(0.0, 4.4, max(0.0, sd));
  float insideMask = 1.0 - smoothstep(-0.4, 2.4, sd);
  vec4 acc = vec4(0.0);
  float tt = (fract(perimeterParam(p, hs, r) - u_phase) - (1.0 - u_arc)) / u_arc;
  if (tt >= 0.0) {
    float profile = pow(sin(PI * clamp(tt, 0.0, 1.0)), 1.2);
    float crispBoost = mix(1.12, 1.0, u_dark);
    float crisp = crispBoost * (1.0 - smoothstep(0.45, 2.05, abs(sd))) * (1.0 - smoothstep(-0.2, 2.1, sd));
    float halo = mix(0.46, 0.62, u_dark) * exp(-distIn / max(u_glow * 0.14, 0.7)) * outsideMask;
    vec4 c4 = samplePalette(tt);
    float w = (crisp + halo) * profile * clamp(c4.a, 0.0, 1.0);
    acc += vec4(c4.rgb * w, w);
  }
  vec4 blobs = orbitGlowBlobs(p, distIn, hs, r, max(u_glow, 0.001) * 0.72);
  acc += mix(0.32, 0.54, u_dark) * max(insideMask, 0.24 * outsideMask) * blobs;
  float total = acc.a;
  if (total <= 0.0001) { outColor = vec4(0.0); return; }
  float alpha = clamp(total * u_intensity * u_fade, 0.0, 1.0);
  outColor = vec4(acc.rgb / total * alpha, alpha);
}`;

function createGlRenderer(surface) {
  const gl = surface.getContext?.("webgl2", { alpha: true, antialias: false,
    premultipliedAlpha: true, depth: false, stencil: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  let program, buffer, vao;
  const shaders = [];
  const dispose = () => {
    try {
      for (const shader of shaders) gl.deleteShader(shader);
      if (buffer) gl.deleteBuffer(buffer);
      if (vao) gl.deleteVertexArray(vao);
      if (program) gl.deleteProgram(program);
      gl.getExtension?.("WEBGL_lose_context")?.loseContext();
    } catch {}
  };
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX_SOURCE], [gl.FRAGMENT_SHADER, FRAGMENT_SOURCE]]) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Beam shader unavailable");
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error("Beam shader compile failed");
    }
    program = gl.createProgram();
    if (!program) throw new Error("Beam program unavailable");
    for (const shader of shaders) gl.attachShader(program, shader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Beam program link failed");
    vao = gl.createVertexArray(); buffer = gl.createBuffer();
    if (!vao || !buffer) throw new Error("Beam buffer unavailable");
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const attribute = gl.getAttribLocation(program, "a_pos");
    if (attribute < 0) throw new Error("Beam attribute unavailable");
    gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    const uniforms = Object.fromEntries(["res", "scale", "size", "pad", "radius", "phase", "arc", "glow", "intensity", "fade", "dark", "count"]
      .map(name => [name, gl.getUniformLocation(program, `u_${name}`)]));
    uniforms.colors = gl.getUniformLocation(program, "u_colors[0]");
    const flat = new Float32Array(32);
    return {
      dispose,
      draw({ width, height, geometry, phase, fade, dark, colors, pixelWidth, pixelHeight }) {
        if (gl.isContextLost()) throw new Error("Beam context lost");
        if (surface.width !== pixelWidth) surface.width = pixelWidth;
        if (surface.height !== pixelHeight) surface.height = pixelHeight;
        gl.viewport(0, 0, pixelWidth, pixelHeight);
        gl.useProgram(program); gl.bindVertexArray(vao);
        gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST);
        gl.uniform2f(uniforms.res, pixelWidth, pixelHeight);
        gl.uniform2f(uniforms.scale, pixelWidth / width, pixelHeight / height);
        gl.uniform2f(uniforms.size, geometry.w, geometry.h);
        for (const [name, value] of Object.entries({ pad: BEAM_PADDING, radius: geometry.r, phase, arc: ARC,
          glow: dark ? 12.5 : 9, intensity: dark ? .96 : .9, fade, dark: dark ? 1 : 0 })) gl.uniform1f(uniforms[name], value);
        flat.fill(0); colors.forEach((color, index) => flat.set(color, index * 4));
        gl.uniform4fv(uniforms.colors, flat); gl.uniform1i(uniforms.count, colors.length);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
    };
  } catch {
    dispose();
    return null;
  }
}

function samplePalette(colors, t) {
  const x = clamp(t, 0, 1) * (colors.length - 1), index = Math.min(colors.length - 2, Math.floor(x)), f = x - index;
  return colors[index].map((value, component) => value + (colors[index + 1][component] - value) * f);
}

function drawFallback(ctx, { geometry, phase, fade, dark, colors }) {
  const { hx, hy, r, w, h, length } = geometry;
  const delta = ARC * length / 48, sigma = Math.max((dark ? 12.5 : 9) * .72, .72 * delta);
  const norm = delta / (sigma * 2.50663), intensity = dark ? .96 : .9;
  const colorCss = (color, alpha) => `rgba(${Math.round(color[0] * 255)},${Math.round(color[1] * 255)},${Math.round(color[2] * 255)},${clamp(alpha, 0, 1)})`;
  const point = t => beamBoundaryPoint(1 - ARC + t * ARC + phase, geometry);
  ctx.save(); ctx.translate(BEAM_PADDING + hx, BEAM_PADDING + hy);
  ctx.beginPath(); ctx.roundRect(-hx - 4, -hy - 4, w + 8, h + 8, r + 4); ctx.clip();
  // Match the upstream 48-point Gaussian halo; crisp edge follows beneath it.
  for (let k = 0; k < 48; k++) {
    const t = (k + .5) / 48, [x, y] = point(t), color = samplePalette(colors, t);
    const alpha = Math.pow(Math.sin(Math.PI * t), 1.6) * norm * color[3] * fade * intensity * (dark ? .54 : .32);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, sigma * 3);
    for (const stop of [0, .25, .5, .75, 1]) gradient.addColorStop(stop, colorCss(color, alpha * Math.exp(-4.5 * stop * stop)));
    ctx.fillStyle = gradient; ctx.fillRect(x - sigma * 3, y - sigma * 3, sigma * 6, sigma * 6);
  }
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let k = 0; k < 96; k++) {
    const t = (k + .5) / 96, color = samplePalette(colors, t);
    const alpha = Math.pow(Math.sin(Math.PI * t), 1.2) * color[3] * fade * intensity;
    const a = point(k / 96), b = point((k + 1) / 96);
    ctx.strokeStyle = colorCss(color, alpha);
    ctx.shadowColor = colorCss(color, alpha * .62); ctx.shadowBlur = dark ? 5 : 3.5; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
  }
  ctx.restore();
}

/** Canvas bounds include BEAM_PADDING on each edge. No host-state discovery. */
export function createPowerBeam(canvas) {
  const doc = canvas?.ownerDocument, view = doc?.defaultView;
  const state = { active: false, dark: true, palette: "gemini", speed: 1, motion: true, accent: "#4285f4", radius: 20 };
  let disposed = false, focused = doc?.hasFocus?.() !== false, raf = 0, lastTime = 0;
  let fade = 0, phase = .62, ctx = null, surface = null, gpu = null;
  let renderer = "not-initialized", width = 0, height = 0, frames = 0;
  const media = view?.matchMedia?.("(prefers-reduced-motion: reduce)");
  const reduced = () => !state.motion || prefersReducedMotion(doc);
  const available = () => !disposed && !doc?.hidden && focused && width > 32 && height > 32;
  const cancel = () => { if (raf) view?.cancelAnimationFrame?.(raf); raf = 0; lastTime = 0; };
  const clear = () => { if (ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); } };
  const onContextLost = event => {
    event.preventDefault?.();
    surface?.removeEventListener?.("webglcontextlost", onContextLost);
    gpu?.dispose(); gpu = null; surface = null;
    if (!disposed) { renderer = ctx ? "canvas2d" : "unavailable"; sync(); }
  };
  function initialize() {
    if (renderer !== "not-initialized") return renderer !== "unavailable";
    try { ctx = canvas.getContext?.("2d", { alpha: true }); } catch {}
    if (!ctx) { renderer = "unavailable"; return false; }
    try { surface = doc?.createElement?.("canvas"); gpu = surface ? createGlRenderer(surface) : null; } catch { gpu = null; }
    renderer = gpu ? "webgl2" : "canvas2d";
    if (gpu) surface.addEventListener?.("webglcontextlost", onContextLost);
    else surface = null;
    return true;
  }
  function render() {
    if (!initialize()) { canvas.hidden = true; return false; }
    const ratio = Math.min(clamp(finite(view?.devicePixelRatio, 1), 1, 2), 4096 / Math.max(width, height), Math.sqrt(4194304 / (width * height)));
    const pixelWidth = Math.max(1, Math.round(width * ratio)), pixelHeight = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    clear();
    const params = { width, height, pixelWidth, pixelHeight, geometry: beamGeometry(width, height, state.radius),
      phase, fade: fade * fade * (3 - 2 * fade), dark: state.dark, colors: resolveBeamPalette(state.palette, state.accent) };
    if (gpu) {
      try { gpu.draw(params); ctx.drawImage(surface, 0, 0); }
      catch { surface?.removeEventListener?.("webglcontextlost", onContextLost); gpu.dispose(); gpu = null; surface = null; renderer = "canvas2d"; }
    }
    if (!gpu) {
      ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
      drawFallback(ctx, params);
    }
    frames++;
    return true;
  }
  function schedule() {
    if (!raf && available() && !reduced() && (state.active || fade > .001) && renderer !== "unavailable") {
      raf = view?.requestAnimationFrame?.(tick) || 0;
    }
  }
  function tick(now) {
    raf = 0;
    if (!available()) { cancel(); return; }
    if (reduced()) { sync(); return; }
    const dt = lastTime ? clamp((finite(now, lastTime) - lastTime) / 1000, 0, .05) : 1 / 60;
    lastTime = finite(now, 0);
    fade = clamp(fade + dt * (state.active ? 1 / .32 : -1 / .55), 0, 1);
    phase = fract(phase + dt * state.speed / 2.8);
    if (fade <= .001 && !state.active) { fade = 0; clear(); canvas.hidden = true; lastTime = 0; return; }
    if (render()) schedule();
  }
  function sync() {
    if (disposed) return;
    if (renderer === "unavailable") { cancel(); canvas.hidden = true; return; }
    if (!state.active && fade <= .001) { cancel(); canvas.hidden = true; clear(); return; }
    // hidden canvases have no client dimensions, so reveal before measuring.
    canvas.hidden = false;
    width = Math.max(0, finite(canvas.clientWidth, 0)); height = Math.max(0, finite(canvas.clientHeight, 0));
    if (!available()) { cancel(); return; }
    if (reduced()) {
      cancel(); fade = state.active ? 1 : 0; canvas.hidden = !state.active;
      if (state.active) render(); else clear();
      return;
    }
    if (!initialize()) { cancel(); canvas.hidden = true; return; }
    schedule();
  }
  const onBlur = () => { focused = false; cancel(); };
  const onFocus = () => { focused = true; sync(); };
  const onVisibility = () => { if (doc?.hidden) cancel(); else sync(); };
  const ResizeObserverClass = view?.ResizeObserver;
  const sizeObserver = ResizeObserverClass ? new ResizeObserverClass(sync) : null;
  const MutationObserverClass = view?.MutationObserver;
  const motionObserver = MutationObserverClass && doc?.documentElement ? new MutationObserverClass(sync) : null;
  canvas.hidden = true;
  sizeObserver?.observe(canvas);
  motionObserver?.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-reduced-motion"] });
  if (!sizeObserver) view?.addEventListener?.("resize", sync);
  view?.addEventListener?.("blur", onBlur); view?.addEventListener?.("focus", onFocus);
  doc?.addEventListener?.("visibilitychange", onVisibility);
  if (media?.addEventListener) media.addEventListener("change", sync);
  else media?.addListener?.(sync);
  return {
    update(options = {}) {
      if (disposed || !options || typeof options !== "object") return;
      for (const key of ["active", "dark"]) if (typeof options[key] === "boolean") state[key] = options[key];
      if (typeof options.motion === "boolean") state.motion = options.motion;
      else if (options.motion === "off") state.motion = false;
      else if (["subtle", "standard", "ultra"].includes(options.motion)) state.motion = true;
      if (options.palette === "accent" || Object.hasOwn(BEAM_PALETTES, options.palette)) state.palette = options.palette;
      if (typeof options.speed === "number" && Number.isFinite(options.speed)) state.speed = clamp(options.speed, .25, 2);
      if (typeof options.radius === "number" && Number.isFinite(options.radius)) state.radius = clamp(options.radius, 0, 200);
      if (typeof options.accent === "string" && /^#[\da-f]{6}$/i.test(options.accent)) state.accent = options.accent;
      sync();
    },
    getStatus() { return { renderer, active: state.active, animating: Boolean(raf), reducedMotion: reduced(),
      paused: !available(), disposed, fade, phase, frames, palette: state.palette, speed: state.speed }; },
    dispose() {
      if (disposed) return;
      disposed = true; cancel();
      sizeObserver?.disconnect(); motionObserver?.disconnect();
      if (!sizeObserver) view?.removeEventListener?.("resize", sync);
      view?.removeEventListener?.("blur", onBlur); view?.removeEventListener?.("focus", onFocus);
      doc?.removeEventListener?.("visibilitychange", onVisibility);
      if (media?.removeEventListener) media.removeEventListener("change", sync);
      else media?.removeListener?.(sync);
      surface?.removeEventListener?.("webglcontextlost", onContextLost);
      gpu?.dispose(); gpu = null;
      if (surface) { surface.width = 1; surface.height = 1; surface = null; }
      clear(); ctx = null; canvas.hidden = true;
    },
  };
}
