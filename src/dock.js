import { dockPlacement, dockFraction, titlebarSafeTop } from "./dock-layout.js";

export function createDockControls({ dock, handle, toggle, restoreIcon, collapseIcon, onChange, onInteract }) {
  const doc = dock.ownerDocument, view = doc.defaultView;
  let state = {}, drag = null, disposed = false, frame = 0, suppressClick = false;
  const listeners = [];
  const on = (target, type, fn, options) => {
    target?.addEventListener?.(type, fn, options);
    listeners.push(() => target?.removeEventListener?.(type, fn, options));
  };
  const viewport = () => ({ width: view.innerWidth, height: view.innerHeight });
  const size = () => { const r = dock.getBoundingClientRect(); return { width: r.width, height: r.height }; };
  const custom = () => Number.isFinite(state.dockX) && Number.isFinite(state.dockY);
  function apply() {
    if (disposed) return;
    dock.dataset.collapsed = String(Boolean(state.dockCollapsed));
    const label = state.dockCollapsed ? "展开 Prism 快捷栏" : "最小化 Prism 快捷栏";
    if (toggle.getAttribute("aria-label") !== label) {
      toggle.setAttribute("aria-label", label); toggle.dataset.tip = label;
      toggle.replaceChildren(state.dockCollapsed ? restoreIcon : collapseIcon);
    }
    toggle.setAttribute("aria-expanded", String(!state.dockCollapsed));
    dock.dataset.floating = String(custom() || Boolean(drag?.moved));
    if (!custom() && !drag?.moved) {
      for (const property of ["left", "top", "right", "bottom"]) dock.style.removeProperty(property);
      return;
    }
    const point = drag?.moved ? drag.point : { x: state.dockX, y: state.dockY };
    const placed = dockPlacement(viewport(), size(), point, titlebarSafeTop(view));
    Object.assign(dock.style, { left: placed.left + "px", top: placed.top + "px", right: "auto", bottom: "auto" });
  }
  function end(cancel = false) {
    if (!drag) return;
    const previous = drag; drag = null;
    dock.removeAttribute("data-dragging");
    try { if (previous.target.hasPointerCapture(previous.pointerId)) previous.target.releasePointerCapture(previous.pointerId); } catch { /* Window teardown. */ }
    if (previous.moved) {
      suppressClick = true;
      if (!cancel) { state = { ...state, dockX: previous.point.x, dockY: previous.point.y }; onChange?.({ dockX: state.dockX, dockY: state.dockY }); }
    }
    apply();
    dock.dispatchEvent(new view.Event("prism:dock-moved", { bubbles: true }));
  }
  function begin(event) {
    if (disposed || drag || event.button !== 0 || event.isPrimary === false) return;
    suppressClick = false;
    const rect = dock.getBoundingClientRect();
    drag = { target: event.currentTarget, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
      left: rect.left, top: rect.top, moved: false };
    try { drag.target.setPointerCapture(event.pointerId); } catch { drag = null; }
  }
  function move(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) <= 5) return;
    if (!drag.moved) onInteract?.();
    drag.moved = true; event.preventDefault();
    // Measure the auto-positioned/inline dock before converting it to floating.
    const dimensions = size();
    drag.point = dockFraction(viewport(), dimensions, { left: drag.left + dx, top: drag.top + dy }, titlebarSafeTop(view));
    dock.dataset.dragging = "true"; apply();
    dock.dispatchEvent(new view.Event("prism:dock-moved", { bubbles: true }));
  }
  for (const target of [handle, toggle]) {
    on(target, "pointerdown", begin);
    on(target, "pointermove", move);
    on(target, "pointerup", event => { if (drag?.pointerId === event.pointerId) end(); });
    on(target, "pointercancel", () => end(true)); on(target, "lostpointercapture", () => end(true));
    on(target, "keydown", event => {
      if (event.key === "Escape" && drag) { event.preventDefault(); event.stopPropagation(); end(true); return; }
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(event.key)) return;
      event.preventDefault(); event.stopPropagation(); onInteract?.();
      if (event.key === "Home") { state = { ...state, dockX: null, dockY: null }; onChange?.({ dockX: null, dockY: null }); }
      else {
        const rect = dock.getBoundingClientRect();
        const point = dockFraction(viewport(), size(), { left: rect.left, top: rect.top }, titlebarSafeTop(view));
        if (event.key === "ArrowLeft") point.x -= 3; if (event.key === "ArrowRight") point.x += 3;
        if (event.key === "ArrowUp") point.y -= 3; if (event.key === "ArrowDown") point.y += 3;
        state = { ...state, dockX: Math.min(100, Math.max(0, point.x)), dockY: Math.min(100, Math.max(0, point.y)) };
        onChange?.({ dockX: state.dockX, dockY: state.dockY });
      }
      apply();
    });
  }
  on(toggle, "click", event => {
    if (suppressClick) { suppressClick = false; event.preventDefault(); return; }
    onInteract?.(); state = { ...state, dockCollapsed: !state.dockCollapsed };
    onChange?.({ dockCollapsed: state.dockCollapsed }); apply();
    dock.dispatchEvent(new view.Event("prism:dock-moved", { bubbles: true }));
  });
  on(handle, "click", () => { suppressClick = false; });
  const reset = () => { onInteract?.(); state = { ...state, dockX: null, dockY: null }; onChange?.({ dockX: null, dockY: null }); apply(); };
  on(handle, "dblclick", reset);
  on(view, "blur", () => end(true)); on(doc, "visibilitychange", () => { if (doc.hidden) end(true); });
  const schedule = () => { if (!disposed && !frame) frame = view.requestAnimationFrame(() => { frame = 0; apply(); }); };
  on(view, "resize", () => { end(true); schedule(); });
  on(view.navigator?.windowControlsOverlay, "geometrychange", schedule);
  const resize = view.ResizeObserver ? new view.ResizeObserver(schedule) : null;
  resize?.observe(dock);
  return { update(next) { state = { ...state, ...next }; apply(); }, refresh: schedule, reset,
    dispose() { if (disposed) return; end(true); disposed = true; if (frame) view.cancelAnimationFrame(frame);
      resize?.disconnect(); listeners.splice(0).forEach(remove => remove()); } };
}
