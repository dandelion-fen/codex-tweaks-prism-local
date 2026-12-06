const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const artifacts = path.join(__dirname, "artifacts", "preview-entry");
const fileUrl = pathToFileURL(path.join(root, "preview/index.html")).href;
const configKey = "codex-tweaks:prism-local:v1";

async function main() {
  await fs.mkdir(artifacts, { recursive: true });
  const server = spawn(process.execPath, [path.join(root, "scripts/preview-server.cjs")], {
    cwd: root, env: { ...process.env, PORT: "0" }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  let browser;
  let startupTimer;
  const stopped = new Promise(resolve => server.once("close", resolve));
  try {
    const origin = await new Promise((resolve, reject) => {
      let output = "";
      startupTimer = setTimeout(() => reject(new Error("Preview server did not start.")), 10000);
      server.on("error", reject);
      server.once("exit", code => reject(new Error(`Preview server exited early (${code}).`)));
      server.stdout.on("data", data => {
        output += data;
        const match = output.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) resolve(match[0]);
      });
      server.stderr.on("data", data => { output += data; });
    });
    clearTimeout(startupTimer);
    const redirect = await fetch(`${origin}/?sample=1`, { redirect: "manual" });
    assert.equal(redirect.status, 307);
    assert.equal(redirect.headers.get("location"), "/preview/index.html?sample=1");
    assert.equal((await fetch(`${origin}/src/index.js`)).status, 404);
    console.log("PASS HTTP entry redirects preserve query strings and private source stays unavailable");

    browser = await chromium.launch({ headless: true,
      executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
    const errors = [];
    for (const protocol of ["file", "http"]) {
      for (const size of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
        const label = `${protocol}-${size.width}`;
        const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
        try {
          await context.addInitScript(() => {
            const getContext = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function(type, options) {
              return getContext.call(this, type, type === "webgl2"
                ? { ...options, preserveDrawingBuffer: true } : options);
            };
          });
          const page = await context.newPage();
          page.setDefaultTimeout(15000);
          page.on("pageerror", error => errors.push(`${label}: ${error.message}`));
          page.on("requestfailed", request => errors.push(`${label}: ${request.url()} ${request.failure()?.errorText}`));
          page.on("response", response => {
            if (response.status() >= 400) errors.push(`${label}: ${response.status()} ${response.url()}`);
          });
          await context.route("**/*", route => {
            const url = route.request().url();
            if (url.startsWith(fileUrl.slice(0, fileUrl.lastIndexOf("/") + 1)) ||
                url.startsWith(`${origin}/`) || /^(blob|data):/.test(url)) return route.continue();
            errors.push(`${label}: unexpected request ${url}`);
            return route.abort();
          });
          await page.goto(protocol === "file" ? `${fileUrl}?sample=1` : origin);
          await page.waitForFunction(() => window.__prismReady && document.querySelector(".pl-optics")?.width > 0);
          assert.equal(await page.locator(".demo-shell").evaluate(node => getComputedStyle(node).display), "grid");
          assert.equal(await page.locator(".pl-dock").evaluate(node => getComputedStyle(node).position), "fixed");
          assert.equal(await page.locator(".pl-runtime").count(), 1);
          if (protocol === "file") assert(await page.evaluate(() => window.__prismSampleSkipped));
          else assert.equal(new URL(page.url()).pathname, "/preview/index.html");
          await page.waitForFunction(() => {
            const canvas = document.querySelector(".pl-optics");
            const gl = canvas.getContext("webgl2");
            let data;
            if (gl) {
              data = new Uint8Array(canvas.width * canvas.height * 4);
              gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, data);
            } else data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
            return data.some((value, index) => index % 4 === 3 && value > 3);
          });
          await page.mouse.move(size.width * 0.45, size.height * 0.25);
          await page.mouse.move(size.width * 0.7, size.height * 0.4, { steps: 8 });
          await page.screenshot({ path: path.join(artifacts, `${label}-workspace.png`) });

          const open = () => page.getByRole("button", { name: "Prism Local 外观", exact: true }).click();
          const close = () => page.getByRole("button", { name: "关闭外观设置", exact: true }).click();
          await open();
          for (const tab of ["外观", "背景", "更多"]) {
            await page.getByRole("tab", { name: tab, exact: true }).click();
            assert(await page.locator(".pl-panel").evaluate(panel => {
              const bounds = panel.getBoundingClientRect();
              return bounds.x >= 0 && bounds.y >= 0 && bounds.right <= innerWidth + 1 &&
                bounds.bottom <= innerHeight + 1 && panel.scrollWidth <= panel.clientWidth + 1;
            }), `${label}: ${tab} must fit`);
          }
          await page.getByRole("tab", { name: "外观", exact: true }).click();
          await page.locator('[data-theme-choice="crystal"]').click();
          assert.equal(await page.locator("html").getAttribute("data-codex-tweaks-prism-mode"), "light");
          await page.locator('[data-theme-choice="obsidian"]').click();
          await page.screenshot({ path: path.join(artifacts, `${label}-settings.png`) });
          await page.getByRole("tab", { name: "背景", exact: true }).click();
          const png = await page.evaluate(() => {
            const canvas = document.createElement("canvas");
            canvas.width = 640; canvas.height = 360;
            const drawing = canvas.getContext("2d");
            drawing.fillStyle = "#148277"; drawing.fillRect(0, 0, 640, 360);
            drawing.fillStyle = "#f1c75b"; drawing.fillRect(240, 80, 160, 200);
            return canvas.toDataURL("image/png").split(",")[1];
          });
          await page.getByLabel("选择本地背景图片", { exact: true }).setInputFiles({
            name: "preview-check.png", mimeType: "image/png", buffer: Buffer.from(png, "base64"),
          });
          await page.waitForFunction(() => document.querySelector(".pl-status")?.textContent === "图片已保存在本地。");
          await close();
          await page.reload();
          await page.waitForFunction(() => window.__prismReady && document.querySelector(".pl-photo")?.style.backgroundImage.includes("blob:"));
          assert(await page.locator(".pl-photo").isVisible());
          assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).theme, configKey), "obsidian");
          assert.equal(await page.evaluate(async () => (await window.__prism.storage.readWallpaper()).name), "preview-check.png");
          await page.getByRole("button", { name: "暂停视觉效果", exact: true }).click();
          assert.equal(await page.locator("html").getAttribute("data-codex-tweaks-prism-active"), null);
          await page.getByRole("button", { name: "恢复视觉效果", exact: true }).click();
          await page.evaluate(() => window.__prism.stop());
          assert.equal(await page.locator(".pl-runtime, .pl-wallpaper").count(), 0);
          console.log(`PASS ${label}: styles, nonblank canvas, tabs, wallpaper persistence, themes and cleanup`);
        } finally { await context.close(); }
      }
    }
    const sampleContext = await browser.newContext();
    try {
      const page = await sampleContext.newPage();
      page.on("pageerror", error => errors.push(`sample: ${error.message}`));
      await page.goto(`${origin}/?sample=1`);
      await page.waitForFunction(() => window.__prismSampleReady || window.__prismSampleError);
      assert.equal(await page.evaluate(() => window.__prismSampleError), undefined);
      assert(await page.locator(".pl-photo").isVisible());
      await page.route("**/sample.jpg", route => route.fulfill({ status: 404, body: "" }));
      await page.reload();
      await page.waitForFunction(() => window.__prismSampleError);
      assert(await page.evaluate(() => window.__prismReady));
      assert(await page.getByRole("button", { name: "Prism Local 外观", exact: true }).isVisible());
      console.log("PASS HTTP sample wallpaper loads and missing sample does not break the preview");
    } finally { await sampleContext.close(); }
    assert.deepEqual(errors, []);
    console.log("PASS zero broken resources, external requests or runtime errors");
  } finally {
    clearTimeout(startupTimer);
    await browser?.close();
    if (server.exitCode === null) server.kill();
    await stopped;
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
