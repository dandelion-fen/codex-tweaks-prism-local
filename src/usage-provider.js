import { constants } from "node:fs";
import { lstat, open, realpath } from "node:fs/promises";
import path from "node:path";
import { emptyUsageSnapshot, parseCodexBarCache } from "./usage-data.js";

const CACHE_LIMIT = 16 * 1024 * 1024;
const PRICING_LIMIT = 8 * 1024 * 1024;

function checkAbort(signal) { signal?.throwIfAborted(); }

async function readFixedJson(root, parts, limit, signal) {
  checkAbort(signal);
  let current = root;
  for (const part of [null, ...parts]) {
    if (part !== null) current = path.join(current, part);
    const entry = await lstat(current);
    if (entry.isSymbolicLink()) throw new Error("unsafe-path");
  }
  const target = path.join(root, ...parts);
  const resolved = await realpath(target);
  if (path.relative(root, resolved) !== path.join(...parts)) throw new Error("unsafe-path");
  checkAbort(signal);
  const file = await open(target, constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > limit) throw new Error("oversize");
    const buffer = Buffer.alloc(Math.min(stat.size + 1, limit + 1));
    let length = 0;
    while (length < buffer.length) {
      checkAbort(signal);
      const { bytesRead } = await file.read(buffer, length, buffer.length - length, null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    checkAbort(signal);
    if (length > stat.size || length > limit || (await file.stat()).size !== stat.size) throw new Error("changed-file");
    return JSON.parse(buffer.subarray(0, length).toString("utf8").replace(/^\uFEFF/, ""));
  } finally { await file.close(); }
}

export async function readUsageSnapshot({ localAppData = process.env.LOCALAPPDATA, signal } = {}) {
  checkAbort(signal);
  if (typeof localAppData !== "string" || !path.isAbsolute(localAppData)) {
    return emptyUsageSnapshot("unavailable", "未找到 CodexBar 本地用量缓存目录。");
  }
  const root = path.resolve(localAppData);
  let cache;
  try {
    cache = await readFixedJson(root, ["CodexBar", "cost-usage", "codex-v1.json"], CACHE_LIMIT, signal);
  } catch (error) {
    checkAbort(signal);
    return error.code === "ENOENT"
      ? emptyUsageSnapshot("unavailable", "尚未找到 CodexBar 的用量缓存，请先在 CodexBar 刷新用量。")
      : emptyUsageSnapshot("error", "无法安全读取 CodexBar 用量缓存，请稍后重试。");
  }
  let pricing = null;
  try {
    pricing = await readFixedJson(root, ["CodexBar", "model-pricing", "models-dev-v1.json"], PRICING_LIMIT, signal);
  } catch {
    checkAbort(signal);
    // Missing or invalid local pricing never prevents real token totals.
  }
  checkAbort(signal);
  return parseCodexBarCache(cache, { pricing });
}
