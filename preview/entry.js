import { activate } from "../src/index.js";
import * as storage from "../src/storage.js";
import { emptyUsageSnapshot, parseCodexBarCache } from "../src/usage-data.js";
let cleanup;
let importedSnapshot = null;
const conversationPage = document.querySelector("main");
let homePage = null;
function showHome(enabled = true) {
  if (enabled && !homePage) {
    homePage = document.querySelector("#demo-home-template").content.firstElementChild.cloneNode(true);
    conversationPage.replaceWith(homePage);
  } else if (!enabled && homePage) {
    homePage.replaceWith(conversationPage);
    homePage = null;
  }
}
document.querySelector(".demo-new-chat").addEventListener("click", event => { event.preventDefault(); showHome(); });
document.querySelector('[data-sidebar-destination="thread"]').addEventListener("click", event => { event.preventDefault(); showHome(false); });
if (new URL(location.href).searchParams.get("home") === "1") showHome();
const usageSource = {
  async loadSnapshot({signal} = {}) {
    if (importedSnapshot) return importedSnapshot;
    if (location.protocol === "file:") return emptyUsageSnapshot("unavailable",
      "本地文件预览未连接统计源；可选择 CodexBar 的 codex-v1.json 缓存。");
    const response = await fetch("/api/usage", {signal, credentials: "same-origin", cache: "no-store"});
    if (!response.ok) throw new Error("本地统计服务暂时不可用。");
    return response.json();
  },
};
async function wallpaperSource({category, signal}) {
  if (location.protocol === "file:") throw new Error("随机背景需要在 HTTP 预览或已授权的 Codex 中使用。");
  const response = await fetch("/api/wallpaper", {
    method: "POST", headers: {"Content-Type": "application/json"},
    body: JSON.stringify({category}), signal, cache: "no-store", credentials: "same-origin",
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "图片服务暂时不可用。");
  return result;
}
if (location.protocol === "file:") {
  usageSource.importSnapshot = async (file, {signal} = {}) => {
    if (!file || file.size > 32 * 1024 * 1024) throw new Error("统计缓存必须小于 32 MiB。");
    const content = await file.text();
    if (signal?.aborted) throw new DOMException("已取消", "AbortError");
    let value;
    try { value = JSON.parse(content); }
    catch { throw new Error("统计缓存不是有效的 JSON 文件。"); }
    const snapshot = parseCodexBarCache(value);
    if (snapshot.status === "ready") importedSnapshot = snapshot;
    return snapshot;
  };
}
window.__prism = {
  start() { cleanup?.(); cleanup = activate({usageSource, wallpaperSource}); },
  stop() { cleanup?.(); cleanup = null; },
  showHome,
  storage,
};
window.__prism.start();
document.querySelector("#host-theme").addEventListener("click", () => {
  document.documentElement.dataset.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
});
window.__prismReady = true;
if (new URL(location.href).searchParams.get("usage") === "1") {
  document.querySelector(".pl-usage-open")?.click();
}
async function loadSample() {
  if (new URL(location.href).searchParams.get("sample") !== "1") return;
  if (location.protocol === "file:") {
    window.__prismSampleSkipped = true;
    return;
  }
  try {
    const response = await fetch("/sample.jpg");
    if (!response.ok) throw new Error(`Sample image unavailable (${response.status}).`);
    const blob = await response.blob();
    const record = await storage.prepareWallpaper(new File([blob], "Windows 本机示例.jpg", {type: "image/jpeg"}));
    await storage.saveWallpaper(record);
    window.__prism.start();
    window.__prismSampleReady = true;
  } catch (error) {
    window.__prismSampleError = error.message;
  }
}
void loadSample();
