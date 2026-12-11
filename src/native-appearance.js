// Keep Electron's native caption symbols aligned with an explicit Prism palette.
// Only appearanceTheme is accessed. A same-origin lease prevents competing windows.
export const NATIVE_APPEARANCE_KEY = 'prism:native-appearance:v1';
const valid = value => ['system', 'light', 'dark'].includes(value);
const selected = value => valid(value?.configured) ? value.configured
  : valid(value?.effective) ? value.effective : null;

export function createNativeAppearance({ loadSettings, storage, locks } = {}) {
  let desired = null, requested = false, stopped = false, blocked = false;
  let settings, original = null, written = null, release, leaseTask;
  let queue = Promise.resolve(), status = 'idle';
  function removeMarker() { storage.removeItem(NATIVE_APPEARANCE_KEY); }
  async function acquire() {
    if (release) return true;
    if (!locks?.request) return false;
    return new Promise((resolve, reject) => {
      leaseTask = locks.request('prism-native-appearance', { ifAvailable: true }, lock => {
        if (!lock) { resolve(false); return; }
        return new Promise(done => { release = done; resolve(true); });
      });
      leaseTask.catch(reject);
    });
  }
  async function unlock() {
    release?.(); release = null;
    await leaseTask; leaseTask = null;
  }
  async function restore() {
    if (settings && written !== null) {
      const current = selected(await settings.read('appearanceTheme'));
      // A user setting made since our last write belongs to the user.
      if (current === written) await settings.write('appearanceTheme', original);
      removeMarker();
    }
    original = written = null;
    await unlock();
  }
  async function reconcile() {
    if (desired === null && (original !== null || !storage?.getItem(NATIVE_APPEARANCE_KEY))) {
      await restore(); blocked = false; status = stopped ? 'stopped' : 'idle'; return;
    }
    if (blocked) return;
    if (!await acquire()) { status = 'other-window-or-unavailable'; return; }
    settings ||= await loadSettings();
    if (typeof settings?.read !== 'function' || typeof settings?.write !== 'function') throw Error('unsupported-host');
    let current = selected(await settings.read('appearanceTheme'));
    if (!current) throw Error('unsupported-theme');
    if (original === null) {
      let recovery;
      const raw = storage.getItem(NATIVE_APPEARANCE_KEY);
      try { recovery = raw && raw.length < 256 ? JSON.parse(raw) : null; } catch {}
      if (recovery?.version === 1 && valid(recovery.original) && ['light', 'dark'].includes(recovery.written) && current === recovery.written) {
        original = recovery.original; written = recovery.written;
      } else { original = current; removeMarker(); }
    } else if (written !== null && current !== written) {
      removeMarker(); original = written = null; blocked = true;
      status = 'user-changed'; await unlock(); return;
    }
    if (written === null) original = current;
    while (desired !== null && current !== desired) {
      const target = desired;
      // Save before the persistent host write so a later connection can recover
      // after a renderer reload or forced termination. Never write without it.
      storage.setItem(NATIVE_APPEARANCE_KEY, JSON.stringify({ version: 1, original, written: target }));
      await settings.write('appearanceTheme', target);
      written = target; current = selected(await settings.read('appearanceTheme'));
      if (current !== target) { status = 'unavailable'; return; }
    }
    if (desired === null) { await restore(); status = stopped ? 'stopped' : 'idle'; }
    else status = 'synced';
  }
  function enqueue() {
    queue = queue.then(reconcile).catch(async () => {
      status = 'unavailable';
      // Preserve a recovery marker if a write succeeded but restoration failed.
      await unlock().catch(() => {});
    });
    return queue;
  }
  return {
    update(mode) {
      if (stopped) return queue;
      const next = ['dark', 'light'].includes(mode) ? mode : null;
      if (requested && next === desired) return queue;
      requested = true; desired = next; return enqueue();
    },
    dispose() { if (!stopped) { stopped = true; desired = null; enqueue(); } return queue; },
    get status() { return status; },
  };
}
