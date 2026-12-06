const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const origin = process.env.PRISM_PREVIEW_URL || "http://127.0.0.1:4387";
const artifacts = path.join(__dirname, "artifacts", "power-0.4");

async function main() {
  await fs.mkdir(artifacts, {recursive: true});
  const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe"});
  const page = await browser.newPage({viewport: {width: 1280, height: 900}});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url.startsWith(origin + "/") || /^(data|blob):/.test(url)) return route.continue();
    errors.push("Unexpected request: " + url); return route.abort();
  });
  const row = '.sidebar-item[aria-current="page"]';
  const beam = '.pl-power-beam';
  const rim = '.pl-rim-light';
  async function open(tab) {
    if (!await page.locator('.pl-panel').count()) await page.getByRole("button", {name: "Prism Local 外观", exact: true}).click();
    await page.getByRole("tab", {name: tab, exact: true}).click();
  }
  async function close() { await page.getByRole("button", {name: "关闭外观设置", exact: true}).click(); }
  async function indicator(value) {
    await page.locator(row).evaluate((node, value) => value ? node.setAttribute("data-sidebar-indicator", value) : node.removeAttribute("data-sidebar-indicator"), value);
  }
  async function hasPixels(selector) {
    return page.locator(selector).evaluate(canvas => {
      const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      let count = 0; for (let i = 3; i < data.length; i += 4) if (data[i] > 5) count++;
      return count;
    });
  }
  try {
    await page.goto(origin); await page.waitForFunction(() => window.__prismReady);
    await page.evaluate(() => { window.__prism.stop(); localStorage.removeItem("codex-tweaks:prism-local:v1"); window.__prism.start(); });
    assert.equal(await page.locator(beam).isVisible(), false);
    await indicator("working");
    await page.waitForFunction(() => !document.querySelector('.pl-power-beam').hidden);
    await page.waitForTimeout(450);
    assert(await hasPixels(beam) > 100);
    assert.equal(await page.locator('.pl-sidebar-beam[data-activity="working"]').count(), 1);
    await page.getByLabel("预览输入框", {exact: true}).fill("native typing retained");
    assert.equal(await page.getByLabel("预览输入框", {exact: true}).inputValue(), "native typing retained");
    const bounds = await page.locator("#composer").boundingBox();
    await page.mouse.move(bounds.x + 35, bounds.y + 10);
    await page.waitForFunction(() => !document.querySelector('.pl-rim-light').hidden);
    assert(await hasPixels(rim) > 20);
    await page.screenshot({path: path.join(artifacts, "working-dark.png")});
    await indicator("approval");
    await page.waitForFunction(() => document.querySelector('.pl-power-beam').dataset.activity === "waiting");
    assert.equal(await page.locator('.pl-sidebar-beam[data-activity="waiting"]').count(), 1);
    console.log("PASS native working/waiting adapters, visible beam/rim pixels and unobstructed input");

    await indicator(null); await page.waitForTimeout(750);
    assert.equal(await page.locator(beam).isVisible(), false);
    await page.locator('[data-sidebar-destination="review"]').evaluate(n => n.setAttribute("data-sidebar-indicator", "working"));
    await page.waitForTimeout(100);
    assert.equal(await page.locator(beam).isVisible(), false, "Other conversations must not light the current composer");
    await indicator("unread"); await page.waitForTimeout(100);
    assert.equal(await page.locator(beam).isVisible(), false);
    console.log("PASS unknown/idle and other-thread states never fabricate composer activity");

    await indicator("working");
    await page.locator('.demo-nav').evaluate(n => {
      n.style.maxHeight = "100px"; n.style.overflow = "hidden";
      window.dispatchEvent(new Event("resize"));
    });
    await page.waitForTimeout(750);
    assert.equal(await page.locator(beam).isVisible(), false);
    assert.equal(await page.locator('.pl-sidebar-beam').count(), 0);
    await page.locator('.demo-nav').evaluate(n => {
      const active = n.querySelector('[aria-current="page"]');
      n.style.maxHeight = `${active.getBoundingClientRect().bottom - n.getBoundingClientRect().top - 15}px`;
      window.dispatchEvent(new Event("resize"));
    });
    await page.waitForFunction(() => Boolean(document.querySelector('.pl-sidebar-beam')?.style.clipPath));
    const clipped = await page.locator('.pl-sidebar-beam').first().evaluate(n => ({
      height: n.getBoundingClientRect().height, clip: n.style.clipPath,
      sourceHeight: document.querySelector('.sidebar-item[aria-current="page"]').getBoundingClientRect().height,
    }));
    assert.equal(clipped.height, clipped.sourceHeight);
    assert.match(clipped.clip, /inset\(/);
    await page.locator('.demo-nav').evaluate(n => {
      n.style.removeProperty("max-height"); n.style.removeProperty("overflow");
      window.dispatchEvent(new Event("resize"));
    });
    console.log("PASS scroll-clipped rows cannot leak fixed overlays and partial rows retain original geometry");

    await open("更多");
    await page.getByLabel("流光配色", {exact: true}).selectOption("aurora");
    await page.getByLabel("侧栏样式", {exact: true}).selectOption("pulse-inner");
    await page.getByLabel("流光速度", {exact: true}).evaluate(n => { n.value = "175"; n.dispatchEvent(new Event("input", {bubbles: true})); });
    await page.reload(); await page.waitForFunction(() => window.__prismReady);
    await open("更多");
    assert.equal(await page.getByLabel("流光配色", {exact: true}).inputValue(), "aurora");
    assert.equal(await page.getByLabel("侧栏样式", {exact: true}).inputValue(), "pulse-inner");
    assert.equal(await page.getByLabel("流光速度", {exact: true}).inputValue(), "175");
    await close(); await indicator("working");
    await page.evaluate(() => document.documentElement.dataset.reducedMotion = "true");
    await page.waitForTimeout(100);
    const before = await page.locator(beam).evaluate(n => n.toDataURL());
    await page.waitForTimeout(250);
    assert.equal(await page.locator(beam).evaluate(n => n.toDataURL()), before);
    assert.equal(await page.locator('.pl-sidebar-beam').first().getAttribute("data-animate"), "false");
    await page.mouse.move(bounds.x + 40, bounds.y + 12);
    assert.equal(await page.locator(rim).isVisible(), false);
    await page.evaluate(() => { delete document.documentElement.dataset.reducedMotion; window.dispatchEvent(new Event("blur")); });
    await page.waitForTimeout(100);
    assert.equal(await page.locator('.pl-surface-effects').isVisible(), false);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    console.log("PASS persistent controls, reduced-motion static activity and blur suspension");

    await open("更多");
    await page.getByRole("searchbox", {name: "搜索已加载消息", exact: true}).fill("键盘");
    await page.waitForFunction(() => document.querySelectorAll('.pl-search-result').length === 2);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", {name: "导出已加载消息为 Markdown", exact: true}).click(),
    ]);
    const exported = await fs.readFile(await download.path(), "utf8");
    assert(exported.includes("## 用户") && exported.includes("## 助手"));
    assert(exported.includes("键盘"));
    assert(!exported.includes("已读取 3 个文件"));
    assert(!exported.includes("Powertools"));
    await page.locator('.pl-search-result').first().click();
    assert.equal(await page.locator('.pl-panel').count(), 0);
    assert.equal(await page.locator('.pl-message-target').count(), 1);
    await page.waitForTimeout(1900);
    assert.equal(await page.locator('.pl-message-target').count(), 0);
    console.log("PASS loaded-message literal search, explicit Markdown download and temporary navigation highlight");

    await open("外观"); await page.locator('[data-theme-choice="crystal"]').click(); await close();
    await page.mouse.move(bounds.x + 35, bounds.y + 10);
    await page.waitForTimeout(150);
    assert(await hasPixels(beam) > 100);
    await page.screenshot({path: path.join(artifacts, "working-light.png")});
    await page.setViewportSize({width: 390, height: 844});
    await open("更多");
    await page.screenshot({path: path.join(artifacts, "settings-mobile.png")});
    assert.equal(await page.locator('.pl-panel').evaluate(n => n.scrollWidth > n.clientWidth + 1), false);
    await close(); await indicator(null);
    await page.getByLabel("预览输入框", {exact: true}).fill("mobile typing");
    const mobile = await page.locator("#composer").boundingBox();
    await page.mouse.move(mobile.x + 20, mobile.y + 10);
    await page.waitForTimeout(100);
    await page.screenshot({path: path.join(artifacts, "mobile-rim.png")});
    assert.equal(await page.locator(beam).isVisible(), false, "Hidden current sidebar row has no authoritative status");
    console.log("PASS light and narrow layout, native input and conservative hidden-sidebar behavior");

    await page.evaluate(() => { window.__prism.stop(); window.__prism.stop(); });
    assert.equal(await page.locator('.pl-surface-effects,.pl-rim-light,.pl-power-beam,.pl-sidebar-beam').count(), 0);
    assert.deepEqual(errors, []);
    console.log("PASS idempotent cleanup and zero unexpected requests/errors");
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
