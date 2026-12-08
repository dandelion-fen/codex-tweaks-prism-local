const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs/promises");
const { build } = require("esbuild");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const artifacts = path.join(__dirname, "artifacts", "home-0.7");
const today = new Date().toISOString().slice(0, 10);
const previous = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
const now = new Date().toISOString();
const snapshot = {
  schemaVersion: 1, status: "ready", scannedAt: now, timezone: "UTC", incomplete: false,
  days: [
    { date: previous, models: [{ model: "test-model-a", inputTokens: 100, cachedInputTokens: 0, outputTokens: 50, costUsd: 0.03 }] },
    { date: today, models: [
      { model: "test-model-a", inputTokens: 1000, cachedInputTokens: 400, outputTokens: 500, costUsd: 0.1 },
      { model: "test-model-b", inputTokens: 300, cachedInputTokens: 0, outputTokens: 100, costUsd: 0.2 },
    ] },
  ],
};

async function main() {
  const bundle = await build({
    stdin: { contents: 'import {createHomeUsage} from "./src/usage-home.js"; window.createHomeUsage = createHomeUsage;',
      resolveDir: root, sourcefile: "home-component-entry.js" },
    bundle: true, write: false, outfile: "home-test.js", format: "iife", platform: "browser",
  });
  const script = bundle.outputFiles.find(file => file.path.endsWith(".js")).text;
  const css = bundle.outputFiles.find(file => file.path.endsWith(".css")).text;
  const browser = await chromium.launch({ headless: true,
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  try {
    await fs.mkdir(artifacts, { recursive: true });
    const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setContent('<!doctype html><html><body style="margin:0;background:#0b0b10"><main style="width:min(620px,calc(100% - 32px));margin:30px auto"><h1 style="color:#eee;font:24px system-ui">New chat</h1><div id="mount"></div><textarea aria-label="Message" style="box-sizing:border-box;width:100%;height:72px"></textarea></main></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: script });
    await page.evaluate(data => {
      window.data = data; window.reads = 0; window.details = 0; window.mode = "ready";
      window.home = window.createHomeUsage({ loadSnapshot: async ({ signal }) => {
        window.reads++;
        if (window.mode === "pending") return new Promise(resolve => { window.resolveRead = resolve; window.readSignal = signal; });
        if (window.mode === "failure") throw new Error("Expected test failure");
        return window.data;
      }, onOpenDetails: () => { window.details++; } });
      document.getElementById("mount").append(window.home.element);
    }, snapshot);
    assert.equal(await page.evaluate(() => window.reads), 0, "creation must not read usage");
    await page.getByRole("textbox", { name: "Message" }).focus();
    await page.evaluate(() => window.home.refresh());
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "TEXTAREA", "reading must not steal input focus");
    assert.equal(await page.evaluate(() => window.reads), 1);
    assert.equal(await page.locator(".pl-home-usage-metric").count(), 6);
    assert.equal(await page.locator(".pl-home-usage-metric-value").nth(0).innerText(), "2050");
    assert.equal(await page.locator(".pl-home-usage-metric-value").nth(2).innerText(), "2");
    assert.equal(await page.locator(".pl-home-usage-metric-value").nth(3).innerText(), "28.6%");
    assert.equal(await page.locator(".pl-home-usage-metric-value").nth(4).innerText(), "test-model-a");
    assert.equal(await page.locator(".pl-home-usage-metric-value").nth(5).innerText(), "$0.33");
    assert.equal(await page.locator(".pl-home-usage-heatmap > span").count(), 364);
    await page.getByLabel("首页用量模型", { exact: true }).selectOption("test-model-b");
    assert.equal(await page.locator(".pl-home-usage-metric-value").nth(0).innerText(), "400");
    await page.getByRole("group", { name: "首页用量日期范围", exact: true }).getByRole("button", { name: "30 天", exact: true }).click();
    assert.equal(await page.evaluate(() => window.reads), 1, "filtering must not reread");
    await page.getByRole("group", { name: "用量视图", exact: true }).getByRole("button", { name: "模型", exact: true }).click();
    assert.equal(await page.locator(".pl-home-usage-model-table tbody tr").count(), 1);
    await page.getByRole("button", { name: "打开详细用量统计", exact: true }).click();
    assert.equal(await page.evaluate(() => window.details), 1);
    console.log("PASS lazy reads, truthful metrics, model/date filters, heatmap, details, focus preservation");

    await page.getByRole("group", { name: "用量视图", exact: true }).getByRole("button", { name: "概览", exact: true }).click();
    await page.getByLabel("首页用量模型", { exact: true }).selectOption("");
    await page.screenshot({ path: path.join(artifacts, "component-desktop.png") });
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.locator(".pl-home-usage").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    assert(await page.locator(".pl-home-usage-metrics").evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length === 2));
    await page.evaluate(() => {
      window.data.days[1].models[0].model = "unusually-long-model-name-".repeat(8);
      window.data.days[1].models[0].costUsd = null;
      window.data.incomplete = true;
    });
    await page.evaluate(() => window.home.refresh());
    assert.equal(await page.locator(".pl-home-usage-metric-value").nth(5).innerText(), "$0.23");
    assert.equal(await page.locator(".pl-home-usage-metric-label").nth(5).innerText(), "已知参考费用 · USD");
    assert.match(await page.locator(".pl-home-usage-metric-detail").nth(5).innerText(), /缺价用量未计入/);
    assert.match(await page.locator(".pl-home-usage-status").innerText(), /扫描尚未完成/);
    assert(await page.locator(".pl-home-usage").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.screenshot({ path: path.join(artifacts, "component-mobile-long-model.png") });
    await page.addStyleTag({ content: ':root { --pl-card:#f4f4f8;--pl-base:#fff;--pl-text:#23232b;--pl-muted:#666675;--pl-border:#0002;--pl-accent:#3268c3;--pl-link:#997126 } body{background:#fff!important}' });
    await page.screenshot({ path: path.join(artifacts, "component-mobile-light.png") });
    console.log("PASS desktop/mobile bounds, long model wrapping, unknown cost, incomplete scan, light appearance");

    for (const [cost, expected] of [[0, "$0.00"], [0.00001, "<$0.01"], [0.00999, "<$0.01"], [0.01, "$0.01"], [1.235, "$1.24"]]) {
      await page.evaluate(value => {
        for (const day of window.data.days) for (const row of day.models) row.costUsd = 0;
        window.data.days[0].models[0].costUsd = value;
        return window.home.refresh();
      }, cost);
      assert.equal(await page.locator(".pl-home-usage-metric-value").nth(5).innerText(), expected);
    }
    console.log("PASS exact zero, nonzero sub-cent, one-cent and two-decimal cost boundaries");

    await page.evaluate(() => { window.mode = "failure"; return window.home.refresh(); });
    assert.match(await page.locator(".pl-home-usage-status").innerText(), /读取本地统计失败/);
    await page.evaluate(() => { window.mode = "ready"; window.data.status = "unavailable"; window.data.reason = "Missing fixture cache"; return window.home.refresh(); });
    assert.equal(await page.locator(".pl-home-usage-status").innerText(), "Missing fixture cache");
    await page.evaluate(() => { window.mode = "pending"; window.pending = window.home.refresh(); });
    await page.waitForFunction(() => window.resolveRead);
    await page.evaluate(() => window.home.dispose());
    assert.equal(await page.evaluate(() => window.readSignal.aborted), true);
    await page.evaluate(() => { window.resolveRead(window.data); return window.pending; });
    assert.equal(await page.locator("[data-prism-home-usage]").count(), 0);
    await page.evaluate(() => window.home.dispose());
    assert.deepEqual(errors, []);
    console.log("PASS error/unavailable states, pending abort, late resolution cleanup, repeated dispose; zero runtime errors");
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
