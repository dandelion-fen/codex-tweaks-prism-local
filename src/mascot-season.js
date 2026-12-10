// Local calendar decoration; no host holiday modules, assets or network calls.
export function companionSeason(choice = "auto", date = new Date()) {
  if (["off", "spring", "summer", "autumn", "winter"].includes(choice)) return choice;
  const month = date.getMonth();
  return month < 2 || month === 11 ? "winter" : month < 5 ? "spring" : month < 8 ? "summer" : "autumn";
}

export function drawSeason(context, { season, tick = 0, width, height, moving = false }) {
  if (!context) return;
  context.clearRect(0, 0, width, height);
  if (season === "off") return;
  const phase = moving ? tick : 0;
  const colors = { winter: "#e5f2ff", spring: "#f4a8c9", summer: "#dae99b", autumn: "#dc995b" };
  context.fillStyle = colors[season];
  // A bounded local strip above the composer; never a full-window particle loop.
  for (let i = 0; i < 12; i++) {
    const x = ((i * 97 + Math.sin(phase / 17 + i) * 9) % Math.max(1, width - 6) + width - 6) % Math.max(1, width - 6);
    const y = (i * 19 + phase * (season === "summer" ? .3 : 1.2)) % Math.max(1, height - 12);
    context.globalAlpha = season === "summer" ? .4 + .4 * Math.abs(Math.sin(phase / 10 + i)) : .7;
    context.fillRect(Math.round(x), Math.round(y), season === "autumn" ? 4 : 2, season === "spring" ? 3 : 2);
    if (season === "winter" && i % 4 === 0) context.fillRect(Math.round(x) - 1, Math.round(y) + 1, 4, 1);
  }
  context.globalAlpha = 1;
}
