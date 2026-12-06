import { readUsageSnapshot } from "./usage-provider.js";
import { fetchRandomWallpaper } from "./random-wallpaper.js";

export function activate({ rpc, signal }) {
  // The renderer cannot select paths or request raw cache contents.
  rpc.handle("usage.snapshot", () => readUsageSnapshot({ signal }));
  const requests = new Map();
  const validId = value => typeof value === "string" && /^[a-f0-9-]{36}$/.test(value);
  const dispose = () => {
    for (const controller of requests.values()) controller.abort();
    requests.clear();
    signal?.removeEventListener("abort", dispose);
  };
  signal?.addEventListener("abort", dispose, {once: true});
  rpc.handle("wallpaper.random", async ({category, requestId} = {}) => {
    signal?.throwIfAborted();
    if (!validId(requestId) || requests.has(requestId)) throw new Error("无效的换图请求。");
    if (requests.size >= 2) throw new Error("已有图片正在下载，请稍后再试。");
    const controller = new AbortController();
    requests.set(requestId, controller);
    try { return await fetchRandomWallpaper({category, signal: controller.signal}); }
    finally { requests.delete(requestId); }
  });
  rpc.handle("wallpaper.cancel", ({requestId} = {}) => {
    const controller = validId(requestId) ? requests.get(requestId) : null;
    controller?.abort();
    return {cancelled: Boolean(controller)};
  });
  return dispose;
}
