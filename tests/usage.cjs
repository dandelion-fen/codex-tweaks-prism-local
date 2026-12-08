const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawn } = require("node:child_process");
const http = require("node:http");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const artifacts = path.join(__dirname, "artifacts", "usage-0.5");
const today = new Date().toISOString().slice(0, 10);
const previous = new Date(Date.parse(`${today}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
const now = new Date().toISOString();
const snapshot = {
  schemaVersion: 1, source: "CodexBar local cache", status: "ready", fetchedAt: now,
  scannedAt: now, timezone: "UTC", incomplete: false, costBasis: "standard-context-estimate",
  capabilities: {requests: false, ttft: false, speed: false, quota: false},
  days: [
    {date: previous, models: [{model: "test-model-a", inputTokens: 100, cachedInputTokens: 0, outputTokens: 50, totalTokens: 150, costUsd: 0.03}]},
    {date: today, models: [
      {model: "test-model-a", inputTokens: 1000, cachedInputTokens: 400, outputTokens: 500, totalTokens: 1500, costUsd: 0.1},
      {model: "test-model-b", inputTokens: 300, cachedInputTokens: 0, outputTokens: 100, totalTokens: 400, costUsd: 0.2},
    ]},
  ],
};

function rawStatus(url, headers) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, {headers}, response => {
      response.resume(); response.on("end", () => resolve(response.statusCode));
    });
    request.on("error", reject);
  });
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
    const response = await fetch(`${origin}/api/usage`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const actual = await response.json();
    assert.equal(actual.schemaVersion, 1);
    assert(["ready", "unavailable", "error"].includes(actual.status));
    const serialized = JSON.stringify(actual);
    for (const marker of ["codex_source_rows", "last_scan_unix_ms", "AppData", "sessionId", '"files"']) {
      assert(!serialized.includes(marker), `API must not expose ${marker}`);
    }
    assert.equal((await fetch(`${origin}/api/usage?path=x`)).status, 400);
    assert.equal((await fetch(`${origin}/api/usage`, {method: "POST"})).status, 405);
    assert.equal((await fetch(`${origin}/api/usage`, {headers: {Origin: "https://example.org"}})).status, 403);
    assert.equal(await rawStatus(`${origin}/api/usage`, {Host: "example.org"}), 403);
    assert.equal(await rawStatus(`${origin}/api/usage`, {"Sec-Fetch-Site": "cross-site"}), 403);
    console.log(`PASS fixed read-only preview API and same-origin protections (${actual.status})`);

    browser = await chromium.launch({headless: true,
      executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe"});
    const errors = [];
    const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    let reads = 0, mode = "ready", deferred = null, pendingStarted = null;
    await page.route("**/api/usage", async route => {
      reads++;
      if (mode === "pending") await new Promise(resolve => { deferred = resolve; pendingStarted?.(); });
      if (mode === "failure") return route.fulfill({status: 503, body: ""});
      const value = structuredClone(snapshot);
      if (mode === "incomplete") { value.incomplete = true; value.scannedAt = "2020-01-01T00:00:00Z"; }
      if (mode === "empty") value.days = [];
      if (mode === "unknown") value.days.forEach(day => day.models.forEach(row => { row.costUsd = null; }));
      await route.fulfill({contentType: "application/json", body: JSON.stringify(value)});
    });
    await page.goto(origin);
    await page.waitForFunction(() => window.__prismReady);
    assert.equal(reads, 0, "must not read usage before user opens dashboard");
    const open = () => page.getByRole("button", {name: "Prism 用量统计", exact: true}).click();
    const close = () => page.getByRole("button", {name: "关闭用量统计", exact: true}).click();
    const refresh = () => page.getByRole("button", {name: "刷新用量统计", exact: true}).click();
    await open();
    await page.waitForSelector(".pl-usage-table tbody tr");
    assert.equal(reads, 1);
    assert.match(await page.locator(".pl-usage-metric-value").nth(0).innerText(), /2,050|2050/);
    assert.equal(await page.locator(".pl-usage-metric-value").nth(1).innerText(), "28.6%");
    assert.equal(await page.locator(".pl-usage-metric-value").nth(2).innerText(), "$0.33");
    assert.equal(await page.locator(".pl-usage-unavailable dd").allTextContents().then(values => values.join(",")), "--,--,--,--");
    assert.match(await page.locator(".pl-usage-models .pl-usage-note").innerText(), /标准上下文参考估算，非账单/);
    assert.equal(await page.locator(".pl-usage-bar").count(), 30);
    await page.getByLabel("模型", {exact: true}).selectOption("test-model-b");
    assert.equal(await page.locator(".pl-usage-models .pl-usage-table tbody tr").count(), 1);
    assert.equal(await page.locator(".pl-usage-metric-value").nth(0).innerText(), "400");
    await page.getByLabel("模型", {exact: true}).selectOption("");
    await page.getByLabel("日期范围", {exact: true}).selectOption("7");
    assert.equal(await page.locator(".pl-usage-bar").count(), 7);
    assert.equal(reads, 1, "filters must not reread cache");
    assert.equal(await page.locator(".pl-usage-bar").first().evaluate(el => el.getBoundingClientRect().height), 0);
    await page.setViewportSize({width: 900, height: 300});
    assert(await page.locator(".pl-usage-panel").evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight;
    }));
    await page.setViewportSize({width: 1440, height: 1000});
    await page.screenshot({path: path.join(artifacts, "fixture-desktop-dark.png")});
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".pl-usage-panel").count(), 0);
    assert.equal(await page.getByRole("button", {name: "Prism 用量统计", exact: true}).evaluate(el => el === document.activeElement), true);
    console.log("PASS exact token/cache/cost totals, filters, no invented metrics and focus return");

    await page.getByRole("button", {name: "Prism Local 外观", exact: true}).click();
    await page.getByRole("tab", {name: "更多", exact: true}).click();
    await page.getByRole("button", {name: "打开用量统计", exact: true}).click();
    await page.waitForSelector(".pl-usage-table tbody tr");
    assert.equal(await page.locator(".pl-panel").count(), 0);
    assert.equal(await page.locator(".pl-usage-panel").count(), 1);
    await close();
    await page.getByRole("button", {name: "Prism Local 外观", exact: true}).click();
    await page.getByRole("tab", {name: "外观", exact: true}).click();
    await page.locator('[data-theme-choice="crystal"]').click();
    await page.getByRole("button", {name: "关闭外观设置", exact: true}).click();
    await open(); await page.waitForSelector(".pl-usage-table tbody tr");
    await page.screenshot({path: path.join(artifacts, "fixture-desktop-light.png")});
    await page.setViewportSize({width: 390, height: 844});
    assert(await page.locator(".pl-usage-panel").evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight && el.scrollWidth <= el.clientWidth + 1;
    }));
    assert(await page.locator(".pl-usage-content").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.screenshot({path: path.join(artifacts, "fixture-mobile-light.png")});
    console.log("PASS both entry points, exclusive dialogs, desktop/light/mobile bounds");

    mode = "unknown"; await refresh();
    await page.waitForFunction(() => document.querySelectorAll(".pl-usage-metric-value")[2]?.textContent === "--");
    assert.equal(await page.locator(".pl-usage-table tbody tr").first().locator("td").last().innerText(), "--");
    mode = "incomplete"; await refresh();
    await page.waitForFunction(() => document.querySelector(".pl-usage-message")?.textContent.includes("扫描尚未完成"));
    mode = "empty"; await refresh();
    await page.getByText("所选日期和模型没有已收集的用量记录。", {exact: true}).waitFor();
    assert.equal(await page.locator(".pl-usage-metric-value").nth(0).innerText(), "0");
    assert.equal(await page.locator(".pl-usage-metric-value").nth(2).innerText(), "--");
    mode = "failure"; await refresh();
    await page.waitForFunction(() => document.querySelector(".pl-usage-empty h3")?.textContent === "无法读取统计");
    await close();
    mode = "pending";
    const started = new Promise(resolve => { pendingStarted = resolve; });
    await open(); await started;
    await page.waitForFunction(() => document.querySelector(".pl-usage-message")?.textContent.includes("正在读取"));
    await close();
    deferred?.();
    mode = "ready";
    await open(); await page.waitForSelector(".pl-usage-table tbody tr");
    await page.evaluate(() => window.__prism.stop());
    assert.equal(await page.locator(".pl-runtime, .pl-usage-panel").count(), 0);
    await page.evaluate(() => window.__prism.start());
    assert.equal(await page.locator(".pl-runtime").count(), 1);
    assert.equal(await page.locator(".pl-usage-panel").count(), 0);
    console.log("PASS unknown prices, partial/empty/error states and pending-read cleanup");
    await context.close();

    const fileContext = await browser.newContext({viewport: {width: 390, height: 844}});
    const filePage = await fileContext.newPage();
    filePage.on("pageerror", error => errors.push(error.message));
    const remoteRequests = [];
    filePage.on("request", request => { if (/^https?:/.test(request.url())) remoteRequests.push(request.url()); });
    await filePage.goto(pathToFileURL(path.join(root, "preview/index.html")).href);
    await filePage.getByRole("button", {name: "Prism 用量统计", exact: true}).click();
    await filePage.waitForFunction(() => document.querySelector(".pl-usage-empty p")?.textContent.includes("本地文件预览"));
    const fileInput = filePage.getByLabel("统计缓存 JSON", {exact: true});
    await fileInput.setInputFiles({name: "fixture.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({
      codex_cache_schema_version: 6, last_scan_unix_ms: Date.now(), bucket_time_zone: "UTC",
      days: {[today]: {"test-import-model": [1000, 400, 500, 250]}},
      files: {secret: "do-not-display"}, codex_source_rows: [{private: "do-not-display"}],
    }))});
    await filePage.waitForSelector(".pl-usage-table tbody tr");
    assert.match(await filePage.locator(".pl-usage-metric-value").nth(0).innerText(), /1,500|1500/);
    assert.equal(await filePage.locator(".pl-usage-metric-value").nth(1).innerText(), "40.0%");
    assert.equal(await filePage.locator(".pl-usage-metric-value").nth(2).innerText(), "--");
    assert(!(await filePage.locator("body").innerText()).includes("do-not-display"));
    await filePage.getByRole("button", {name: "刷新用量统计", exact: true}).click();
    await filePage.waitForSelector(".pl-usage-table tbody tr");
    await fileInput.setInputFiles({name: "invalid.json", mimeType: "application/json", buffer: Buffer.from("not-json")});
    await filePage.waitForFunction(() => document.querySelector(".pl-usage-empty h3")?.textContent === "无法读取统计");
    await filePage.reload();
    await filePage.getByRole("button", {name: "Prism 用量统计", exact: true}).click();
    await filePage.waitForFunction(() => document.querySelector(".pl-usage-empty p")?.textContent.includes("本地文件预览"));
    assert.equal(remoteRequests.length, 0);
    await fileContext.close();
    assert.deepEqual(errors, []);
    console.log("PASS direct-file import, reasoning-not-requests, null prices, no network or persistence");
  } finally {
    clearTimeout(startupTimer);
    if (browser) await browser.close();
    server.kill();
    await stopped;
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
