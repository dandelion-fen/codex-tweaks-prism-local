const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { build } = require("esbuild");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = process.env.PRISM_PREVIEW_URL || process.env.PRISM_PREVIEW_ORIGIN || "http://127.0.0.1:4387";
const configKey = "codex-tweaks:prism-local:v1";
const errors = [];
const failures = [];

async function main() {
  const built = await build({
    entryPoints: [path.join(root, "preview/entry.js")],
    bundle: true,
    format: "iife",
    target: "chrome120",
    write: false,
    outfile: path.join(root, "preview/dist/regression.js"),
    logLevel: "silent",
  });
  const javascript = built.outputFiles.find(file => file.path.endsWith(".js")).text;
  const stylesheet = built.outputFiles.find(file => file.path.endsWith(".css")).text;
  const { DEFAULT_CONFIG } = await import(pathToFileURL(path.join(root, "src/config.js")).href);
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  });
  async function run(label, task) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(`${label}: ${error.message}`));
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        errors.push(`${label}: unexpected request ${url.href}`);
        await route.abort();
      } else if (url.pathname === "/preview/dist/preview.js") {
        await route.fulfill({ contentType: "text/javascript", body: javascript });
      } else if (url.pathname === "/preview/dist/preview.css") {
        await route.fulfill({ contentType: "text/css", body: stylesheet });
      } else {
        await route.continue();
      }
    });
    try {
      await page.goto(origin);
      await page.waitForFunction(() => window.__prismReady);
      await task(page);
      console.log(`PASS ${label}`);
    } catch (error) {
      failures.push(`${label}: ${error.stack || error.message}`);
      console.error(`FAIL ${label}: ${error.message}`);
    } finally {
      await context.close();
    }
  }
  async function openTab(page, label) {
    if (!await page.getByRole("dialog").count()) {
      await page.getByRole("button", { name: "Prism Local 外观", exact: true }).click();
    }
    await page.getByRole("tab", { name: label, exact: true }).click();
  }
  async function importConfig(page, text) {
    await openTab(page, "更多");
    await page.locator('input[type="file"][aria-label="导入外观配置"]').setInputFiles({
      name: "test-config.json", mimeType: "application/json", buffer: Buffer.from(text),
    });
  }
  async function statusText(page) {
    return page.locator(".pl-status").textContent();
  }
  try {
    await run("localStorage failures survive reset and import status", async page => {
      await page.evaluate(key => {
        const original = Storage.prototype.setItem;
        window.__prismFailedWrites = 0;
        Storage.prototype.setItem = function (name, value) {
          if (name === key) {
            window.__prismFailedWrites++;
            throw new DOMException("Test quota failure", "QuotaExceededError");
          }
          return original.call(this, name, value);
        };
      }, configKey);
      await openTab(page, "更多");
      await page.getByRole("button", { name: "恢复默认外观，保留图片", exact: true }).click();
      assert.match(await statusText(page), /设置无法保存/);
      assert.equal(await page.locator(".pl-status").getAttribute("data-error"), "true");
      await importConfig(page, JSON.stringify({ ...DEFAULT_CONFIG, theme: "forest" }));
      await page.waitForFunction(() => window.__prismFailedWrites === 2);
      assert.equal(await page.locator(".pl-status").getAttribute("data-error"), "true");
      assert.doesNotMatch(await statusText(page), /已导入/);
      assert.equal(await page.evaluate(key => localStorage.getItem(key), configKey), null);
    });

    await run("import removes injection and range controls match normalized bounds", async page => {
      const malicious = '{"version":1,"theme":"invalid","accent":"red; background: url(https://example.invalid/)","surfaceOpacity":-99,"dim":999,"blur":-3,"glassBlur":999,"positionX":999,"positionY":-20,"fit":"tile","motion":false,"wallpaperEnabled":"yes","paused":false,"css":"body {display:none}","__proto__":{"polluted":true}}';
      await importConfig(page, malicious);
      await page.waitForFunction(key => localStorage.getItem(key) !== null, configKey);
      const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), configKey);
      const expected = { ...DEFAULT_CONFIG, surfaceOpacity: 0, dim: 100, blur: 0, glassBlur: 40, positionX: 100, positionY: 0, fit: "tile", motion: false };
      assert.deepEqual(stored, expected);
      assert.equal(await page.evaluate(() => ({}).polluted), undefined);
      await openTab(page, "外观");
      const opacity = await page.getByRole("slider", { name: "面板不透明度", exact: true }).evaluate(node => ({value: node.value, min: node.min, max: node.max, output: node.output.textContent}));
      assert.deepEqual(opacity, {value: "0", min: "0", max: "100", output: "0%"});
      await openTab(page, "背景");
      const dim = await page.getByRole("slider", { name: "底色遮罩", exact: true }).evaluate(node => ({value: node.value, min: node.min, max: node.max, output: node.output.textContent}));
      assert.deepEqual(dim, {value: "100", min: "0", max: "100", output: "100%"});
      assert.equal(await page.getByRole("slider", { name: "水平位置", exact: true }).inputValue(), "100");
      assert.equal(await page.getByRole("slider", { name: "垂直位置", exact: true }).inputValue(), "0");
    });

    await run("palette switches leave native theme and inline tokens intact and restore them when paused", async page => {
      await page.evaluate(() => {
        window.__prism.stop();
        const html = document.documentElement;
        html.style.setProperty("--color-surface", "rgb(240, 240, 240)");
        html.style.setProperty("--color-surface-primary", "rgb(230, 231, 232)");
        html.style.setProperty("--color-text-primary", "rgb(20, 30, 40)");
        html.style.setProperty("--color-text-secondary", "rgb(50, 60, 70)");
        for (const container of [document.querySelector("main"), document.querySelector("aside")]) {
          const node = document.createElement("div");
          node.className = "native-token-probe";
          node.style.cssText = "background:var(--color-surface);color:var(--color-text-primary)";
          container.append(node);
        }
        window.__prism.start();
      });
      await openTab(page, "外观");
      for (const hostTheme of ["light", "dark"]) {
        await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, hostTheme);
        for (const theme of ["system", "obsidian", "warm", "crystal", "alabaster"]) {
          await page.locator(`[data-theme-choice="${theme}"]`).click();
          const result = await page.evaluate(() => {
            const properties = ["--color-surface", "--color-surface-primary", "--color-text-primary", "--color-text-secondary"];
            return {
              theme: document.documentElement.dataset.theme,
              mode: document.documentElement.getAttribute("data-codex-tweaks-prism-mode"),
              inline: properties.map(key => document.documentElement.style.getPropertyValue(key)),
              tokens: [...document.querySelectorAll(".native-token-probe")].map(node => properties.map(key => getComputedStyle(node).getPropertyValue(key).trim())),
              colors: [...document.querySelectorAll(".native-token-probe")].map(node => ({color: getComputedStyle(node).color, background: getComputedStyle(node).backgroundColor})),
            };
          });
          assert.equal(result.theme, hostTheme);
          assert.equal(result.mode, theme === "system" ? hostTheme : ["crystal", "alabaster"].includes(theme) ? "light" : "dark");
          assert.deepEqual(result.inline, ["rgb(240, 240, 240)", "rgb(230, 231, 232)", "rgb(20, 30, 40)", "rgb(50, 60, 70)"]);
          for (const colors of result.colors) assert(colors.color && colors.background, "Native token consumers remain colored");
        }
      }
      await page.getByRole("button", {name: "关闭外观设置", exact: true}).click();
      await page.getByRole("button", {name: "暂停视觉效果", exact: true}).click();
      const restored = await page.locator(".native-token-probe").first().evaluate(node => ({color: getComputedStyle(node).color, background: getComputedStyle(node).backgroundColor}));
      assert.deepEqual(restored, {color: "rgb(20, 30, 40)", background: "rgb(240, 240, 240)"});
    });

    await run("repeated start stop removes runtime and restores original root state", async page => {
      const baseline = await page.evaluate(() => {
        window.__prism.stop();
        const html = document.documentElement;
        html.style.setProperty("--pl-accent", "#123456", "important");
        html.style.setProperty("--test-untouched", "17px");
        html.setAttribute("data-codex-tweaks-prism-mode", "original-mode");
        return {theme: html.dataset.theme, accent: html.style.getPropertyValue("--pl-accent"), priority: html.style.getPropertyPriority("--pl-accent")};
      });
      for (let cycle = 0; cycle < 8; cycle++) {
        await page.evaluate(() => { window.__prism.start(); window.__prism.start(); });
        assert.equal(await page.locator("[data-codex-tweaks-prism-root]").count(), 1);
        assert.equal(await page.locator("[data-codex-tweaks-prism-wallpaper]").count(), 1);
        await page.evaluate(() => window.__prism.stop());
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const result = await page.evaluate(() => {
          const html = document.documentElement;
          return {
            roots: document.querySelectorAll("[data-codex-tweaks-prism-root], [data-codex-tweaks-prism-wallpaper]").length,
            theme: html.dataset.theme, mode: html.getAttribute("data-codex-tweaks-prism-mode"),
            active: html.hasAttribute("data-codex-tweaks-prism-active"), motion: html.hasAttribute("data-codex-tweaks-prism-motion"),
            accent: html.style.getPropertyValue("--pl-accent"), priority: html.style.getPropertyPriority("--pl-accent"),
            remainingVariables: [...html.style].filter(key => key.startsWith("--pl-") && key !== "--pl-accent"),
            unrelated: html.style.getPropertyValue("--test-untouched"),
          };
        });
        assert.deepEqual(result, {roots: 0, theme: baseline.theme, mode: "original-mode", active: false, motion: false, accent: baseline.accent, priority: baseline.priority, remainingVariables: [], unrelated: "17px"});
      }
    });

    await run("invalid image imports preserve the previous local wallpaper", async page => {
      const before = await page.evaluate(async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 16; canvas.height = 12;
        const context = canvas.getContext("2d");
        context.fillStyle = "#cc4488"; context.fillRect(0, 0, 16, 12);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
        const record = await window.__prism.storage.prepareWallpaper(new File([blob], "original.png", {type: "image/png"}));
        await window.__prism.storage.saveWallpaper(record);
        window.__prism.start();
        return {name: record.name, width: record.width, height: record.height, size: record.blob.size};
      });
      await page.waitForFunction(() => document.querySelector(".pl-photo").style.backgroundImage.includes("blob:"));
      const photoBefore = await page.locator(".pl-photo").evaluate(node => node.style.backgroundImage);
      await openTab(page, "背景");
      await page.getByLabel("选择本地背景图片", {exact: true}).setInputFiles({name: "invalid.png", mimeType: "image/png", buffer: Buffer.from("Not a PNG image")});
      await page.waitForFunction(() => document.querySelector(".pl-status")?.textContent.startsWith("图片未更换"));
      assert.equal(await page.locator(".pl-status").getAttribute("data-error"), "true");
      assert.equal(await page.locator(".pl-photo").evaluate(node => node.style.backgroundImage), photoBefore);
      const after = await page.evaluate(async () => {
        const record = await window.__prism.storage.readWallpaper();
        return {name: record.name, width: record.width, height: record.height, size: record.blob.size};
      });
      assert.deepEqual(after, before);
      const rejected = await page.evaluate(async () => {
        try { await window.__prism.storage.saveWallpaper({blob: new Blob(["bad"], {type: "text/html"}), name: "bad.html", width: 1, height: 1}); return false; }
        catch { return true; }
      });
      assert.equal(rejected, true);
    });
  } finally {
    await browser.close();
  }
  assert.deepEqual(errors, [], "Browser errors or unexpected requests");
  if (failures.length) throw new Error(failures.join("\n\n"));
  console.log("All 5 focused regression groups passed.");
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
