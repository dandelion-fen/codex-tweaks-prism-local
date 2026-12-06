const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const origin = process.env.PRISM_PREVIEW_URL || "http://127.0.0.1:4387";
const imagePath = process.env.PRISM_SAMPLE_IMAGE || "C:/Windows/Web/Wallpaper/Spotlight/img14.jpg";

async function main() {
  const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe"});
  try {
    const page = await browser.newPage();
    await page.goto(`${origin}/?sample=1`);
    await page.waitForFunction(() => window.__prismSampleReady === true);
    for (const operation of ["save", "remove"]) {
      const result = await page.evaluate(async operation => {
        const storage = window.__prism.storage;
        const record = await storage.readWallpaper();
        const controller = new AbortController();
        controller.abort();
        let name, message;
        try {
          if (operation === "save") await storage.saveWallpaper({...record, name: "cancelled.jpg"}, {signal: controller.signal});
          else await storage.removeWallpaper({signal: controller.signal});
        } catch (error) { name = error.name; message = error.message; }
        return {name, message, retained: (await storage.readWallpaper()).name};
      }, operation);
      assert.equal(result.name, "AbortError", JSON.stringify(result));
      assert.equal(result.retained, "Windows 本机示例.jpg");
      console.log(`PASS cancelled ${operation} preserves committed wallpaper`);
    }
    await page.getByRole("button", {name: "Prism Local 外观", exact: true}).click();
    await page.getByRole("tab", {name: "背景", exact: true}).click();
    await page.evaluate(() => {
      const original = window.createImageBitmap.bind(window);
      window.createImageBitmap = async (...args) => { await new Promise(resolve => window.__releaseDecode = resolve); return original(...args); };
    });
    await page.getByLabel("选择本地背景图片", {exact: true}).setInputFiles(imagePath);
    await page.waitForFunction(() => typeof window.__releaseDecode === "function");
    await page.evaluate(() => { window.__prism.stop(); window.__releaseDecode(); });
    await page.waitForTimeout(500);
    const record = await page.evaluate(async () => (await window.__prism.storage.readWallpaper()).name);
    assert.equal(record, "Windows 本机示例.jpg");
    assert.equal(await page.locator("[data-codex-tweaks-prism-root]").count(), 0);
    console.log("PASS stopping during decode does not overwrite saved image or restore DOM");
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
