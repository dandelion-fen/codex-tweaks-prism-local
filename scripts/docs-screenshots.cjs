// Modified 2026-12-06: public documentation captures, using synthetic data only.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'docs/images');
const configKey = 'codex-tweaks:prism-local:v1';
const today = new Date().toISOString().slice(0, 10);
const snapshot = {
  schemaVersion: 1, status: 'ready', timezone: 'UTC', scannedAt: new Date().toISOString(),
  fetchedAt: new Date().toISOString(), incomplete: false,
  days: Array.from({ length: 30 }, (_, index) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (29 - index));
    return { date: date.toISOString().slice(0, 10), models: [
      { model: 'demo-model-a', inputTokens: 1200 + index * 97, cachedInputTokens: 400 + index * 31, outputTokens: 340 + index * 29, costUsd: 0.01 + index * 0.002 },
      { model: 'demo-model-b', inputTokens: 500 + index * 37, cachedInputTokens: 100, outputTokens: 160 + index * 13, costUsd: 0.005 + index * 0.001 },
    ] };
  }),
};

async function main() {
  await fs.mkdir(output, { recursive: true });
  const server = spawn(process.execPath, [path.join(root, 'scripts/preview-server.cjs')], {
    cwd: root, env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  });
  const stopped = new Promise(resolve => server.once('close', resolve));
  let browser, timer;
  try {
    const origin = await new Promise((resolve, reject) => {
      let output = '';
      timer = setTimeout(() => reject(new Error('Preview startup timed out')), 15000);
      server.on('error', reject);
      server.once('exit', code => reject(new Error(`Preview exited (${code})`)));
      server.stdout.on('data', value => {
        output += value;
        const match = output.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) resolve(match[0]);
      });
    });
    clearTimeout(timer);
    const options = { headless: true };
    if (process.env.CHROME_PATH) options.executablePath = process.env.CHROME_PATH;
    else if (process.platform === 'win32') options.executablePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
    browser = await chromium.launch(options);
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
    const errors = [], external = [];
    await context.route('**/*', async route => {
      const url = route.request().url();
      if (url === `${origin}/api/usage`) {
        await route.fulfill({ contentType: 'application/json', body: JSON.stringify(snapshot) });
      } else if (url.startsWith(`${origin}/`) || /^(data|blob):/.test(url)) {
        await route.continue();
      } else {
        external.push(url);
        await route.abort();
      }
    });
    await context.addInitScript(key => {
      localStorage.setItem(key, JSON.stringify({ version: 1, theme: 'obsidian', motion: false }));
    }, configKey);
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin);
    await page.waitForFunction(() => window.__prismReady && document.querySelector('.pl-open'));
    // Translate only the synthetic preview shell. The package's actual UI labels remain unchanged.
    await page.evaluate(() => {
      const labels = {
        '.demo-preview-label': 'ISOLATED PREVIEW', '.demo-thread-header h1': 'Keyboard navigation for the command menu',
        '.demo-thread-meta': 'Synthetic conversation · 3 files', '.demo-user-bubble': 'Add keyboard navigation to the command menu and cover it with regression tests.',
        '.demo-response p': 'Check search behavior and focus handling, then add arrow navigation and Enter confirmation.',
        '.demo-response-note': 'Sample transcript for documentation. No real account or chat data.',
        '.demo-breadcrumb': 'prism_codex / Keyboard navigation', '.demo-host-mode': 'Toggle native brightness',
        '.demo-side-footer': 'Local preview · Prism for Codex', '.demo-new-chat': 'New chat +',
      };
      for (const [selector, text] of Object.entries(labels)) document.querySelectorAll(selector).forEach(node => { node.textContent = text; });
      const badge = document.createElement('div');
      badge.textContent = 'SIMULATED WORKSPACE · SYNTHETIC DATA';
      Object.assign(badge.style, { position: 'fixed', top: '8px', left: '50%', transform: 'translateX(-50%)', zIndex: '2147483647', font: '10px system-ui', letterSpacing: '.06em', color: '#9ca3af', pointerEvents: 'none' });
      document.body.append(badge);
    });
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await settle();
    await page.screenshot({ path: path.join(output, 'workspace-dark.png') });
    await page.locator('.pl-dock').screenshot({ path: path.join(output, 'toolbar.png') });
    await page.getByRole('button', { name: 'Prism Local 外观', exact: true }).click();
    await settle();
    await page.screenshot({ path: path.join(output, 'settings.png') });
    await page.getByRole('tab', { name: '背景', exact: true }).click();
    const sampleImage = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1200; canvas.height = 800;
      const ctx = canvas.getContext('2d');
      const gradient = ctx.createLinearGradient(0, 0, 1200, 800);
      gradient.addColorStop(0, '#162a4a'); gradient.addColorStop(1, '#6c456e');
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1200, 800);
      ctx.fillStyle = '#ffffff'; ctx.font = '48px system-ui';
      ctx.fillText('LOCAL DEMO IMAGE', 90, 400);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await page.getByLabel('选择本地背景图片', { exact: true }).setInputFiles({
      name: 'synthetic-wallpaper.png', mimeType: 'image/png', buffer: Buffer.from(sampleImage, 'base64'),
    });
    await page.waitForFunction(() => document.querySelector('.pl-filename')?.textContent.includes('synthetic-wallpaper'));
    await settle();
    await page.screenshot({ path: path.join(output, 'settings-background.png') });
    await page.getByRole('button', { name: '移除背景图片', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.pl-preview')?.style.backgroundImage === 'none');
    await page.getByRole('tab', { name: '更多', exact: true }).click();
    await settle();
    await page.screenshot({ path: path.join(output, 'settings-more.png') });
    await page.getByRole('button', { name: '关闭外观设置', exact: true }).click();
    await page.evaluate(async () => {
      for (const [index, colors] of [[0, ['#17395b', '#638ba9']], [1, ['#34325c', '#b984a1']], [2, ['#154e49', '#81ae91']]]) {
        const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 800;
        const ctx = canvas.getContext('2d'); const gradient = ctx.createLinearGradient(0, 0, 1200, 800);
        gradient.addColorStop(0, colors[0]); gradient.addColorStop(1, colors[1]);
        ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1200, 800);
        ctx.fillStyle = '#ffffff'; ctx.font = '44px system-ui'; ctx.fillText(`SYNTHETIC WALLPAPER ${index + 1}`, 65, 400);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        const record = await window.__prism.storage.prepareWallpaper(new File([blob], `Demo wallpaper ${index + 1}.png`, {type: 'image/png'}));
        await window.__prism.storage.saveRandomWallpaper(record, {category: 'fj'});
      }
      window.__prism.start();
    });
    await page.getByRole('button', {name:'展开随机壁纸记录', exact:true}).click();
    await page.locator('.pl-history-item').nth(2).waitFor();
    await settle();
    await page.screenshot({path:path.join(output,'wallpaper-history.png')});
    await page.keyboard.press('Escape');
    await page.evaluate(async () => {
      await window.__prism.storage.removeWallpaper();
    });
    await page.evaluate(key => {
      window.__prism.stop();
      localStorage.setItem(key, JSON.stringify({ version: 1, theme: 'crystal', motion: false }));
      window.__prism.start();
    }, configKey);
    await settle();
    await page.screenshot({ path: path.join(output, 'workspace-light.png') });
    await page.evaluate(key => {
      window.__prism.stop();
      localStorage.setItem(key, JSON.stringify({ version: 1, theme: 'obsidian', motion: false }));
      window.__prism.start();
      window.__prism.showHome(true);
    }, configKey);
    await page.waitForSelector('.pl-home-usage-metrics');
    await page.evaluate(() => {
      const title = document.querySelector('.demo-home h1');
      if (title) title.textContent = 'What would you like to build in prism_codex?';
    });
    await settle();
    await page.screenshot({ path: path.join(output, 'home-usage.png') });
    await page.getByRole('group', { name: '首页用量日期范围', exact: true }).getByRole('button', { name: '今天', exact: true }).click();
    await settle();
    await page.screenshot({ path: path.join(output, 'home-today.png') });
    await page.getByRole('button', { name: '打开详细用量统计', exact: true }).click();
    await page.waitForSelector('.pl-usage-table tbody tr');
    await settle();
    await page.screenshot({ path: path.join(output, 'usage-dashboard.png') });
    await page.getByLabel('日期范围', { exact: true }).selectOption('today');
    await settle();
    await page.screenshot({ path: path.join(output, 'usage-today.png') });
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    console.log('PASS 11 documentation screenshots: isolated synthetic UI and generated local/history pictures, no real cache reads or external requests');
    await context.close();
  } finally {
    clearTimeout(timer);
    await browser?.close();
    if (server.exitCode === null) server.kill();
    await stopped;
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
