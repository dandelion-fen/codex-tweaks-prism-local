/*
 * Extracted from Obsidian Prism ripple-core.js, Copyright (C) 2026 RMvdesi.
 * Source: https://github.com/RMvdesi/obsidian-prism
 * Commit: f9294d6bb617ed45a1830b441ac5e1ca2795d6b7. GPL-3.0-only; see NOTICE.
 * Modified 2026-12-06: ESM exports and bounded allocation/time inputs for Codex.
 * The wave equation, source envelopes, skimmer and damping retain upstream math.
 */

const M = Math;
export const WAVE_CELL_WIDTH = 7;
export const WAVE_CELL_HEIGHT = 15;
const RIPPLE = Object.freeze({
  cellWidth: WAVE_CELL_WIDTH, cellHeight: WAVE_CELL_HEIGHT,
  speedNear: 1100, speedFar: 80, speedFalloff: 240, damping: 1,
  borderCells: 6, turbulence: 0.45, turbulenceScale: 180,
  sourceFrequency: 6, sourceRadius: 36, sourceAmplitude: 1.4,
  injectSoftness: 0.8, injectLoadDecay: 0.9, heightKnee: 0.9, heightCap: 1.6,
});
const WAVE_STEP = 1 / 600;
const MAX_ADVANCE = 0.05;
const REST_HEIGHT = 0.003;
const TAU = M.PI * 2;
const TANH_LUT = new Float32Array(513);
for (let i = 0; i < 513; i++) TANH_LUT[i] = M.tanh(i * 0.01);
const fTanh = (x) => {
  const a = x < 0 ? -x : x;
  const v = a >= 5.12 ? 1 : TANH_LUT[(a * 100 + 0.5) | 0];
  return x < 0 ? -v : v;
};
function hash(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = M.imul(h ^ (h >>> 13), 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function valueNoise(x, y) {
  const x0 = M.floor(x), y0 = M.floor(y), fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const top = hash(x0, y0) + (hash(x0 + 1, y0) - hash(x0, y0)) * sx;
  const bottom = hash(x0, y0 + 1) + (hash(x0 + 1, y0 + 1) - hash(x0, y0 + 1)) * sx;
  return top + (bottom - top) * sy;
}
function fractalNoise(x, y) {
  return (valueNoise(x, y) * 4 + valueNoise(x * 2.1 + 7, y * 2.1 + 3) * 2 + valueNoise(x * 4.3 + 13, y * 4.3 + 11)) / 7;
}
const clampDim = (n, maximum) => Number.isFinite(n) && n > 0 ? M.min(maximum, M.floor(n)) : 0;

// Bounds cover a 3584 x 3840 CSS-pixel field without unbounded renderer allocation.
export function createWaveField(columns, rows, random = M.random) {
  columns = clampDim(columns, 512);
  rows = clampDim(rows, 256);
  const nextRandom = () => {
    const value = typeof random === "function" ? random() : 0.5;
    return Number.isFinite(value) ? M.max(0, M.min(1, value)) : 0.5;
  };
  const cells = columns * rows;
  const height = new Float32Array(cells);
  const velocity = new Float32Array(cells);
  const speedSquared = new Float32Array(cells);
  const speedFactor = new Float32Array(cells);
  const damping = new Float32Array(cells);
  const seed = nextRandom() * 1000;
  const { cellWidth, cellHeight } = RIPPLE;
  const invW2 = 1 / (cellWidth * cellWidth), invH2 = 1 / (cellHeight * cellHeight);
  const loadDecay = M.exp(-WAVE_STEP / RIPPLE.injectLoadDecay);
  const wakeLoadDecay = M.exp(-WAVE_STEP / 0.2);
  const knee = RIPPLE.heightKnee, span = M.max(0.01, RIPPLE.heightCap - knee);
  const sources = [];
  let moving = false, behind = 0, load = 0, wakeLoad = 0, baseSpeedPrimed = false;
  let actC0 = columns, actC1 = -1, actR0 = rows, actR1 = -1;
  let rExp = new Float64Array(32), cExp = new Float64Array(64);
  const setCell = (cell, col, row, noise) => {
    speedFactor[cell] = M.min(1.4, M.max(0.3, 1 + RIPPLE.turbulence * (noise - 0.5) * 3.2));
    const edge = M.min(col, row, columns - 1 - col, rows - 1 - row);
    const border = M.max(0, 1 - edge / RIPPLE.borderCells);
    damping[cell] = RIPPLE.damping + border * border * 12;
  };
  if (columns >= 32 && rows >= 16) {
    const gCols = M.ceil(columns / 2) + 1, gRows = M.ceil(rows / 2) + 1;
    const coarse = new Float32Array(gCols * gRows);
    for (let gr = 0; gr < gRows; gr++) {
      const r = M.min(rows - 1, gr * 2);
      const ny = (r * cellHeight) / RIPPLE.turbulenceScale + seed;
      for (let gc = 0; gc < gCols; gc++) {
        const c = M.min(columns - 1, gc * 2);
        coarse[gr * gCols + gc] = fractalNoise((c * cellWidth) / RIPPLE.turbulenceScale + seed, ny);
      }
    }
    for (let row = 0; row < rows; row++) {
      const gr = row >> 1, ty = (row & 1) * 0.5;
      const rowOff0 = gr * gCols, rowOff1 = M.min(gRows - 1, gr + 1) * gCols;
      for (let column = 0; column < columns; column++) {
        const gc = column >> 1, gc1 = M.min(gCols - 1, gc + 1), tx = (column & 1) * 0.5;
        const n0 = coarse[rowOff0 + gc] + (coarse[rowOff0 + gc1] - coarse[rowOff0 + gc]) * tx;
        const n1 = coarse[rowOff1 + gc] + (coarse[rowOff1 + gc1] - coarse[rowOff1 + gc]) * tx;
        setCell(row * columns + column, column, row, n0 + (n1 - n0) * ty);
      }
    }
  } else {
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        setCell(row * columns + column, column, row,
          fractalNoise((column * cellWidth) / RIPPLE.turbulenceScale + seed, (row * cellHeight) / RIPPLE.turbulenceScale + seed));
      }
    }
  }
  function primeFarBaseline() {
    if (baseSpeedPrimed) return;
    for (let i = 0; i < cells; i++) {
      const s = RIPPLE.speedFar * speedFactor[i], sq = s * s;
      if (sq > speedSquared[i]) speedSquared[i] = sq;
    }
    baseSpeedPrimed = true;
  }
  function boostSpeeds(column, row, reachPx, boost, falloff) {
    primeFarBaseline();
    const maxSq = reachPx * reachPx, rC = M.ceil(reachPx / cellWidth), rR = M.ceil(reachPx / cellHeight);
    const r0 = M.max(0, row - rR), r1 = M.min(rows - 1, row + rR);
    const c0 = M.max(0, column - rC), c1 = M.min(columns - 1, column + rC);
    for (let r = r0; r <= r1; r++) {
      const dy = (r - row) * cellHeight, dy2 = dy * dy, rB = r * columns;
      for (let c = c0; c <= c1; c++) {
        const dx = (c - column) * cellWidth, d2 = dx * dx + dy2;
        if (d2 > maxSq) continue;
        const cell = rB + c, sp = (RIPPLE.speedFar + boost * M.exp(-M.sqrt(d2) / falloff)) * speedFactor[cell], sq = sp * sp;
        if (sq > speedSquared[cell]) speedSquared[cell] = sq;
      }
    }
  }
  const raiseSpeeds = (c, r) => boostSpeeds(c, r, RIPPLE.speedFalloff * 4.6, RIPPLE.speedNear - RIPPLE.speedFar, RIPPLE.speedFalloff);
  const raiseWakeSpeeds = (c, r, sn) => boostSpeeds(c, r, RIPPLE.speedFalloff * 0.65, (RIPPLE.speedNear - RIPPLE.speedFar) * (0.14 + 0.14 * sn), RIPPLE.speedFalloff * 0.55);
  const softGain = (k, ld) => { const n = 1 + ld; return M.tanh(k * n) / (M.tanh(k) * n); };
  const injectGain = () => softGain(RIPPLE.injectSoftness, load);
  const skimmerGain = () => softGain(0.85, wakeLoad);
  function drive() {
    let keep = 0;
    for (let s = 0; s < sources.length; s++) {
      const source = sources[s];
      if (source.delay > 0) {
        source.delay -= WAVE_STEP;
        sources[keep++] = source;
        continue;
      }
      const freq = source.frequency || RIPPLE.sourceFrequency;
      const envelope = M.sin((M.PI * source.time) / source.duration);
      const rate = M.cos(TAU * freq * source.time) * TAU * RIPPLE.sourceFrequency;
      const radius = RIPPLE.sourceRadius * source.radiusScale, inv2r2 = 1 / (2 * radius * radius);
      const gain = RIPPLE.sourceAmplitude * source.amplitudeScale * envelope * rate * WAVE_STEP;
      const reachColumns = M.ceil((radius * 3) / cellWidth), reachRows = M.ceil((radius * 3) / cellHeight);
      const r0 = M.max(0, source.row - reachRows), r1 = M.min(rows - 1, source.row + reachRows);
      const c0 = M.max(0, source.column - reachColumns), c1 = M.min(columns - 1, source.column + reachColumns);
      if (r0 < actR0) actR0 = r0;
      if (r1 > actR1) actR1 = r1;
      if (c0 < actC0) actC0 = c0;
      if (c1 > actC1) actC1 = c1;
      const rL = r1 - r0 + 1, cL = c1 - c0 + 1;
      if (rL > rExp.length) rExp = new Float64Array(rL);
      if (cL > cExp.length) cExp = new Float64Array(cL);
      for (let r = r0; r <= r1; r++) { const dy = (r - source.row) * cellHeight; rExp[r - r0] = M.exp(-(dy * dy) * inv2r2); }
      for (let c = c0; c <= c1; c++) { const dx = (c - source.column) * cellWidth; cExp[c - c0] = M.exp(-(dx * dx) * inv2r2); }
      for (let r = r0; r <= r1; r++) {
        const rG = gain * rExp[r - r0], rB = r * columns;
        for (let c = c0; c <= c1; c++) {
          const i = rB + c;
          let v = height[i] + rG * cExp[c - c0];
          const av = v < 0 ? -v : v;
          if (av > knee) v = (v < 0 ? -1 : 1) * (knee + span * fTanh((av - knee) / span));
          height[i] = v;
        }
      }
      source.time += WAVE_STEP;
      if (source.time < source.duration) sources[keep++] = source;
    }
    sources.length = keep;
  }
  function step() {
    let peak = 0;
    if (actC0 <= actC1 && actR0 <= actR1) {
      const rStart = M.max(0, actR0 - 1), rEnd = M.min(rows - 1, actR1 + 1);
      const cStart = M.max(0, actC0 - 1), cEnd = M.min(columns - 1, actC1 + 1);
      const decayMul = 1 - 0.35 * WAVE_STEP;
      for (let r = rStart; r <= rEnd; r++) {
        const rowBase = r * columns, hasAbove = r > 0, hasBelow = r < rows - 1;
        for (let c = cStart; c <= cEnd; c++) {
          const cell = rowBase + c, here = height[cell];
          const left = c > 0 ? height[cell - 1] : here, right = c < columns - 1 ? height[cell + 1] : here;
          const above = hasAbove ? height[cell - columns] : here, below = hasBelow ? height[cell + columns] : here;
          const laplacian = (left + right - 2 * here) * invW2 + (above + below - 2 * here) * invH2;
          velocity[cell] += (speedSquared[cell] * laplacian - damping[cell] * velocity[cell]) * WAVE_STEP;
        }
      }
      let nC0 = columns, nC1 = -1, nR0 = rows, nR1 = -1;
      for (let r = rStart; r <= rEnd; r++) {
        const rowBase = r * columns;
        for (let c = cStart; c <= cEnd; c++) {
          const cell = rowBase + c, vel = velocity[cell];
          const h = (height[cell] + vel * WAVE_STEP) * decayMul;
          const a = h < 0 ? -h : h, av = vel < 0 ? -vel : vel;
          if (a > peak) peak = a;
          if (a > 1e-5 || av > 5e-5) {
            height[cell] = h;
            if (c < nC0) nC0 = c;
            if (c > nC1) nC1 = c;
            if (r < nR0) nR0 = r;
            if (r > nR1) nR1 = r;
          } else if (h !== 0 || vel !== 0) {
            height[cell] = 0;
            velocity[cell] = 0;
          }
        }
      }
      actC0 = nC0; actC1 = nC1; actR0 = nR0; actR1 = nR1;
    }
    drive();
    if (peak === 0 && actC0 <= actC1) {
      for (let r = actR0; r <= actR1; r++) {
        const rowBase = r * columns;
        for (let c = actC0; c <= actC1; c++) {
          const a = M.abs(height[rowBase + c]);
          if (a > peak) peak = a;
        }
      }
    }
    load *= loadDecay;
    wakeLoad *= wakeLoadDecay;
    moving = sources.length > 0 || peak > REST_HEIGHT;
    if (!moving) {
      if (actC0 <= actC1 && actR0 <= actR1) {
        for (let r = actR0; r <= actR1; r++) {
          const s = r * columns + actC0, e = r * columns + actC1 + 1;
          height.fill(0, s, e);
          velocity.fill(0, s, e);
        }
      } else {
        height.fill(0);
        velocity.fill(0);
      }
      speedSquared.fill(0);
      load = 0; wakeLoad = 0; baseSpeedPrimed = false;
      actC0 = columns; actC1 = -1; actR0 = rows; actR1 = -1;
    }
  }
  return {
    height,
    active: () => moving,
    disturb(column, row, opts) {
      if (columns <= 0 || rows <= 0 || !Number.isFinite(column) || !Number.isFinite(row)) return;
      const c = M.max(0, M.min(columns - 1, M.floor(column))), r = M.max(0, M.min(rows - 1, M.floor(row)));
      const o = opts && typeof opts === "object" ? opts : null;
      if (o?.wake) raiseWakeSpeeds(c, r, Number.isFinite(o.speedNorm) ? M.max(0, M.min(1, o.speedNorm)) : 0.5);
      else raiseSpeeds(c, r);
      const nP = (v, fb) => Number.isFinite(v) && v > 0 ? v : fb;
      const nZ = (v, fb) => Number.isFinite(v) ? M.max(0, v) : fb;
      const duration = M.min(4, nP(o?.duration, (2 + M.floor(nextRandom() * 2)) / RIPPLE.sourceFrequency));
      const radiusScale = M.min(8, nP(o?.radiusScale, 0.78 + nextRandom() * 0.92));
      const baseAmp = M.min(4, nZ(o?.amplitudeScale, 0.78 + nextRandom() * 0.72));
      const frequency = M.min(120, nP(o?.frequency, RIPPLE.sourceFrequency));
      const loadWeight = M.min(100, nZ(o?.loadWeight, 1));
      const delay = M.min(4, nP(o?.delay, 0));
      // The host limits presses too, but no caller can accumulate unbounded sources.
      if (sources.length >= 64) sources.shift();
      sources.push({column: c, row: r, time: 0, delay, duration, radiusScale,
        amplitudeScale: baseAmp * injectGain(), frequency, skimmer: false});
      load += loadWeight;
      moving = true;
    },
    skimmer(column, row, speedNorm = 0.5) {
      if (columns <= 0 || rows <= 0 || !Number.isFinite(column) || !Number.isFinite(row)) return;
      const c = M.max(0, M.min(columns - 1, M.floor(column))), r = M.max(0, M.min(rows - 1, M.floor(row)));
      const s = Number.isFinite(speedNorm) ? M.max(0, M.min(1, speedNorm)) : 0.5;
      raiseWakeSpeeds(c, r, s);
      const amp = (0.048 + 0.088 * s) * skimmerGain();
      const last = sources.length > 0 ? sources[sources.length - 1] : null;
      if (last && last.skimmer && M.abs(last.column - c) <= 2 && M.abs(last.row - r) <= 2 && last.time < 0.036) {
        last.column = c; last.row = r;
        last.amplitudeScale = M.min(0.145, M.max(last.amplitudeScale, amp));
        moving = true;
        return;
      }
      if (sources.length >= 24) {
        const dropIdx = sources.findIndex(source => source.skimmer);
        if (dropIdx >= 0) sources.splice(dropIdx, 1);
      }
      if (sources.length >= 64) sources.shift();
      const duration = 0.105;
      sources.push({column: c, row: r, time: 0, duration, radiusScale: 0.52,
        amplitudeScale: amp, frequency: 1.5 / duration, skimmer: true});
      wakeLoad = M.min(2.4, wakeLoad + 0.28);
      moving = true;
    },
    advance(seconds, maximumSteps = 0) {
      if (!Number.isFinite(seconds) || seconds <= 0 || !moving) return;
      const d = M.min(seconds, MAX_ADVANCE);
      const limit = Number.isFinite(maximumSteps) && maximumSteps > 0 ? M.max(1, M.floor(maximumSteps)) : 0;
      behind = limit > 0 ? M.min(behind + d, MAX_ADVANCE * 2) : behind + d;
      let n = 0;
      while (behind >= WAVE_STEP && (!limit || n < limit)) {
        step(); behind -= WAVE_STEP; n++;
      }
    },
  };
}
