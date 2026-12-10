import { MASCOT_GRID } from "./mascot-art.js";

export function companionLayout(rect, viewport, { size = 3, mode = "duo", position = 80 } = {}) {
  if (!rect || !viewport || ![rect.left, rect.top, rect.width, rect.height, viewport.width, viewport.height].every(Number.isFinite)) return null;
  if (rect.width < 80 || rect.height < 16 || rect.left < 0 || rect.left + rect.width > viewport.width + .5 ||
      rect.top + rect.height > viewport.height + .5) return null;
  let scale = Math.min(4, Math.max(2, Math.round(Number(size) || 3)));
  let kinds = mode === "cat" ? ["cat"] : mode === "clawd" ? ["clawd"] : ["clawd", "cat"];
  const padding = 12, gap = 10;
  const widthFor = () => kinds.length * MASCOT_GRID.width * scale + (kinds.length - 1) * gap;
  while (scale > 2 && widthFor() + padding * 2 > rect.width) scale--;
  if (widthFor() + padding * 2 > rect.width) kinds = ["cat"];
  if (rect.top < MASCOT_GRID.foot * scale + 8) return null;
  const width = widthFor(), travel = Math.max(0, rect.width - padding * 2 - width);
  const safePosition = Number.isFinite(position) ? Math.min(100, Math.max(0, position)) : 80;
  return {
    left: rect.left + padding + travel * safePosition / 100,
    top: rect.top - MASCOT_GRID.foot * scale,
    width, height: MASCOT_GRID.height * scale, scale, travel, kinds,
    minimumLeft: rect.left + padding,
  };
}

// Keep real pointer targets clear even when an inline toolbar has a lower
// stacking context than our detached fixed overlay.
export function avoidCompanionObstacles(layout, obstacles = [], margin = 6) {
  if (!layout) return null;
  const blockers = obstacles.filter(rect => rect && [rect.left, rect.right, rect.top, rect.bottom].every(Number.isFinite) &&
    rect.right > rect.left && rect.bottom > rect.top &&
    layout.top < rect.bottom + margin && layout.top + layout.height > rect.top - margin);
  const minimum = layout.minimumLeft, maximum = minimum + layout.travel;
  const candidates = [layout.left, minimum, maximum,
    ...blockers.flatMap(rect => [rect.left - layout.width - margin, rect.right + margin])];
  const left = candidates.filter(x => x >= minimum && x <= maximum &&
    blockers.every(rect => x + layout.width <= rect.left - margin || x >= rect.right + margin))
    .sort((a, b) => Math.abs(a - layout.left) - Math.abs(b - layout.left))[0];
  return left === undefined ? null : { ...layout, left };
}

export function arrangeCompanions(rect, viewport, options = {}, obstacles = []) {
  const rail = companionLayout(rect, viewport, options);
  if (!rail) return null;
  const { scale, kinds } = rail, width = MASCOT_GRID.width * scale, height = MASCOT_GRID.height * scale;
  const minimumLeft = rect.left + 12, travel = Math.max(0, rect.width - 24 - width);
  const members = kinds.map((kind, index) => ({ kind, width, height, top: rail.top,
    left: Number.isFinite(options[kind + "Position"]) ? minimumLeft + travel * Math.min(100, Math.max(0, options[kind + "Position"])) / 100
      : rail.left + index * (width + 10), minimumLeft, travel }));
  let stack = kinds.length === 2 && ["cat-on-clawd", "clawd-on-cat"].includes(options.stack) ? options.stack : "none";
  if (stack !== "none") {
    const [riderKind, baseKind] = stack.split("-on-");
    const rider = members.find(item => item.kind === riderKind), base = members.find(item => item.kind === baseKind);
    const rise = (MASCOT_GRID.foot - (baseKind === "cat" ? 7 : 8)) * scale;
    const tower = avoidCompanionObstacles({ ...base, top: base.top - rise, height: height + rise }, obstacles);
    if (tower && tower.top >= 4) {
      base.left = rider.left = tower.left; rider.top = tower.top;
    } else stack = "none";
  }
  if (stack === "none") {
    const order = options.movingKind ? [...members].sort((a, b) => Number(a.kind === options.movingKind) - Number(b.kind === options.movingKind)) : members;
    const placed = [];
    for (const member of order) {
      const result = avoidCompanionObstacles(member, [...obstacles, ...placed.map(item => ({ ...item, right: item.left + width, bottom: item.top + height }))], 6);
      if (!result) return null;
      member.left = result.left; placed.push(member);
    }
  }
  const left = Math.min(...members.map(item => item.left)), top = Math.min(...members.map(item => item.top));
  return { ...rail, left, top, width: Math.max(...members.map(item => item.left + width)) - left,
    height: Math.max(...members.map(item => item.top + height)) - top, members, stack, railTop: rail.top, railLeft: minimumLeft, railTravel: travel };
}

export function headDropTarget(held, other, scale) {
  if (!held || !other || !Number.isFinite(scale)) return false;
  const foot = held.top + MASCOT_GRID.foot * scale, head = other.top + (other.kind === "cat" ? 7 : 8) * scale;
  return Math.abs(held.left - other.left) <= 9 * scale && Math.abs(foot - head) <= 6 * scale;
}
