import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { activate } from "./node.js";

test("API v3 manifest declares the Node entry and its concrete permission together", async () => {
  const manifest = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(manifest.codexTweaks.apiVersion, 3);
  assert.equal(manifest.codexTweaks.entrypoints.renderer, "src/index.js");
  assert.equal(manifest.codexTweaks.entrypoints.node, "src/node.js");
  assert.match(manifest.codexTweaks.permissions.node.reason, /fixed local aggregate/);
  assert.match(manifest.codexTweaks.permissions.node.reason, /executes as the current user/);
  assert(manifest.codexTweaks.permissions.node.reason.length <= 1000);
});

test("Node RPC exposes only sanitized fixed-cache reads, ignoring caller path arguments", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "prism-rpc-"));
  const previous = process.env.LOCALAPPDATA;
  try {
    const folder = path.join(root, "CodexBar", "cost-usage");
    await mkdir(folder, {recursive: true});
    await writeFile(path.join(folder, "codex-v1.json"), JSON.stringify({
      codex_cache_schema_version: 6,
      days: {"2026-12-06": {"test-rpc": [100, 40, 20, 10]}},
      files: {private: "not-for-renderer"}, codex_source_rows: [{private: "not-for-renderer"}],
    }));
    process.env.LOCALAPPDATA = root;
    const handlers = new Map();
    const controller = new AbortController();
    activate({rpc: {handle(name, handler) { handlers.set(name, handler); }}, signal: controller.signal});
    assert.deepEqual([...handlers.keys()], ["usage.snapshot", "wallpaper.random", "wallpaper.cancel"]);
    const result = await handlers.get("usage.snapshot")({path: "arbitrary.json", localAppData: "invalid"});
    assert.equal(result.status, "ready");
    assert.equal(result.days[0].models[0].totalTokens, 120);
    assert.equal(result.days[0].models[0].requests, null);
    assert(!JSON.stringify(result).includes("not-for-renderer"));
    assert(!JSON.stringify(result).includes(root));
    assert.deepEqual(handlers.get("wallpaper.cancel")({requestId: "invalid"}), {cancelled: false});
    await assert.rejects(handlers.get("wallpaper.random")({category: "pc", requestId: "invalid"}), /无效/);
    controller.abort();
    await assert.rejects(handlers.get("usage.snapshot")());
    await assert.rejects(handlers.get("wallpaper.random")({category: "pc", requestId: "11111111-1111-1111-1111-111111111111"}));
  } finally {
    if (previous === undefined) delete process.env.LOCALAPPDATA;
    else process.env.LOCALAPPDATA = previous;
    await rm(root, {recursive: true, force: true});
  }
});
