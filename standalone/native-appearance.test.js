import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNativeAppearanceSettings } from './native-appearance.js';

function host(overrides = {}) {
  return { location: { protocol: 'app:', hostname: '-' },
    electronBridge: { getDesktopUserAgent: async () => 'Codex Desktop/26.1201.41126 (Windows NT 10.0; x64)' },
    document: { scripts: [{ src: 'app://-/assets/348410.814aad19a5.js' }] }, ...overrides };
}
test('native appearance loader accepts only the verified host, entry and settings shape', async () => {
  const settings = { read() {}, write() {} }; const ids = [];
  assert.equal(await loadNativeAppearanceSettings(host(), async url => {
    assert.equal(url, 'app://-/assets/348410.814aad19a5.js');
    return { __webpack_require__(id) { ids.push(id); return { appServices: { settings } }; } };
  }), settings); assert.deepEqual(ids, ['GaA7']);
});
test('unknown client builds and ordinary browser pages never import native modules', async () => {
  let calls = 0;
  for (const h of [host({ location: { protocol: 'https:', hostname: 'example.com' } }), host({ electronBridge: {} }),
    host({ electronBridge: { getDesktopUserAgent: async () => 'Codex Desktop/future' } }), host({ document: { scripts: [] } })]) {
    await assert.rejects(loadNativeAppearanceSettings(h, async () => { calls++; }));
  }
  assert.equal(calls, 0);
});
test('changed runtime or missing appearance service fails closed', async () => {
  for (const runtime of [{}, { __webpack_require__: () => ({}) }]) {
    await assert.rejects(loadNativeAppearanceSettings(host(), async () => runtime));
  }
});
