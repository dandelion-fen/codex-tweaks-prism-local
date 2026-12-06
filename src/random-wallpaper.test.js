import test from "node:test";
import assert from "node:assert/strict";
import { fetchRandomWallpaper } from "./random-wallpaper.js";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lWQAAAAASUVORK5CYII=", "base64");
const metadata = (link = "https://t.alcy.cc/pic/pc/7.png", overrides = {}) => new Response(JSON.stringify({
  code: 200, count: 1, category: "pc", data: {link}, ...overrides,
}), {headers: {"content-type": "application/json; charset=utf-8"}});
const image = (content = png, type = "image/png", headers = {}) => new Response(content, {
  headers: {"content-type": type, ...headers},
});
function mocked(...results) {
  const requests = [];
  const fetchImpl = async (url, options) => {
    requests.push({url, options});
    const result = results.shift();
    if (result instanceof Error) throw result;
    if (typeof result === "function") return result(url, options);
    if (!result) throw new Error("Unexpected extra request");
    return result;
  };
  return {fetchImpl, requests};
}

test("random wallpaper uses only fixed HTTPS endpoints and returns bounded raster bytes", async () => {
  const mock = mocked(metadata(), image());
  const result = await fetchRandomWallpaper({}, mock);
  assert.equal(result.mimeType, "image/png");
  assert.deepEqual(Buffer.from(result.base64, "base64"), png);
  assert.match(result.name, /^栗次元/);
  assert.deepEqual(Object.keys(result).sort(), ["base64", "mimeType", "name"]);
  assert.deepEqual(mock.requests.map(request => request.url), ["https://t.alcy.cc/json?pc", "https://t.alcy.cc/pic/pc/7.png"]);
  for (const {options} of mock.requests) {
    assert.equal(options.redirect, "manual");
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.equal(options.method, "GET");
    assert.equal(Object.hasOwn(options.headers, "Cookie"), false);
  }
});

test("only six known categories are accepted and no caller URL is used", async () => {
  for (const category of ["pc", "fj", "moe", "ys", "miku", "mp"]) {
    const mock = mocked(metadata(`https://t.alcy.cc/pic/${category}/1.png`, {category}), image());
    assert.equal((await fetchRandomWallpaper({category, url: "http://localhost/secret"}, mock)).mimeType, "image/png");
    assert.equal(mock.requests[0].url, `https://t.alcy.cc/json?${category}`);
  }
  for (const category of ["../pc", "__proto__", "", "PC", null, {}, 3]) {
    const mock = mocked();
    await assert.rejects(fetchRandomWallpaper({category}, mock), /不支持/);
    assert.equal(mock.requests.length, 0);
  }
});

test("metadata rejects untrusted image hosts, credentials, ports and paths before download", async () => {
  for (const link of ["http://t.alcy.cc/pic/pc/7.png", "https://t.alcy.cc.evil.test/pic/pc/7.png",
    "https://evil.test/pic/pc/7.png", "https://127.0.0.1/pic/pc/7.png", "file:///secret",
    "https://user:password@t.alcy.cc/pic/pc/7.png", "https://t.alcy.cc:8443/pic/pc/7.png",
    "https://t.alcy.cc/pic/fj/7.png", "https://t.alcy.cc/private/7.png",
    "https://t.alcy.cc/pic/pc/%37.png", "https://t.alcy.cc/pic/pc/7.svg",
    "https://t.alcy.cc/pic/pc/7.png?target=secret", "https://t.alcy.cc/pic/pc/7.png#secret"]) {
    const mock = mocked(metadata(link));
    await assert.rejects(fetchRandomWallpaper({}, mock), /未授权|无效/);
    assert.equal(mock.requests.length, 1);
  }
});

test("bad JSON metadata, wrong category and API errors fail with sanitized messages", async () => {
  for (const response of [new Response("bad PRIVATE", {headers: {"content-type": "application/json"}}),
    new Response("PRIVATE", {status: 503}), metadata(undefined, {code: 500}),
    metadata(undefined, {count: 8}), metadata(undefined, {category: "fj"}),
    metadata(undefined, {data: []})]) {
    const mock = mocked(response);
    await assert.rejects(fetchRandomWallpaper({}, mock), error => !error.message.includes("PRIVATE"));
    assert.equal(mock.requests.length, 1);
  }
});

test("manual image redirects remain inside the same confirmed image endpoint", async () => {
  const mock = mocked(metadata(), new Response(null, {status: 302, headers: {location: "8.png"}}), image());
  await fetchRandomWallpaper({}, mock);
  assert.equal(mock.requests[2].url, "https://t.alcy.cc/pic/pc/8.png");
  const escape = mocked(metadata(), new Response(null, {status: 302, headers: {location: "https://evil.test/private"}}));
  await assert.rejects(fetchRandomWallpaper({}, escape), /未授权/);
  assert.equal(escape.requests.length, 2);
  const loop = mocked(metadata(), ...Array.from({length: 4}, () => new Response(null, {status: 302, headers: {location: "8.png"}})));
  await assert.rejects(fetchRandomWallpaper({}, loop), /重定向/);
  assert.equal(loop.requests.length, 5);
});

test("metadata and image streams enforce byte limits even without Content-Length", async () => {
  const hugeMetadata = mocked(new Response(" ".repeat(16 * 1024 + 1), {headers: {"content-type": "application/json"}}));
  await assert.rejects(fetchRandomWallpaper({}, hugeMetadata), /大小/);
  const hugeHeader = mocked(metadata(), image(png, "image/png", {"content-length": String(20 * 1024 * 1024 + 1)}));
  await assert.rejects(fetchRandomWallpaper({}, hugeHeader), /大小/);
  let cancelled = false;
  const hugeBody = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(20 * 1024 * 1024 + 1)); },
    cancel() { cancelled = true; },
  });
  await assert.rejects(fetchRandomWallpaper({}, mocked(metadata(), image(hugeBody))), /大小/);
  assert.equal(cancelled, true);
});

test("unsupported MIME types and fake images never cross the provider boundary", async () => {
  for (const type of ["image/svg+xml", "text/html", "image/gif", "video/mp4", "application/octet-stream"]) {
    await assert.rejects(fetchRandomWallpaper({}, mocked(metadata(), image(png, type))), /静态图片/);
  }
  for (const type of ["image/png", "image/jpeg", "image/webp"]) {
    await assert.rejects(fetchRandomWallpaper({}, mocked(metadata(), image(Buffer.from("PRIVATE not an image"), type))), /格式或尺寸/);
  }
});

function sizedPng(width, height) {
  const bytes = Buffer.from(png);
  bytes.writeUInt32BE(width, 16); bytes.writeUInt32BE(height, 20);
  return bytes;
}

test("oversized decoded dimensions are rejected before browser image allocation", async () => {
  for (const dimensions of [[0, 1], [1, 0], [10000, 10000], [0xffffffff, 0xffffffff]]) {
    await assert.rejects(fetchRandomWallpaper({}, mocked(metadata(), image(sizedPng(...dimensions)))), /格式或尺寸/);
  }
});

test("JPEG and WebP dimensions are recognized without trusting file extension", async () => {
  const jpeg = Buffer.from([0xff,0xd8,0xff,0xc0,0,17,8,0,20,0,30,3,1,0x11,0,2,0x11,0,3,0x11,0]);
  assert.equal((await fetchRandomWallpaper({}, mocked(metadata(), image(jpeg, "image/jpeg")))).mimeType, "image/jpeg");
  const webp = Buffer.alloc(48);
  webp.write("RIFF"); webp.writeUInt32LE(40, 4); webp.write("WEBP", 8);
  webp.write("VP8X", 12); webp.writeUInt32LE(10, 16); webp.writeUIntLE(29, 24, 3); webp.writeUIntLE(19, 27, 3);
  webp.write("VP8 ", 30); webp.writeUInt32LE(10, 34); webp[41] = 0x9d; webp[42] = 0x01; webp[43] = 0x2a;
  webp.writeUInt16LE(30, 44); webp.writeUInt16LE(20, 46);
  assert.equal((await fetchRandomWallpaper({}, mocked(metadata(), image(webp, "image/webp")))).mimeType, "image/webp");
  const animated = Buffer.from(webp); animated[20] = 2;
  await assert.rejects(fetchRandomWallpaper({}, mocked(metadata(), image(animated, "image/webp"))), /格式或尺寸/);
  const mismatch = Buffer.from(webp); mismatch.writeUInt16LE(16383, 44); mismatch.writeUInt16LE(16383, 46);
  await assert.rejects(fetchRandomWallpaper({}, mocked(metadata(), image(mismatch, "image/webp"))), /格式或尺寸/);
});

test("pre-abort prevents requests and in-flight abort cancels pending fetch", async () => {
  const stopped = new AbortController(); stopped.abort();
  const mock = mocked();
  await assert.rejects(fetchRandomWallpaper({signal: stopped.signal}, mock), {name: "AbortError"});
  assert.equal(mock.requests.length, 0);
  const controller = new AbortController();
  let requestSignal;
  const pending = fetchRandomWallpaper({signal: controller.signal}, {fetchImpl: async (_, options) => {
    requestSignal = options.signal; return new Promise(() => {});
  }});
  controller.abort();
  await assert.rejects(pending, {name: "AbortError"});
  assert.equal(requestSignal.aborted, true);
});

test("timeout covers a stalled request and errors never include remote secrets", async () => {
  await assert.rejects(fetchRandomWallpaper({}, {fetchImpl: () => new Promise(() => {}), timeoutMs: 5}), /超时/);
  await assert.rejects(fetchRandomWallpaper({}, mocked(new Error("PRIVATE cookie secret"))), error => {
    assert(!error.message.includes("PRIVATE")); assert.match(error.message, /网络/); return true;
  });
});

test("concurrent requests keep cancellation and image results independent", async () => {
  const controller = new AbortController();
  const first = fetchRandomWallpaper({signal: controller.signal}, {fetchImpl: () => new Promise(() => {})});
  const second = fetchRandomWallpaper({}, mocked(metadata(), image()));
  controller.abort();
  await assert.rejects(first, {name: "AbortError"});
  assert.deepEqual(Buffer.from((await second).base64, "base64"), png);
});
