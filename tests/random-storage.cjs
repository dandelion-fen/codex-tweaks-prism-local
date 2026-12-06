const assert = require("node:assert/strict");
const path = require("node:path");
const { build } = require("esbuild");
const { chromium } = require("playwright");

async function main() {
  const root = path.resolve(__dirname, "..");
  const bundle = await build({
    stdin: { contents: 'import * as storage from "./src/storage.js"; window.storage = storage;', resolveDir: root },
    bundle: true, format: "iife", write: false,
  });
  const browser = await chromium.launch({ headless: true,
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("http://127.0.0.1:43991/**", route => route.fulfill({contentType: "text/html", body: "<!doctype html><title>Storage test</title>"}));
    await page.goto("http://127.0.0.1:43991/");
    await page.addScriptTag({content: bundle.outputFiles[0].text});
    const result = await page.evaluate(async () => {
      const make = name => {
        const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1;
        canvas.getContext("2d").fillRect(0, 0, 1, 1);
        const bytes = Uint8Array.from(atob(canvas.toDataURL("image/png").split(",")[1]), value => value.charCodeAt(0));
        return {blob: new Blob([bytes], {type:"image/png"}), name, width:1, height:1};
      };
      const names = async () => ({current: (await storage.readWallpaper())?.name ?? null,
        backup: (await storage.readLocalWallpaper())?.name ?? null,
        source: (await storage.readWallpaper())?.source ?? null});
      const seed = record => new Promise((resolve, reject) => {
        const request = indexedDB.open("codex-tweaks-prism-local", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("images");
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction("images", "readwrite");
          transaction.objectStore("images").put(record, "wallpaper");
          transaction.oncomplete = () => { database.close(); resolve(); };
          transaction.onabort = () => { database.close(); reject(transaction.error); };
        };
        request.onerror = () => reject(request.error);
      });
      await seed({...make("legacy.png"), sourceURL: "https://untrusted.invalid/private"});
      const legacy = await names();
      const stripped = Object.keys(await storage.readWallpaper()).sort();
      await storage.saveRandomWallpaper(make("random-a.png"));
      const randomA = await names();
      await storage.saveRandomWallpaper(make("random-b.png"));
      const randomB = await names();
      await storage.saveWallpaper({...make("new-local.png"), source: "alcy"});
      const local = await names();
      await storage.saveRandomWallpaper(make("random-c.png"));
      const controller = new AbortController(); controller.abort();
      let cancelled;
      try { await storage.saveRandomWallpaper(make("cancelled.png"), {signal: controller.signal}); }
      catch (error) { cancelled = error.name; }
      const afterCancel = await names();
      await storage.removeWallpaper();
      const removed = await names();
      await storage.saveRandomWallpaper(make("random-d.png"));
      const afterRemoved = await names();
      await storage.saveWallpaper(await storage.readLocalWallpaper());
      const restored = await names();
      // Abort after both puts are enqueued, not just before opening the database.
      const originalPut = IDBObjectStore.prototype.put;
      const midWrite = new AbortController();
      IDBObjectStore.prototype.put = function(value, key) {
        const request = originalPut.call(this, value, key);
        if (key === "wallpaper" && value.name === "mid-write.png") midWrite.abort();
        return request;
      };
      let midCancelled;
      try { await storage.saveRandomWallpaper(make("mid-write.png"), {signal: midWrite.signal}); }
      catch (error) { midCancelled = error.name; }
      finally { IDBObjectStore.prototype.put = originalPut; }
      const afterMidWrite = await names();
      return {legacy, stripped, randomA, randomB, local, cancelled, afterCancel, removed, afterRemoved,
        restored, midCancelled, afterMidWrite};
    });
    assert.deepEqual(result.legacy, {current: "legacy.png", backup: "legacy.png", source: "local"});
    assert.deepEqual(result.stripped, ["blob", "height", "name", "source", "width"]);
    assert.deepEqual(result.randomA, {current: "random-a.png", backup: "legacy.png", source: "alcy"});
    assert.deepEqual(result.randomB, {current: "random-b.png", backup: "legacy.png", source: "alcy"});
    assert.deepEqual(result.local, {current: "new-local.png", backup: "new-local.png", source: "local"});
    assert.equal(result.cancelled, "AbortError");
    assert.deepEqual(result.afterCancel, {current: "random-c.png", backup: "new-local.png", source: "alcy"});
    assert.deepEqual(result.removed, {current: null, backup: "new-local.png", source: null});
    assert.deepEqual(result.afterRemoved, {current: "random-d.png", backup: "new-local.png", source: "alcy"});
    assert.deepEqual(result.restored, {current: "new-local.png", backup: "new-local.png", source: "local"});
    assert.equal(result.midCancelled, "AbortError");
    assert.deepEqual(result.afterMidWrite, result.restored);
    await page.reload();
    await page.addScriptTag({content: bundle.outputFiles[0].text});
    assert.deepEqual(await page.evaluate(async () => ({current: (await storage.readWallpaper()).name,
      local: (await storage.readLocalWallpaper()).name})), {current: "new-local.png", local: "new-local.png"});
    assert.deepEqual(errors, []);
    console.log("PASS legacy local fallback, source filtering, random backup preservation and newest local restore");
    console.log("PASS remove preserves backup, cancelled transactions preserve current and backup, reload persistence");
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
