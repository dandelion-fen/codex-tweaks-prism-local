const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs/promises");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const artifacts = path.join(__dirname, "artifacts", "mascots");
const key = "codex-tweaks:prism-local:v1";

async function main() {
  const launch = { headless: true };
  if (process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
  else if (process.platform === "win32") launch.executablePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
  const browser = await chromium.launch(launch);
  try {
    await fs.mkdir(artifacts, { recursive: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [], external = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:/, route => { external.push(route.request().url()); return route.abort(); });
    await page.clock.install();
    await page.addInitScript(() => {
      window.__mascotPaints = 0;
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function(...args) {
        if (this.canvas.closest(".pl-mascots")) window.__mascotPaints++;
        return clear.apply(this, args);
      };
    });
    await page.goto(pathToFileURL(path.join(root, "preview/index.html")).href);
    await page.waitForFunction(() => window.__prismReady);
    const stage = page.locator(".pl-mascots");
    async function visible() {
      await page.waitForFunction(() => document.querySelector(".pl-mascots")?.hidden === false);
    }
    async function configure(patch) {
      await page.evaluate(({ key, patch }) => {
        const old = JSON.parse(localStorage.getItem(key) || "{}");
        window.__prism.stop(); localStorage.setItem(key, JSON.stringify({ ...old, ...patch })); window.__prism.start();
      }, { key, patch });
    }
    const paints = () => page.evaluate(() => window.__mascotPaints);
    const frames = () => page.locator(".pl-mascot canvas").evaluateAll(nodes => nodes.map(node => node.toDataURL()));
    await visible();
    assert.equal(await page.locator(".pl-mascot").count(), 2);
    assert.equal(await stage.evaluate(node => getComputedStyle(node).pointerEvents), "none");
    assert(await page.locator(".pl-mascot canvas").first().evaluate(node => node.getContext("2d").getImageData(0, 0, 20, 19).data.some((v, i) => i % 4 === 3 && v > 0)));
    const cat = page.getByRole("button", { name: "抚摸小喵", exact: true });
    await cat.click();
    assert.equal(await stage.getAttribute("data-pose"), "pet");
    await page.screenshot({ path: path.join(artifacts, "companions-workspace.png") });
    const composer = page.locator("#composer");
    const cropped = await composer.boundingBox();
    await page.screenshot({ path: path.join(artifacts, "companions-closeup.png"),
      clip: { x: cropped.x, y: cropped.y - 84, width: cropped.width, height: Math.min(cropped.height + 90, 900 - cropped.y + 84) } });
    console.log("PASS visible pixel companions, transparent overlay and click-to-pet");
    const rail = await stage.boundingBox();
    await page.locator(".pl-dock").evaluate((node, rail) => {
      node.style.cssText = "position:fixed!important;left:" + (rail.x + 50) + "px!important;top:" + (rail.y + 12) +
        "px!important;right:auto!important;bottom:auto!important";
    }, rail);
    await page.waitForFunction(() => {
      const d = document.querySelector(".pl-dock").getBoundingClientRect();
      return [...document.querySelectorAll('.pl-mascot')].every(node => {
        const r = node.getBoundingClientRect(); return r.right <= d.left - 5 || r.left >= d.right + 5;
      });
    });
    await page.getByRole("button", { name: "展开随机壁纸记录", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.locator(".pl-dock").evaluate(node => node.removeAttribute("style"));
    console.log("PASS companion avoidance keeps toolbar history arrow clickable at the same rail height");

    // Real hit testing must still reach Codex controls and preserve its input.
    const input = page.getByRole("textbox", { name: "预览输入框", exact: true });
    await input.fill("Synthetic companion regression input");
    assert.equal(await input.inputValue(), "Synthetic companion regression input");
    await page.clock.fastForward(1500);
    await input.fill("Still editable");
    assert.equal(await stage.getAttribute("data-pose"), "typing");
    await page.getByRole("button", { name: "预览发送", exact: true }).click();
    await page.getByRole("button", { name: "添加附件", exact: true }).click();
    await page.clock.fastForward(1500);
    console.log("PASS typing reaction, send and attachment hit targets");
    await page.evaluate(() => document.querySelector('.sidebar-item[aria-current="page"]').setAttribute("data-sidebar-indicator", "working"));
    await page.waitForFunction(() => document.querySelector(".pl-mascots").dataset.pose === "working");
    await page.evaluate(() => document.querySelector('.sidebar-item[aria-current="page"]').setAttribute("data-sidebar-indicator", "approval"));
    await page.waitForFunction(() => document.querySelector(".pl-mascots").dataset.activity === "waiting");
    await page.evaluate(() => document.querySelector('.sidebar-item[aria-current="page"]').removeAttribute("data-sidebar-indicator"));
    await page.waitForFunction(() => document.querySelector(".pl-mascots").dataset.activity === "idle");
    console.log("PASS verified native working/waiting indicators and conservative idle fallback");

    const crab = page.getByRole("button", { name: "抚摸小蟹", exact: true });
    const beforeDrag = await cat.boundingBox(), box = beforeDrag, crabBefore = await crab.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down(); await page.mouse.move(box.x - 180, box.y + box.height / 2, { steps: 8 }); await page.mouse.up();
    const afterDrag = await cat.boundingBox();
    assert(afterDrag.x < beforeDrag.x - 60);
    assert(Math.abs((await crab.boundingBox()).x - crabBefore.x) < 1);
    const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).mascotCatPosition, key);
    assert(saved >= 0 && saved < 80);
    await cat.focus(); await page.keyboard.press("End");
    assert((await page.evaluate(key => JSON.parse(localStorage.getItem(key)).mascotCatPosition, key)) > saved);
    assert(await cat.evaluate(node => {
      const cat = node.getBoundingClientRect(), dock = document.querySelector('.pl-dock').getBoundingClientRect();
      return cat.bottom <= dock.top - 5 || cat.top >= dock.bottom + 5 || cat.right <= dock.left - 5 || cat.left >= dock.right + 5;
    }));
    await page.keyboard.press("Home");
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).mascotCatPosition, key), 0);
    console.log("PASS independent bounded dragging, stationary partner and keyboard persistence");

    async function dragToHead(rider, base, baseKind) {
      const r = await rider.boundingBox(), b = await base.boundingBox();
      const scale = r.width / 20;
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down();
      await page.mouse.move(b.x + r.width / 2, b.y + (baseKind === 'cat' ? 7 : 8) * scale - 18 * scale + r.height / 2, { steps: 10 });
      assert.equal(await base.getAttribute('data-drop-target'), 'true');
      await page.mouse.up();
    }
    await dragToHead(cat, crab, 'clawd');
    assert.equal(await stage.getAttribute('data-stack'), 'cat-on-clawd');
    const stackedCat = await cat.boundingBox(), stackedCrab = await crab.boundingBox();
    assert(Math.abs(stackedCat.x - stackedCrab.x) < 1);
    assert(Math.abs(stackedCat.y + 54 - stackedCrab.y - 24) < 1);
    await page.reload(); await visible();
    assert.equal(await stage.getAttribute('data-stack'), 'cat-on-clawd');
    const carry = await crab.boundingBox(), riderBefore = await cat.boundingBox();
    await page.mouse.move(carry.x + carry.width / 2, carry.y + carry.height / 2); await page.mouse.down();
    await page.mouse.move(carry.x - 110, carry.y + carry.height / 2, { steps: 8 }); await page.mouse.up();
    const carried = await cat.boundingBox();
    assert(carried.x < riderBefore.x - 60); assert.equal(await stage.getAttribute('data-stack'), 'cat-on-clawd');
    const dismount = await cat.boundingBox(), baseBefore = await crab.boundingBox();
    await page.mouse.move(dismount.x + dismount.width / 2, dismount.y + dismount.height / 2); await page.mouse.down();
    await page.mouse.move(dismount.x + 180, baseBefore.y + dismount.height / 2, { steps: 8 }); await page.mouse.up();
    assert.equal(await stage.getAttribute('data-stack'), 'none');
    assert(Math.abs((await cat.boundingBox()).y - (await crab.boundingBox()).y) < 1);
    await dragToHead(crab, cat, 'cat');
    assert.equal(await stage.getAttribute('data-stack'), 'clawd-on-cat');
    await page.screenshot({path: path.join(artifacts, 'companions-winter-stacked.png'),
      clip: {x:cropped.x,y:cropped.y-120,width:cropped.width,height:cropped.height+125}});
    await crab.focus(); await page.keyboard.press('ArrowDown');
    assert.equal(await stage.getAttribute('data-stack'), 'none');
    await page.keyboard.press('ArrowUp'); assert.equal(await stage.getAttribute('data-stack'), 'clawd-on-cat');
    await page.keyboard.press('ArrowDown');
    console.log('PASS both head-stack orders, head-target feedback, carrying, dismount, reload and accessible stack controls');

    // Cancelling a captured pointer must restore the prior arrangement and never save a half-drag.
    const cancelBefore = await cat.boundingBox(), savedBefore = await page.evaluate(key => localStorage.getItem(key), key);
    await page.mouse.move(cancelBefore.x + 30, cancelBefore.y + 25); await page.mouse.down();
    await page.mouse.move(cancelBefore.x - 80, cancelBefore.y - 60, {steps: 4});
    await cat.dispatchEvent('pointercancel', {pointerId:1}); await page.mouse.up();
    await page.waitForFunction(() => !document.querySelector('[data-dragging]'));
    assert.equal(await page.evaluate(key => localStorage.getItem(key), key), savedBefore);
    assert(Math.abs((await cat.boundingBox()).x - cancelBefore.x) < 1);
    console.log('PASS pointer cancellation restores arrangement without saving transient state');

    await page.clock.setSystemTime(new Date(2026, 11, 10, 12));
    await configure({mascotSeason:'auto',mascotStack:'cat-on-clawd'}); await visible();
    assert.equal(await stage.getAttribute('data-season'), 'winter');
    assert(await page.locator('.pl-season-ridge').isVisible());
    assert.equal(await page.locator('.pl-season-particles').evaluate(node => getComputedStyle(node).pointerEvents), 'none');
    const weatherFrame = () => page.locator('.pl-season-particles').evaluate(node => node.toDataURL());
    const snow = await weatherFrame(); await page.clock.fastForward(1000); assert.notEqual(await weatherFrame(), snow);
    await page.screenshot({path:path.join(artifacts,'companions-winter-stacked.png'),
      clip:{x:cropped.x,y:cropped.y-120,width:cropped.width,height:cropped.height+125}});
    for (const [month,season] of [[2,'spring'],[5,'summer'],[8,'autumn']]) {
      await page.clock.setSystemTime(new Date(2026, month, 10, 12));
      await configure({mascotSeason:'auto'}); await visible(); assert.equal(await stage.getAttribute('data-season'),season);
      assert(await page.locator('.pl-season-ridge').isHidden());
    }
    await configure({mascotSeason:'winter'}); await visible(); assert.equal(await stage.getAttribute('data-season'),'winter');
    await configure({mascotSeason:'off'}); await visible();
    assert(await page.locator('.pl-season-ridge').isHidden()); assert(await page.locator('.pl-season-particles').isHidden());
    await configure({mascotSeason:'winter',mascotStack:'none'}); await visible();
    console.log('PASS automatic local-month seasons, winter ridge, moving snowfall, explicit override and off without hit interception');

    await page.getByRole("button", { name: "Prism Local 外观", exact: true }).click();
    await page.waitForFunction(() => document.querySelector(".pl-mascots").hidden);
    await page.getByRole("switch", { name: "显示像素小伙伴", exact: true }).uncheck();
    await page.getByRole("switch", { name: "显示像素小伙伴", exact: true }).check();
    await page.getByLabel('伙伴叠放', {exact:true}).selectOption('cat-on-clawd');
    await page.getByLabel('季节装饰', {exact:true}).selectOption('spring');
    await page.getByLabel("伙伴组合", { exact: true }).selectOption("cat");
    await page.getByRole("button", { name: "关闭外观设置", exact: true }).click();
    await visible(); assert.equal(await page.locator(".pl-mascot").count(), 1);
    await page.reload(); await visible();
    assert.equal(await page.locator(".pl-mascot").count(), 1);
    assert.equal(await stage.getAttribute('data-season'),'spring'); assert.equal(await stage.getAttribute('data-stack'),'none');
    console.log("PASS settings/dialog yield, single cat and reload persistence");

    await page.evaluate(() => window.__prism.showHome(true));
    await visible();
    await page.waitForFunction(() => {
      const s = document.querySelector(".pl-mascots").getBoundingClientRect();
      const c = document.querySelector(".demo-home-composer").getBoundingClientRect();
      return Math.abs(s.bottom - c.top - 3) < 1;
    });
    await page.setViewportSize({ width: 390, height: 844 }); await visible();
    await page.waitForFunction(() => {
      const r = document.querySelector(".pl-mascots").getBoundingClientRect();
      const c = document.querySelector(".demo-home-composer").getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && Math.abs(r.bottom - c.top - 3) < 1;
    });
    assert(await stage.evaluate(node => {
      const r = node.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0;
    }));
    await page.getByRole("textbox", { name: "首页输入框", exact: true }).fill("Synthetic mobile input");
    await page.getByRole("button", { name: "首页预览发送", exact: true }).click();
    await page.screenshot({ path: path.join(artifacts, "companions-mobile.png") });
    console.log("PASS new-chat attachment, narrow viewport and mobile controls");

    await page.setViewportSize({ width: 1280, height: 900 });
    await configure({ mascotMode: "duo", mascotInteractive: false, mascotPosition: 80, mascotStack:'none',mascotSeason:'winter' });
    await visible();
    assert.equal(await page.locator(".pl-mascot").first().evaluate(node => getComputedStyle(node).pointerEvents), "none");
    assert.equal(await page.locator(".pl-mascot").first().getAttribute("tabindex"), "-1");
    await configure({ mascotInteractive: true, motion: false }); await visible();
    const still = await frames(); await page.clock.fastForward(4000); assert.deepEqual(await frames(), still);
    const stillWeather = await weatherFrame(); await page.clock.fastForward(4000); assert.equal(await weatherFrame(), stillWeather);
    await configure({ motion: true }); await visible();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => document.querySelector(".pl-mascots").dataset.pose === "idle");
    const reduced = await frames(); await page.clock.fastForward(4000); assert.deepEqual(await frames(), reduced);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    const blurred = await paints(); await page.clock.fastForward(4000); assert.equal(await paints(), blurred);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.clock.fastForward(31000);
    await page.waitForFunction(() => document.querySelector(".pl-mascots").dataset.pose === "sleep");
    const sleeping = await paints(); await page.clock.fastForward(60000); assert.equal(await paints(), sleeping);
    await page.getByRole("textbox", { name: "首页输入框", exact: true }).fill("Wake");
    assert.equal(await stage.getAttribute("data-pose"), "typing");
    console.log("PASS decorative mode, motion preferences, blur suspension and zero-animation sleep/wake");

    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForFunction(() => document.querySelector(".pl-mascots").hidden);
    const hidden = await paints(); await page.clock.fastForward(10000); assert.equal(await paints(), hidden);
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); });
    await visible();
    await configure({ paused: true });
    assert(await stage.isHidden());
    await configure({ paused: false }); await visible();
    await page.evaluate(() => document.querySelector(".demo-home-composer").remove());
    await page.waitForFunction(() => document.querySelector(".pl-mascots").hidden);
    await page.evaluate(() => window.__prism.stop());
    assert.equal(await page.locator(".pl-mascots, .pl-mascot").count(), 0);
    const disposed = await paints(); await page.clock.fastForward(5000); assert.equal(await paints(), disposed);
    assert.deepEqual(errors, []); assert.deepEqual(external, []);
    console.log("PASS visibility/pause/detach/cleanup and no external requests or page errors");
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
