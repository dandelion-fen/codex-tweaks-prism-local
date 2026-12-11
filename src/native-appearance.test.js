import test from 'node:test';
import assert from 'node:assert/strict';
import { createNativeAppearance, NATIVE_APPEARANCE_KEY as KEY } from './native-appearance.js';

function fixture({ configured, effective = 'system', entries = new Map(), locks, write } = {}) {
  const writes = [], reads = [];
  const storage = { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value), removeItem: key => entries.delete(key) };
  const settings = {
    async read(key) { reads.push(key); return { configured, effective }; },
    async write(key, value) { assert.equal(key, 'appearanceTheme'); assert(['system', 'light', 'dark'].includes(value)); await write?.(value); writes.push(value); configured = effective = value; },
  };
  locks ||= { held: false, async request(name, options, callback) {
    assert.equal(name, 'prism-native-appearance'); assert.equal(options.ifAvailable, true);
    if (this.held) return callback(null);
    this.held = true; try { return await callback({}); } finally { this.held = false; }
  } };
  return { adapter: createNativeAppearance({ loadSettings: async () => settings, storage, locks }), entries, writes, reads, locks,
    external(value) { configured = effective = value; }, settings };
}

test('native caption restores an unset configured theme through the effective enum', async () => {
  const f = fixture(); await f.adapter.update('dark');
  assert.equal(f.adapter.status, 'synced'); assert.deepEqual(f.writes, ['dark']);
  assert.deepEqual(JSON.parse(f.entries.get(KEY)), { version: 1, original: 'system', written: 'dark' });
  await f.adapter.dispose(); assert.deepEqual(f.writes, ['dark', 'system']);
  assert.equal(f.entries.size, 0); assert.equal(f.locks.held, false);
  assert(f.reads.every(key => key === 'appearanceTheme'));
});

test('dark/light palette switches preserve the original mode and restore on pause', async () => {
  const f = fixture({ configured: 'light' });
  await f.adapter.update('dark'); await f.adapter.update('light'); await f.adapter.update('dark');
  await f.adapter.update(null); assert.deepEqual(f.writes, ['dark', 'light', 'dark', 'light']);
  assert.equal(f.entries.size, 0); await f.adapter.dispose();
});

test('automatic mode and already matching themes cause no unnecessary host writes', async () => {
  const f = fixture({ configured: 'dark' }); await f.adapter.update(null); assert.equal(f.reads.length, 0);
  await f.adapter.update('dark'); await f.adapter.update('dark'); await f.adapter.dispose();
  assert.deepEqual(f.writes, []);
});

test('external user changes are preserved, and control resumes only after disabling', async () => {
  const f = fixture(); await f.adapter.update('dark'); f.external('system');
  await f.adapter.update('light'); assert.equal(f.adapter.status, 'user-changed');
  await f.adapter.update('dark'); assert.deepEqual(f.writes, ['dark']);
  await f.adapter.update(null); await f.adapter.update('light'); await f.adapter.dispose();
  assert.deepEqual(f.writes, ['dark', 'light', 'system']);
});

test('dispose does not overwrite a later manual appearance selection', async () => {
  const f = fixture(); await f.adapter.update('dark'); f.external('light'); await f.adapter.dispose();
  assert.deepEqual(f.writes, ['dark']); assert.equal(f.entries.size, 0);
});

test('rapid updates and disposal during a pending write finish by restoring the baseline', async () => {
  let entered, finish;
  const started = new Promise(resolve => { entered = resolve; });
  const gate = new Promise(resolve => { finish = resolve; });
  const f = fixture({ write: async value => { if (value === 'dark') { entered(); await gate; } } });
  const first = f.adapter.update('dark'); await started;
  f.adapter.update('light'); const done = f.adapter.dispose(); finish(); await first; await done;
  assert.deepEqual(f.writes, ['dark', 'system']); assert.equal(f.entries.size, 0);
  await f.adapter.update('dark'); assert.deepEqual(f.writes, ['dark', 'system']);
});

test('a recovery marker retains the original setting across a renderer reload', async () => {
  const entries = new Map([[KEY, JSON.stringify({ version: 1, original: 'system', written: 'dark' })]]);
  const f = fixture({ configured: 'dark', entries });
  await f.adapter.update('light'); await f.adapter.dispose(); assert.deepEqual(f.writes, ['light', 'system']);
});

test('automatic mode restores an interrupted session marker on reconnection', async () => {
  const entries = new Map([[KEY, JSON.stringify({ version: 1, original: 'system', written: 'dark' })]]);
  const f = fixture({ configured: 'dark', entries });
  await f.adapter.update(null); assert.deepEqual(f.writes, ['system']); assert.equal(entries.size, 0);
});

test('stale or malformed recovery data does not replace the current user baseline', async () => {
  for (const marker of ['{', JSON.stringify({ version: 1, original: 'invalid', written: 'dark' }), JSON.stringify({ version: 1, original: 'system', written: 'dark' })]) {
    const f = fixture({ configured: 'light', entries: new Map([[KEY, marker]]) });
    await f.adapter.update('dark'); await f.adapter.dispose(); assert.deepEqual(f.writes, ['dark', 'light']);
  }
});

test('another active window cannot overwrite the lease owner or its recovery marker', async () => {
  const first = fixture(); await first.adapter.update('dark');
  const second = fixture({ configured: 'dark', entries: first.entries, locks: first.locks });
  await second.adapter.update('light'); assert.deepEqual(second.writes, []);
  assert.equal(second.adapter.status, 'other-window-or-unavailable');
  await second.adapter.dispose(); assert(first.entries.has(KEY));
  await first.adapter.dispose(); assert.equal(first.entries.size, 0);
});

test('unavailable persistent storage prevents changing a persistent host setting', async () => {
  const f = fixture();
  const adapter = createNativeAppearance({ loadSettings: async () => f.settings, locks: f.locks,
    storage: { getItem: () => null, removeItem() {}, setItem() { throw Error('blocked'); } } });
  await adapter.update('dark'); assert.equal(adapter.status, 'unavailable'); assert.deepEqual(f.writes, []);
  await adapter.dispose(); assert.equal(f.locks.held, false);
});

test('unsupported host or missing lease API degrades without writing', async () => {
  const f = fixture();
  for (const options of [{ loadSettings: async () => { throw Error('unsupported'); }, locks: f.locks }, { loadSettings: async () => f.settings }]) {
    const adapter = createNativeAppearance({ ...options, storage: { getItem: () => null, removeItem() {} } });
    await adapter.update('dark'); await adapter.dispose(); assert.deepEqual(f.writes, []);
  }
});
