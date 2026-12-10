/*
 * Pixel parts/palettes adapted from Obsidian Prism dual-mascot-rig.js.
 * Copyright (C) 2026 RMvdesi; foundation Copyright (c) 2026 0DNANCY.
 * GPL-3.0-only; see NOTICE and THIRD_PARTY_NOTICES.md.
 * Upstream: f7568cea57672d0d51dcee96d4f2e52b4a87601e.
 * Modified 2026-12-10: small bundled cat/Clawd atlas and independent Codex
 * pose compositor. No upstream physics, globals, host modules or network code.
 */

export const MASCOT_GRID = Object.freeze({ width: 20, height: 19, foot: 18 });
const palettes = {
  cat: { "#": "#947fd6", s: "#735eb5", o: "#141413", r: "#cc4f45", k: "#a89fc4" },
  clawd: { "#": "#d97757", s: "#bf684c", o: "#141413", r: "#cc4f45", k: "#9c958c" },
};

// This bounded atlas grammar contains only trusted, bundled sprite data.
function part(x, y, data) {
  const rows = [];
  for (const segment of data.split("/")) {
    const [row, repeat = "1"] = segment.split("*");
    const expanded = row.replace(/(\d+)(.)/g, (_, n, c) => c.repeat(Number(n)));
    for (let i = 0; i < Number(repeat); i++) rows.push(expanded);
  }
  return { x, y, rows };
}
const shared = {
  body: part(2, 0, "12#*8"),
  legs: part(2, 8, ".#.#4.#.#.*2"),
  step: part(2, 8, ".#.s4.#.s./.#6.#3."),
  open: part(4, 2, "o6.o*2"),
  shut: part(3, 3, "oo6.oo"),
  happy: part(3, 2, ".o6.o./o.o4.o.o"),
  left: part(0, 5, "##*2"),
  right: part(14, 5, "##*2"),
  heart: part(5, -6, ".r.r./5r/.3r./..r.."),
  sleep: part(10, -5, "4k/..k./.k../4k"),
};
const cat = {
  body: part(2, 1, "12#*7"),
  ears: part(2, -1, "#10.#/##8.##"),
  twitch: part(2, -1, "11.#/##8.##"),
  open: part(4, 3, "o6.o*2"),
  shut: part(3, 4, "oo6.oo"),
  happy: part(3, 3, ".o6.o./o.o4.o.o"),
  tail: part(14, 3, ".s/.#*2/##"),
  sway: part(14, 3, ".#*2/s#/#."),
  loaf: part(1, 4, ".12s./14#*5"),
  loafEars: part(2, 2, "#10.#/##8.##"),
  loafEyes: part(3, 6, "oo6.oo"),
  loafTail: part(14, 6, ".#*2/s#"),
  paws: part(12, 4, "ss*2"),
};

export function drawMascot(context, { kind = "cat", pose = "idle", tick = 0, look = 0, season = "off", hasRider = false } = {}) {
  if (!context) return;
  const palette = palettes[kind] || palettes.cat;
  const isCat = kind !== "clawd";
  context.clearRect(0, 0, MASCOT_GRID.width, MASCOT_GRID.height);
  context.imageSmoothingEnabled = false;
  function paint(sprite, dx = 0, dy = 0, mirror = false) {
    sprite.rows.forEach((row, y) => [...row].forEach((cell, x) => {
      if (!palette[cell]) return;
      context.fillStyle = palette[cell];
      context.fillRect(2 + sprite.x + (mirror ? row.length - 1 - x : x) + dx, 8 + sprite.y + y + dy, 1, 1);
    }));
  }
  function accessories(dy = 0) {
    function pixel(color, x, y, width = 1, height = 1) {
      context.fillStyle = color; context.fillRect(x, y + dy, width, height);
    }
    if (season === "winter") {
      // Local compact winter outfit: snow caps and scarf below the eye line.
      pixel("#e8f3ff", 4, isCat ? 7 : 8, 2); pixel("#e8f3ff", 14, isCat ? 7 : 8, 2);
      pixel("#cc4f45", 4, 14, 12); pixel("#e8b64a", 12, 14); pixel("#cc4f45", 13, 15, 2, 2);
      if (!isCat && !hasRider && pose !== "pet") {
        pixel("#b3312a", 7, 5, 6, 2); pixel("#e34c58", 8, 4, 4);
        pixel("#fbf8f1", 4, 7, 12); pixel("#fbf8f1", 13, 5, 2, 2);
      }
    } else if (season === "spring") {
      pixel("#76ad78", 17, 13, 1, 4); pixel("#f4a8c9", 16, 11, 3, 3); pixel("#ffe7a1", 17, 12);
    } else if (season === "summer") {
      pixel("#78b887", 18, 12, 1, 5); pixel("#a6d885", 16, 12, 2, 2); pixel("#a6d885", 18, 10, 2, 2);
    } else if (season === "autumn") {
      pixel("#986044", 18, 13, 1, 4); pixel("#dc995b", 16, 10, 3, 3); pixel("#e6b56c", 17, 9);
    }
  }
  const blink = tick % 47 >= 44, beat = Math.floor(tick / 3) % 2;
  if (pose === "sleep") {
    if (isCat) {
      paint(cat.loafTail); paint(cat.loaf); paint(cat.loafEars); paint(cat.loafEyes);
    } else {
      paint(shared.legs); paint(shared.body); paint(shared.left); paint(shared.right); paint(shared.shut);
    }
    accessories(); paint(shared.sleep);
    return;
  }
  const bounce = pose === "pet" && beat ? -1 : 0;
  if (isCat) paint(beat ? cat.sway : cat.tail, 0, bounce);
  paint(pose === "working" && beat ? shared.step : shared.legs, 0, bounce, Boolean(beat));
  paint(isCat ? cat.body : shared.body, 0, bounce);
  if (isCat) paint(pose === "idle" && tick % 71 === 68 ? cat.twitch : cat.ears, 0, bounce);
  const eyes = pose === "pet" ? (isCat ? cat.happy : shared.happy)
    : blink ? (isCat ? cat.shut : shared.shut) : (isCat ? cat.open : shared.open);
  paint(eyes, blink || pose === "pet" ? 0 : Math.sign(look), bounce);
  if (!isCat) { paint(shared.left, 0, bounce); paint(shared.right, 0, bounce); }
  if (isCat && (pose === "typing" || pose === "working")) paint(cat.paws, beat, bounce - beat);
  accessories(bounce);
  if (pose === "pet") paint(shared.heart, 0, bounce);
}
