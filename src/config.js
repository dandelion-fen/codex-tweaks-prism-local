/* Palette values adapted from Obsidian Prism by RMvdesi, GPL-3.0-only.
 * Modified 2026-12-06: isolated Codex palette/config adapter and legacy migration.
 * Modified 2026-12-10: validated companion preferences with existing-config migration.
 * Upstream: f9294d6bb617ed45a1830b441ac5e1ca2795d6b7, style.css.
 */
export const DEFAULT_CONFIG = Object.freeze({
  version: 1, theme: "system", accent: "#669df6", accentMode: "theme",
  surfaceOpacity: 92, dim: 55, blur: 0, glassBlur: 18,
  fit: "cover", positionX: 50, positionY: 50, imageOpacity: 100,
  motion: true, motionLevel: "standard", optics: true, ambientIntensity: 65,
  pointerEffects: true, pointerStrength: 75,
  continuousAmbient: false, rimLight: true, rimStrength: 70,
  composerBeam: true, sidebarBeam: true, beamPalette: "gemini", beamSpeed: 100,
  sidebarStyle: "sweep",
  mascots: true, mascotInteractive: true, mascotMode: "duo", mascotSize: 3, mascotPosition: 80,
  mascotCatPosition: null, mascotClawdPosition: null, mascotStack: "none", mascotSeason: "auto",
  randomCategory: "pc",
  dockCollapsed: false, dockX: null, dockY: null,
  facets: true, conversationOpacity: 90, wallpaperEnabled: true, nativeCaptionContrast: true, paused: false,
});

export const THEMES = Object.freeze({
  system: Object.freeze({ label: "跟随系统", name: "Automatic", base: "14 14 17", sidebar: "#09090b", card: "#141418" }),
  obsidian: Object.freeze({ label: "黑曜石", name: "Obsidian Dark", dark: true,
    base: "14 14 17", sidebar: "#09090b", card: "#141418", text: "#f2f2f5", muted: "#8a8a98",
    secondary: "#c4c4ce", border: "#dae4ff1b", accent: "#669df6", link: "#8ab4f8",
    popover: "#17181eed", specular: "#ffffff18",
    sheen: "linear-gradient(172deg,#ffffff0c,#a0b9f504 36%,#0a0b1033)",
    keycap: "radial-gradient(120% 120% at 50% 0,#1c1e28,#101117)",
    shadow: "inset 0 1px 0 #ffffff18,0 12px 32px -8px #0000005c" }),
  warm: Object.freeze({ label: "暖炭灰", name: "Warm Charcoal", dark: true,
    base: "20 20 19", sidebar: "#10100f", card: "#1b1a18", text: "#f2efe9", muted: "#a39e93",
    secondary: "#cec8bc", border: "#f5f0e61c", accent: "#d97757", link: "#e59377",
    popover: "#191816ed", specular: "#fff8ec18",
    sheen: "linear-gradient(172deg,#fff8ec0b,#d9775704 38%,#100f0d33)",
    keycap: "radial-gradient(120% 120% at 50% 0,#24211e,#151412)",
    shadow: "inset 0 1px 0 #fff8ec18,0 12px 32px -8px #0000005c" }),
  crystal: Object.freeze({ label: "日光水晶", name: "Daylight Crystal", dark: false,
    base: "244 247 251", sidebar: "#e8eef6", card: "#ffffff", text: "#0f172a", muted: "#4b5b73",
    secondary: "#334155", border: "#0f172a26", accent: "#2563eb", link: "#1d4ed8",
    popover: "#fffffff5", specular: "#fffffff0",
    sheen: "linear-gradient(176deg,#fffffff5,#f1f6ff8c)",
    keycap: "radial-gradient(120% 120% at 50% 0,#fff,#eef3fa)",
    shadow: "0 1px 3px #0f172a0f,0 10px 28px -6px #1e3a8a1a,0 0 0 1px #0f172a0f" }),
  alabaster: Object.freeze({ label: "暖雪花石", name: "Warm Alabaster", dark: false,
    base: "246 244 238", sidebar: "#ebe6dc", card: "#ffffff", text: "#1c1814", muted: "#574f45",
    secondary: "#3f3830", border: "#2a201428", accent: "#c25934", link: "#b54d28",
    popover: "#fffffff5", specular: "#fffffff0",
    sheen: "linear-gradient(176deg,#fffffff7,#faf6ee94)",
    keycap: "radial-gradient(120% 120% at 50% 0,#fff,#f4efe6)",
    shadow: "0 1px 3px #2a20140f,0 10px 26px -6px #4434201a,0 0 0 1px #2a201411" }),
});

const LEGACY = Object.freeze({ graphite: "obsidian", paper: "crystal", forest: "obsidian", wine: "warm" });
export function resolvePalette(themeId, hostDark) {
  const id = Object.hasOwn(LEGACY, themeId) ? LEGACY[themeId] : themeId;
  const resolvedId = !Object.hasOwn(THEMES, id) || id === "system" ? (hostDark ? "obsidian" : "crystal") : id;
  return { ...THEMES[resolvedId], id: resolvedId };
}

const NUMBER_RANGES = Object.freeze({
  surfaceOpacity: [0, 100], dim: [0, 100], blur: [0, 40], glassBlur: [0, 40],
  positionX: [0, 100], positionY: [0, 100], imageOpacity: [0, 100],
  ambientIntensity: [0, 100], conversationOpacity: [0, 100], pointerStrength: [0, 100],
  rimStrength: [0, 100], beamSpeed: [25, 200],
  mascotSize: [2, 4], mascotPosition: [0, 100],
  mascotCatPosition: [0, 100], mascotClawdPosition: [0, 100],
  dockX: [0, 100], dockY: [0, 100],
});

export function normalizeConfig(input) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const result = { ...DEFAULT_CONFIG };
  if (typeof source.theme === "string") {
    if (Object.hasOwn(LEGACY, source.theme)) result.theme = LEGACY[source.theme];
    else if (Object.hasOwn(THEMES, source.theme)) result.theme = source.theme;
  }
  if (typeof source.accent === "string" && /^#[\da-f]{6}$/i.test(source.accent)) {
    result.accent = source.accent.toLowerCase();
    result.accentMode = source.accentMode === "theme" || (!source.accentMode && result.accent === "#45b58f") ? "theme" : "custom";
  }
  if (["theme", "custom"].includes(source.accentMode)) result.accentMode = source.accentMode;
  if (["cover", "contain", "tile"].includes(source.fit)) result.fit = source.fit;
  if (["subtle", "standard", "ultra"].includes(source.motionLevel)) result.motionLevel = source.motionLevel;
  if (["gemini", "aurora", "colorful", "neon", "accent"].includes(source.beamPalette)) result.beamPalette = source.beamPalette;
  if (["sweep", "pulse-inner", "pulse-outside"].includes(source.sidebarStyle)) result.sidebarStyle = source.sidebarStyle;
  if (["duo", "cat", "clawd"].includes(source.mascotMode)) result.mascotMode = source.mascotMode;
  if (["none", "cat-on-clawd", "clawd-on-cat"].includes(source.mascotStack)) result.mascotStack = source.mascotStack;
  if (["auto", "off", "spring", "summer", "autumn", "winter"].includes(source.mascotSeason)) result.mascotSeason = source.mascotSeason;
  if (["pc", "fj", "moe", "ys", "miku", "mp"].includes(source.randomCategory)) result.randomCategory = source.randomCategory;
  for (const [key, [minimum, maximum]] of Object.entries(NUMBER_RANGES)) {
    if (typeof source[key] === "number" && Number.isFinite(source[key])) {
      result[key] = Math.min(maximum, Math.max(minimum, source[key]));
    }
  }
  for (const key of ["motion", "wallpaperEnabled", "paused", "optics", "facets", "pointerEffects",
    "continuousAmbient", "rimLight", "composerBeam", "sidebarBeam", "mascots", "mascotInteractive", "dockCollapsed", "nativeCaptionContrast"]) {
    if (typeof source[key] === "boolean") result[key] = source[key];
  }
  result.mascotSize = Math.round(result.mascotSize);
  return result;
}
