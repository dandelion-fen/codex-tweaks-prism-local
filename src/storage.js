import { normalizeHistoryIndex, mergeHistoryIndex, validHistoryId } from "./wallpaper-history-data.js";

const DATABASE_NAME = "codex-tweaks-prism-local";
const STORE_NAME = "images";
const WALLPAPER_KEY = "wallpaper";
const LOCAL_WALLPAPER_KEY = "local-wallpaper";
const HISTORY_KEY = "random-history";
const historyImageKey = id => `random-history:${id}`;
const TIMEOUT_MS = 10000;
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_PIXELS = 60 * 1000 * 1000;
const MAX_EDGE = 3840;
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error("当前页面不支持本地图片存储。"));
      return;
    }
    let settled = false;
    const request = indexedDB.open(DATABASE_NAME, 1);
    const finish = (error, database) => {
      if (settled) {
        database?.close();
        return;
      }
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(database);
    };
    const timer = setTimeout(() => finish(new Error("打开本地图片存储超时，请重试。")), TIMEOUT_MS);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      finish(null, database);
    };
    request.onerror = () => finish(request.error ?? new Error("无法打开本地图片存储。"));
    request.onblocked = () => finish(new Error("本地图片存储被其他页面占用，请关闭其他预览后重试。"));
  });
}

async function runTransaction(mode, operation, signal) {
  const database = await openDatabase();
  try {
    if (signal?.aborted) throw new DOMException("操作已取消。", "AbortError");
    return await new Promise((resolve, reject) => {
      let transaction;
      let result;
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        if (error) reject(error);
        else resolve(result);
      };
      const abort = () => {
        try { transaction?.abort(); } catch { /* Already completed. */ }
        finish(new DOMException("操作已取消。", "AbortError"));
      };
      const timer = setTimeout(() => {
        try { transaction?.abort(); } catch { /* The transaction may have just completed. */ }
        finish(new Error("读写本地图片超时，请重试。"));
      }, TIMEOUT_MS);
      try {
        transaction = database.transaction(STORE_NAME, mode);
        signal?.addEventListener("abort", abort, {once: true});
        transaction.oncomplete = () => finish();
        transaction.onabort = () => finish(transaction.error ?? new Error("本地图片读写已中断。"));
        transaction.onerror = () => finish(transaction.error ?? new Error("无法保存或读取本地图片。"));
        const request = operation(transaction.objectStore(STORE_NAME), {
          setResult(value) { result = value; },
          fail(error) {
            try { transaction.abort(); } catch { /* Keep the operation's original error. */ }
            finish(error);
          },
        });
        if (request) request.onsuccess = () => { result = request.result; };
      } catch (error) {
        try { transaction?.abort(); } catch { /* Preserve the original failure. */ }
        finish(error);
      }
    });
  } finally {
    database.close();
  }
}

function normalizeRecord(record) {
  if (!record || !(record.blob instanceof Blob) || !IMAGE_TYPES.has(record.blob.type) ||
      record.blob.size === 0 || record.blob.size > MAX_FILE_BYTES ||
      !Number.isInteger(record.width) || !Number.isInteger(record.height) ||
      record.width < 1 || record.height < 1 || record.width * record.height > MAX_PIXELS) {
    throw new Error("本地背景图片数据无效。");
  }
  return {
    blob: record.blob,
    name: typeof record.name === "string" && record.name ? record.name.slice(0, 200) : "背景图片",
    width: record.width,
    height: record.height,
    source: record.source === "alcy" ? "alcy" : "local",
    ...(record.source === "alcy" && validHistoryId(record.historyId) ? {historyId: record.historyId} : {}),
  };
}

export async function readWallpaper() {
  const record = await runTransaction("readonly", (store) => store.get(WALLPAPER_KEY));
  return record == null ? null : normalizeRecord(record);
}

export async function saveWallpaper(record, { signal } = {}) {
  const normalized = normalizeRecord({ ...record, source: "local" });
  await runTransaction("readwrite", (store) => {
    store.put(normalized, LOCAL_WALLPAPER_KEY);
    return store.put(normalized, WALLPAPER_KEY);
  }, signal);
  return normalized;
}

export async function saveRandomWallpaper(record, { signal, category, rememberOnly = false } = {}) {
  const normalized = normalizeRecord({ ...record, source: "alcy" });
  const hash = await crypto.subtle.digest("SHA-256", await normalized.blob.arrayBuffer());
  normalized.historyId = [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, "0")).join("");
  const decoded = await decodeImage(normalized.blob);
  let thumbnail;
  try {
    const scale = Math.min(1, 240 / Math.max(decoded.width, decoded.height));
    const canvas = Object.assign(document.createElement("canvas"), {
      width: Math.max(1, Math.round(decoded.width * scale)), height: Math.max(1, Math.round(decoded.height * scale)),
    });
    const context = canvas.getContext("2d");
    if (!context) throw new Error("无法创建壁纸缩略图。");
    context.drawImage(decoded.image, 0, 0, canvas.width, canvas.height);
    thumbnail = await encodeCanvas(canvas, "image/webp");
  } finally { decoded.close(); }
  const entry = normalizeHistoryIndex([{ id: normalized.historyId, name: normalized.name, width: normalized.width,
    height: normalized.height, bytes: normalized.blob.size, thumbnail, category, savedAt: new Date().toISOString() }])[0];
  await runTransaction("readwrite", (store, { fail }) => {
    const index = store.get(HISTORY_KEY);
    index.onsuccess = () => {
      try {
        // A first history read can preserve an older version's current random image.
        // It must not overwrite a newer image or repopulate an existing history.
        if (rememberOnly && index.result != null) return;
        const merged = mergeHistoryIndex(normalizeHistoryIndex(index.result), entry);
        store.put(normalized, historyImageKey(entry.id));
        store.put(merged.entries, HISTORY_KEY);
        for (const id of merged.removed) store.delete(historyImageKey(id));
        if (rememberOnly) return;
        const current = store.get(WALLPAPER_KEY);
        current.onsuccess = () => {
          try {
            if (current.result != null) {
              const previous = normalizeRecord(current.result);
              if (previous.source === "local") store.put(previous, LOCAL_WALLPAPER_KEY);
            }
            store.put(normalized, WALLPAPER_KEY);
          } catch (error) { fail(error); }
        };
      } catch (error) { fail(error); }
    };
  }, signal);
  return normalized;
}

export async function readRandomHistory({ signal } = {}) {
  let index = await runTransaction("readonly", store => store.get(HISTORY_KEY), signal);
  if (index == null) {
    const current = await readWallpaper();
    if (current?.source === "alcy") {
      await saveRandomWallpaper(current, {signal, rememberOnly: true});
      index = await runTransaction("readonly", store => store.get(HISTORY_KEY), signal);
    }
  }
  return normalizeHistoryIndex(index);
}

export async function restoreRandomWallpaper(id, { signal } = {}) {
  if (!validHistoryId(id)) throw new Error("壁纸记录无效。");
  return runTransaction("readwrite", (store, {setResult, fail}) => {
    const index = store.get(HISTORY_KEY);
    index.onsuccess = () => {
      try {
        if (!normalizeHistoryIndex(index.result).some(item => item.id === id)) throw new Error("这张壁纸记录已被移除，请重新展开记录。");
        const image = store.get(historyImageKey(id));
        image.onsuccess = () => {
          try {
            const record = normalizeRecord(image.result);
            if (record.source !== "alcy" || record.historyId !== id) throw new Error("壁纸记录无法读取。");
            store.put(record, WALLPAPER_KEY);
            setResult(record);
          } catch (error) { fail(error); }
        };
      } catch (error) { fail(error); }
    };
  }, signal);
}

export async function readLocalWallpaper() {
  return runTransaction("readonly", (store, { setResult, fail }) => {
    const saved = store.get(LOCAL_WALLPAPER_KEY);
    saved.onsuccess = () => {
      try {
        if (saved.result != null) {
          const record = normalizeRecord(saved.result);
          setResult(record.source === "local" ? record : null);
          return;
        }
        const current = store.get(WALLPAPER_KEY);
        current.onsuccess = () => {
          try {
            const record = current.result == null ? null : normalizeRecord(current.result);
            setResult(record?.source === "local" ? record : null);
          } catch (error) { fail(error); }
        };
      } catch (error) { fail(error); }
    };
  });
}

export async function removeWallpaper({ signal } = {}) {
  await runTransaction("readwrite", (store) => store.delete(WALLPAPER_KEY), signal);
}

async function decodeImage(file) {
  if (typeof globalThis.createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // Image decoding remains available in renderers without bitmap support for this format.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("解码图片超时，请尝试其他图片。")), TIMEOUT_MS);
      image.onload = () => { clearTimeout(timer); resolve(); };
      image.onerror = () => { clearTimeout(timer); reject(new Error("无法解码图片，请选择有效的 PNG、JPEG 或 WebP 文件。")); };
      image.src = url;
    });
    return { image, width: image.naturalWidth, height: image.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function encodeCanvas(canvas, type) {
  if (typeof canvas.convertToBlob === "function") return canvas.convertToBlob({ type, quality: 0.9 });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("无法处理图片，请尝试其他图片。")), type, 0.9);
  });
}

export async function prepareWallpaper(file) {
  if (!(file instanceof Blob) || !IMAGE_TYPES.has(file.type)) {
    throw new Error("请选择 PNG、JPEG 或 WebP 图片。");
  }
  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    throw new Error("图片不能为空，且不能超过 20 MiB。");
  }
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte);
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (!(file.type === "image/png" && png || file.type === "image/jpeg" && jpeg || file.type === "image/webp" && webp)) {
    throw new Error("图片内容与格式不符，请选择有效的 PNG、JPEG 或 WebP 文件。");
  }
  const decoded = await decodeImage(file);
  try {
    if (!decoded.width || !decoded.height || decoded.width * decoded.height > MAX_PIXELS) {
      throw new Error("图片解码尺寸不能超过 6000 万像素。");
    }
    const scale = Math.min(1, MAX_EDGE / Math.max(decoded.width, decoded.height));
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));
    const canvas = typeof globalThis.OffscreenCanvas === "function"
      ? new OffscreenCanvas(width, height)
      : Object.assign(document.createElement("canvas"), { width, height });
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前页面无法处理背景图片。");
    context.drawImage(decoded.image, 0, 0, width, height);
    const blob = await encodeCanvas(canvas, file.type === "image/jpeg" ? "image/jpeg" : "image/webp");
    return normalizeRecord({ blob, name: typeof file.name === "string" ? file.name : "背景图片", width, height });
  } finally {
    decoded.close();
  }
}
