/*
 * Prism for Codex companions, added 2026-12-10.
 * Independent Codex attachment, input/drag and power lifecycle; GPL-3.0-only.
 * Bundled pixel artwork is adapted and attributed in mascot-art.js.
 */
import "./mascots.css";
import { drawMascot, MASCOT_GRID } from "./mascot-art.js";
import { companionLayout, avoidCompanionObstacles } from "./mascot-layout.js";
import { COMPOSER_SELECTOR, visibleBounds, readHostActivity } from "./host-state.js";
import { prefersReducedMotion } from "./motion.js";

export function createMascots(root, { onPosition } = {}) {
  const doc = root.ownerDocument, view = doc.defaultView;
  const stage = doc.createElement("div");
  stage.className = "pl-mascots"; stage.hidden = true;
  stage.setAttribute("role", "group"); stage.setAttribute("aria-label", "Prism 像素小伙伴");
  root.append(stage);
  const actors = [];
  let options = {}, disposed = false, composer = null, layout = null, mode = "", host = "idle";
  let frame = 0, timer = 0, tick = 0, blurred = false, typingUntil = 0, petUntil = 0;
  let lastActivity = view.performance.now(), drag = null, look = 0, lastSignature = "";
  const media = view.matchMedia?.("(prefers-reduced-motion: reduce)");
  const now = () => view.performance.now();
  const resize = view.ResizeObserver ? new view.ResizeObserver(schedule) : null;

  function animate() {
    return options.motion !== false && !prefersReducedMotion(doc) && !blurred;
  }
  function clearTimer() { if (timer) view.clearTimeout(timer); timer = 0; }
  function stopDrag() {
    if (!drag) return;
    const { button, pointerId } = drag;
    drag = null; button.removeAttribute("data-dragging");
    try { if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId); } catch { /* Host teardown. */ }
  }
  function hide() { stage.hidden = true; clearTimer(); stopDrag(); }
  function paint() {
    if (stage.hidden || disposed) return;
    const time = now(), moving = animate();
    const sleeping = !moving || (host === "idle" && time - lastActivity > 30000);
    const pose = sleeping ? (moving ? "sleep" : "idle") : time < petUntil ? "pet"
      : time < typingUntil ? "typing" : host === "working" ? "working" : "idle";
    stage.dataset.pose = pose;
    stage.dataset.activity = host;
    const signature = pose + "|" + (moving ? tick : 0) + "|" + look + "|" + mode;
    if (signature !== lastSignature) {
      actors.forEach(({ context, kind }, index) => drawMascot(context, {
        kind, pose, tick: moving ? tick + index * 11 : 0, look: moving ? look : 0,
      }));
      lastSignature = signature;
    }
    clearTimer();
    if (moving && !sleeping) timer = view.setTimeout(() => { timer = 0; tick++; paint(); }, 100);
  }
  function wake() { lastActivity = now(); }
  function pet(button) {
    if (disposed || stage.hidden || options.interactive === false) return;
    wake(); petUntil = now() + 1400; button.dataset.petted = "true"; paint();
  }
  function mount(kinds) {
    const key = kinds.join(",");
    if (mode === key) return;
    stopDrag(); stage.replaceChildren(); actors.length = 0; mode = key; lastSignature = "";
    kinds.forEach(kind => {
      const button = doc.createElement("button"), canvas = doc.createElement("canvas");
      const label = kind === "cat" ? "小喵" : "小蟹";
      button.type = "button"; button.className = "pl-mascot"; button.dataset.kind = kind;
      button.setAttribute("aria-label", "抚摸" + label);
      button.title = label + " · 点击抚摸，左右拖动调整位置；方向键移动，Home/End 贴边";
      canvas.width = MASCOT_GRID.width; canvas.height = MASCOT_GRID.height;
      canvas.setAttribute("aria-hidden", "true"); button.append(canvas); stage.append(button);
      const actor = { button, kind, context: canvas.getContext("2d"), suppressClick: false };
      actors.push(actor);
      button.addEventListener("click", event => {
        if (actor.suppressClick) { actor.suppressClick = false; event.preventDefault(); return; }
        pet(button);
      });
      button.addEventListener("pointerenter", () => { wake(); paint(); });
      button.addEventListener("pointerdown", event => {
        if (options.interactive === false || event.button !== 0 || event.isPrimary === false || !layout) return;
        wake(); actor.suppressClick = false;
        drag = { button, pointerId: event.pointerId, startX: event.clientX, startLeft: layout.left, moved: false };
        button.dataset.dragging = "true";
        try { button.setPointerCapture(event.pointerId); } catch { stopDrag(); }
      });
      button.addEventListener("pointermove", event => {
        if (!drag || drag.button !== button || drag.pointerId !== event.pointerId || !layout) return;
        const delta = event.clientX - drag.startX;
        if (Math.abs(delta) > 4) drag.moved = true;
        if (!drag.moved) return;
        event.preventDefault();
        const fraction = layout.travel > 0 ? (drag.startLeft + delta - layout.minimumLeft) / layout.travel : 0;
        options.position = Math.min(100, Math.max(0, fraction * 100));
        position(); paint();
      });
      button.addEventListener("pointerup", event => {
        if (!drag || drag.button !== button || drag.pointerId !== event.pointerId) return;
        const moved = drag.moved; actor.suppressClick = moved; stopDrag();
        if (moved) onPosition?.(options.position);
      });
      const cancel = () => {
        if (drag?.button === button) { actor.suppressClick = true; stopDrag(); schedule(); }
      };
      button.addEventListener("pointercancel", cancel); button.addEventListener("lostpointercapture", cancel);
      button.addEventListener("keydown", event => {
        if (options.interactive === false || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault(); event.stopPropagation(); wake();
        options.position = event.key === "Home" ? 0 : event.key === "End" ? 100
          : Math.min(100, Math.max(0, (Number(options.position) || 0) + (event.key === "ArrowRight" ? 5 : -5)));
        position(); paint(); onPosition?.(options.position);
      });
    });
  }
  function position() {
    if (!composer?.isConnected) return;
    layout = companionLayout(composer.getBoundingClientRect(), { width: view.innerWidth, height: view.innerHeight }, options);
    layout = avoidCompanionObstacles(layout, [...doc.querySelectorAll(".pl-dock")].map(node => visibleBounds(node)));
    if (!layout) { hide(); return; }
    stage.style.left = layout.left + "px"; stage.style.top = layout.top + "px";
    stage.style.width = layout.width + "px"; stage.style.height = layout.height + "px";
    stage.style.setProperty("--pl-mascot-size", layout.scale);
    mount(layout.kinds);
    actors.forEach(({ button }, index) => {
      button.style.left = index * (MASCOT_GRID.width * layout.scale + 10) + "px";
      button.tabIndex = options.interactive === false ? -1 : 0;
      button.disabled = options.interactive === false;
    });
  }
  function sync() {
    if (disposed) return;
    if (!options.enabled || doc.hidden) { hide(); return; }
    // Reserve modal space immediately, including its initial opacity-0 entrance.
    if ([...doc.querySelectorAll('[role="dialog"][aria-modal="true"], [role="menu"]')].some(node =>
      node.getClientRects().length && !node.closest('[hidden], [aria-hidden="true"]') &&
      view.getComputedStyle(node).visibility !== "hidden")) {
      hide(); return;
    }
    const next = [...doc.querySelectorAll(COMPOSER_SELECTOR)]
      .map(node => node.closest('[data-codex-composer-root][data-composer-utility-bar-variant="home"]') ||
        node.closest("[data-composer-surface-variant]") || node.closest("[data-codex-composer-root]") || node)
      .find(node => {
        const bounds = visibleBounds(node), rect = node.getBoundingClientRect();
        return bounds && rect.top >= bounds.top - .5 && rect.bottom <= bounds.bottom + .5 &&
          rect.left >= bounds.left - .5 && rect.right <= bounds.right + .5;
      }) || null;
    if (next !== composer) {
      resize?.disconnect(); composer = next; wake();
      if (composer) resize?.observe(composer);
    }
    if (!composer) { hide(); return; }
    host = readHostActivity(doc).state;
    stage.hidden = false; stage.dataset.interactive = String(options.interactive !== false);
    position(); paint();
  }
  function schedule() {
    if (!disposed && !frame) frame = view.requestAnimationFrame(() => { frame = 0; sync(); });
  }
  function input(event) {
    if (!composer || !composer.contains(event.target)) return;
    // Only the event/target is observed. No input value, key or chat text is read.
    wake(); typingUntil = now() + 900; paint();
  }
  function pointer(event) {
    if (!composer || stage.hidden || event.isPrimary === false || event.pointerType === "touch" || !layout) return;
    const middle = layout.left + layout.width / 2;
    const next = Math.abs(event.clientX - middle) < 28 ? 0 : Math.sign(event.clientX - middle);
    if (next !== look) { look = next; if (animate()) paint(); }
  }
  function blur() { blurred = true; stopDrag(); paint(); }
  function focus() { blurred = false; wake(); schedule(); }
  function visibility() { if (doc.hidden) hide(); else schedule(); }
  function overlayNode(node) {
    return node.nodeType === 1 && (node.matches?.('[role="dialog"], [role="menu"]') ||
      node.querySelector?.('[role="dialog"], [role="menu"]'));
  }
  const observer = new view.MutationObserver(records => {
    if (records.some(record => record.target.closest?.(".pl-dock") ||
      [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1 && node.matches?.(".pl-dock")) ||
      (root.contains(record.target)
      ? record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some(overlayNode)
      : record.type !== "childList" || [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1)))) schedule();
  });
  observer.observe(doc.body, { subtree: true, childList: true, attributes: true,
    attributeFilter: ["data-sidebar-indicator", "aria-current", "hidden", "aria-hidden", "aria-modal", "open", "class", "style"] });
  observer.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-reduced-motion"] });
  view.addEventListener("scroll", schedule, { passive: true, capture: true });
  view.addEventListener("resize", schedule, { passive: true });
  view.addEventListener("blur", blur); view.addEventListener("focus", focus);
  view.addEventListener("pointermove", pointer, { passive: true });
  doc.addEventListener("input", input, { passive: true, capture: true });
  doc.addEventListener("visibilitychange", visibility);
  media?.addEventListener?.("change", schedule);
  return {
    update(next) { options = { ...options, ...next }; sync(); },
    dispose() {
      if (disposed) return; disposed = true; hide();
      if (frame) view.cancelAnimationFrame(frame);
      observer.disconnect(); resize?.disconnect();
      view.removeEventListener("scroll", schedule, true); view.removeEventListener("resize", schedule);
      view.removeEventListener("blur", blur); view.removeEventListener("focus", focus);
      view.removeEventListener("pointermove", pointer);
      doc.removeEventListener("input", input, true); doc.removeEventListener("visibilitychange", visibility);
      media?.removeEventListener?.("change", schedule);
      actors.length = 0; composer = null; stage.remove();
    },
  };
}
