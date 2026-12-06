const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const origin = process.env.PRISM_PREVIEW_URL || "http://127.0.0.1:4387";
const imagePath = process.env.PRISM_SAMPLE_IMAGE || "C:/Windows/Web/Wallpaper/Spotlight/img14.jpg";
const artifactDirectory = path.join(__dirname, "artifacts");
const configKey = "codex-tweaks:prism-local:v1";
const activeAttribute = "data-codex-tweaks-prism-active";
const modeAttribute = "data-codex-tweaks-prism-mode";
const runtimeSelector = "[data-codex-tweaks-prism-root]";
const wallpaperSelector = "[data-codex-tweaks-prism-wallpaper]";

async function main() {
  await fs.mkdir(artifactDirectory, { recursive: true });
  await fs.access(imagePath);
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  const unexpectedRequests = [];
  const passed = [];
  context.on("page", page => page.on("pageerror", error => errors.push(error.message)));
  await context.route("**/*", async route => {
    const url = route.request().url();
    if (url.startsWith(`${origin}/`) || url.startsWith("data:") || url.startsWith("blob:")) {
      await route.continue();
    } else {
      unexpectedRequests.push(url);
      await route.abort();
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);

  const recordPass = name => { passed.push(name); console.log(`PASS ${name}`); };
  const dialog = () => page.getByRole("dialog", { name: "Prism Local 外观设置", exact: true });
  const openButton = () => page.getByRole("button", { name: "Prism Local 外观", exact: true });
  async function waitReady() {
    await page.waitForFunction(() => window.__prismReady === true && window.__prism?.storage);
  }
  async function openTab(name) {
    if (!(await dialog().count())) await openButton().click();
    await dialog().waitFor();
    await page.getByRole("tab", { name, exact: true }).click();
  }
  async function closeDialog() {
    if (await dialog().count()) await page.getByRole("button", { name: "关闭外观设置", exact: true }).click();
    await dialog().waitFor({ state: "detached" });
  }
  async function hasActive(expected) {
    await page.waitForFunction(({ attribute, expected }) => document.documentElement.hasAttribute(attribute) === expected,
      { attribute: activeAttribute, expected });
  }
  async function setRange(label, value) {
    await page.getByLabel(label, { exact: true }).evaluate((node, target) => {
      node.value = String(target);
      node.dispatchEvent(new Event("input", { bubbles: true }));
    }, value);
  }

  try {
    await page.goto(origin, { waitUntil: "networkidle" });
    await waitReady();
    await page.evaluate(async key => {
      window.__prism.stop();
      localStorage.removeItem(key);
      await window.__prism.storage.removeWallpaper();
      window.__prism.start();
    }, configKey);
    await hasActive(true);
    assert.equal(await page.locator(runtimeSelector).count(), 1);
    assert.equal(await page.locator(wallpaperSelector).count(), 1);
    assert.equal(await page.locator(".pl-photo").isVisible(), false);
    recordPass("isolated activation and empty wallpaper state");

    await openButton().click();
    await dialog().waitFor();
    const close = page.getByRole("button", { name: "关闭外观设置", exact: true });
    await close.focus();
    await page.keyboard.press("Shift+Tab");
    assert(await page.evaluate(() => Boolean(document.activeElement.closest('[role="dialog"]'))));
    await page.keyboard.press("Tab");
    assert(await close.evaluate(node => document.activeElement === node), "Tab focus must wrap to close button");
    await page.getByRole("tab", { name: "外观", exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.getByRole("tab", { name: "背景", exact: true }).getAttribute("aria-selected"), "true");
    await page.keyboard.press("End");
    assert.equal(await page.getByRole("tab", { name: "更多", exact: true }).getAttribute("aria-selected"), "true");
    await page.keyboard.press("Home");
    assert.equal(await page.getByRole("tab", { name: "外观", exact: true }).getAttribute("aria-selected"), "true");
    await page.keyboard.press("Escape");
    await dialog().waitFor({ state: "detached" });
    assert(await openButton().evaluate(node => document.activeElement === node), "Closing dialog restores trigger focus");
    recordPass("dialog tab semantics, keyboard navigation, focus wrapping and Escape");

    await openTab("外观");
    assert.equal(await page.getByRole("switch", { name: "鼠标交互波纹", exact: true }).isChecked(), true);
    assert.equal(await page.getByLabel("交互强度", { exact: true }).inputValue(), "75");
    await page.getByRole("switch", { name: "鼠标交互波纹", exact: true }).uncheck();
    await setRange("交互强度", 37);
    await page.reload({ waitUntil: "networkidle" });
    await waitReady();
    await openTab("外观");
    assert.equal(await page.getByRole("switch", { name: "鼠标交互波纹", exact: true }).isChecked(), false);
    assert.equal(await page.getByLabel("交互强度", { exact: true }).inputValue(), "37");
    await page.getByRole("switch", { name: "鼠标交互波纹", exact: true }).check();
    await setRange("交互强度", 75);
    await closeDialog();
    recordPass("pointer controls preserve toggle and strength across reload");

    const hostTheme = await page.locator("html").getAttribute("data-theme");
    await openTab("外观");
    await page.locator('[data-theme-choice="crystal"]').click();
    assert.equal(await page.locator("html").getAttribute(modeAttribute), "light");
    assert.equal(await page.locator("html").getAttribute("data-theme"), hostTheme);
    await page.locator('[data-theme-choice="obsidian"]').click();
    assert.equal(await page.locator("html").getAttribute(modeAttribute), "dark");
    assert.equal(await page.locator("html").getAttribute("data-theme"), hostTheme);
    await page.locator('[data-theme-choice="system"]').click();
    await closeDialog();
    await page.locator("#host-theme").click();
    const nextHostTheme = await page.locator("html").getAttribute("data-theme");
    assert.notEqual(nextHostTheme, hostTheme);
    await page.waitForFunction(modeAttribute => document.documentElement.getAttribute(modeAttribute) === document.documentElement.dataset.theme, modeAttribute);
    await openTab("外观");
    await page.locator('[data-theme-choice="obsidian"]').click();
    await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {}))));
    await page.screenshot({ path: path.join(artifactDirectory, "desktop.png") });
    await page.getByRole("switch", {name: "棱镜波场", exact: true}).uncheck();
    recordPass("upstream presets select appearance without changing native theme ownership");

    await openTab("背景");
    await page.getByLabel("选择本地背景图片", { exact: true }).setInputFiles(imagePath);
    await page.waitForFunction(() => document.querySelector(".pl-status")?.textContent === "图片已保存在本地。");
    const stored = await page.evaluate(async () => {
      const value = await window.__prism.storage.readWallpaper();
      return value && { name: value.name, width: value.width, height: value.height, size: value.blob.size, type: value.blob.type };
    });
    assert(stored && stored.width > 0 && stored.height > 0 && stored.size > 0);
    assert(stored.width <= 3840 && stored.height <= 3840);
    assert.match(stored.type, /^image\/(jpeg|webp|png)$/);
    assert.match(await page.locator(".pl-photo").evaluate(node => node.style.backgroundImage), /^url\("?blob:/);
    assert(await page.locator(".pl-photo").isVisible());
    await page.getByLabel("适配方式", { exact: true }).selectOption("contain");
    assert.equal(await page.locator(".pl-photo").getAttribute("data-fit"), "contain");
    await setRange("图片模糊", 6);
    await setRange("底色遮罩", 20);
    await setRange("水平位置", 30);
    await setRange("垂直位置", 60);
    assert.equal(await page.locator("html").evaluate(node => node.style.getPropertyValue("--pl-image-blur")), "6px");
    assert.equal(await page.locator(".pl-photo").evaluate(node => node.style.backgroundPosition), "30% 60%");
    await page.getByLabel("适配方式", { exact: true }).selectOption("cover");
    await setRange("图片模糊", 0);
    await closeDialog();
    await page.screenshot({ path: path.join(artifactDirectory, "background.png") });

    const clip = { x: 280, y: 90, width: 500, height: 130 };
    const withImage = await page.screenshot({ clip });
    await page.locator(".pl-photo").evaluate(node => { node.style.visibility = "hidden"; });
    const withoutImage = await page.screenshot({ clip });
    await page.locator(".pl-photo").evaluate(node => { node.style.removeProperty("visibility"); });
    const changedPixels = await page.evaluate(async ([first, second]) => {
      async function read(bytes) {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const context = canvas.getContext("2d");
        context.drawImage(bitmap, 0, 0);
        bitmap.close();
        return context.getImageData(0, 0, canvas.width, canvas.height).data;
      }
      const a = await read(first), b = await read(second);
      let changed = 0;
      for (let index = 0; index < a.length; index += 4) {
        if (Math.abs(a[index] - b[index]) + Math.abs(a[index + 1] - b[index + 1]) + Math.abs(a[index + 2] - b[index + 2]) > 15) changed++;
      }
      return changed;
    }, [Array.from(withImage), Array.from(withoutImage)]);
    assert(changedPixels > clip.width * clip.height * 0.2, `Wallpaper must visibly affect shell pixels, got ${changedPixels}`);
    recordPass("local image commit, fit/position/blur and visible deepest-layer wallpaper pixels");

    await page.reload({ waitUntil: "networkidle" });
    await waitReady();
    await page.waitForFunction(() => document.querySelector(".pl-photo")?.style.backgroundImage.includes("blob:"));
    assert(await page.locator(".pl-photo").isVisible());
    await openTab("背景");
    assert((await page.locator(".pl-filename").textContent()).includes(stored.name));
    assert.equal(await page.getByLabel("水平位置", { exact: true }).inputValue(), "30");
    await page.getByRole("switch", { name: "显示背景图片", exact: true }).uncheck();
    assert.equal(await page.locator(".pl-photo").isVisible(), false);
    await page.getByRole("switch", { name: "显示背景图片", exact: true }).check();
    assert(await page.locator(".pl-photo").isVisible());
    await closeDialog();
    await page.getByRole("button", { name: "暂停视觉效果", exact: true }).click();
    await hasActive(false);
    await page.getByRole("button", { name: "恢复视觉效果", exact: true }).click();
    await hasActive(true);
    recordPass("reload persistence, wallpaper toggle and pause/resume");

    await page.evaluate(() => {
      const old = document.createElement("div");
      old.id = "old-background-fixture";
      old.setAttribute("data-codex-tweaks-cbgp-wallpaper", "");
      old.dataset.sentinel = "preserve";
      document.body.append(old);
    });
    await hasActive(false);
    await openTab("背景");
    assert(await page.locator(".pl-conflict").isVisible());
    assert.equal(await page.locator("#old-background-fixture").getAttribute("data-sentinel"), "preserve");
    await page.evaluate(() => document.querySelector("#old-background-fixture").remove());
    await hasActive(true);
    await page.waitForFunction(() => document.querySelector(".pl-conflict")?.hidden === true);
    recordPass("old package conflict pauses only the new effect and preserves old nodes");

    const previousName = stored.name;
    await page.getByLabel("选择本地背景图片", { exact: true }).setInputFiles({
      name: "unsafe.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    });
    await page.waitForFunction(() => document.querySelector(".pl-status")?.dataset.error === "true");
    assert((await page.locator(".pl-status").textContent()).includes("PNG、JPEG 或 WebP"));
    assert.equal(await page.evaluate(async () => (await window.__prism.storage.readWallpaper()).name), previousName);
    await page.getByLabel("选择本地背景图片", { exact: true }).setInputFiles({
      name: "disguised.png", mimeType: "image/png", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>'),
    });
    await page.waitForFunction(() => document.querySelector(".pl-status")?.dataset.error === "true" &&
      !document.querySelector(".pl-status")?.textContent.includes("正在处理"));
    assert.equal(await page.evaluate(async () => (await window.__prism.storage.readWallpaper()).name), previousName);
    await page.getByLabel("选择本地背景图片", { exact: true }).setInputFiles({
      name: "spoof.png", mimeType: "image/png", buffer: Buffer.from("not a real image"),
    });
    await page.waitForFunction(() => document.querySelector(".pl-status")?.dataset.error === "true" &&
      !document.querySelector(".pl-status")?.textContent.includes("正在处理"));
    assert.equal(await page.evaluate(async () => (await window.__prism.storage.readWallpaper()).name), previousName);
    recordPass("SVG and spoofed raster files rejected without replacing existing image");

    await page.setViewportSize({ width: 390, height: 844 });
    for (const tab of ["外观", "背景", "更多"]) {
      await openTab(tab);
      const bounds = await dialog().boundingBox();
      assert(bounds && bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= 391 && bounds.y + bounds.height <= 845);
      assert.equal(await page.evaluate(() => {
        const panel = document.querySelector(".pl-panel");
        const content = document.querySelector(".pl-content");
        return panel.scrollWidth > panel.clientWidth + 1 || content.scrollWidth > content.clientWidth + 1 ||
          document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
      }), false, `No horizontal overflow in mobile ${tab} tab`);
    }
    await openTab("背景");
    await page.screenshot({ path: path.join(artifactDirectory, "mobile.png") });
    await closeDialog();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openTab("外观");
    const motionStyle = await dialog().evaluate(node => ({
      animation: getComputedStyle(node).animationName,
      transition: getComputedStyle(node.querySelector("button")).transitionDuration,
    }));
    assert.equal(motionStyle.animation, "none");
    assert.equal(motionStyle.transition, "0s");
    recordPass("mobile tabs contain content and reduced motion disables animations");

    await page.evaluate(() => window.__prism.stop());
    assert.equal(await page.locator(runtimeSelector).count(), 0);
    assert.equal(await page.locator(wallpaperSelector).count(), 0);
    assert.equal(await dialog().count(), 0);
    assert.equal(await page.locator("html").getAttribute(activeAttribute), null);
    assert.equal(await page.locator("html").getAttribute(modeAttribute), null);
    assert.equal(await page.locator("html").getAttribute("data-codex-tweaks-prism-motion"), null);
    assert.equal(await page.locator("html").evaluate(node => [...node.style].filter(key => key.startsWith("--pl-")).length), 0);
    await page.evaluate(() => { window.__prism.start(); window.__prism.start(); });
    await hasActive(true);
    assert.equal(await page.locator(runtimeSelector).count(), 1);
    assert.equal(await page.locator(wallpaperSelector).count(), 1);
    await page.evaluate(() => window.__prism.stop());
    assert.deepEqual(errors, [], `Unexpected page errors: ${errors.join("; ")}`);
    assert.deepEqual(unexpectedRequests, [], `Unexpected external requests: ${unexpectedRequests.join("; ")}`);
    recordPass("cleanup restores host and duplicate starts remain idempotent with no external requests");
    console.log(`${passed.length} browser scenarios passed; wallpaper changed ${changedPixels} sampled pixels.`);
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
