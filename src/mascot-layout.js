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
