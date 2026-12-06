const HOME_COMPOSER = '[data-codex-composer-root][data-composer-placement="home"], [data-composer-utility-bar-variant="home"], [data-composer-input-variant="home"]';
const OWNED = '[data-prism-home-usage], [data-prism-home-usage-host]';
const PRISM = `${OWNED}, [data-codex-tweaks-prism-root], [data-codex-tweaks-prism-wallpaper]`;
const EXCLUDED = '[data-turn-transcript], [data-message-author-role], [data-testid^="conversation-turn-"], [data-app-shell-active-page="false"], [role="dialog"], [aria-modal="true"]';

function displayed(node, view) {
  if (!node?.isConnected || node.closest('[hidden], [aria-hidden="true"]')) return false;
  for (let parent = node; parent; parent = parent.parentElement) {
    const style = view.getComputedStyle(parent);
    if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse" || style.contentVisibility === "hidden" || style.opacity === "0") return false;
  }
  const rect = node.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function findHomeUsageAnchor(doc) {
  const view = doc.defaultView;
  if (!view) return null;
  for (const marker of doc.querySelectorAll(HOME_COMPOSER)) {
    const composer = marker.closest('[data-codex-composer-root]') || marker;
    if (composer.hasAttribute("data-composer-placement") && composer.getAttribute("data-composer-placement") !== "home") continue;
    if (composer.closest(`${PRISM}, ${EXCLUDED}`) || !composer.querySelector('[data-composer-body]')) continue;
    const surface = composer.closest('main, [data-app-shell-main-surface], [role="tabpanel"]');
    if (surface && [...surface.querySelectorAll('[data-turn-transcript], [data-message-author-role], [data-testid^="conversation-turn-"]')]
      .some(node => !node.closest(PRISM) && displayed(node, view))) continue;
    const parent = composer.parentElement;
    if (!parent || parent === doc.body || parent === doc.documentElement || !displayed(composer, view)) continue;
    return composer;
  }
  return null;
}

// The native home composer stays intact; our view is its preceding sibling.
export function createHomeUsageHost({ document: doc = globalThis.document, createView } = {}) {
  const win = doc?.defaultView;
  if (!doc?.body || !win || typeof createView !== "function") return { dispose() {} };
  let disposed = false, frame = 0, anchor = null, view = null;

  function removeView() {
    const previous = view;
    view = null; anchor = null;
    if (!previous) return;
    try { previous.dispose?.(); } finally { previous.element?.remove(); }
  }

  function sync() {
    frame = 0;
    if (disposed) return;
    const next = findHomeUsageAnchor(doc);
    if (next && view && next === anchor && view.element?.parentElement === next.parentElement && view.element.nextElementSibling === next) return;
    removeView();
    if (!next) return;
    const candidate = createView();
    if (!candidate?.element || candidate.element.ownerDocument !== doc) {
      candidate?.dispose?.();
      return;
    }
    anchor = next; view = candidate;
    view.element.setAttribute("data-prism-home-usage-host", "");
    next.before(view.element);
    Promise.resolve().then(() => {
      if (!disposed && view === candidate && candidate.element.isConnected) return candidate.refresh?.();
    }).catch(() => {});
  }

  function schedule() {
    if (!disposed && !frame) frame = win.requestAnimationFrame(sync);
  }
  const observer = new win.MutationObserver(records => {
    if (records.some(record => !record.target.closest?.(PRISM))) schedule();
  });
  observer.observe(doc.body, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ["class", "style", "hidden", "aria-hidden", "data-app-shell-active-page", "data-composer-utility-bar-variant", "data-composer-placement", "data-composer-input-variant", "data-turn-transcript", "data-message-author-role"],
  });
  win.addEventListener("resize", schedule);
  sync();
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    win.removeEventListener("resize", schedule);
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0; removeView();
  }
  return { dispose };
}
