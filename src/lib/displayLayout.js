// Presentation-only layout utilities. No session or scoring state is changed.
export function fitPreview(width, height, availableWidth, maximumScale = 1) {
  const w = Number(width), h = Number(height), a = Number(availableWidth), m = Number(maximumScale);
  if (![w, h, a, m].every(Number.isFinite) || w <= 0 || h <= 0 || a <= 0 || m <= 0) return { scale: 0, width: 0, height: 0 };
  const scale = Math.min(m, a / w);
  return { scale, width: w * scale, height: h * scale };
}
export function screenSnapshot(screens, now, maxAge = 60000) {
  if (!Array.isArray(screens) || !Number.isFinite(now)) return [];
  return screens.filter((screen) => screen && typeof screen.screen === 'string' && Number.isFinite(screen.seenAt) && screen.seenAt <= now && now - screen.seenAt < maxAge);
}
