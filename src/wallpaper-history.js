import "./wallpaper-history.css";
import { HISTORY_LIMITS } from "./wallpaper-history-data.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createWallpaperHistory({root, anchor, trigger, toggle, load, apply, currentId, isBusy}) {
  const panel = el("section", "pl-history");
  panel.id = `pl-history-${crypto.randomUUID()}`;
  panel.hidden = true; panel.tabIndex = -1;
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "随机壁纸记录");
  const head = el("div", "pl-history-head");
  const title = el("h3", "", "随机壁纸记录");
  const closeButton = el("button", "pl-icon", "×");
  closeButton.type = "button"; closeButton.setAttribute("aria-label", "关闭随机壁纸记录");
  head.append(title, closeButton);
  const hint = el("p", "pl-history-hint", "直接点击随机换新图，选择记录切回旧壁纸。");
  const content = el("div", "pl-history-content");
  const status = el("p", "pl-history-status"); status.setAttribute("role", "status");
  const footer = el("div", "pl-history-footer");
  const credit = el("a", "", "图片来源：栗次元 · t.alcy.cc");
  credit.href = "https://t.alcy.cc/"; credit.target = "_blank"; credit.rel = "noopener noreferrer";
  footer.append(credit, el("span", "", `最近 ${HISTORY_LIMITS.items} 张 · 最多 64 MiB，超限移除最早记录`));
  panel.append(head, hint, content, status, footer); root.append(panel);
  for (const button of [trigger, toggle]) {
    button.setAttribute("aria-haspopup", "dialog"); button.setAttribute("aria-controls", panel.id);
    button.setAttribute("aria-expanded", "false");
  }
  let disposed = false, generation = 0, showTimer, hideTimer, activeAnchor = anchor, focusTarget = toggle;
  let urls = [];
  const listeners = [];
  const on = (target, name, listener, options) => {
    target.addEventListener(name, listener, options);
    listeners.push(() => target.removeEventListener(name, listener, options));
  };
  const releaseImages = () => { urls.forEach(url => URL.revokeObjectURL(url)); urls = []; };
  const keepOpen = () => { clearTimeout(showTimer); clearTimeout(hideTimer); };
  function position() {
    if (panel.hidden) return;
    if (!activeAnchor.isConnected || !activeAnchor.getClientRects().length) { close(); return; }
    const width = Math.min(360, window.innerWidth - 24);
    panel.style.width = `${width}px`;
    panel.style.maxHeight = `${Math.min(440, window.innerHeight - 24)}px`;
    const box = activeAnchor.getBoundingClientRect(), height = panel.getBoundingClientRect().height;
    const above = box.top - height - 8;
    const top = above >= 12 ? above : Math.min(box.bottom + 8, window.innerHeight - height - 12);
    panel.style.left = `${Math.max(12, Math.min(box.right - width, window.innerWidth - width - 12))}px`;
    panel.style.top = `${Math.max(12, top)}px`;
  }
  function close(restoreFocus = false) {
    keepOpen(); generation++;
    const wasOpen = !panel.hidden;
    panel.hidden = true; content.replaceChildren(); releaseImages();
    root.append(panel);
    trigger.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-expanded", "false");
    if (restoreFocus && wasOpen && focusTarget?.isConnected) focusTarget.focus();
  }
  async function refresh(focus = false) {
    if (disposed || panel.hidden) return;
    const revision = ++generation;
    status.textContent = "正在读取记录…";
    try {
      const entries = await load();
      if (disposed || revision !== generation || panel.hidden) return;
      releaseImages(); content.replaceChildren();
      if (!entries.length) content.append(el("p", "pl-history-empty", "还没有随机记录。点击随机壁纸按钮，成功换图后会自动保存。"));
      const grid = el("div", "pl-history-grid");
      for (const entry of entries) {
        const button = el("button", "pl-history-item");
        button.type = "button"; button.dataset.historyId = entry.id; button.dataset.imageOperation = "";
        button.disabled = isBusy(); button.setAttribute("aria-pressed", String(currentId() === entry.id));
        button.setAttribute("aria-label", `使用历史壁纸 ${entry.name} ${new Date(entry.savedAt).toLocaleString("zh-CN")}`);
        const img = el("img"); img.alt = ""; img.src = URL.createObjectURL(entry.thumbnail); urls.push(img.src);
        const name = el("span", "pl-history-name", entry.name); name.title = entry.name;
        const date = el("time", "pl-history-date", new Date(entry.savedAt).toLocaleString("zh-CN", {
          month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
        })); date.dateTime = entry.savedAt;
        button.append(img, name, date);
        if (currentId() === entry.id) button.append(el("span", "pl-history-current", "当前使用"));
        button.addEventListener("click", async () => {
          if (isBusy()) return;
          if (await apply(entry.id)) close(true);
          else status.textContent = "切换失败，当前壁纸已保留。请重试。";
        });
        grid.append(button);
      }
      content.append(grid); status.textContent = `已保存 ${entries.length} 张 · 点击缩略图即可切换`;
      position();
      if (focus) (grid.querySelector("button") || closeButton).focus();
    } catch (error) {
      if (disposed || revision !== generation || panel.hidden) return;
      status.textContent = `记录读取失败：${error.message}`; position();
    }
  }
  function open({focus = false, from = anchor} = {}) {
    if (disposed) return;
    keepOpen(); activeAnchor = from; focusTarget = focus ? document.activeElement : toggle;
    // Keep keyboard and assistive-technology navigation inside an open settings dialog.
    (from.closest(".pl-overlay") || root).append(panel);
    const notice = root.querySelector(".pl-dock-notice");
    if (notice) notice.hidden = true;
    panel.hidden = false;
    trigger.setAttribute("aria-expanded", "true"); toggle.setAttribute("aria-expanded", "true");
    position(); if (focus) closeButton.focus();
    void refresh(focus);
  }
  function leave(event) {
    clearTimeout(showTimer);
    if (panel.contains(event.relatedTarget) || anchor.contains(event.relatedTarget)) return;
    hideTimer = setTimeout(() => {
      if (!panel.contains(document.activeElement)) close();
    }, 260);
  }
  on(anchor, "pointerenter", event => {
    if (event.pointerType === "touch") return;
    keepOpen();
    if (panel.hidden) showTimer = setTimeout(() => open(), 180);
  });
  on(anchor, "pointerleave", leave); on(panel, "pointerenter", keepOpen); on(panel, "pointerleave", leave);
  on(toggle, "click", () => panel.hidden ? open({focus: true}) : close(true));
  on(trigger, "keydown", event => {
    if (event.key === "ArrowDown") { event.preventDefault(); event.stopPropagation(); open({focus: true}); }
  });
  on(closeButton, "click", () => close(true));
  on(document, "pointerdown", event => {
    if (!panel.hidden && !panel.contains(event.target) && !anchor.contains(event.target) && !activeAnchor.contains(event.target)) close();
  }, true);
  on(document, "keydown", event => {
    if (panel.hidden) return;
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
    else if (event.key === "Tab" && panel.contains(event.target)) {
      const buttons = [...panel.querySelectorAll('button:not(:disabled), a[href]')];
      if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0]?.focus(); }
    }
  }, true);
  on(window, "resize", position); on(window, "scroll", position, true);
  return {open, close, refresh, dispose() {
    disposed = true; close(); listeners.splice(0).forEach(remove => remove()); panel.remove();
  }};
}
