/*
 * Derived from Obsidian Prism ripple-core.js, Copyright (C) 2026 RMvdesi.
 * Source: https://github.com/RMvdesi/obsidian-prism
 * Commit: f9294d6bb617ed45a1830b441ac5e1ca2795d6b7. GPL-3.0-only; see NOTICE.
 * Modified 2026-12-06: retained noise, glyph and bottom-horizon mathematics;
 * replaced Antigravity state, telemetry and globals with an owned Codex canvas.
 */

import { prefersReducedMotion } from "./motion.js";
import { createWaveField, WAVE_CELL_WIDTH, WAVE_CELL_HEIGHT } from "./wave-field.js";

const GLYPHS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const POINTER_FADE_START = 750;
const IDLE_SLEEP_MS = 1200;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export function fieldHash(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function glyphIndex(column, row, tick) {
  const digit = fieldHash(column * 7 + tick * 13, row * 11 + tick * 3) < 0.3;
  const pick = fieldHash(column * 131 + tick, row * 197 + tick * 7);
  return digit ? Math.floor(pick * 10) : 10 + Math.floor(pick * 52);
}

export function parseAccent(value) {
  const color = typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : "#669df6";
  return [1, 3, 5].map(index => Number.parseInt(color.slice(index, index + 2), 16) / 255);
}

const VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime, uIntensity, uDark, uDpr;
uniform vec3 uAccent;
uniform sampler2D uAtlas;
uniform sampler2D uWaves;
uniform vec2 uWaveGrid;
uniform vec4 uPointer;
uniform float uInteraction, uWaveActive;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm3(vec2 p) {
  float v = 0.0625, a = 0.5;
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}
float waveAt(vec2 uv) {
  vec2 p = clamp(uv * uWaveGrid - 0.5, vec2(0.0), uWaveGrid - 1.0);
  ivec2 a = ivec2(floor(p)), b = min(a + 1, ivec2(uWaveGrid) - 1);
  vec2 f = fract(p);
  return mix(mix(texelFetch(uWaves, a, 0).r, texelFetch(uWaves, ivec2(b.x, a.y), 0).r, f.x),
    mix(texelFetch(uWaves, ivec2(a.x, b.y), 0).r, texelFetch(uWaves, b, 0).r, f.x), f.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / max(uSize, vec2(1.0));
  float y = uv.y / 0.28;
  float t = uTime * 0.56;
  vec2 px = gl_FragCoord.xy / uDpr, res = uSize / uDpr;
  vec2 topUv = vec2(uv.x, 1.0 - uv.y), stepUv = 1.0 / uWaveGrid;
  float height = 0.0;
  vec2 slope = vec2(0.0);
  if (uWaveActive > 0.5 && uInteraction > 0.0) {
    height = waveAt(topUv);
    slope = vec2(waveAt(topUv + vec2(stepUv.x, 0.0)) - waveAt(topUv - vec2(stepUv.x, 0.0)),
      waveAt(topUv + vec2(0.0, stepUv.y)) - waveAt(topUv - vec2(0.0, stepUv.y)));
  }
  float waveLight = tanh(abs(height) * 3.5);
  float prismLight = smoothstep(0.02, 0.35, length(slope) * 4.0);
  vec2 pointerDelta = (topUv - uPointer.xy) * res;
  float pointerDistance = length(pointerDelta);
  float aura = pow(1.0 - smoothstep(0.0, 230.0, pointerDistance), 2.0) * uPointer.z;
  float wA = sin(uv.x * 5.2 - t * 0.68), wB = sin(uv.x * 8.6 + t * 0.46 + 1.4);
  float cu = 0.5 + 0.32 * wA + 0.18 * wB;
  float xE = mix(0.35, 1.0, smoothstep(0.0, 0.3, uv.x) * (1.0 - smoothstep(0.7, 1.0, uv.x)));
  float jut = (fbm3(vec2(px.x / 220.0 + t * 0.18, t * 0.11)) - 0.5) * 0.68
    + (wA * 0.65 + wB * 0.35) * 0.24;
  float h = max(y + 0.36 * jut + 0.11 * (fbm3(vec2(px.x / 90.0 - t * 0.21, t * 0.14 + 3.0)) - 0.5), 0.0);
  float glow = exp(-h * h * 4.0) * (0.76 + 0.42 * cu) * xE;
  float topFeather = 1.0 - smoothstep(1.15, 1.9, y);
  float fd = (1.0 - exp(-1.8 * glow)) * 1.1304178;
  float phase = uv.x * 0.9 + t * 0.15 + 0.22 * fbm3(vec2(uv.x * 3.0, y));
  vec3 cobalt = mix(vec3(0.192, 0.525, 1.0), uAccent, 0.44);
  vec3 cyan = vec3(0.361, 0.776, 0.988), iris = vec3(0.529, 0.392, 0.784);
  vec3 hue = mix(cobalt, cyan, 0.5 + 0.5 * sin(phase * 6.2831853));
  hue = mix(hue, iris, 0.18 + 0.15 * sin(uv.x * 6.0 - t * 0.35));
  float haloA = fd * 0.5 * uIntensity * topFeather;

  // Retain the original bottom-weighted perspective and two-Hz glyph cadence.
  float perspective = 1.0 / (0.72 + uv.y * 0.7);
  vec2 gridPx = vec2((px.x - res.x * 0.5) * perspective + res.x * 0.5, res.y - px.y);
  gridPx += slope * 38.0 * uInteraction;
  gridPx.y += 10.0 * sin(gridPx.x * 0.007 + t * 0.42) + 3.2 * sin(gridPx.x * 0.019 - t * 0.28);
  vec2 cell = floor(gridPx / vec2(9.0, 16.0));
  vec2 local = fract(gridPx / vec2(9.0, 16.0));
  float tick = floor(uTime * 2.0);
  float digit = hash(cell * vec2(7.0, 11.0) + tick * vec2(13.0, 3.0));
  float pick = hash(cell * vec2(131.0, 197.0) + tick * vec2(1.0, 7.0));
  float index = digit < 0.3 ? floor(pick * 10.0) : 10.0 + floor(pick * 52.0);
  float letter = texture(uAtlas, vec2((index + local.x) / 62.0, local.y)).a;
  float patchMask = 0.3 + 0.7 * smoothstep(0.35, 0.65, fbm3(cell * 0.15));
  float edge = smoothstep(0.0, 0.09, uv.x) * (1.0 - smoothstep(0.91, 1.0, uv.x));
  float breath = 0.82 + 0.18 * sin(uTime * 0.598 + noise(cell * 0.06) * 6.28);
  float interactiveLight = (waveLight * 0.8 + prismLight * 0.24 + aura * 0.44) * uInteraction;
  float glyphA = letter * patchMask * edge * (topFeather * (0.055 + fd * 0.6) + interactiveLight) * uIntensity * breath;
  vec3 ink = mix(vec3(0.34, 0.40, 0.51), vec3(0.57, 0.58, 0.61), uDark);
  vec3 letterColor = mix(ink, mix(hue, vec3(0.83, 0.92, 1.0), 0.4), fd * 0.82);
  float spectralPhase = atan(pointerDelta.y, pointerDelta.x) * 0.4 + height * 5.0 + t * 0.18;
  vec3 spectral = mix(cobalt, cyan, 0.5 + 0.5 * sin(spectralPhase));
  spectral = mix(spectral, iris, 0.35 + 0.25 * sin(spectralPhase + 2.0));
  float flowA = (waveLight * 0.16 + prismLight * 0.09 + aura * 0.13) * uInteraction * uIntensity * edge;
  float baseA = clamp(haloA + flowA, 0.0, 0.65);
  float alpha = clamp(baseA + glyphA * (1.0 - baseA), 0.0, 0.72);
  vec3 rgb = (hue * haloA + spectral * flowA) * (1.0 - glyphA) + mix(letterColor, spectral, min(0.8, interactiveLight)) * glyphA;
  outColor = vec4(min(rgb, vec3(alpha)), alpha);
}`;

function buildAtlas(doc) {
  const atlas = doc.createElement("canvas");
  atlas.width = GLYPHS.length * 14;
  atlas.height = 24;
  const context = atlas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "white";
  context.font = "13px Consolas, monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (let index = 0; index < GLYPHS.length; index++) context.fillText(GLYPHS[index], index * 14 + 7, 12);
  return atlas;
}

function createGpu(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  let program, texture, waveTexture, vertexArray, waveColumns = 0, waveRows = 0;
  const shaders = [];
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "Prism shader compilation failed");
    }
    program = gl.createProgram();
    shaders.forEach(shader => gl.attachShader(program, shader));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Prism shader link failed");
    vertexArray = gl.createVertexArray();
    gl.bindVertexArray(vertexArray);
    gl.useProgram(program);
    const names = ["uSize", "uTime", "uIntensity", "uDark", "uDpr", "uAccent", "uAtlas", "uWaves", "uWaveGrid", "uPointer", "uInteraction", "uWaveActive"];
    const uniform = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
    const atlas = buildAtlas(canvas.ownerDocument);
    if (!atlas) throw new Error("Prism glyph atlas unavailable");
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.uniform1i(uniform.uAtlas, 0);
    waveTexture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, waveTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform.uWaves, 1);
    const dispose = (releaseContext = true) => {
      gl.deleteTexture(texture); gl.deleteTexture(waveTexture); gl.deleteVertexArray(vertexArray); gl.deleteProgram(program);
      shaders.forEach(shader => gl.deleteShader(shader));
      if (releaseContext) {
        try { gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch { /* Context release is best-effort. */ }
      }
    };
    return {
      mode: "webgl2",
      draw(time, state, dpr, interaction) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(program);
        gl.bindVertexArray(vertexArray);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, waveTexture);
        const { columns, rows, field, pointer } = interaction;
        if (columns !== waveColumns || rows !== waveRows) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, columns, rows, 0, gl.RED, gl.FLOAT, field.height);
          waveColumns = columns; waveRows = rows;
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, columns, rows, gl.RED, gl.FLOAT, field.height);
        }
        gl.uniform2f(uniform.uWaveGrid, columns, rows);
        gl.uniform4f(uniform.uPointer, pointer.x / (canvas.width / dpr), pointer.y / (canvas.height / dpr), pointer.gain, 0);
        gl.uniform1f(uniform.uInteraction, state.pointerEffects ? state.pointerStrength : 0);
        gl.uniform1f(uniform.uWaveActive, field.active() ? 1 : 0);
        gl.uniform2f(uniform.uSize, canvas.width, canvas.height);
        gl.uniform1f(uniform.uTime, time);
        gl.uniform1f(uniform.uIntensity, state.intensity * (state.hasImage ? 0.24 : 1) * (state.dark ? 1 : 0.72));
        gl.uniform1f(uniform.uDark, state.dark ? 1 : 0);
        gl.uniform1f(uniform.uDpr, dpr);
        gl.uniform3fv(uniform.uAccent, parseAccent(state.accent));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }, dispose,
    };
  } catch (error) {
    if (texture) gl.deleteTexture(texture);
    if (waveTexture) gl.deleteTexture(waveTexture);
    if (vertexArray) gl.deleteVertexArray(vertexArray);
    if (program) gl.deleteProgram(program);
    shaders.forEach(shader => gl.deleteShader(shader));
    return { mode: "unavailable", error: error.message, draw() {}, dispose() { try { gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch {} } };
  }
}

function createFallback(canvas) {
  const context = canvas.getContext("2d");
  if (!context) return { mode: "unavailable", draw() {}, dispose() {} };
  return {
    mode: "canvas2d",
    draw(time, state, dpr, interaction) {
      const width = canvas.width / dpr, height = canvas.height / dpr;
      const intensity = state.intensity * (state.hasImage ? 0.24 : 1) * (state.dark ? 1 : 0.72);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      const accent = parseAccent(state.accent).map(value => Math.round(value * 255)).join(",");
      const gradient = context.createLinearGradient(0, height, 0, height * 0.53);
      gradient.addColorStop(0, `rgba(${accent},${0.39 * intensity})`);
      gradient.addColorStop(0.3, `rgba(92,198,252,${0.2 * intensity})`);
      gradient.addColorStop(0.65, `rgba(135,100,200,${0.06 * intensity})`);
      gradient.addColorStop(1, "transparent");
      context.fillStyle = gradient;
      context.fillRect(0, height * 0.53, width, height * 0.47);
      context.font = "10px Consolas, monospace";
      context.fillStyle = state.dark ? "#aacded" : "#36588b";
      const tick = Math.floor(time * 2), cellWidth = Math.max(9, width / 140);
      for (let row = 0; row < 22; row++) {
        const y = height - row * 15;
        for (let column = 0; column < width / cellWidth; column++) {
          const x = column * cellWidth;
          context.globalAlpha = intensity * 0.28 * Math.pow(1 - row / 22, 2) * (0.3 + fieldHash(column, row) * 0.7);
          context.fillText(GLYPHS[glyphIndex(column, row, tick)], x, y + 4 * Math.sin(x * 0.007 + time * 0.42));
        }
      }
      context.globalAlpha = 1;
      const gain = state.pointerEffects ? state.pointerStrength * intensity : 0;
      const { pointer, field, columns, rows } = interaction;
      if (gain > 0 && pointer.gain > 0.001) {
        const aura = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 230);
        aura.addColorStop(0, `rgba(${accent},${0.15 * gain * pointer.gain})`);
        aura.addColorStop(1, "transparent");
        context.fillStyle = aura; context.fillRect(0, 0, width, height);
      }
      if (gain > 0 && field.active()) {
        const cw = width / columns, ch = height / rows;
        for (let row = 0; row < rows; row++) {
          for (let column = 0; column < columns; column++) {
            const h = field.height[row * columns + column], light = Math.tanh(Math.abs(h) * 3.5);
            if (light < 0.008) continue;
            const x = column * cw, y = row * ch;
            context.globalAlpha = 1;
            context.fillStyle = `rgba(${accent},${light * gain * 0.13})`;
            context.fillRect(x, y, cw + 0.5, ch + 0.5);
            context.globalAlpha = light * gain * 0.65;
            context.fillStyle = state.dark ? "#c1d9ff" : "#2563eb";
            context.fillText(GLYPHS[glyphIndex(column, row, tick)], x, y + ch + h * 5);
          }
        }
        context.globalAlpha = 1;
      }
    }, dispose() { context.clearRect(0, 0, canvas.width, canvas.height); },
  };
}

export function createOptics(canvas) {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  const media = view.matchMedia?.("(prefers-reduced-motion: reduce)");
  let state = { enabled: false, dark: true, accent: "#669df6", intensity: 0.6, hasImage: false, motion: true,
    pointerEffects: true, pointerStrength: 0.75, continuousAmbient: false };
  let renderer = null;
  let disposed = false, frame = 0, lost = false, dpr = 1, frames = 0, blurred = false;
  let lastPaint = 0, rect = null, rectAt = 0, previousPoint = null, carry = 0;
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, gain: 0, active: false };
  const interaction = { columns: 1, rows: 1, field: createWaveField(1, 1), pointer };
  let wakeCount = 0, pressCount = 0;
  let lastActivity = view.performance.now(), lastPointerMove = -Infinity, ambientTime = 2.4;
  const visible = () => !doc.hidden && !lost && !disposed && state.enabled && state.intensity > 0;
  const animated = () => visible() && !blurred && state.motion && !prefersReducedMotion(doc);
  const interactive = () => animated() && state.pointerEffects && state.pointerStrength > 0;

  function needsFrame(now) {
    return animated() && renderer?.mode !== "unavailable" && (state.continuousAmbient ||
      now - lastActivity < IDLE_SLEEP_MS || interaction.field.active() || pointer.gain > 0 ||
      (pointer.active && now - lastPointerMove < IDLE_SLEEP_MS));
  }
  function wake(now = view.performance.now()) {
    lastActivity = now;
    if (!frame && needsFrame(now)) {
      lastPaint = 0;
      frame = view.requestAnimationFrame(tick);
    }
  }

  function clearInteraction() {
    pointer.active = false; pointer.gain = 0; previousPoint = null; carry = 0;
    lastPointerMove = -Infinity;
    interaction.field = createWaveField(interaction.columns, interaction.rows);
  }
  function sizeField(width, height) {
    const scale = Math.max(1, width / (256 * WAVE_CELL_WIDTH), height / (128 * WAVE_CELL_HEIGHT));
    const columns = Math.max(1, Math.ceil(width / (WAVE_CELL_WIDTH * scale)));
    const rows = Math.max(1, Math.ceil(height / (WAVE_CELL_HEIGHT * scale)));
    if (columns !== interaction.columns || rows !== interaction.rows) {
      interaction.columns = columns; interaction.rows = rows;
      clearInteraction(); rect = null;
    }
  }
  function clearPointer() {
    pointer.active = false; previousPoint = null; carry = 0;
    if (!frame && pointer.gain > 0 && needsFrame(view.performance.now())) {
      lastPaint = 0;
      frame = view.requestAnimationFrame(tick);
    }
  }
  function pointFromEvent(event) {
    if (!interactive() || event.pointerType === "touch" || event.isPrimary === false ||
      !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return null;
    const target = event.target;
    if (target?.closest?.('[data-codex-tweaks-prism-root], [role="dialog"], [role="menu"], [role="listbox"]')) return null;
    const now = view.performance.now();
    if (!rect || now - rectAt > 250) { rect = canvas.getBoundingClientRect(); rectAt = now; }
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height || !rect.width || !rect.height) return null;
    return { x, y, now, width: rect.width, height: rect.height };
  }
  function movePointer(event) {
    const point = pointFromEvent(event);
    if (!point) { clearPointer(); return; }
    const { x, y, now, width, height } = point;
    if (!pointer.active) { pointer.x = x; pointer.y = y; }
    pointer.targetX = x; pointer.targetY = y; pointer.active = true;
    lastPointerMove = now;
    if (previousPoint) {
      const distance = Math.hypot(x - previousPoint.x, y - previousPoint.y);
      const speed = distance / Math.max(0.004, (now - previousPoint.now) / 1000);
      if (speed >= 220) {
        carry += distance;
        if (carry >= 42) {
          carry = Math.min(20, carry - 42);
          interaction.field.skimmer(Math.floor(x / width * interaction.columns), Math.floor(y / height * interaction.rows), clamp((speed - 220) / 1800, 0.05, 1));
          wakeCount++;
        }
      } else carry *= 0.85;
    }
    previousPoint = { x, y, now };
    wake(now);
  }
  function pressPointer(event) {
    if (event.button !== 0 || event.defaultPrevented || event.target?.closest?.(
      'button, a, input, textarea, select, summary, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="switch"], [role="tab"], [role="slider"], [data-composer-body]')) return;
    const point = pointFromEvent(event);
    if (!point) return;
    interaction.field.disturb(Math.floor(point.x / point.width * interaction.columns), Math.floor(point.y / point.height * interaction.rows));
    pressCount++;
    wake(point.now);
  }
  function blurWindow() { blurred = true; refresh(); }
  function focusWindow() { blurred = false; refresh(); }
  function leavePointer(event) { if (event.type !== "pointerout" || event.relatedTarget == null) clearPointer(); }

  function stop() { if (frame) view.cancelAnimationFrame(frame); frame = 0; }
  function paint(now) {
    if (!visible()) return false;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return false;
    sizeField(width, height);
    if (!renderer) renderer = createGpu(canvas) || createFallback(canvas);
    dpr = Math.min(view.devicePixelRatio || 1, 1.5, 2048 / width, 1440 / height);
    const pixelWidth = Math.max(1, Math.round(width * dpr)), pixelHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) { canvas.width = pixelWidth; canvas.height = pixelHeight; }
    const seconds = lastPaint ? clamp((now - lastPaint) / 1000, 0, 0.05) : 1 / 60;
    lastPaint = now;
    if (interactive()) {
      if (interaction.field.active()) interaction.field.advance(seconds, 24);
      const smooth = 1 - Math.exp(-seconds * 18);
      pointer.x += (pointer.targetX - pointer.x) * smooth;
      pointer.y += (pointer.targetY - pointer.y) * smooth;
      const age = now - lastPointerMove;
      if (pointer.active && age >= IDLE_SLEEP_MS) {
        pointer.active = false; pointer.gain = 0; previousPoint = null; carry = 0;
      } else if (pointer.active && age > POINTER_FADE_START) {
        const fade = clamp((IDLE_SLEEP_MS - age) / (IDLE_SLEEP_MS - POINTER_FADE_START), 0, 1);
        pointer.gain = fade * fade * (3 - 2 * fade);
      } else {
        pointer.gain += ((pointer.active ? 1 : 0) - pointer.gain) * smooth;
        if (!pointer.active && pointer.gain < 0.001) pointer.gain = 0;
      }
    }
    // Keep the last optical phase while asleep, rather than jumping with wall time.
    if (animated()) ambientTime += seconds;
    renderer.draw(ambientTime, state, dpr, interaction);
    frames++;
    return true;
  }
  function tick(now) {
    frame = 0;
    if (paint(now) && needsFrame(now) && !frame) frame = view.requestAnimationFrame(tick);
  }
  function refresh() {
    stop(); rect = null; lastPaint = 0;
    if (!interactive()) clearInteraction();
    canvas.hidden = !state.enabled || state.intensity <= 0 || lost;
    if (visible()) {
      const now = view.performance.now();
      lastActivity = now;
      paint(now);
      if (needsFrame(now)) frame = view.requestAnimationFrame(tick);
    }
  }
  function contextLost(event) { event.preventDefault(); lost = true; stop(); clearInteraction(); }
  function contextRestored() { renderer?.dispose(false); renderer = null; lost = false; refresh(); }
  const resizeObserver = view.ResizeObserver ? new view.ResizeObserver(refresh) : null;
  const preferenceObserver = view.MutationObserver ? new view.MutationObserver(refresh) : null;
  resizeObserver?.observe(canvas);
  preferenceObserver?.observe(doc.documentElement, {attributes: true, attributeFilter: ["data-reduced-motion"]});
  doc.addEventListener("visibilitychange", refresh);
  media?.addEventListener?.("change", refresh);
  view.addEventListener("resize", refresh, { passive: true });
  view.addEventListener("pointermove", movePointer, { passive: true });
  view.addEventListener("pointerdown", pressPointer, { passive: true });
  view.addEventListener("pointerout", leavePointer, { passive: true });
  view.addEventListener("pointercancel", clearPointer, { passive: true });
  view.addEventListener("blur", blurWindow);
  view.addEventListener("focus", focusWindow);
  canvas.addEventListener("webglcontextlost", contextLost);
  canvas.addEventListener("webglcontextrestored", contextRestored);
  canvas.hidden = true;

  return {
    update(next = {}) {
      if (disposed) return;
      const normalized = {
        enabled: typeof next.enabled === "boolean" ? next.enabled : state.enabled,
        dark: typeof next.dark === "boolean" ? next.dark : state.dark,
        accent: typeof next.accent === "string" && /^#[0-9a-f]{6}$/i.test(next.accent) ? next.accent : state.accent,
        intensity: Number.isFinite(next.intensity) ? clamp(next.intensity, 0, 1) : state.intensity,
        hasImage: typeof next.hasImage === "boolean" ? next.hasImage : state.hasImage,
        motion: typeof next.motion === "boolean" ? next.motion : state.motion,
        pointerEffects: typeof next.pointerEffects === "boolean" ? next.pointerEffects : state.pointerEffects,
        pointerStrength: Number.isFinite(next.pointerStrength) ? clamp(next.pointerStrength, 0, 1) : state.pointerStrength,
        continuousAmbient: typeof next.continuousAmbient === "boolean" ? next.continuousAmbient : state.continuousAmbient,
      };
      if (Object.keys(normalized).every(key => normalized[key] === state[key])) return;
      state = normalized;
      refresh();
    },
    getStatus() { return { renderer: renderer?.mode || "not-initialized", frames, running: Boolean(frame), enabled: state.enabled,
      reducedMotion: prefersReducedMotion(doc), pointerActive: pointer.active, pointerGain: pointer.gain,
      continuousAmbient: state.continuousAmbient,
      waveActive: interaction.field.active(), wakeCount, pressCount, columns: interaction.columns, rows: interaction.rows,
      ...(renderer?.error ? { error: renderer.error } : {}) }; },
    dispose() {
      if (disposed) return;
      disposed = true; stop(); resizeObserver?.disconnect(); preferenceObserver?.disconnect();
      doc.removeEventListener("visibilitychange", refresh);
      media?.removeEventListener?.("change", refresh);
      view.removeEventListener("resize", refresh);
      view.removeEventListener("pointermove", movePointer);
      view.removeEventListener("pointerdown", pressPointer);
      view.removeEventListener("pointerout", leavePointer);
      view.removeEventListener("pointercancel", clearPointer);
      view.removeEventListener("blur", blurWindow);
      view.removeEventListener("focus", focusWindow);
      canvas.removeEventListener("webglcontextlost", contextLost);
      canvas.removeEventListener("webglcontextrestored", contextRestored);
      clearInteraction(); renderer?.dispose(); canvas.hidden = true;
    },
  };
}
