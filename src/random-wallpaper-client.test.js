import assert from "node:assert/strict";
import test from "node:test";
import { requestRandomWallpaper } from "./random-wallpaper-client.js";

const PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=";
const result = (overrides = {}) => ({
  mimeType: "image/png",
  base64: PNG_BASE64,
  name: "test.png",
  ...overrides,
});

test("reports a disconnected Prism backend", async () => {
  await assert.rejects(requestRandomWallpaper({category: "pc"}), /Prism 后台未连接/);
});

test("converts a valid RPC PNG response into a File", async () => {
  const calls = [];
  const node = {invoke: async (...args) => { calls.push(args); return result(); }};
  const file = await requestRandomWallpaper({node, category: "pc"});

  assert.ok(file instanceof File);
  assert.equal(file.name, "test.png");
  assert.equal(file.type, "image/png");
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), Buffer.from(PNG_BASE64, "base64"));
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "wallpaper.random");
  assert.equal(calls[0][1].category, "pc");
  assert.match(calls[0][1].requestId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
});

test("rejects missing records and unsupported MIME types", async () => {
  for (const record of [null, undefined, result({mimeType: "text/html"}), result({mimeType: "image/svg+xml"})]) {
    await assert.rejects(requestRandomWallpaper({source: async () => record, category: "pc"}), Error);
  }
});

test("rejects invalid base64 without accepting partial decoding", async () => {
  for (const base64 of [undefined, null, 123, "", "a", "!!!!", "YW=J", "YQ==\n", "a==="]) {
    await assert.rejects(requestRandomWallpaper({source: async () => result({base64}), category: "pc"}), Error);
  }
});

test("rejects images whose decoded data exceeds 20 MiB", async () => {
  const base64 = Buffer.alloc(20 * 1024 * 1024 + 1).toString("base64");
  await assert.rejects(requestRandomWallpaper({source: async () => result({base64}), category: "pc"}), /20 MiB/);
});

test("rejects an already aborted signal before invoking a backend", async () => {
  const controller = new AbortController();
  controller.abort();
  let invoked = false;
  const node = {invoke: async () => { invoked = true; return result(); }};

  await assert.rejects(requestRandomWallpaper({node, category: "pc", signal: controller.signal}), {name: "AbortError"});
  assert.equal(invoked, false);
});

test("aborting an RPC requests cancellation using the same request ID", async () => {
  const controller = new AbortController();
  const calls = [];
  let resolveRandom;
  const node = {invoke: (method, payload) => {
    calls.push([method, payload]);
    return method === "wallpaper.random"
      ? new Promise(resolve => { resolveRandom = resolve; })
      : Promise.resolve({cancelled: true});
  }};
  const pending = requestRandomWallpaper({node, category: "mobile", signal: controller.signal});
  controller.abort();

  await assert.rejects(pending, {name: "AbortError"});
  assert.equal(calls.length, 2);
  assert.equal(calls[0][0], "wallpaper.random");
  assert.deepEqual(calls[1], ["wallpaper.cancel", {requestId: calls[0][1].requestId}]);
  resolveRandom(result());
  await Promise.resolve();
  assert.equal(calls.length, 2);
});

test("cancellation RPC errors do not replace the abort error", async () => {
  const controller = new AbortController();
  const node = {invoke: method => method === "wallpaper.cancel"
    ? Promise.reject(new Error("cancel unavailable"))
    : new Promise(() => {})};
  const pending = requestRandomWallpaper({node, category: "pc", signal: controller.signal});
  controller.abort();
  await assert.rejects(pending, {name: "AbortError"});
});

test("synchronous cancellation RPC errors cannot prevent local abort", async () => {
  const controller = new AbortController();
  const node = {invoke: method => {
    if (method === "wallpaper.cancel") throw new Error("disconnected");
    return new Promise(() => {});
  }};
  const pending = requestRandomWallpaper({node, category: "pc", signal: controller.signal});
  controller.abort();
  await assert.rejects(pending, {name: "AbortError"});
});

test("propagates asynchronous RPC failures", async () => {
  const failure = new Error("download failed");
  const node = {invoke: async () => { throw failure; }};
  await assert.rejects(requestRandomWallpaper({node, category: "pc"}), error => error === failure);
});

test("propagates synchronous RPC failures", async () => {
  const failure = new Error("backend unavailable");
  const node = {invoke: () => { throw failure; }};
  await assert.rejects(requestRandomWallpaper({node, category: "pc"}), error => error === failure);
});

test("uses the preview source instead of RPC and passes its category and signal", async () => {
  const controller = new AbortController();
  const calls = [];
  const node = {invoke: async () => { assert.fail("preview must not invoke Node"); }};
  const source = async options => { calls.push(options); return result(); };
  const file = await requestRandomWallpaper({node, source, category: "acg", signal: controller.signal});

  assert.equal(file.name, "test.png");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].category, "acg");
  assert.ok(calls[0].signal instanceof AbortSignal);
  assert.equal(calls[0].signal.aborted, false);
});

test("aborting the preview source rejects even when the source does not settle", async () => {
  const controller = new AbortController();
  let receivedSignal;
  const node = {invoke: async () => { assert.fail("preview cancellation must not invoke Node"); }};
  const source = ({signal}) => { receivedSignal = signal; return new Promise(() => {}); };
  const pending = requestRandomWallpaper({node, source, category: "pc", signal: controller.signal});
  controller.abort();

  await assert.rejects(pending, {name: "AbortError"});
  assert.ok(receivedSignal instanceof AbortSignal);
  assert.equal(receivedSignal.aborted, true);
});

test("removes the abort listener after a successful RPC", async () => {
  const controller = new AbortController();
  const calls = [];
  const node = {invoke: async method => { calls.push(method); return result(); }};
  await requestRandomWallpaper({node, category: "pc", signal: controller.signal});
  controller.abort();
  await Promise.resolve();
  assert.deepEqual(calls, ["wallpaper.random"]);
});

test("sanitizes filenames and limits their length", async () => {
  const name = "bad\u0000\u001f\u007f" + "a".repeat(140);
  const file = await requestRandomWallpaper({source: async () => result({name}), category: "pc"});
  assert.equal(file.name, "bad" + "a".repeat(117));
});

test("falls back to a nonempty name for absent or all-control filenames", async () => {
  for (const name of [undefined, null, "", "\u0000\u001f\u007f"]) {
    const file = await requestRandomWallpaper({source: async () => result({name}), category: "pc"});
    assert.equal(typeof file.name, "string");
    assert.ok(file.name.length > 0);
    assert.doesNotMatch(file.name, /[\u0000-\u001f\u007f]/);
  }
});
