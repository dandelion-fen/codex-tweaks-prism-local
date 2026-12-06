const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");
const esbuild = require("esbuild");

async function main() {
  const { outputFiles } = await esbuild.build({ entryPoints: [path.join(__dirname, "../src/home-usage-host.js")], bundle: true, write: false, format: "iife", globalName: "HomeUsageHost" });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.setContent('<main><section id="welcome"><h1>Welcome</h1><div id="composer" data-codex-composer-root data-composer-placement="home"><div data-composer-body><textarea></textarea></div><div data-composer-utility-bar-variant="home"><button>Send</button></div></div><div id="suggestions">Suggestions</div></section></main><div data-codex-tweaks-prism-root><i></i></div>');
    await page.addScriptTag({ content: outputFiles[0].text });
    await page.evaluate(() => {
      window.counts = { created: 0, refreshed: 0, disposed: 0 };
      window.start = () => window.host = HomeUsageHost.createHomeUsageHost({ document, createView() {
        counts.created++;
        const element = document.createElement("section");
        element.textContent = "Stats";
        return { element, refresh() { counts.refreshed++; }, dispose() { counts.disposed++; } };
      } });
      start();
    });
    await page.waitForFunction(() => counts.refreshed === 1);
    assert.equal(await page.locator('#welcome > [data-prism-home-usage-host] + #composer').count(), 1);
    await page.locator("textarea").fill("native input retained");
    assert.equal(await page.locator("textarea").inputValue(), "native input retained");
    await page.evaluate(() => {
      document.querySelector('[data-codex-tweaks-prism-root] i').style.color = "red";
      document.querySelector('[data-prism-home-usage-host]').append(document.createElement('div'));
    });
    await page.waitForTimeout(80);
    assert.deepEqual(await page.evaluate(() => counts), { created: 1, refreshed: 1, disposed: 0 });
    console.log("PASS home root anchor, no duplicate refresh, native input preserved");

    await page.evaluate(() => document.querySelector('#welcome').hidden = true);
    await page.waitForFunction(() => counts.disposed === 1);
    assert.equal(await page.locator('[data-prism-home-usage-host]').count(), 0);
    await page.evaluate(() => document.querySelector('#welcome').hidden = false);
    await page.waitForFunction(() => counts.refreshed === 2);
    await page.evaluate(() => document.querySelector('#composer').setAttribute('data-composer-placement', 'thread'));
    await page.waitForFunction(() => counts.disposed === 2);
    assert.equal(await page.locator('[data-prism-home-usage-host]').count(), 0);
    console.log("PASS hidden home cleanup, return entry and thread exclusion");

    await page.evaluate(() => {
      const composer = document.querySelector('#composer');
      composer.setAttribute('data-composer-placement', 'home');
      composer.closest('main').setAttribute('data-app-shell-active-page', 'false');
    });
    await page.waitForTimeout(80);
    assert.equal(await page.locator('[data-prism-home-usage-host]').count(), 0);
    await page.evaluate(() => {
      document.querySelector('main').removeAttribute('data-app-shell-active-page');
      document.querySelector('#welcome').setAttribute('data-turn-transcript', '');
    });
    await page.waitForTimeout(80);
    assert.equal(await page.locator('[data-prism-home-usage-host]').count(), 0);
    await page.evaluate(() => {
      document.querySelector('#welcome').removeAttribute('data-turn-transcript');
      document.querySelector('#composer').setAttribute('data-composer-placement', 'home');
      document.querySelector('#welcome').classList.add('trigger');
    });
    await page.waitForFunction(() => counts.refreshed === 3);
    await page.evaluate(() => { host.dispose(); host.dispose(); start(); });
    await page.waitForFunction(() => counts.refreshed === 4);
    assert.equal(await page.locator('[data-prism-home-usage-host]').count(), 1);
    await page.evaluate(() => host.dispose());
    assert.equal(await page.locator('[data-prism-home-usage-host]').count(), 0);
    await page.evaluate(() => {
      const composer = document.querySelector('#composer');
      composer.removeAttribute('data-composer-placement');
      composer.setAttribute('data-composer-utility-bar-variant', 'home');
      start();
    });
    await page.waitForFunction(() => counts.refreshed === 5);
    assert.equal(await page.locator('#welcome > [data-prism-home-usage-host] + #composer').count(), 1);
    await page.evaluate(() => {
      const transcript = document.createElement('div');
      transcript.setAttribute('data-turn-transcript', '');
      transcript.textContent = 'Retained conversation';
      document.querySelector('main').append(transcript);
    });
    await page.waitForFunction(() => counts.disposed === 5);
    assert.equal(await page.locator('[data-prism-home-usage-host]').count(), 0);
    await page.evaluate(() => {
      document.querySelector('[data-turn-transcript]').hidden = true;
    });
    await page.waitForFunction(() => counts.refreshed === 6);
    await page.evaluate(() => host.dispose());
    assert.deepEqual(errors, []);
    console.log("PASS inactive/transcript guards and idempotent cleanup/reinjection");
    console.log("PASS legacy wrapper and retained transcript visibility guard");
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
