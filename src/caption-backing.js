// Native caption symbols are outside the DOM; only paint their transparent backing.
export function createCaptionBacking({ document: doc = globalThis.document } = {}) {
  const win = doc?.defaultView;
  const overlay = win?.navigator?.windowControlsOverlay;
  if (!doc?.body || !overlay?.getTitlebarAreaRect) return { update() {}, dispose() {} };
  const backing = doc.createElement("div");
  backing.setAttribute("data-codex-tweaks-prism-caption-backing", "");
  backing.setAttribute("aria-hidden", "true");
  backing.hidden = true;
  doc.body.append(backing);
  let disposed = false;

  function update() {
    if (disposed) return;
    backing.hidden = true;
    if (!overlay.visible) return;
    try {
      const rect = overlay.getTitlebarAreaRect();
      const right = Number.isFinite(rect.right) ? rect.right : rect.x + rect.width;
      const width = win.innerWidth - right;
      if (![right, width, rect.y, rect.height].every(Number.isFinite) ||
          right < 0 || width < 1 || width > win.innerWidth / 2 ||
          rect.y < 0 || rect.height < 1 || rect.height > win.innerHeight / 3) return;
      Object.assign(backing.style, {
        top: `${rect.y}px`, right: "0px", width: `${width}px`, height: `${rect.height}px`,
      });
      backing.hidden = false;
    } catch { /* The public overlay API may be unavailable during window teardown. */ }
  }
  overlay.addEventListener("geometrychange", update);
  win.addEventListener("resize", update);
  update();
  return {
    update,
    dispose() {
      if (disposed) return;
      disposed = true;
      overlay.removeEventListener("geometrychange", update);
      win.removeEventListener("resize", update);
      backing.remove();
    },
  };
}
