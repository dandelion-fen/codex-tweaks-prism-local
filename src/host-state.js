/* Codex DOM adapter verified against local renderer assets on 2026-12-06.
 * No private runtime imports or inferred conversation state.
 */
export const COMPOSER_SELECTOR = '[data-composer-surface-variant]:not([data-composer-surface-variant="inline"]):not([data-composer-surface-variant="document"]):not([data-composer-utility-bar-variant="home"]), [data-composer-utility-bar-variant="home"] [data-composer-body]';
export const THREAD_SELECTOR = '.app-shell-left-panel .sidebar-item';

export function activityFromIndicator(value) {
  if (value === "working") return "working";
  if (value === "approval" || value === "input") return "waiting";
  if (value === "error") return "error";
  return "idle";
}

export function visibleBounds(element) {
  if (!element?.isConnected || element.closest('[hidden], [aria-hidden="true"]')) return null;
  const view = element.ownerDocument.defaultView;
  const rect = element.getBoundingClientRect();
  if (!(rect.width > 0 && rect.height > 0) || ![rect.left, rect.top, rect.right, rect.bottom].every(Number.isFinite)) return null;
  let left = Math.max(0, rect.left), top = Math.max(0, rect.top);
  let right = Math.min(view.innerWidth, rect.right), bottom = Math.min(view.innerHeight, rect.bottom);
  const clips = value => ["hidden", "clip", "auto", "scroll", "overlay"].includes(value);
  for (let node = element; node; node = node.parentElement) {
    const style = view.getComputedStyle(node);
    if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse" ||
        style.contentVisibility === "hidden" || style.opacity === "0") return null;
    if (node === element) continue;
    const clipX = clips(style.overflowX || style.overflow), clipY = clips(style.overflowY || style.overflow);
    if (!clipX && !clipY) continue;
    const ancestor = node.getBoundingClientRect();
    // Scrollports clip at their padding edge, excluding borders and scrollbars.
    const scaleX = node.offsetWidth > 0 ? ancestor.width / node.offsetWidth : 1;
    const scaleY = node.offsetHeight > 0 ? ancestor.height / node.offsetHeight : 1;
    const x0 = ancestor.left + (Number.isFinite(node.clientLeft) ? node.clientLeft * scaleX : 0);
    const y0 = ancestor.top + (Number.isFinite(node.clientTop) ? node.clientTop * scaleY : 0);
    const x1 = Number.isFinite(node.clientWidth) ? x0 + node.clientWidth * scaleX : ancestor.right;
    const y1 = Number.isFinite(node.clientHeight) ? y0 + node.clientHeight * scaleY : ancestor.bottom;
    if (clipX) { left = Math.max(left, x0); right = Math.min(right, x1); }
    if (clipY) { top = Math.max(top, y0); bottom = Math.min(bottom, y1); }
    if (!(right > left && bottom > top)) return null;
  }
  return right > left && bottom > top ? { left, top, right, bottom, width: right - left, height: bottom - top } : null;
}

export function isVisible(element) {
  return Boolean(visibleBounds(element));
}

export function readHostActivity(doc) {
  const rows = [...doc.querySelectorAll(THREAD_SELECTOR)]
    .filter(row => row.querySelector('[data-thread-title]') && isVisible(row));
  const active = rows.find(row => row.getAttribute("aria-current") === "page");
  return { rows, active, state: activityFromIndicator(active?.getAttribute("data-sidebar-indicator")) };
}
