import { createNativeAppearance } from '../src/native-appearance.js';

// Internal host interface, deliberately limited to the entry/build verified on
// the reference Windows client. Unknown releases retain their native behavior.
const ENTRY = 'app://-/assets/348410.814aad19a5.js';
export async function loadNativeAppearanceSettings(host = globalThis, importEntry = url => import(url)) {
  const bridge = host.electronBridge;
  if (host.location?.protocol !== 'app:' || host.location?.hostname !== '-' ||
      typeof bridge?.getDesktopUserAgent !== 'function' ||
      await bridge.getDesktopUserAgent() !== 'Codex Desktop/26.1201.41126 (Windows NT 10.0; x64)' ||
      ![...host.document.scripts].some(script => script.src === ENTRY)) throw Error('unsupported-host');
  const runtime = await importEntry(ENTRY);
  if (typeof runtime.__webpack_require__ !== 'function') throw Error('unsupported-runtime');
  const settings = runtime.__webpack_require__('GaA7')?.appServices?.settings;
  if (typeof settings?.read !== 'function' || typeof settings?.write !== 'function') throw Error('unsupported-settings');
  return settings;
}

export function createHostNativeAppearance() {
  return createNativeAppearance({ loadSettings: loadNativeAppearanceSettings,
    storage: globalThis.localStorage, locks: globalThis.navigator?.locks });
}
