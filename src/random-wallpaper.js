const CATEGORIES = new Set(["pc", "fj", "moe", "ys", "miku", "mp"]);
const JSON_LIMIT = 16 * 1024;
const IMAGE_LIMIT = 20 * 1024 * 1024;
const PIXEL_LIMIT = 60 * 1000 * 1000;
const MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const CATEGORY_NAMES = { pc: "二次元横图", fj: "风景", moe: "萌图", ys: "原神", miku: "初音未来", mp: "手机竖图" };

class WallpaperError extends Error {}
const fail = message => { throw new WallpaperError(message); };
const mime = response => (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();

function checkImageUrl(value, category) {
  let url;
  try { url = new URL(value); } catch { fail("栗次元返回了无效的图片地址。"); }
  if (url.protocol !== "https:" || url.hostname !== "t.alcy.cc" || url.port ||
      url.username || url.password || url.search || url.hash ||
      !new RegExp(`^/pic/${category}/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,179}\\.(?:png|jpe?g|webp)$`, "i").test(url.pathname)) {
    fail("栗次元返回了未授权的图片地址。");
  }
  return url.href;
}

async function abortable(promise, signal) {
  signal.throwIfAborted();
  let onAbort;
  const interrupted = new Promise((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try { return await Promise.race([promise, interrupted]); }
  finally { signal.removeEventListener("abort", onAbort); }
}

async function readBounded(response, limit, signal) {
  const declared = response.headers.get("content-length");
  if (declared && (!/^\d+$/.test(declared) || Number(declared) > limit)) {
    void response.body?.cancel().catch(() => {});
    fail("栗次元返回的内容超过安全大小限制。");
  }
  if (!response.body) fail("栗次元未返回可用内容。");
  const reader = response.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await abortable(reader.read(), signal);
      if (done) break;
      if (!(value instanceof Uint8Array) || length + value.byteLength > limit) {
        fail("栗次元返回的内容超过安全大小限制。");
      }
      chunks.push(value); length += value.byteLength;
    }
    if (!length) fail("栗次元返回了空内容。");
    return Buffer.concat(chunks, length);
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally { reader.releaseLock(); }
}

function jpegSize(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let index = 2;
  while (index < bytes.length) {
    if (bytes[index++] !== 0xff) return null;
    while (bytes[index] === 0xff) index++;
    const marker = bytes[index++];
    if (marker === undefined || marker === 0xda || marker === 0xd9) return null;
    if (marker === 0x01 || marker >= 0xd0 && marker <= 0xd8) continue;
    if (index + 2 > bytes.length) return null;
    const size = bytes.readUInt16BE(index);
    if (size < 2 || index + size > bytes.length) return null;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (size < 8) return null;
      return [bytes.readUInt16BE(index + 5), bytes.readUInt16BE(index + 3)];
    }
    index += size;
  }
  return null;
}

function webpSize(bytes) {
  if (bytes.length < 20 || bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WEBP") return null;
  const end = bytes.readUInt32LE(4) + 8;
  if (end !== bytes.length) return null;
  let canvasSize = null, imageSize = null;
  let index = 12;
  for (; index + 8 <= end;) {
    const type = bytes.toString("ascii", index, index + 4);
    const size = bytes.readUInt32LE(index + 4), data = index + 8;
    if (data + size > end) return null;
    if (type === "ANIM" || type === "ANMF") return null;
    if (type === "VP8X") {
      if (size < 10 || bytes[data] & 2) return null;
      if (canvasSize) return null;
      canvasSize = [1 + bytes.readUIntLE(data + 4, 3), 1 + bytes.readUIntLE(data + 7, 3)];
    } else if (type === "VP8L") {
      if (size < 5 || bytes[data] !== 0x2f) return null;
      const bits = bytes.readUInt32LE(data + 1);
      if (bits >>> 29 || imageSize) return null;
      imageSize = [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)];
    } else if (type === "VP8 ") {
      if (size < 10 || bytes[data + 3] !== 0x9d || bytes[data + 4] !== 0x01 || bytes[data + 5] !== 0x2a) return null;
      if (imageSize) return null;
      imageSize = [bytes.readUInt16LE(data + 6) & 0x3fff, bytes.readUInt16LE(data + 8) & 0x3fff];
    }
    index = data + size + (size & 1);
    if (index > end) return null;
  }
  if (index !== end || !imageSize || canvasSize && canvasSize.some((value, position) => value !== imageSize[position])) return null;
  return imageSize;
}

function validateImage(bytes, type) {
  let size = null;
  if (type === "image/png" && bytes.length >= 24 &&
      bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
      bytes.toString("ascii", 12, 16) === "IHDR") {
    size = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  } else if (type === "image/jpeg") size = jpegSize(bytes);
  else if (type === "image/webp") size = webpSize(bytes);
  if (!size || !size.every(value => Number.isSafeInteger(value) && value > 0) || size[0] * size[1] > PIXEL_LIMIT) {
    fail("图片格式或尺寸不符合安全限制，请换一张重试。");
  }
}

// Dependency injection is local-test-only; the RPC passes only a category.
export async function fetchRandomWallpaper({ category = "pc", signal } = {},
  { fetchImpl = globalThis.fetch, timeoutMs = 25000 } = {}) {
  if (!CATEGORIES.has(category)) fail("不支持的栗次元图片分类。");
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  let timedOut = false;
  if (signal?.aborted) throw new DOMException("已取消随机背景请求。", "AbortError");
  signal?.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, Math.min(25000, Math.max(1, timeoutMs)));
  const request = async (url, accept) => {
    controller.signal.throwIfAborted();
    return abortable(fetchImpl(url, {
      method: "GET", redirect: "manual", credentials: "omit", cache: "no-store",
      referrerPolicy: "no-referrer", headers: { Accept: accept }, signal: controller.signal,
    }), controller.signal);
  };
  try {
    const response = await request(`https://t.alcy.cc/json?${category}`, "application/json");
    if (!response.ok || mime(response) !== "application/json") {
      void response.body?.cancel().catch(() => {});
      fail("栗次元图片接口暂时不可用，请稍后重试。");
    }
    const bytes = await readBounded(response, JSON_LIMIT, controller.signal);
    let result;
    try { result = JSON.parse(bytes.toString("utf8")); }
    catch { fail("栗次元返回了无效的图片信息。"); }
    if (!result || result.code !== 200 || result.category !== category || result.count !== 1 ||
        !result.data || typeof result.data.link !== "string") fail("栗次元返回了无效的图片信息。");
    let url = checkImageUrl(result.data.link, category);
    for (let redirects = 0; redirects <= 3; redirects++) {
      const image = await request(url, "image/webp,image/png,image/jpeg");
      if (REDIRECTS.has(image.status)) {
        void image.body?.cancel().catch(() => {});
        if (redirects === 3) fail("栗次元图片重定向次数过多。");
        const location = image.headers.get("location");
        if (!location) fail("栗次元返回了无效的图片地址。");
        url = checkImageUrl(new URL(location, url).href, category);
        continue;
      }
      const type = mime(image);
      if (!image.ok || !MIME_TYPES.has(type)) {
        void image.body?.cancel().catch(() => {});
        fail("栗次元暂未返回有效的静态图片，请重试。");
      }
      const content = await readBounded(image, IMAGE_LIMIT, controller.signal);
      validateImage(content, type);
      controller.signal.throwIfAborted();
      return { mimeType: type, base64: content.toString("base64"), name: `栗次元 · ${CATEGORY_NAMES[category]}` };
    }
  } catch (error) {
    if (signal?.aborted) throw new DOMException("已取消随机背景请求。", "AbortError");
    if (timedOut) throw new Error("随机背景请求超时，请稍后重试。");
    if (error instanceof WallpaperError) throw new Error(error.message);
    throw new Error("无法从栗次元获取背景图片，请检查网络后重试。");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
