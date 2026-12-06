const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {chromium} = require("playwright");

const origin = process.env.PRISM_PREVIEW_URL || "http://127.0.0.1:4387";
const artifacts = path.join(__dirname, "artifacts", "port-0.2");
const key = "codex-tweaks:prism-local:v1";

async function main() {
  await fs.mkdir(artifacts, {recursive: true});
  const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe"});
  const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url.startsWith(origin + "/") || url.startsWith("blob:") || url.startsWith("data:")) return route.continue();
    errors.push("Unexpected network request: " + url); return route.abort();
  });
  try {
    await page.goto(origin);
    await page.waitForFunction(() => window.__prismReady);
    const initialHostTheme = await page.locator("html").getAttribute("data-theme");
    async function config(theme, extra = {}) {
      await page.evaluate(({key, theme, extra}) => {
        window.__prism.stop();
        localStorage.setItem(key, JSON.stringify({version: 1, theme, motion: false, ...extra}));
        window.__prism.start();
      }, {key, theme, extra});
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    const themes = {
      obsidian: {mode: "dark", base: "14 14 17", sidebar: "rgb(9, 9, 11)", color: "rgb(242, 242, 245)"},
      warm: {mode: "dark", base: "20 20 19", sidebar: "rgb(16, 16, 15)", color: "rgb(242, 239, 233)"},
      crystal: {mode: "light", base: "244 247 251", sidebar: "rgb(232, 238, 246)", color: "rgb(15, 23, 42)"},
      alabaster: {mode: "light", base: "246 244 238", sidebar: "rgb(235, 230, 220)", color: "rgb(28, 24, 20)"},
    };
    for (const [theme, expected] of Object.entries(themes)) {
      await config(theme);
      const values = await page.evaluate(() => ({
        mode: document.documentElement.getAttribute("data-codex-tweaks-prism-mode"),
        base: document.documentElement.style.getPropertyValue("--pl-base"),
        sidebar: getComputedStyle(document.querySelector(".app-shell-left-panel")).backgroundColor,
        color: getComputedStyle(document.querySelector('[data-app-shell-main-surface="default"]')).color,
      }));
      assert.deepEqual(values, expected);
      const userColor = await page.locator('[data-user-message-bubble]').first().evaluate(node => getComputedStyle(node).color);
      assert.equal(userColor, expected.color, "User bubble must not retain dark-host text in a light preset");
      const codeBorder = await page.locator('[data-prism-surface="code"] pre').first().evaluate(node => getComputedStyle(node).borderTopWidth);
      assert.equal(codeBorder, "0px", "Inner code must not duplicate its outer frame");
      assert.equal(await page.locator("html").getAttribute("data-theme"), initialHostTheme);
      await page.screenshot({path: path.join(artifacts, theme + "-workspace.png")});
      await page.getByRole("button", {name: "Prism Local 外观", exact: true}).click();
      const themeButton = page.locator('[data-theme-choice="' + theme + '"]');
      assert.equal(await themeButton.getAttribute("aria-pressed"), "true");
      const bg = await themeButton.evaluate(node => getComputedStyle(node).backgroundColor);
      assert.notEqual(bg, "rgba(0, 0, 0, 0)");
      await page.screenshot({path: path.join(artifacts, theme + "-settings.png")});
    }
    console.log("PASS 4 exact source palettes, native theme ownership, workspace/settings screenshots");
    await config("obsidian");
    const canvas = page.locator(".pl-optics");
    assert(await canvas.isVisible());
    const size = await canvas.evaluate(node => ({width: node.width, height: node.height}));
    assert(size.width > 100 && size.height > 100);
    assert(size.width <= 2048 && size.height <= 1440);
    console.log("PASS bounded optical canvas rendered in workspace");

    await config("obsidian", {motion: true});
    await page.evaluate(() => { document.documentElement.dataset.reducedMotion = "true"; });
    await page.waitForFunction(() => !document.documentElement.hasAttribute("data-codex-tweaks-prism-motion"));
    await page.getByRole("button", {name: "Prism Local 外观", exact: true}).click();
    assert.equal(await page.locator(".pl-panel").evaluate(node => node.getAnimations().length), 0);
    await page.getByRole("button", {name: "关闭外观设置", exact: true}).click();
    await page.emulateMedia({reducedMotion: "reduce"});
    await page.evaluate(() => { document.documentElement.dataset.reducedMotion = "false"; });
    await page.waitForFunction(() => document.documentElement.hasAttribute("data-codex-tweaks-prism-motion"));
    await page.evaluate(() => { delete document.documentElement.dataset.reducedMotion; });
    await page.waitForFunction(() => !document.documentElement.hasAttribute("data-codex-tweaks-prism-motion"));
    await page.emulateMedia({reducedMotion: "no-preference"});
    await config("obsidian");
    console.log("PASS native reduced-motion precedence and stopped entrance animation");

    await page.getByRole("button", {name: "Prism Local 外观", exact: true}).click();
    for (const width of [1440, 1000, 640, 390]) {
      await page.setViewportSize({width, height: 900});
      for (const tab of ["外观", "背景", "更多"]) {
        await page.getByRole("tab", {name: tab, exact: true}).click();
        const overflow = await page.evaluate(() => {
          const panel = document.querySelector(".pl-panel");
          const rect = panel.getBoundingClientRect();
          return rect.x < 0 || rect.y < 0 || rect.right > innerWidth + 1 || rect.bottom > innerHeight + 1 || panel.scrollWidth > panel.clientWidth + 1;
        });
        assert.equal(overflow, false, `${width}px ${tab}: panel must fit`);
      }
    }
    await page.screenshot({path: path.join(artifacts, "mobile-settings.png")});
    console.log("PASS all settings tabs at 4 responsive widths");

    await page.getByRole("tab", {name: "外观", exact: true}).click();
    await page.getByRole("switch", {name: "棱镜波场", exact: true}).uncheck();
    assert.equal(await canvas.isVisible(), false);
    await page.getByRole("switch", {name: "切面玻璃", exact: true}).uncheck();
    assert.equal(await page.locator("html").getAttribute("data-codex-tweaks-prism-faceted"), null);
    await page.getByRole("button", {name: "关闭外观设置", exact: true}).click();
    await page.getByRole("button", {name: "暂停视觉效果", exact: true}).click();
    assert.equal(await page.locator("html").getAttribute("data-codex-tweaks-prism-active"), null);
    await page.evaluate(() => window.__prism.stop());
    assert.equal(await page.locator(".pl-runtime, .pl-wallpaper").count(), 0);
    const leftovers = await page.locator("html").evaluate(node => [...node.attributes].filter(a => a.name.startsWith("data-codex-tweaks-prism")));
    assert.deepEqual(leftovers, []);
    assert.deepEqual(errors, []);
    console.log("PASS optical/faceted toggles and full teardown with no external requests");
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
