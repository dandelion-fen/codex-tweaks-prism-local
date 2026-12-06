import test from "node:test";
import assert from "node:assert/strict";
import { emptyUsageSnapshot, parseCodexBarCache } from "./usage-data.js";

const cache = () => ({ codex_cache_schema_version: 6, last_scan_unix_ms: 1700000000000,
  bucket_time_zone: "Asia/Shanghai", codex_scan_incomplete: true,
  days: { "2026-12-06": { "gpt-6.1-sol": [1000, 800, 200, 60] } },
  files: { "C:/private/user/chat.jsonl": { secret: "do not expose" } },
  codex_source_rows: { private: "do not expose" } });
const pricing = () => ({ version: 1, fetched_at_unix_ms: 1700000000000,
  catalog: { providers: { openai: { models: { "gpt-6.1-sol": { cost: { input: 2, output: 10, cache_read: 0.1,
    context_over_200k: { input: 4, output: 15, cache_read: 0.2 } } } } } } } });

test("aggregate reader keeps inclusive input and reasoning semantics without exposing private data", () => {
  const snapshot = parseCodexBarCache(cache());
  assert.equal(snapshot.status, "ready");
  assert.equal(snapshot.days[0].models[0].totalTokens, 1200);
  assert.equal(snapshot.days[0].models[0].reasoningTokens, 60);
  assert.equal(snapshot.days[0].models[0].requests, null);
  assert.equal(snapshot.days[0].models[0].costUsd, null);
  assert.equal(snapshot.incomplete, true);
  assert.equal(snapshot.timezone, "Asia/Shanghai");
  assert.equal(snapshot.scannedAt, "2023-11-14T22:13:20.000Z");
  assert(!JSON.stringify(snapshot).includes("private"));
  assert.deepEqual(snapshot.capabilities, { requests: false, ttft: false, speed: false, quota: false });
});

test("only exact OpenAI local prices yield clearly marked standard-context estimates", () => {
  const snapshot = parseCodexBarCache(cache(), { pricing: pricing() });
  assert(Math.abs(snapshot.days[0].models[0].costUsd - 0.00248) < 1e-12);
  assert.equal(snapshot.costBasis, "standard-context-estimate");
  assert.equal(snapshot.days[0].models[0].costBasis, "standard-context-estimate");
  const missing = pricing(); delete missing.catalog.providers.openai.models["gpt-6.1-sol"].cost.cache_read;
  assert.equal(parseCodexBarCache(cache(), { pricing: missing }).days[0].models[0].costUsd, null);
  const other = pricing(); other.catalog.providers.other = other.catalog.providers.openai; delete other.catalog.providers.openai;
  assert.equal(parseCodexBarCache(cache(), { pricing: other }).costBasis, "unavailable");
});

test("unsupported schemas, malformed counts, dates and model ids are rejected without leaking input", () => {
  for (const value of [null, [], {}, { ...cache(), codex_cache_schema_version: 7 },
    { ...cache(), days: { "2026-02-30": {} } }, { ...cache(), days: { "2026-12-06": { "../../private": [1, 2, 3] } } }]) {
    assert.equal(parseCodexBarCache(value).status, "error");
  }
  for (const packed of [[1, 2, 3], [-1, 0, 2], [1.5, 0, 2], [1, 0, 2, 3],
    [Number.MAX_SAFE_INTEGER, 0, 1], [1, 0, Infinity], [1, 0], [1, 0, 1, 0, 7]]) {
    const value = cache(); value.days["2026-12-06"]["gpt-6.1-sol"] = packed;
    assert.equal(parseCodexBarCache(value).status, "error");
  }
});

test("absent metadata and empty caches remain honest and dates are sorted", () => {
  const value = cache(); delete value.last_scan_unix_ms; value.bucket_time_zone = "not a timezone";
  value.days["2026-12-05"] = { "gpt-6.1-sol": [2, 0, 1] };
  const snapshot = parseCodexBarCache(value, { fetchedAt: "2026-12-06T00:00:00Z" });
  assert.deepEqual(snapshot.days.map(day => day.date), ["2026-12-05", "2026-12-06"]);
  assert.equal(snapshot.days[0].models[0].reasoningTokens, null);
  assert.equal(snapshot.timezone, null); assert.equal(snapshot.scannedAt, null);
  assert.equal(snapshot.fetchedAt, "2026-12-06T00:00:00.000Z");
  assert.deepEqual(parseCodexBarCache({ ...cache(), days: {} }).days, []);
  assert.equal(emptyUsageSnapshot("unavailable", "no cache").status, "unavailable");
});
