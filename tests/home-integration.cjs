const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const artifacts = path.join(__dirname, "artifacts", "home-0.7");
const now = new Date().toISOString();
const today = now.slice(0, 10);
const previous = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
const snapshot = {
  schemaVersion: 1, status: "ready", timezone: "UTC", scannedAt: now, fetchedAt: now, incomplete: false,
  days: [
    { date: previous, models: [{ model: "test-model-a", inputTokens: 100, cachedInputTokens: 0, outputTokens: 50, costUsd: 0.03 }] },
    { date: today, models: [
      { model: "test-model-a", inputTokens: 1000, cachedInputTokens: 400, outputTokens: 500, costUsd: 0.1 },
      { model: "test-model-b", inputTokens: 300, cachedInputTokens: 0, outputTokens: 100, costUsd: 0.2 },
    ] },
  ],
};

const settle = page => page.evaluate(() => new Promise(resolve => {
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}));

async function main() {
  await fs.mkdir(artifacts, { recursive: true });
  const server = spawn(process.execPath, [path.join(root, "scripts/preview-server.cjs")], {
    cwd: root, env: { ...process.env, PORT: "0" }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  const stopped = new Promise(resolve => server.once("close", resolve));
  let browser, startupTimer;
  try {
    const origin = await new Promise((resolve, reject) => {
      let output = "";
      startupTimer = setTimeout(() => reject(new Error(`Preview did not start: ${output}`)), 10000);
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
    browser = await chromium.launch({ headless: true,
      executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    let reads = 0, held = false, pendingRelease = null, failed = 0;
    page.on("requestfailed", request => { if (request.url().endsWith("/api/usage")) failed++; });
    await page.route("**/api/usage", async route => {
      reads++;
      if (held) await new Promise(resolve => { pendingRelease = resolve; });
      try { await route.fulfill({ contentType: "application/json", body: JSON.stringify(snapshot) }); }
      catch (error) { if (!route.request().failure()) throw error; }
    });

    await page.goto(origin);
    await page.waitForFunction(() => window.__prismReady);
    await settle(page);
    assert.equal(reads, 0, "conversation page must not read usage automatically");
    assert.equal(await page.locator("[data-prism-home-usage]").count(), 0);
    await page.evaluate(() => window.__prism.showHome(true));
    await page.waitForSelector(".pl-home-usage-metrics");
    await settle(page);
    assert.equal(reads, 1, "home entry reads once");
    assert.equal(await page.locator("[data-prism-home-usage]").count(), 1);
    assert.equal(await page.locator(".pl-home-usage-metric-value").first().innerText(), "2050");
    assert(await page.locator("[data-prism-home-usage]").evaluate(el =>
      el.nextElementSibling?.getAttribute("data-composer-placement") === "home"));
    await page.getByLabel("首页输入框", { exact: true }).fill("Preserve native composer text");
    await page.getByRole("group", { name: "首页用量日期范围", exact: true }).getByRole("button", { name: "30 天", exact: true }).click();
    await page.getByLabel("首页用量模型", { exact: true }).selectOption("test-model-a");
    await page.setViewportSize({ width: 1300, height: 1000 });
    await settle(page);
    assert.equal(reads, 1, "filters, typing and resizing must not remount or reread");
    assert.equal(await page.getByLabel("首页输入框", { exact: true }).inputValue(), "Preserve native composer text");
    console.log("PASS conversation is lazy; home auto mounts once; native input, filters and resize remain intact");

    await page.getByRole("button", { name: "打开详细用量统计", exact: true }).click();
    await page.waitForSelector(".pl-usage-table tbody tr");
    assert.equal(reads, 2, "detail dialog performs an explicit refresh");
    assert.equal(await page.locator("[data-prism-home-usage]").count(), 1);
    await page.getByRole("button", { name: "关闭用量统计", exact: true }).click();
    await page.getByLabel("首页用量模型", { exact: true }).selectOption("");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: path.join(artifacts, "integration-desktop-dark.png") });
    await page.getByRole("button", { name: "Prism Local 外观", exact: true }).click();
    await page.locator('[data-theme-choice="crystal"]').click();
    await page.getByRole("button", { name: "关闭外观设置", exact: true }).click();
    await page.screenshot({ path: path.join(artifacts, "integration-desktop-light.png") });
    await page.setViewportSize({ width: 390, height: 844 });
    await settle(page);
    assert(await page.locator("[data-prism-home-usage]").evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1;
    }));
    assert(await page.locator(".demo-home-scroll").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    assert(await page.locator(".pl-dock").evaluate(el => {
      const dock = el.getBoundingClientRect();
      const legend = document.querySelector(".pl-home-usage-heat-legend").getBoundingClientRect();
      return Boolean(el.closest(".pl-home-usage-tools")) && dock.top >= legend.bottom;
    }), "narrow home tools must flow below the heatmap instead of covering it");
    await page.screenshot({ path: path.join(artifacts, "integration-mobile-light.png") });
    await page.getByLabel("首页输入框", { exact: true }).fill("Mobile composer works");
    assert.equal(await page.getByLabel("首页输入框", { exact: true }).inputValue(), "Mobile composer works");
    console.log("PASS details dialog coexists with home; desktop/light/mobile layout and input bounds");

    let releaseWallpaper;
    await page.route("**/api/wallpaper", async route => {
      await new Promise(resolve => { releaseWallpaper = resolve; });
      try { await route.fulfill({ status: 503, contentType: "application/json", body: "{}" }); }
      catch (error) { if (!route.request().failure()) throw error; }
    });
    const random = page.getByRole("button", { name: "随机换一张背景", exact: true });
    const cancelRandom = page.getByRole("button", { name: "取消当前随机换图", exact: true });
    await random.click();
    await page.waitForFunction(() => document.querySelector(".pl-random-open")?.getAttribute("aria-busy") === "true");
    assert(await random.isDisabled(), "relocated dock must disable duplicate downloads");
    assert(await cancelRandom.isVisible(), "relocated dock must expose cancellation");
    await page.getByRole('button', { name: '最小化 Prism 快捷栏', exact: true }).click();
    assert(await cancelRandom.isVisible(), 'minimized dock must retain an active download cancel button');
    await cancelRandom.click();
    await page.waitForFunction(() => document.querySelector(".pl-random-open")?.getAttribute("aria-busy") === "false");
    await page.getByRole('button', { name: '展开 Prism 快捷栏', exact: true }).click();
    assert(await random.isEnabled());
    assert(await cancelRandom.isHidden());
    releaseWallpaper?.();
    console.log("PASS narrow home dock retains random download busy and cancellation controls");

    await page.evaluate(() => window.__prism.showHome(false));
    await page.waitForSelector("[data-prism-home-usage]", { state: "detached" });
    await settle(page);
    assert.equal(await page.locator("[data-codex-tweaks-prism-root] > .pl-dock").count(), 1, "leaving home restores the dock");
    assert.equal(reads, 2);
    held = true;
    await page.evaluate(() => window.__prism.showHome(true));
    await page.waitForFunction(() => document.querySelector(".pl-home-usage")?.getAttribute("aria-busy") === "true");
    await new Promise((resolve, reject) => {
      const deadline = setTimeout(() => reject(new Error("Pending usage route not reached")), 5000);
      const check = () => { if (pendingRelease) { clearTimeout(deadline); resolve(); } else setTimeout(check, 10); };
      check();
    });
    assert.equal(reads, 3);
    const failureBefore = failed;
    await page.evaluate(() => window.__prism.showHome(false));
    await page.waitForSelector("[data-prism-home-usage]", { state: "detached" });
    await new Promise((resolve, reject) => {
      const deadline = setTimeout(() => reject(new Error("Leaving home did not abort pending fetch")), 5000);
      const check = () => { if (failed > failureBefore) { clearTimeout(deadline); resolve(); } else setTimeout(check, 10); };
      check();
    });
    pendingRelease(); pendingRelease = null; held = false;
    await settle(page);
    assert.equal(await page.locator("[data-prism-home-usage]").count(), 0, "late result must not resurrect removed panel");
    await page.evaluate(() => window.__prism.showHome(true));
    await page.waitForSelector(".pl-home-usage-metrics");
    await settle(page);
    assert.equal(reads, 4, "new home entry gets one fresh read");
    await page.evaluate(() => window.__prism.start());
    await page.waitForSelector(".pl-home-usage-metrics");
    await settle(page);
    assert.equal(reads, 5, "reinjection reads once");
    assert.equal(await page.locator("[data-prism-home-usage]").count(), 1);
    await page.evaluate(() => window.__prism.stop());
    assert.equal(await page.locator("[data-prism-home-usage]").count(), 0);
    assert.equal(await page.locator("[data-codex-tweaks-prism-root]").count(), 0);
    assert.equal(await page.locator(".pl-dock").count(), 0);
    await page.evaluate(() => window.__prism.start());
    await page.waitForSelector(".pl-home-usage-metrics");
    await settle(page);
    assert.equal(reads, 6);
    assert.equal(await page.locator("[data-prism-home-usage]").count(), 1);
    await page.evaluate(() => window.__prism.stop());
    assert.deepEqual(errors, []);
    console.log("PASS route departure aborts pending read; late results, re-entry, reinjection, stop/start clean; zero runtime errors");

    await page.goto(`${origin}/?home=1`);
    await page.waitForSelector(".pl-home-usage-metrics");
    assert.equal(await page.locator("[data-prism-home-usage]").count(), 1);
    await page.evaluate(() => window.__prism.stop());
    console.log("PASS direct ?home=1 entry");

    await page.evaluate(() => {
      const composer = document.querySelector('[data-composer-placement="home"]');
      composer.removeAttribute("data-composer-placement");
      composer.removeAttribute("data-codex-composer-root");
      window.__prism.start();
    });
    await page.waitForSelector(".pl-home-usage-metrics");
    assert(await page.locator("[data-prism-home-usage]").evaluate(el =>
      el.nextElementSibling?.getAttribute("data-composer-utility-bar-variant") === "home"));
    await page.evaluate(() => window.__prism.stop());
    console.log("PASS legacy utility wrapper fallback");
  } finally {
    clearTimeout(startupTimer);
    await browser?.close();
    server.kill();
    await stopped;
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
