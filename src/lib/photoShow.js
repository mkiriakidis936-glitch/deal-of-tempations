let current = {};
export function setPhotoShow(cfg) {
  current = cfg || {};
}
export function photoShow() {
  return current;
}
export const activeSet = (cfg) => cfg?.sets?.[cfg.active] || {};
export function pictures(cfg, key, fallback) {
  const set = activeSet(cfg);
  const urls = [...new Set((set.scenes?.[key] || []).filter(Boolean))];
  if (!urls.length && fallback) urls.push(fallback);
  return urls.map((url) => ({ url, ...set.frames?.[url] }));
}
export function lineup(cfg, key, at, fallback, store) {
  const photos = pictures(cfg, key, fallback);
  if (photos.length < 2) return photos;
  let i = Math.floor(Number(at) || 0) % photos.length;
  try {
    const k = "dot:rotation:" + cfg.active + ":" + key;
    const prev = JSON.parse(store.getItem(k) || "null");
    if (prev)
      i =
        prev.at === at ? prev.i % photos.length : (prev.i + 1) % photos.length;
    store.setItem(k, JSON.stringify({ at, i }));
  } catch {
    /* storage unavailable */
  }
  return [...photos.slice(i), ...photos.slice(0, i)];
}
export function remember(item) {
  try {
    const key = "dot:shown";
    const entries = JSON.parse(localStorage.getItem(key) || "[]");
    if (entries.some((x) => x.event === item.event && x.url === item.url))
      return;
    localStorage.setItem(key, JSON.stringify([item, ...entries].slice(0, 500)));
  } catch {
    /* private mode */
  }
}
export function phonePhoto(key, at, fallback) {
  if (!current.enabled) return fallback;
  const list = pictures(current, key, fallback);
  return list[Math.floor(Number(at) || 0) % list.length]?.url || fallback;
}
