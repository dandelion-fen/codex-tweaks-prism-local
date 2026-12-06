// Modified 2026-12-06: synthetic regression for calendar-day filters and stale caches.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { build } = require('esbuild');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const artifacts = path.join(__dirname, 'artifacts', 'usage-today');
const now = '2026-12-05T16:30:00Z';
const snapshot = {
  schemaVersion: 1, status: 'ready', timezone: 'Asia/Shanghai', scannedAt: now, incomplete: false,
  days: [
    { date: '2026-12-05', models: [{ model: 'demo-a', inputTokens: 100, cachedInputTokens: 10, outputTokens: 25, costUsd: 0.01 }] },
    { date: '2026-12-06', models: [
      { model: 'demo-a', inputTokens: 300, cachedInputTokens: 100, outputTokens: 50, costUsd: 0.02 },
      { model: 'demo-b', inputTokens: 200, cachedInputTokens: 50, outputTokens: 20, costUsd: 0.03 },
    ] },
  ],
};

async function main() {
  await fs.mkdir(artifacts, { recursive: true });
  const bundle = await build({ stdin: { contents: 'import {createHomeUsage} from "./src/usage-home.js"; import {createUsageDashboard} from "./src/usage-dashboard.js"; window.createHomeUsage=createHomeUsage;window.createUsageDashboard=createUsageDashboard;', resolveDir: root },
    bundle: true, write: false, outfile: 'usage-today.js', format: 'iife', platform: 'browser' });
  const browser = await chromium.launch({ headless: true,
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const errors = [], requests = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1150, height: 1000 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => { requests.push(route.request().url()); return route.abort(); });
    await page.setContent('<!doctype html><html><body style="margin:0;background:#111;color:#eee"><main id="mount" style="max-width:700px;margin:20px auto"></main></body></html>');
    await page.evaluate(value => {
      const NativeDate = Date, frozen = NativeDate.parse(value);
      window.Date = class extends NativeDate { constructor(...args) { super(...(args.length ? args : [frozen])); } static now() { return frozen; } };
    }, now);
    await page.addStyleTag({ content: bundle.outputFiles.find(file => file.path.endsWith('.css')).text });
    await page.addScriptTag({ content: bundle.outputFiles.find(file => file.path.endsWith('.js')).text });
    await page.evaluate(data => {
      window.data = data; window.homeReads = 0; window.detailReads = 0;
      window.home = window.createHomeUsage({ loadSnapshot: async () => { window.homeReads++; return structuredClone(window.data); } });
      window.detail = window.createUsageDashboard({ loadSnapshot: async () => { window.detailReads++; return structuredClone(window.data); } });
      document.querySelector('#mount').append(window.home.element);
      window.home.refresh();
    }, snapshot);
    await page.waitForSelector('.pl-home-usage-metric-value');
    assert.equal(await page.locator('.pl-home-usage-metric-value').first().innerText(), '695');
    const todayButton = page.getByRole('group', { name: '首页用量日期范围', exact: true }).getByRole('button', { name: '今天', exact: true });
    await todayButton.click();
    assert.equal(await page.locator('.pl-home-usage-metric-value').first().innerText(), '570');
    assert.equal(await page.locator('.pl-home-usage-metric-label').first().innerText(), '今日 Token');
    await page.getByLabel('首页用量模型', { exact: true }).selectOption('demo-b');
    assert.equal(await page.locator('.pl-home-usage-metric-value').first().innerText(), '220');
    assert.equal(await page.evaluate(() => window.homeReads), 1);
    assert.match(await page.locator('.pl-home-usage-status').innerText(), /缓存更新/);
    await page.setViewportSize({ width: 390, height: 900 });
    assert(await page.locator('.pl-home-usage').evaluate(node => node.scrollWidth <= node.clientWidth + 1));
    await page.screenshot({ path: path.join(artifacts, 'home-today-mobile.png') });
    await page.setViewportSize({ width: 1150, height: 1000 });
    await page.evaluate(() => window.detail.open());
    await page.waitForSelector('.pl-usage-table tbody tr');
    await page.getByLabel('日期范围', { exact: true }).selectOption('today');
    assert.equal(await page.locator('.pl-usage-metric-value').first().innerText(), '570');
    assert.equal(await page.locator('.pl-usage-bar').count(), 1);
    assert.match(await page.locator('.pl-usage-axis').first().innerText(), /2026-12-06/);
    await page.getByLabel('模型', { exact: true }).selectOption('demo-a');
    assert.equal(await page.locator('.pl-usage-metric-value').first().innerText(), '350');
    assert.equal(await page.evaluate(() => window.detailReads), 1);
    await page.screenshot({ path: path.join(artifacts, 'dashboard-today.png') });
    console.log('PASS Today uses Asia/Shanghai across UTC midnight; both model filters, totals and narrow layout; no rereads');

    await page.evaluate(() => { window.data.days = window.data.days.slice(0, 1); window.data.scannedAt = '2026-12-04T06:42:00Z'; window.data.incomplete = true; });
    await page.getByRole('button', { name: '刷新用量统计', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.pl-usage-message')?.textContent.includes('超过 24 小时'));
    const status = await page.locator('.pl-usage-message').innerText();
    assert.match(status, /扫描尚未完成/);
    assert.match(status, /不代表今天未使用/);
    assert.equal(await page.locator('.pl-usage-metric-value').first().innerText(), '--');
    assert.equal(await page.locator('.pl-usage-histogram').count(), 0);
    assert.match(await page.locator('.pl-usage-cache-help').innerText(), /不会启动扫描/);
    await page.screenshot({ path: path.join(artifacts, 'dashboard-missing-today.png') });
    await page.setViewportSize({ width: 390, height: 900 });
    assert(await page.locator('.pl-usage-content').evaluate(node => node.scrollWidth <= node.clientWidth + 1));
    assert(await page.locator('.pl-usage-panel').evaluate(node => node.getBoundingClientRect().right <= innerWidth));
    await page.getByRole('button', { name: '关闭用量统计', exact: true }).click();
    await page.getByRole('button', { name: '刷新首页用量', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.pl-home-usage-status')?.textContent.includes('超过 24 小时'));
    assert.equal(await page.locator('.pl-home-usage-metric-value').first().innerText(), '--');
    assert.equal(await page.locator('.pl-home-usage-metric-value').nth(1).innerText(), '-- / --');
    assert.match(await page.locator('.pl-home-usage-cache-help').innerText(), /不会启动扫描/);
    console.log('PASS incomplete and stale warnings coexist; missing Today is unavailable rather than zero in both views');

    await page.evaluate(() => { window.data = { ...window.data, timezone: 'America/Los_Angeles', scannedAt: '2026-12-05T16:30:00Z', incomplete: false }; return window.home.refresh(); });
    assert.equal(await page.locator('.pl-home-usage-metric-value').first().innerText(), '125');
    await page.evaluate(() => { window.data.days[0].models[0] = { model:'zero',inputTokens:0,cachedInputTokens:0,outputTokens:0,costUsd:0 }; return window.home.refresh(); });
    assert.equal(await page.locator('.pl-home-usage-metric-value').first().innerText(), '0');
    assert.equal(await page.locator('.pl-home-usage-status').getAttribute('data-state'), 'normal');
    await page.evaluate(() => { window.home.dispose(); window.detail.dispose(); });
    assert.equal(await page.locator('.pl-home-usage, .pl-usage-overlay').count(), 0);
    assert.deepEqual(errors, []); assert.deepEqual(requests, []);
    console.log('PASS alternate timezone and genuine recorded zeros; cleanup; no runtime errors or network requests');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
