const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {spawn} = require("node:child_process");
const {chromium} = require("playwright");

const root = path.resolve(__dirname, "..");
const artifacts = path.join(__dirname, "artifacts", "random-0.6");
const configKey = "codex-tweaks:prism-local:v1";

async function readRecord(page, backup = false) {
  return page.evaluate(async local => {
    const record = await window.__prism.storage[local ? "readLocalWallpaper" : "readWallpaper"]();
    if (!record) return null;
    return {
      name: record.name, source: record.source, width: record.width, height: record.height,
      type: record.blob.type, bytes: Array.from(new Uint8Array(await record.blob.arrayBuffer())),
    };
  }, backup);
}

async function waitStatus(page, text) {
  await page.waitForFunction(value => [...document.querySelectorAll(".pl-status, .pl-dock-notice")]
    .some(node => !node.hidden && node.textContent.includes(value)), text);
}

async function main() {
  await fs.mkdir(artifacts, {recursive: true});
  const server = spawn(process.execPath, [path.join(root, "scripts/preview-server.cjs")], {
    cwd: root, env: {...process.env, PORT: "0"}, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  const stopped = new Promise(resolve => server.once("close", resolve));
  let browser, startupTimer;
  try {
    const origin = await new Promise((resolve, reject) => {
      let output = "";
      startupTimer = setTimeout(() => reject(new Error("Preview did not start")), 10000);
      server.on("error", reject);
      server.once("exit", code => reject(new Error(`Preview exited (${code}): ${output}`)));
      server.stdout.on("data", data => {
        output += data;
        const match = output.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) resolve(match[0]);
      });
      server.stderr.on("data", data => { output += data; });
    });
    clearTimeout(startupTimer);
    browser = await chromium.launch({headless: true,
      executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe"});
    const errors = [];
    const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", error => errors.push(error.message));
    const requests = [];
    let mode = "ready", payload, releasePending, startedPending, completedPending;
    await page.route("**/api/wallpaper", async route => {
      requests.push({method: route.request().method(), data: route.request().postDataJSON()});
      const requestMode = mode;
      if (requestMode === "pending") {
        await new Promise(resolve => { releasePending = resolve; startedPending?.(); });
      }
      try {
        if (requestMode === "failure") {
          await route.fulfill({status: 503, contentType: "application/json", body: JSON.stringify({error: "测试服务暂时不可用"})});
        } else if (requestMode === "invalid") {
          await route.fulfill({contentType: "application/json", body: JSON.stringify({mimeType: "image/png", base64: "invalid!"})});
        } else if (requestMode === "html") {
          await route.fulfill({contentType: "text/html", body: "<!doctype html><title>Unavailable</title>"});
        } else {
          await route.fulfill({contentType: "application/json", body: JSON.stringify(payload)});
        }
      } catch (error) {
        if (requestMode !== "pending") throw error;
      } finally {
        if (requestMode === "pending") completedPending?.();
      }
    });
    await page.goto(origin);
    await page.waitForFunction(() => window.__prismReady);
    assert.equal(requests.length, 0, "startup must not fetch a random wallpaper");
    const open = () => page.getByRole("button", {name: "Prism Local 外观", exact: true}).click();
    const close = () => page.getByRole("button", {name: "关闭外观设置", exact: true}).click();
    const background = () => page.getByRole("tab", {name: "背景", exact: true}).click();
    const randomize = () => page.getByRole("button", {name: "下载随机背景", exact: true}).click();
    const fixtures = await page.evaluate(() => {
      return ["#148277", "#d55976", "#314fc9"].map((color, index) => {
        const canvas = document.createElement("canvas");
        canvas.width = 640; canvas.height = 360;
        const drawing = canvas.getContext("2d");
        drawing.fillStyle = color; drawing.fillRect(0, 0, 640, 360);
        drawing.fillStyle = "#f1c75b"; drawing.fillRect(100 + index * 80, 70, 140, 220);
        return canvas.toDataURL("image/png").split(",")[1];
      });
    });
    await open(); await background();
    const category = page.getByLabel("随机背景分类", {exact: true});
    await category.selectOption("fj");
    assert.equal(requests.length, 0, "changing category must not fetch an image");
    await page.getByLabel("选择本地背景图片", {exact: true}).setInputFiles({
      name: "original-local.png", mimeType: "image/png", buffer: Buffer.from(fixtures[0], "base64"),
    });
    await waitStatus(page, "图片已保存在本地");
    const local = await readRecord(page);
    assert.equal(local.source, "local");
    assert.deepEqual(await readRecord(page, true), local);
    console.log("PASS no startup/category requests and local wallpaper backup");

    for (let index = 1; index <= 2; index++) {
      payload = {mimeType: "image/png", base64: fixtures[index], name: `random-${index}.png`};
      await randomize();
      await waitStatus(page, "栗次元背景已更换");
      const current = await readRecord(page);
      assert.equal(current.source, "alcy");
      assert.equal(current.name, payload.name);
      assert.notDeepEqual(current.bytes, local.bytes);
      assert.deepEqual(await readRecord(page, true), local, "repeated random images must not overwrite the local backup");
      assert.equal(await category.inputValue(), "fj");
    }
    assert.deepEqual(requests, [
      {method: "POST", data: {category: "fj"}}, {method: "POST", data: {category: "fj"}},
    ]);
    const random = await readRecord(page);
    await page.screenshot({path: path.join(artifacts, "desktop-random.png")});
    console.log("PASS two random replacements retain selected category and original local image");

    for (const failureMode of ["failure", "invalid", "html"]) {
      mode = failureMode;
      await randomize();
      await waitStatus(page, "图片未更换");
      assert.equal(await page.locator(".pl-status").getAttribute("data-error"), "true");
      assert.deepEqual(await readRecord(page), random, `${failureMode} must preserve the active wallpaper`);
      assert.deepEqual(await readRecord(page, true), local);
    }
    console.log("PASS HTTP, invalid image and HTML failures preserve both wallpapers");

    mode = "pending";
    let started = new Promise(resolve => { startedPending = resolve; });
    let completed = new Promise(resolve => { completedPending = resolve; });
    await randomize(); await started;
    await waitStatus(page, "正在下载栗次元背景");
    assert(await page.locator("[data-image-operation]").evaluateAll(nodes => nodes.every(node => node.disabled)));
    assert.equal(await page.getByRole("button", {name: "随机换一张背景", exact: true}).getAttribute("aria-busy"), "true");
    await page.getByRole("button", {name: "取消随机换图", exact: true}).click();
    await waitStatus(page, "已取消换图");
    releasePending(); await completed;
    await page.waitForTimeout(150);
    assert.deepEqual(await readRecord(page), random, "cancelled response must never commit later");
    assert(await page.locator("[data-image-operation]").evaluateAll(nodes => nodes.every(node => !node.disabled)));
    console.log("PASS pending operations are disabled and cancellation prevents late replacement");

    await close();
    mode = "failure";
    await page.getByRole("button", {name: "随机换一张背景", exact: true}).click();
    await waitStatus(page, "图片未更换");
    assert(await page.locator(".pl-dock-notice").isVisible());
    assert.equal(await page.locator(".pl-dock-notice").getAttribute("data-error"), "true");
    assert.equal(await page.locator(".pl-panel").count(), 0);
    await page.screenshot({path: path.join(artifacts, "dock-error.png")});
    console.log("PASS dock failures remain visible with the settings closed");

    mode = "pending";
    started = new Promise(resolve => { startedPending = resolve; });
    completed = new Promise(resolve => { completedPending = resolve; });
    await page.getByRole("button", {name: "随机换一张背景", exact: true}).click(); await started;
    await page.evaluate(() => window.__prism.stop());
    assert.equal(await page.locator(".pl-runtime, .pl-wallpaper").count(), 0);
    releasePending(); await completed;
    await page.waitForTimeout(150);
    assert.deepEqual(await readRecord(page), random, "disposal must not allow a late storage commit");
    await page.evaluate(() => window.__prism.start());
    await page.waitForFunction(() => document.querySelector(".pl-photo")?.style.backgroundImage.includes("blob:"));
    assert.equal(await page.locator(".pl-runtime").count(), 1);
    console.log("PASS disposal aborts in-flight requests and runtime restart keeps the stored image");

    mode = "ready";
    const beforeReload = requests.length;
    await page.reload();
    await page.waitForFunction(() => window.__prismReady && document.querySelector(".pl-photo")?.style.backgroundImage.includes("blob:"));
    assert.equal(requests.length, beforeReload, "reload must reuse the stored random image without downloading");
    assert.deepEqual(await readRecord(page), random);
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).randomCategory, configKey), "fj");
    await open(); await background();
    assert.equal(await category.inputValue(), "fj");
    await page.setViewportSize({width: 390, height: 844});
    await page.waitForFunction(() => {
      const panel = document.querySelector(".pl-panel");
      if (!panel) return false;
      const box = panel.getBoundingClientRect();
      return box.left >= 0 && box.top >= 0 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1 &&
        panel.scrollWidth <= panel.clientWidth + 1;
    });
    const mobileBounds = await page.locator(".pl-panel").evaluate(panel => {
      const box = panel.getBoundingClientRect();
      return {left: box.left, top: box.top, right: box.right, bottom: box.bottom,
        viewportWidth: innerWidth, viewportHeight: innerHeight, scrollWidth: panel.scrollWidth, clientWidth: panel.clientWidth};
    });
    await page.screenshot({path: path.join(artifacts, "mobile-random.png")});
    assert(mobileBounds.left >= 0 && mobileBounds.top >= 0 &&
      mobileBounds.right <= mobileBounds.viewportWidth + 1 && mobileBounds.bottom <= mobileBounds.viewportHeight + 1 &&
      mobileBounds.scrollWidth <= mobileBounds.clientWidth + 1, JSON.stringify(mobileBounds));
    assert(await page.locator("body").evaluate(body => body.scrollWidth <= innerWidth + 1));
    await page.getByRole("button", {name: "恢复本地图片", exact: true}).click();
    await waitStatus(page, "已恢复本地图片");
    assert.deepEqual(await readRecord(page), local);
    assert.deepEqual(await readRecord(page, true), local);
    await page.screenshot({path: path.join(artifacts, "mobile-restored.png")});
    console.log("PASS random wallpaper/category persist, mobile layout fits and original local image restores");
    await context.close();

    const fileContext = await browser.newContext({viewport: {width: 390, height: 844}});
    const filePage = await fileContext.newPage();
    filePage.on("pageerror", error => errors.push(error.message));
    const remoteRequests = [];
    filePage.on("request", request => { if (/^https?:/.test(request.url())) remoteRequests.push(request.url()); });
    await filePage.goto(pathToFileURL(path.join(root, "preview/index.html")).href);
    await filePage.waitForFunction(() => window.__prismReady);
    await filePage.getByRole("button", {name: "随机换一张背景", exact: true}).click();
    await waitStatus(filePage, "随机背景需要在 HTTP 预览或已授权的 Codex 中使用");
    assert(await filePage.locator(".pl-dock-notice").isVisible());
    assert.deepEqual(remoteRequests, []);
    assert.equal(await readRecord(filePage), null);
    await filePage.screenshot({path: path.join(artifacts, "file-unsupported.png")});
    await fileContext.close();
    assert.deepEqual(errors, []);
    console.log("PASS file preview gives a clear unsupported message without HTTP requests or runtime errors");
  } finally {
    clearTimeout(startupTimer);
    await browser?.close();
    if (server.exitCode === null) server.kill();
    await stopped;
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
