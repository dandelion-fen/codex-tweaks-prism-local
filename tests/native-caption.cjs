const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { build } = require('esbuild');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), out = path.join(__dirname, 'artifacts/native-caption');
async function main() {
  await fs.mkdir(out, { recursive: true });
  await build({ stdin: { resolveDir: root, contents: `
    import {activate} from './src/index.js';
    import {createNativeAppearance} from './src/native-appearance.js';
    const writes=[];
    let configured=localStorage.getItem('fixture-native-theme')||undefined;
    const paint=()=>document.documentElement.dataset.theme=configured==='dark'?'dark':'light';paint();
    const settings={async read(key){if(key!=='appearanceTheme')throw Error('unexpected-key');return {configured,effective:configured||'system'};},
      async write(key,value){if(key!=='appearanceTheme'||!['system','dark','light'].includes(value))throw Error('invalid-write');writes.push(value);configured=value;localStorage.setItem('fixture-native-theme',value);paint();}};
    const nativeAppearance=createNativeAppearance({loadSettings:async()=>settings,storage:localStorage,locks:navigator.locks});
    const cleanup=activate({nativeAppearance});
    window.__captionFixture={writes,get configured(){return configured||'system';},get status(){return nativeAppearance.status;},
      stop:()=>cleanup(),external(value){configured=value;localStorage.setItem('fixture-native-theme',value);paint();}};
  ` }, bundle: true, format: 'iife', target: 'chrome120', outfile: path.join(out, 'fixture.js') });
  const shell = (await fs.readFile(path.join(root, 'preview/index.html'), 'utf8'))
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/href="\.\/shell.css"/, `href="${pathToFileURL(path.join(root, 'preview/shell.css')).href}"`)
    .replace(/<link[^>]*preview\.css[^>]*>/g, '')
    .replace('</head>', '<link rel="stylesheet" href="fixture.css"></head>')
    .replace('</body>', '<script src="fixture.js"></script></body>');
  await fs.writeFile(path.join(out, 'index.html'), shell);
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH }
    : process.platform === 'win32' ? { executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' } : {}) });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [], external = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => { external.push(route.request().url()); return route.abort(); });
    await page.goto(pathToFileURL(path.join(out, 'index.html')).href);
    const ready = () => page.waitForFunction(() => window.__captionFixture && document.querySelector('.pl-open'));
    const mode = value => page.waitForFunction(value => window.__captionFixture.configured === value, value);
    const open = () => page.getByRole('button', { name: 'Prism Local 外观', exact: true }).click();
    const theme = name => page.getByRole('button', { name, exact: true }).click();
    await ready(); await open(); await theme('黑曜石 Obsidian Dark'); await mode('dark');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    assert.equal(await page.locator('html').getAttribute('data-codex-tweaks-prism-mode'), 'dark');
    const toggle = page.getByRole('switch', { name: '窗口按钮随主题适配', exact: true });
    await toggle.uncheck(); await mode('system');
    await toggle.check(); await mode('dark');
    await theme('日光水晶 Daylight Crystal'); await mode('light');
    await theme('暖炭灰 Warm Charcoal'); await mode('dark');
    await page.getByRole('button', { name: '关闭外观设置', exact: true }).click();
    await page.getByRole('button', { name: '暂停视觉效果', exact: true }).click(); await mode('system');
    await page.getByRole('button', { name: '恢复视觉效果', exact: true }).click(); await mode('dark');
    await open(); await theme('跟随系统 Automatic'); await mode('system');
    await page.waitForFunction(() => document.documentElement.getAttribute('data-codex-tweaks-prism-mode') === 'light');
    await theme('黑曜石 Obsidian Dark'); await mode('dark');
    // Reload with the persistent host mode still dark, as happens with a native
    // Electron setting. Recovery must retain the original system baseline.
    await page.reload(); await ready(); await mode('dark');
    await page.evaluate(() => window.__captionFixture.stop()); await mode('system');
    assert.equal(await page.locator('[data-codex-tweaks-prism-root]').count(), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('prism:native-appearance:v1')), null);
    await page.reload(); await ready(); await mode('dark');
    await page.evaluate(() => window.__captionFixture.external('system'));
    await open(); await theme('日光水晶 Daylight Crystal');
    await page.waitForFunction(() => window.__captionFixture.status === 'user-changed');
    assert.equal(await page.evaluate(() => window.__captionFixture.configured), 'system');
    await page.evaluate(() => window.__captionFixture.stop()); await mode('system');
    assert.deepEqual(errors, []); assert.deepEqual(external, []);
    console.log('PASS native caption integration: theme controls, toggle, pause/resume, automatic mode, host-theme feedback, reload recovery, external-user precedence and awaited cleanup; no external requests/page errors.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
