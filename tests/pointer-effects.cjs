const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs/promises");
const { build } = require("esbuild");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const artifacts = path.join(__dirname, "artifacts", "pointer-0.3");

async function main() {
  const result = await build({ entryPoints: [path.join(root, "src/optics.js")], bundle: true,
    format: "iife", globalName: "PrismOptics", write: false, target: "chrome120", logLevel: "silent" });
  const browser = await chromium.launch({ headless: true,
    executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const errors = [];
  await fs.mkdir(artifacts, { recursive: true });
  async function fixture(mode = "webgl2", size = { width: 960, height: 720 }) {
    const context = await browser.newContext({ viewport: size });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => {
      if (route.request().url() === "http://prism.test/") return route.fulfill({ contentType: "text/html", body:
        '<!doctype html><html><body style="margin:0;background:#0e0e11;color:white"><canvas id="field" style="position:fixed;inset:0;width:100%;height:100%;pointer-events:none"></canvas><button style="position:fixed;left:20px;bottom:20px">Native action</button><input aria-label="Native input" style="position:fixed;right:20px;bottom:20px"></body></html>' });
      errors.push("Unexpected request: " + route.request().url());
      return route.abort();
    });
    await page.goto("http://prism.test/");
    await page.evaluate(({ mode }) => {
      let clock = 100, next = 0, maximumPending = 0;
      const pending = new Map();
      Object.defineProperty(performance, "now", { value: () => clock });
      window.requestAnimationFrame = callback => {
        pending.set(++next, callback);
        maximumPending = Math.max(maximumPending, pending.size);
        return next;
      };
      window.cancelAnimationFrame = id => pending.delete(id);
      window.pendingFrames = () => pending.size;
      window.maximumPendingFrames = () => maximumPending;
      window.step = (count = 1) => {
        for (let frame = 0; frame < count; frame++) {
          clock += 1000 / 60;
          const tasks = [...pending.values()]; pending.clear();
          for (const callback of tasks) callback(clock);
        }
      };
      window.settle = (limit = 1800) => {
        let steps = 0;
        while (pending.size && steps++ < limit) window.step();
        if (pending.size) throw new Error("Optical field did not become idle");
        return steps;
      };
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, options) {
        if (type === "webgl2" && mode === "canvas2d") return null;
        return original.call(this, type, type === "webgl2" ? { ...options, preserveDrawingBuffer: true } : options);
      };
      window.badFillAlphas = [];
      const fillRect = CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillRect = function(...args) {
        if (this.canvas.id === "field" && this.globalAlpha !== 1) window.badFillAlphas.push(this.globalAlpha);
        return fillRect.apply(this, args);
      };
      window.nativeClicks = 0;
      document.querySelector("button").addEventListener("click", () => window.nativeClicks++);
    }, { mode });
    await page.addScriptTag({ content: result.outputFiles[0].text });
    await page.evaluate(() => {
      window.optics = PrismOptics.createOptics(document.querySelector("canvas"));
      window.optics.update({ enabled: true, intensity: 0.85, motion: true, pointerEffects: true, pointerStrength: 0.9 });
      window.pixels = () => {
        const canvas = document.querySelector("canvas"), status = optics.getStatus();
        let data;
        if (status.renderer === "webgl2") {
          const gl = canvas.getContext("webgl2");
          data = new Uint8Array(canvas.width * canvas.height * 4);
          gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, data);
          if (gl.getError() !== gl.NO_ERROR) throw new Error("WebGL pixel read failed");
        } else data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
        let upper = 0, total = 0, alpha = 0, fingerprint = 2166136261;
        for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
          const index = (y * canvas.width + x) * 4, a = data[index + 3];
          if (a > 3) { total++; if (status.renderer === "webgl2" ? y > canvas.height * 0.6 : y < canvas.height * 0.4) upper++; }
          alpha += a;
          // Alpha avoids unpremultiplication rounding when Chrome changes 2D backing stores.
          fingerprint = Math.imul(fingerprint ^ a, 16777619) >>> 0;
        }
        return { upper, total, alpha, fingerprint, width: canvas.width, height: canvas.height };
      };
    });
    assert.equal(await page.evaluate(() => optics.getStatus().renderer), mode);
    return { page, context };
  }
  try {
    for (const mode of ["webgl2", "canvas2d"]) {
      const { page, context } = await fixture(mode);
      await page.evaluate(() => step(90));
      const idle = await page.evaluate(() => ({ pixels: pixels(), status: optics.getStatus(), pending: pendingFrames() }));
      assert.equal(idle.status.continuousAmbient, false, `${mode}: ambient motion must default to idle sleep`);
      assert.equal(idle.status.running, false);
      assert.equal(idle.pending, 0);
      assert(idle.pixels.total > 0, `${mode}: idle sleep must preserve the visible ambient frame`);
      await page.evaluate(() => step(180));
      assert.equal(await page.evaluate(() => optics.getStatus().frames), idle.status.frames, `${mode}: sleeping field must not draw`);
      assert.deepEqual(await page.evaluate(() => pixels()), idle.pixels, `${mode}: sleeping frame must remain unchanged`);
      const baseline = await page.evaluate(() => pixels());
      await page.mouse.move(460, 130);
      assert.equal(await page.evaluate(() => pendingFrames()), 1, `${mode}: pointer movement must wake exactly one loop`);
      await page.evaluate(() => step(18));
      const aura = await page.evaluate(() => ({ ...pixels(), status: optics.getStatus() }));
      assert(aura.upper > baseline.upper + 2500, `${mode}: pointer must light the upper half, not just the horizon`);
      assert(aura.status.pointerActive && aura.status.pointerGain > 0.9);
      await page.evaluate(() => step(24));
      assert(await page.evaluate(() => optics.getStatus().pointerGain > 0.99), `${mode}: pointer must remain bright before 750ms`);
      await page.evaluate(() => step(15));
      const fading = await page.evaluate(() => optics.getStatus().pointerGain);
      assert(fading > 0.3 && fading < 0.8, `${mode}: stationary pointer must fade between 750ms and 1200ms`);
      await page.evaluate(() => step(17));
      const faded = await page.evaluate(() => optics.getStatus());
      assert.equal(faded.pointerGain, 0, `${mode}: stationary aura must vanish at 1200ms`);
      assert.equal(faded.pointerActive, false);
      assert.equal(faded.running, false);
      assert.equal(await page.evaluate(() => pendingFrames()), 0);
      await page.mouse.move(680, 220, { steps: 8 });
      await page.evaluate(() => step(8));
      const wake = await page.evaluate(() => optics.getStatus());
      assert(wake.wakeCount > 0 && wake.waveActive, `${mode}: mouse motion must inject real waves`);
      await page.evaluate(() => window.dispatchEvent(new PointerEvent("pointerout", { relatedTarget: null })));
      await page.evaluate(() => step(35));
      assert.equal(await page.evaluate(() => optics.getStatus().pointerActive), false);
      await page.screenshot({ path: path.join(artifacts, mode + "-wake.png") });
      await page.evaluate(() => settle());
      assert.equal(await page.evaluate(() => optics.getStatus().waveActive), false, `${mode}: movement waves must settle before sleeping`);
      assert.equal(await page.evaluate(() => optics.getStatus().running), false);

      await page.evaluate(() => {
        optics.update({ pointerEffects: false }); optics.update({ pointerEffects: true });
        document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: 460, clientY: 130, pointerType: "mouse", isPrimary: true }));
        step(12);
      });
      const press = await page.evaluate(() => ({ ...pixels(), status: optics.getStatus() }));
      assert(press.status.pressCount === 1 && press.status.waveActive);
      assert(press.upper > baseline.upper + 1000, `${mode}: click wave must render without pointer aura`);
      assert.equal(press.status.pointerActive, false);
      assert.deepEqual(await page.evaluate(() => badFillAlphas), [], "Wave cell glows must not inherit glyph alpha");
      await page.screenshot({ path: path.join(artifacts, mode + "-press.png") });
      await page.evaluate(() => settle());
      assert.equal(await page.evaluate(() => optics.getStatus().running), false, `${mode}: click waves must finish and return to idle`);

      await page.evaluate(() => {
        optics.update({ continuousAmbient: true });
        document.body.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 420, clientY: 120, pointerType: "mouse", isPrimary: true }));
        step(90);
      });
      const continuous = await page.evaluate(() => ({ pixels: pixels(), status: optics.getStatus() }));
      assert.equal(continuous.status.pointerGain, 0, `${mode}: continuous ambient must not keep a stationary aura visible`);
      assert.equal(continuous.status.running, true);
      await page.evaluate(() => step(60));
      assert.notEqual(await page.evaluate(() => pixels().fingerprint), continuous.pixels.fingerprint, `${mode}: continuous ambient must remain animated`);
      await page.evaluate(() => { optics.update({ continuousAmbient: false }); step(90); });
      assert.equal(await page.evaluate(() => optics.getStatus().running), false);

      await page.evaluate(() => { window.dispatchEvent(new Event("resize")); step(2); });
      assert.equal(await page.evaluate(() => optics.getStatus().running), true, `${mode}: resize must wake the optical field`);

      await page.getByRole("button", { name: "Native action" }).click();
      await page.getByRole("textbox", { name: "Native input" }).click();
      assert.equal(await page.evaluate(() => nativeClicks), 1);
      assert.equal(await page.evaluate(() => optics.getStatus().pressCount), 1, "Native controls must not inject press waves");
      await page.evaluate(() => { optics.update({ pointerEffects: false }); window.before = optics.getStatus(); });
      await page.mouse.move(300, 110);
      await page.mouse.move(750, 250, { steps: 8 });
      await page.evaluate(() => step(20));
      assert.equal(await page.evaluate(() => optics.getStatus().wakeCount), await page.evaluate(() => before.wakeCount));
      assert.equal(await page.evaluate(() => optics.getStatus().waveActive), false);

      await page.evaluate(() => {
        optics.update({ pointerEffects: true });
        document.documentElement.dataset.reducedMotion = "true";
      });
      await page.evaluate(() => {});
      const stopped = await page.evaluate(() => optics.getStatus().frames);
      await page.mouse.move(400, 130);
      await page.evaluate(() => step(20));
      assert.equal(await page.evaluate(() => optics.getStatus().frames), stopped);
      await page.evaluate(() => { document.documentElement.dataset.reducedMotion = "false"; });
      await page.evaluate(() => {});
      assert.equal(await page.evaluate(() => optics.getStatus().running), true);
      await page.evaluate(() => { window.dispatchEvent(new Event("blur")); window.blurFrames = optics.getStatus().frames; step(20); });
      assert.equal(await page.evaluate(() => optics.getStatus().frames), await page.evaluate(() => blurFrames));
      await page.evaluate(() => { window.dispatchEvent(new Event("focus")); step(2); });
      assert.equal(await page.evaluate(() => optics.getStatus().running), true);
      await page.evaluate(() => {
        document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: 460, clientY: 130, pointerType: "mouse", isPrimary: true }));
        step(2);
      });
      assert.equal(await page.evaluate(() => optics.getStatus().waveActive), true);
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { configurable: true, value: true });
        document.dispatchEvent(new Event("visibilitychange"));
        window.hiddenFrames = optics.getStatus().frames;
        step(20);
      });
      assert.equal(await page.evaluate(() => optics.getStatus().frames), await page.evaluate(() => hiddenFrames));
      assert.equal(await page.evaluate(() => optics.getStatus().waveActive), false);
      assert.equal(await page.evaluate(() => optics.getStatus().pointerActive), false);
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { configurable: true, value: false });
        document.dispatchEvent(new Event("visibilitychange"));
        step(2);
      });
      assert.equal(await page.evaluate(() => optics.getStatus().running), true);
      if (mode === "webgl2") {
        await page.evaluate(() => {
          document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: 460, clientY: 130, pointerType: "mouse", isPrimary: true }));
          step(2);
          document.querySelector("canvas").dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
          window.lostFrames = optics.getStatus().frames;
          step(20);
        });
        assert.equal(await page.evaluate(() => optics.getStatus().frames), await page.evaluate(() => lostFrames));
        assert.equal(await page.evaluate(() => optics.getStatus().waveActive), false);
        assert.equal(await page.evaluate(() => optics.getStatus().running), false);
        await page.evaluate(() => {
          document.querySelector("canvas").dispatchEvent(new Event("webglcontextrestored"));
          step(2);
        });
        assert.equal(await page.evaluate(() => optics.getStatus().running), true);
      }
      await page.evaluate(() => { optics.dispose(); window.finalFrames = optics.getStatus().frames; });
      await page.mouse.move(300, 90);
      await page.evaluate(() => step(20));
      assert.equal(await page.evaluate(() => optics.getStatus().frames), await page.evaluate(() => finalFrames));
      assert.equal(await page.evaluate(() => optics.getStatus().running), false);
      assert.equal(await page.evaluate(() => pendingFrames()), 0);
      assert.equal(await page.evaluate(() => maximumPendingFrames()), 1, `${mode}: refreshes and pointer events must never create duplicate animation loops`);
      console.log(`PASS ${mode}: idle freeze/wake, 750-1200ms fade, continuous ambient, upper-screen aura, motion wake, click pixels, native controls, toggles and lifecycle`, { baseline: baseline.upper, aura: aura.upper, press: press.upper });
      await context.close();
    }
    const { page, context } = await fixture("webgl2", { width: 390, height: 844 });
    await page.mouse.move(150, 130);
    await page.mouse.move(330, 240, { steps: 8 });
    await page.evaluate(() => step(15));
    assert((await page.evaluate(() => pixels())).upper > 1000);
    await page.screenshot({ path: path.join(artifacts, "mobile.png") });
    await context.close();
    assert.deepEqual(errors, []);
    console.log("PASS mobile canvas and zero external requests/runtime errors");
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
