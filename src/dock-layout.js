export function titlebarSafeTop(view) {
  try {
    const overlay = view.navigator?.windowControlsOverlay;
    if (!overlay?.visible) return 8;
    const rect = overlay.getTitlebarAreaRect();
    if ([rect.y, rect.height].every(Number.isFinite) && rect.y >= 0 && rect.height > 0 && rect.y + rect.height < view.innerHeight / 3)
      return rect.y + rect.height + 8;
  } catch { /* Missing or transient native overlay geometry keeps the default inset. */ }
  return 8;
}

export function dockBounds(viewport, size, safeTop = 8) {
  const maximumLeft = Math.max(8, viewport.width - size.width - 8);
  const minimumTop = Math.min(safeTop, Math.max(8, viewport.height - size.height - 8));
  return { left: 8, top: minimumTop, travelX: Math.max(0, maximumLeft - 8),
    travelY: Math.max(0, viewport.height - size.height - 8 - minimumTop) };
}

export function dockPlacement(viewport, size, point, safeTop = 8) {
  const bounds = dockBounds(viewport, size, safeTop);
  const clamp = value => Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  return { left: bounds.left + bounds.travelX * clamp(point.x) / 100,
    top: bounds.top + bounds.travelY * clamp(point.y) / 100 };
}

export function dockFraction(viewport, size, point, safeTop = 8) {
  const bounds = dockBounds(viewport, size, safeTop);
  const percent = (value, start, travel) => travel ? Math.min(100, Math.max(0, (value - start) / travel * 100)) : 0;
  return { x: percent(point.left, bounds.left, bounds.travelX), y: percent(point.top, bounds.top, bounds.travelY) };
}
