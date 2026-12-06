export const HISTORY_LIMITS = Object.freeze({ items: 30, bytes: 64 * 1024 * 1024 });
const CATEGORIES = new Set(["pc", "fj", "moe", "ys", "miku", "mp"]);
export const validHistoryId = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);

export function normalizeHistoryIndex(value) {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > HISTORY_LIMITS.items) throw new Error("随机壁纸记录格式无效。");
  const seen = new Set();
  let bytes = 0;
  const result = value.map(item => {
    if (!item || !validHistoryId(item.id) || seen.has(item.id) ||
        !Number.isSafeInteger(item.bytes) || item.bytes < 1 || item.bytes > 20 * 1024 * 1024 ||
        !Number.isInteger(item.width) || !Number.isInteger(item.height) || item.width < 1 || item.height < 1 ||
        item.width * item.height > 60_000_000 || !Number.isFinite(Date.parse(item.savedAt)) ||
        !(item.thumbnail instanceof Blob) || item.thumbnail.type !== "image/webp" ||
        item.thumbnail.size < 1 || item.thumbnail.size > 512 * 1024) throw new Error("随机壁纸记录格式无效。");
    seen.add(item.id); bytes += item.bytes + item.thumbnail.size;
    return { id: item.id, name: typeof item.name === "string" ? item.name.slice(0, 200) : "栗次元随机壁纸",
      width: item.width, height: item.height, bytes: item.bytes, thumbnail: item.thumbnail,
      savedAt: new Date(item.savedAt).toISOString(), category: CATEGORIES.has(item.category) ? item.category : null };
  });
  if (bytes > HISTORY_LIMITS.bytes) throw new Error("随机壁纸记录超过存储上限。");
  return result;
}

export function mergeHistoryIndex(previous, incoming) {
  const entries = [incoming, ...previous.filter(item => item.id !== incoming.id)];
  const kept = [];
  let bytes = 0;
  for (const entry of entries) {
    const next = bytes + entry.bytes + entry.thumbnail.size;
    if (kept.length >= HISTORY_LIMITS.items || next > HISTORY_LIMITS.bytes) break;
    kept.push(entry); bytes = next;
  }
  return { entries: kept, removed: previous.filter(item => !kept.some(entry => entry.id === item.id)).map(item => item.id) };
}
