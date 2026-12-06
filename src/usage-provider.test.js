import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { readUsageSnapshot } from "./usage-provider.js";

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "prism-usage-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "CodexBar", "cost-usage"), { recursive: true });
  const file = path.join(root, "CodexBar", "cost-usage", "codex-v1.json");
  const value = { codex_cache_schema_version: 6, days: { "2026-12-06": { "gpt-6.1-sol": [1000, 800, 200, 60] } } };
  await writeFile(file, JSON.stringify(value));
  return { root, file, value };
}

test("fixed cache reader returns real token sums and never mutates cache", async t => {
  const { root, file } = await fixture(t);
  const before = await readFile(file);
  const result = await readUsageSnapshot({ localAppData: root });
  assert.equal(result.status, "ready");
  assert.equal(result.days[0].models[0].totalTokens, 1200);
  assert.equal(result.days[0].models[0].costUsd, null);
  assert.deepEqual(await readFile(file), before);
});

test("missing directories, invalid JSON and oversized files return sanitized states", async t => {
  assert.equal((await readUsageSnapshot({ localAppData: "relative" })).status, "unavailable");
  const { root, file } = await fixture(t);
  await writeFile(file, "secret malformed payload");
  let result = await readUsageSnapshot({ localAppData: root });
  assert.equal(result.status, "error"); assert(!JSON.stringify(result).includes("secret"));
  await writeFile(file, Buffer.alloc(16 * 1024 * 1024 + 1));
  result = await readUsageSnapshot({ localAppData: root });
  assert.equal(result.status, "error");
  await rm(file);
  assert.equal((await readUsageSnapshot({ localAppData: root })).status, "unavailable");
});

test("abort is propagated and never converted into an available snapshot", async t => {
  const { root } = await fixture(t);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(readUsageSnapshot({ localAppData: root, signal: controller.signal }), { name: "AbortError" });
});

test("only the fixed pricing file is optional and yields tagged estimates", async t => {
  const { root } = await fixture(t);
  const folder = path.join(root, "CodexBar", "model-pricing"); await mkdir(folder);
  const file = path.join(folder, "models-dev-v1.json");
  await writeFile(file, JSON.stringify({ version: 1, catalog: { providers: { openai: { models: {
    "gpt-6.1-sol": { cost: { input: 2, output: 10, cache_read: 0.1 } },
  } } } } }));
  const result = await readUsageSnapshot({ localAppData: root });
  assert.equal(result.costBasis, "standard-context-estimate");
  await writeFile(file, "invalid pricing");
  assert.equal((await readUsageSnapshot({ localAppData: root })).status, "ready");
  assert.equal((await readUsageSnapshot({ localAppData: root })).costBasis, "unavailable");
});

test("symlinked cache directory cannot redirect reader outside its allowlist", async t => {
  const { root } = await fixture(t);
  const outside = await mkdtemp(path.join(os.tmpdir(), "prism-usage-target-"));
  t.after(() => rm(outside, { recursive: true, force: true }));
  const dir = path.join(root, "CodexBar", "cost-usage");
  await rm(dir, { recursive: true });
  await symlink(outside, dir, process.platform === "win32" ? "junction" : "dir");
  assert.equal((await readUsageSnapshot({ localAppData: root })).status, "error");
});
