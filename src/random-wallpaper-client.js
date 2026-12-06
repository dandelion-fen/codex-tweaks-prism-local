const MAX_BYTES = 20 * 1024 * 1024;
const TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function requestRandomWallpaper({ node, source, category, signal }) {
  signal?.throwIfAborted();
  const requestId = crypto.randomUUID();
  const controller = new AbortController();
  let onAbort, timer;
  const cancel = () => {
    controller.abort();
    if (!source && node?.invoke) {
      try { void Promise.resolve(node.invoke("wallpaper.cancel", {requestId})).catch(() => {}); }
      catch { /* A disconnected backend must not prevent local cancellation. */ }
    }
  };
  try {
    const aborted = new Promise((_, reject) => {
      onAbort = () => { cancel(); reject(new DOMException("已取消换图。", "AbortError")); };
      signal?.addEventListener("abort", onAbort, {once: true});
    });
    const pending = source ? source({category, signal: controller.signal}) : node?.invoke
      ? node.invoke("wallpaper.random", {category, requestId})
      : Promise.reject(new Error("请在 Codex Tweaks 编译并授权本包的 Node 后端后再试。"));
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => { cancel(); reject(new Error("下载超时，当前背景已保留。")); }, 30000);
    });
    const record = await Promise.race([pending, aborted, deadline]);
    signal?.throwIfAborted();
    if (!record || !TYPES.has(record.mimeType) || typeof record.base64 !== "string" ||
        record.base64.length === 0 || record.base64.length > Math.ceil(MAX_BYTES / 3) * 4 ||
        record.base64.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(record.base64)) {
      throw new Error("图片服务返回了无效图片，当前背景已保留。");
    }
    const binary = atob(record.base64);
    if (binary.length > MAX_BYTES) throw new Error("图片超过 20 MiB，当前背景已保留。");
    const bytes = Uint8Array.from(binary, value => value.charCodeAt(0));
    const name = typeof record.name === "string" ? record.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 120) : "栗次元随机背景";
    return new File([bytes], name || "栗次元随机背景", {type: record.mimeType});
  } finally {
    clearTimeout(timer);
    if (onAbort) signal?.removeEventListener("abort", onAbort);
  }
}
