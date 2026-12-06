import { BEAM_PADDING, createPowerBeam } from "./power-beam.js";
import { createRimLight } from "./rim-light.js";
import { prefersReducedMotion } from "./motion.js";
import { activityFromIndicator, COMPOSER_SELECTOR, visibleBounds, readHostActivity } from "./host-state.js";

export function createSurfaceEffects(root) {
  const doc = root.ownerDocument, view = doc.defaultView;
  const layer = doc.createElement("div");
  layer.className = "pl-surface-effects";
  layer.setAttribute("aria-hidden", "true");
  root.append(layer);
  const beamCanvas = doc.createElement("canvas"), rimCanvas = doc.createElement("canvas");
  beamCanvas.className = "pl-power-beam";
  rimCanvas.className = "pl-rim-light";
  layer.append(beamCanvas, rimCanvas);
  const beam = createPowerBeam(beamCanvas), rim = createRimLight(rimCanvas);
  let options = {}, disposed = false, frame = 0, blurred = false, composer = null;
  let pointer = null, composerRect = null;
  const decorations = new Map();
  let measured = new Set();
  const resize = view.ResizeObserver ? new view.ResizeObserver(schedule) : null;
  const media = view.matchMedia?.("(prefers-reduced-motion: reduce)");

  function position(node, rect, padding = 0) {
    node.style.left = `${rect.left - padding}px`; node.style.top = `${rect.top - padding}px`;
    node.style.width = `${rect.width + padding * 2}px`; node.style.height = `${rect.height + padding * 2}px`;
  }
  function fullyVisible(node) {
    const bounds = visibleBounds(node);
    if (!bounds) return false;
    const rect = node.getBoundingClientRect();
    return rect.left >= bounds.left - .5 && rect.top >= bounds.top - .5 &&
      rect.right <= bounds.right + .5 && rect.bottom <= bounds.bottom + .5;
  }
  function schedule() {
    if (!disposed && !frame) frame = view.requestAnimationFrame(() => { frame = 0; sync(); });
  }
  function sync() {
    if (disposed) return;
    const active = Boolean(options.enabled) && !doc.hidden && !blurred;
    layer.hidden = !active;
    const animation = active && options.motion !== false && !prefersReducedMotion(doc);
    const host = readHostActivity(doc);
    composer = active ? [...doc.querySelectorAll(COMPOSER_SELECTOR)].find(fullyVisible) : null;
    composerRect = composer?.getBoundingClientRect() || null;
    const radius = composer ? parseFloat(view.getComputedStyle(composer).borderTopLeftRadius) || 8 : 8;
    if (composerRect) { position(beamCanvas, composerRect, BEAM_PADDING); position(rimCanvas, composerRect); }
    const working = host.state === "working", waiting = host.state === "waiting";
    beamCanvas.dataset.activity = host.state;
    beam.update({active: active && Boolean(composerRect) && options.composerBeam && (working || waiting),
      motion: animation, dark: options.dark, palette: waiting ? "accent" : options.beamPalette,
      accent: waiting ? "#f59e0b" : options.accent, speed: options.beamSpeed, radius});
    rim.update({enabled: active && Boolean(composerRect) && options.rimLight, motion: animation,
      dark: options.dark, intensity: options.rimStrength, accent: options.accent, radius});
    if (pointer && composerRect && !doc.querySelector('[role="dialog"][aria-modal="true"]')) {
      rim.setPointer({x: pointer.x - composerRect.left, y: pointer.y - composerRect.top});
    } else rim.clearPointer();

    const needed = new Set();
    if (active && options.sidebarBeam) {
      for (const row of host.rows.slice(0, 80)) {
        const state = activityFromIndicator(row.getAttribute("data-sidebar-indicator"));
        if (state !== "working" && state !== "waiting") continue;
        const bounds = visibleBounds(row);
        if (!bounds) continue;
        needed.add(row);
        let entry = decorations.get(row);
        if (!entry) {
          entry = doc.createElement("div"); entry.className = "pl-sidebar-beam";
          const band = doc.createElement("i"); band.className = "pl-sidebar-band";
          entry.append(band); layer.append(entry); decorations.set(row, entry);
        }
        const rect = row.getBoundingClientRect();
        position(entry, rect);
        const insets = [bounds.top - rect.top, rect.right - bounds.right, rect.bottom - bounds.bottom, bounds.left - rect.left]
          .map(value => Math.max(0, value));
        entry.style.clipPath = insets.some(value => value > 0) ? `inset(${insets.map(value => `${value}px`).join(" ")})` : "";
        entry.dataset.activity = state;
        entry.dataset.style = options.sidebarStyle || "sweep";
        entry.dataset.animate = String(animation);
        entry.style.setProperty("--pl-beam-speed", String(options.beamSpeed || 1));
        entry.style.setProperty("--pl-beam-accent", state === "waiting" ? "#f59e0b" : options.accent || "#669df6");
        entry.dataset.palette = options.beamPalette || "gemini";
      }
    }
    for (const [row, entry] of decorations) if (!needed.has(row)) { entry.remove(); decorations.delete(row); }
    const nextMeasured = new Set([composer, ...needed].filter(Boolean));
    for (const item of measured) if (!nextMeasured.has(item)) resize?.unobserve(item);
    for (const item of nextMeasured) if (!measured.has(item)) resize?.observe(item);
    measured = nextMeasured;
  }
  function move(event) {
    if (event.pointerType === "touch" || event.isPrimary === false ||
        event.target?.closest?.('[data-codex-tweaks-prism-root], [role="dialog"], [role="menu"]')) {
      pointer = null; rim.clearPointer(); return;
    }
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
    pointer = {x: event.clientX, y: event.clientY};
    if (composerRect) rim.setPointer({x: pointer.x - composerRect.left, y: pointer.y - composerRect.top});
  }
  function leave(event) { if (event.type !== "pointerout" || !event.relatedTarget) { pointer = null; rim.clearPointer(); } }
  function blur() { blurred = true; pointer = null; schedule(); }
  function focus() { blurred = false; schedule(); }
  const observer = new view.MutationObserver(records => {
    if (records.some(record => !root.contains(record.target) &&
      (record.type !== "childList" || [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1)))) schedule();
  });
  observer.observe(doc.body, {subtree: true, childList: true, attributes: true,
    attributeFilter: ["data-sidebar-indicator", "aria-current", "hidden", "aria-hidden", "data-composer-surface-variant"]});
  observer.observe(doc.documentElement, {attributes: true, attributeFilter: ["data-reduced-motion"]});
  view.addEventListener("pointermove", move, {passive: true});
  view.addEventListener("pointerout", leave, {passive: true});
  view.addEventListener("pointercancel", leave, {passive: true});
  view.addEventListener("scroll", schedule, {passive: true, capture: true});
  view.addEventListener("resize", schedule, {passive: true});
  view.addEventListener("blur", blur); view.addEventListener("focus", focus);
  doc.addEventListener("visibilitychange", schedule);
  media?.addEventListener?.("change", schedule);
  return {
    update(next) { options = {...options, ...next}; sync(); },
    getStatus() { return {activity: readHostActivity(doc).state, beam: beam.getStatus(), rim: rim.getStatus(), rows: decorations.size}; },
    dispose() {
      if (disposed) return; disposed = true;
      if (frame) view.cancelAnimationFrame(frame);
      observer.disconnect(); resize?.disconnect();
      view.removeEventListener("pointermove", move); view.removeEventListener("pointerout", leave);
      view.removeEventListener("pointercancel", leave); view.removeEventListener("scroll", schedule, true);
      view.removeEventListener("resize", schedule); view.removeEventListener("blur", blur); view.removeEventListener("focus", focus);
      doc.removeEventListener("visibilitychange", schedule); media?.removeEventListener?.("change", schedule);
      beam.dispose(); rim.dispose(); decorations.clear(); measured.clear(); layer.remove();
    },
  };
}
