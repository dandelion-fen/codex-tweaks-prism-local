const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const artifacts = path.join(root, 'tests/artifacts/history-0.8');

async function main() {
  await fs.mkdir(artifacts, {recursive: true});
  const server = spawn(process.execPath, [path.join(root, 'scripts/preview-server.cjs')], {
    cwd: root, env: {...process.env, PORT: '0'}, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  });
  const stopped = new Promise(resolve => server.once('close', resolve));
  let browser, timer;
  try {
    const origin = await new Promise((resolve, reject) => {
      let output = '';
      timer = setTimeout(() => reject(new Error('Preview startup timed out')), 15000);
      server.on('error', reject); server.once('exit', code => reject(new Error(`Preview exited: ${code}`)));
      server.stdout.on('data', chunk => { output += chunk; const match = output.match(/http:\/\/127\.0\.0\.1:\d+/); if (match) resolve(match[0]); });
    }); clearTimeout(timer);
    const launchOptions = {headless: true};
    if (process.env.CHROME_PATH) launchOptions.executablePath = process.env.CHROME_PATH;
    else if (process.platform === 'win32') launchOptions.executablePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
    browser = await chromium.launch(launchOptions);
    const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
    const page = await context.newPage(); page.setDefaultTimeout(12000);
    const errors = [], external = []; let requests = 0, payload;
    page.on('pageerror', error => errors.push(error.message));
    await context.route('**/*', async route => {
      const url = route.request().url();
      if (url === `${origin}/api/wallpaper`) {
        requests++; await route.fulfill({contentType: 'application/json', body: JSON.stringify(payload)});
      } else if (url === `${origin}/api/usage`) {
        await route.fulfill({contentType: 'application/json', body: JSON.stringify({schemaVersion: 1, status: 'unavailable', days: []})});
      } else if (url.startsWith(`${origin}/`) || /^(blob|data):/.test(url)) await route.continue();
      else { external.push(url); await route.abort(); }
    });
    await page.goto(origin); await page.waitForFunction(() => window.__prismReady);
    const fixtures = await page.evaluate(() => ['#4c74a8', '#976ea3', '#4f947b'].map((color, i) => {
      const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 360;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = color; ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = '#fff'; ctx.font = '30px sans-serif'; ctx.fillText(`DEMO ${i + 1}`, 40, 100);
      return canvas.toDataURL('image/png').split(',')[1];
    }));
    await page.evaluate(async base64 => {
      const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
      await window.__prism.storage.saveWallpaper(await window.__prism.storage.prepareWallpaper(new File([blob], 'local-original.png', {type: 'image/png'})));
      window.__prism.start();
    }, fixtures[0]);
    const toggle = page.getByRole('button', {name: '展开随机壁纸记录', exact: true});
    const random = page.getByRole('button', {name: '随机换一张背景', exact: true});
    const panel = page.getByRole('dialog', {name: '随机壁纸记录', exact: true});
    const count = () => page.evaluate(async () => (await window.__prism.storage.readRandomHistory()).length);
    await toggle.click(); await panel.getByText('还没有随机记录。', {exact: false}).waitFor();
    assert.equal(requests, 0); await page.keyboard.press('Escape');
    assert(await toggle.evaluate(node => node === document.activeElement));
    console.log('PASS explicit toggle, empty state, Escape and focus without network');

    for (let i = 1; i <= 2; i++) {
      payload = {mimeType: 'image/png', base64: fixtures[i], name: `history-demo-${i}.png`};
      await random.click();
      await page.waitForFunction(name => document.querySelector('.pl-photo')?.style.backgroundImage.includes('blob:') &&
        document.querySelector('.pl-dock-notice')?.textContent.includes('栗次元背景已更换'), payload.name);
    }
    assert.equal(requests, 2); assert.equal(await count(), 2);
    await page.mouse.move(20, 20);
    await random.hover(); await panel.waitFor({state: 'visible'}); await panel.locator('.pl-history-item').first().waitFor();
    await panel.getByText('history-demo-1.png', {exact: true}).hover();
    await page.waitForTimeout(320); assert(await panel.isVisible(), 'moving to the panel must keep it open');
    await page.screenshot({path: path.join(artifacts, 'desktop-history.png')});
    await panel.getByText('history-demo-1.png', {exact: true}).click();
    await page.waitForFunction(() => document.querySelector('.pl-dock-notice')?.textContent.includes('已切回'));
    assert.equal(requests, 2);
    assert.equal(await page.evaluate(async () => (await window.__prism.storage.readWallpaper()).name), 'history-demo-1.png');
    assert.equal(await page.evaluate(async () => (await window.__prism.storage.readLocalWallpaper()).name), 'local-original.png');
    console.log('PASS click downloads once; hover records restore an old image offline without changing local backup');

    await toggle.click(); await panel.locator('.pl-history-item[aria-pressed="true"]').waitFor();
    await page.locator('.demo-thread-header h1').click(); assert(await panel.isHidden());
    await random.focus(); await page.keyboard.press('ArrowDown');
    await panel.locator('.pl-history-item').first().waitFor();
    await page.waitForFunction(() => document.activeElement?.classList.contains('pl-history-item'));
    await page.keyboard.press('Escape'); assert(await random.evaluate(node => node === document.activeElement));
    await page.reload(); await page.waitForFunction(() => window.__prismReady);
    assert.equal(await count(), 2); assert.equal(requests, 2);
    await toggle.click(); await panel.locator('.pl-history-current').waitFor(); await page.keyboard.press('Escape');
    console.log('PASS keyboard access, outside dismissal, current marker and persisted history after reload');

    payload = {mimeType: 'image/png', base64: fixtures[2], name: 'history-demo-2.png'};
    await random.click();
    await page.waitForFunction(() => document.querySelector('.pl-dock-notice')?.textContent.includes('栗次元背景已更换'));
    assert.equal(await count(), 2, 'identical downloaded image bytes must not create duplicates');

    const failure = await page.evaluate(async base64 => {
      const storage = window.__prism.storage;
      const before = await storage.readWallpaper(), history = await storage.readRandomHistory();
      const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
      const prepared = await storage.prepareWallpaper(new File([blob], 'quota-test.png', {type:'image/png'}));
      const original = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(value, key) {
        if (key === 'random-history') throw new DOMException('quota fixture', 'QuotaExceededError');
        return original.call(this, value, key);
      };
      let rejected = false;
      try { await storage.saveRandomWallpaper(prepared); } catch { rejected = true; }
      finally { IDBObjectStore.prototype.put = original; }
      const after = await storage.readWallpaper(), afterHistory = await storage.readRandomHistory();
      const controller = new AbortController(); controller.abort();
      let cancelled = false;
      try { await storage.saveRandomWallpaper(prepared, {signal: controller.signal}); } catch (e) { cancelled = e.name === 'AbortError'; }
      return {rejected, unchanged: before.historyId === after.historyId && history.map(i => i.id).join() === afterHistory.map(i => i.id).join(), cancelled};
    }, fixtures[0]);
    assert.deepEqual(failure, {rejected: true, unchanged: true, cancelled: true});
    console.log('PASS duplicate suppression, quota rollback and aborted commits preserve wallpaper/history');

    const retained = await page.evaluate(async () => {
      const storage = window.__prism.storage; let first;
      for (let i = 0; i < 31; i++) {
        const canvas = document.createElement('canvas'); canvas.width = 16; canvas.height = 16;
        const ctx = canvas.getContext('2d'); ctx.fillStyle = `rgb(${i * 7},${i * 3},100)`; ctx.fillRect(0, 0, 16, 16);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        const saved = await storage.saveRandomWallpaper(await storage.prepareWallpaper(new File([blob], `bounded-${i}.png`, {type: 'image/png'})));
        if (!i) first = saved.historyId;
      }
      const history = await storage.readRandomHistory();
      let removedCannotRestore = false;
      try { await storage.restoreRandomWallpaper(first); } catch { removedCannotRestore = true; }
      const newest = history[0]; await storage.restoreRandomWallpaper(newest.id);
      const db = await new Promise((resolve,reject) => {const r = indexedDB.open('codex-tweaks-prism-local',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
      const keys = await new Promise((resolve,reject) => {const tx=db.transaction('images');const r=tx.objectStore('images').getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);}); db.close();
      return {count: history.length, newest: newest.name, removedCannotRestore, imageRecords: keys.filter(key => String(key).startsWith('random-history:')).length};
    });
    assert.deepEqual(retained, {count:30, newest:'bounded-30.png', removedCannotRestore:true, imageRecords:30});
    console.log('PASS 30-image retention removes both old metadata and blobs and refuses missing records');

    await page.evaluate(() => {window.__prism.stop(); const cfg = JSON.parse(localStorage.getItem('codex-tweaks:prism-local:v1')); cfg.theme='crystal'; localStorage.setItem('codex-tweaks:prism-local:v1', JSON.stringify(cfg)); window.__prism.start(); window.__prism.showHome();});
    await page.setViewportSize({width:390,height:844});
    await toggle.click(); await panel.locator('.pl-history-item').first().waitFor();
    const bounds = await panel.evaluate(node => {const b=node.getBoundingClientRect();return b.left>=0&&b.top>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&node.scrollWidth<=node.clientWidth+1;});
    assert(bounds); await page.screenshot({path:path.join(artifacts,'mobile-light-history.png')});
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Prism Local 外观',exact:true}).click();
    await page.getByRole('tab',{name:'背景',exact:true}).click();
    await page.getByRole('button',{name:'查看随机壁纸记录',exact:true}).click(); await panel.locator('.pl-history-item').first().waitFor();
    await panel.locator('.pl-history-item').nth(1).click();
    assert(await page.getByRole('dialog',{name:'Prism Local 外观设置',exact:true}).isVisible());
    await page.evaluate(() => window.__prism.stop());
    assert.equal(await page.locator('.pl-history').count(),0);
    console.log('PASS narrow/light/new-chat placement, background-tab access and disposal cleanup');

    // Simulate upgrading from the old current-image-only storage.
    await page.evaluate(async () => {
      const db=await new Promise(resolve=>{const r=indexedDB.open('codex-tweaks-prism-local',1);r.onsuccess=()=>resolve(r.result);});
      await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');const store=tx.objectStore('images');
        const current=store.get('wallpaper');current.onsuccess=()=>{const record=current.result;delete record.historyId;store.put(record,'wallpaper');};
        const keys=store.getAllKeys();keys.onsuccess=()=>keys.result.filter(k=>String(k).startsWith('random-history')).forEach(k=>store.delete(k));
        tx.oncomplete=resolve;tx.onabort=reject;});db.close();
    });
    const migrated = await count(); assert.equal(migrated,1);
    assert.equal(await page.evaluate(async () => (await window.__prism.storage.readLocalWallpaper()).name),'local-original.png');
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('PASS legacy current random image migration without network or overwriting the local backup');
    const touchContext = await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
    const touch = await touchContext.newPage();
    await touch.goto(origin); await touch.waitForFunction(()=>window.__prismReady);
    await touch.getByRole('button',{name:'展开随机壁纸记录',exact:true}).tap();
    await touch.getByRole('dialog',{name:'随机壁纸记录',exact:true}).getByText('还没有随机记录。',{exact:false}).waitFor();
    await touch.getByRole('button',{name:'关闭随机壁纸记录',exact:true}).tap();
    assert(await touch.getByRole('dialog',{name:'随机壁纸记录',exact:true}).isHidden());
    await touchContext.close();
    console.log('PASS touch opens records independently of hover and random download');
    await context.close();
  } finally {clearTimeout(timer);await browser?.close();if(server.exitCode===null)server.kill();await stopped;}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
