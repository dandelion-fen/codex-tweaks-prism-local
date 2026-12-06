const MAX_DAYS = 3660;
const MAX_ROWS = 100000;
const ESTIMATE = "standard-context-estimate";
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const rate = value => typeof value === "number" && Number.isFinite(value) && value >= 0;

function iso(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function fetchedTime(value) {
  if (typeof value === "string" && !Number.isNaN(Date.parse(value))) return new Date(value).toISOString();
  return new Date().toISOString();
}

export function emptyUsageSnapshot(status, reason, { fetchedAt } = {}) {
  return {
    schemaVersion: 1, source: "CodexBar local cache", fetchedAt: fetchedTime(fetchedAt),
    scannedAt: null, pricingFetchedAt: null, timezone: null, incomplete: false,
    status, reason, costBasis: "unavailable", days: [],
    capabilities: { requests: false, ttft: false, speed: false, quota: false },
  };
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validTimezone(value) {
  if (typeof value !== "string" || value.length > 100) return null;
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return value; }
  catch { return null; }
}

function estimateCost(model, input, cached, output, pricing) {
  if (!record(pricing) || pricing.version !== 1) return null;
  const models = pricing.catalog?.providers?.openai?.models;
  if (!record(models) || !Object.hasOwn(models, model)) return null;
  const cost = models[model]?.cost;
  if (!record(cost) || !rate(cost.input) || !rate(cost.output) || (cached > 0 && !rate(cost.cache_read))) return null;
  const value = ((input - cached) * cost.input + cached * (cost.cache_read ?? 0) + output * cost.output) / 1e6;
  return Number.isFinite(value) ? value : null;
}

// Cache v6 stores [inclusive input, cached input, output, optional reasoning].
// Reasoning is a subset of output, never a request count. Only aggregate days
// cross this boundary; source rows, file paths and account data are discarded.
export function parseCodexBarCache(cache, { pricing = null, fetchedAt } = {}) {
  const result = emptyUsageSnapshot("ready", undefined, { fetchedAt });
  if (!record(cache) || cache.codex_cache_schema_version !== 6 || !record(cache.days)) {
    return emptyUsageSnapshot("error", "不支持的 CodexBar 用量缓存格式。", { fetchedAt });
  }
  const entries = Object.entries(cache.days);
  if (entries.length > MAX_DAYS) return emptyUsageSnapshot("error", "用量缓存日期数量超过安全上限。", { fetchedAt });
  let rowCount = 0;
  let priced = false;
  for (const [date, models] of entries.sort(([a], [b]) => a.localeCompare(b))) {
    if (!validDate(date) || !record(models)) return emptyUsageSnapshot("error", "用量缓存包含无效日期或模型汇总。", { fetchedAt });
    const rows = [];
    for (const [model, packed] of Object.entries(models)) {
      if (++rowCount > MAX_ROWS || !/^[A-Za-z0-9][A-Za-z0-9._:/+@-]{0,159}$/.test(model) ||
          !Array.isArray(packed) || packed.length < 3 || packed.length > 4 ||
          !packed.every(count) || packed[1] > packed[0] ||
          (packed.length === 4 && packed[3] > packed[2]) || !count(packed[0] + packed[2])) {
        return emptyUsageSnapshot("error", "用量缓存包含无效或超出安全上限的 Token 汇总。", { fetchedAt });
      }
      const [inputTokens, cachedInputTokens, outputTokens] = packed;
      const costUsd = estimateCost(model, inputTokens, cachedInputTokens, outputTokens, pricing);
      if (costUsd !== null) priced = true;
      rows.push({ model, inputTokens, cachedInputTokens, outputTokens,
        totalTokens: inputTokens + outputTokens, reasoningTokens: packed[3] ?? null,
        costUsd, costBasis: costUsd === null ? "unavailable" : ESTIMATE, requests: null });
    }
    result.days.push({ date, models: rows.sort((a, b) => a.model.localeCompare(b.model)) });
  }
  result.scannedAt = iso(cache.last_scan_unix_ms);
  result.pricingFetchedAt = record(pricing) && pricing.version === 1 ? iso(pricing.fetched_at_unix_ms) : null;
  result.timezone = validTimezone(cache.bucket_time_zone);
  result.incomplete = cache.codex_scan_incomplete === true;
  result.costBasis = priced ? ESTIMATE : "unavailable";
  return result;
}
