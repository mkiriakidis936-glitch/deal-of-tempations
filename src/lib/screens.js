// 32.9.0 · Release 3.0 RC · 🖥️ Εξωτερικές οθόνες του παιχνιδιού.
// Ρυθμίσεις ανά οθόνη (AppSetting «screen_settings»), δοκιμαστική εικόνα από μακριά και σήμα «είμαι ανοιχτή».
import { appApi, request } from '@/api/apiClient';

export const SCREENS = [
  { id: 'tv', icon: '📺', label: 'TV (κεντρική)', path: '/tv', desc: 'Η μεγάλη οθόνη της βραδιάς. Smart TV, Apple TV/Chromecast ή MacBook με HDMI.' },
  { id: 'tv2', icon: '🖥️', label: 'TV 2 (4 οθόνες)', path: '/tv2', desc: 'Δεύτερη οθόνη 2×2· τι δείχνει κάθε κομμάτι το διαλέγεις από το Control Panel.' },
  { id: 'control', icon: '🎛️', label: 'Control Panel', path: '/control', desc: 'MacBook ή υπολογιστής της διοργάνωσης.' },
  { id: 'tablet', icon: '📋', label: 'Tablet διοργανώτριας', path: '/', desc: 'iPad ή MacBook στη θέση του Tablet.' },
  { id: 'host', icon: '🎚️', label: 'Κονσόλα στο κινητό', path: '/host', desc: 'Το κινητό της διοργανώτριας.' },
  { id: 'dj', icon: '🎧', label: 'DJ Tablet', path: '/dj', desc: '4.0.0 · 6 μεγάλα κουμπιά για να τρέχεις τη βραδιά από την κονσόλα· στέλνει και σήματα MIDI στο Traktor Pro.' },
  { id: 'play', icon: '📱', label: 'Κινητά παικτριών', path: '/play', desc: 'Κάθε παίκτρια με το κινητό της.' },
];
export const screenOf = (id) => SCREENS.find((s) => s.id === id) || null;
export const SCREEN_KEY = 'screen_settings';
export const DEFAULT_SCREEN = { zoom: 100, rotate: 0, margin: 0, tapFull: false, hideCursor: false };
export const ZOOMS = [60, 70, 80, 90, 100, 110, 125, 150, 175, 200];
export const ROTATES = [0, 90, 180, 270];
export const MARGINS = [0, 2, 4, 6, 8, 10]; // % περιθώριο (overscan τηλεόρασης)
export const TEST_SECS = 30;

export const clampScreen = (s = {}) => ({
  zoom: ZOOMS.includes(Number(s.zoom)) ? Number(s.zoom) : 100,
  rotate: ROTATES.includes(Number(s.rotate)) ? Number(s.rotate) : 0,
  margin: MARGINS.includes(Number(s.margin)) ? Number(s.margin) : 0,
  tapFull: !!s.tapFull,
  hideCursor: !!s.hideCursor,
});
export const settingsFor = (all, id) => clampScreen({ ...DEFAULT_SCREEN, ...((all || {})[id] || {}) });
// Δοκιμαστική εικόνα από το Admin: { screen, at, until } — η οθόνη τη δείχνει όσο κρατά.
export const testActive = (all, id, now = Date.now()) => { const t = all?.test; return !!t && (t.screen === id || t.screen === 'all') && now < Number(t.until || 0); };

export async function loadScreenSettings() {
  const { items } = await appApi.entities.AppSetting.filter({ key: SCREEN_KEY }, { limit: 1 });
  return items?.[0] || null;
}
export function subscribeScreenSettings(onChange) {
  return appApi.entities.AppSetting.subscribe((event) => {
    if (event?.type === 'resync') { loadScreenSettings().then((rec) => onChange(rec?.value || {})).catch(() => {}); return; }
    if (event?.data?.key !== SCREEN_KEY) return;
    onChange(event.type === 'delete' ? {} : (event.data.value || {}));
  });
}
export async function saveScreenSettings(next) {
  const rec = await loadScreenSettings();
  if (rec?.id) await appApi.entities.AppSetting.update(rec.id, { value: next });
  else await appApi.entities.AppSetting.create({ key: SCREEN_KEY, value: next });
  return next;
}

// Σήμα «η οθόνη είναι ανοιχτή» (κάθε 15″): ποια οθόνη, ανάλυση, συσκευή.
const DEVICE_KEY = 'dot_screen_device';
export function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) { id = Math.random().toString(36).slice(2, 12); localStorage.setItem(DEVICE_KEY, id); }
    return id;
  } catch { return 'nostore'; }
}
export function deviceKind(ua = typeof navigator !== 'undefined' ? navigator.userAgent : '') {
  if (/iPad|Macintosh.*Mobile/.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/Android.*Mobile/.test(ua)) return 'Android κινητό';
  if (/Android/.test(ua)) return 'Android tablet/TV';
  if (/SmartTV|SMART-TV|Tizen|Web0S|webOS|BRAVIA|AFT|CrKey|AppleTV/i.test(ua)) return 'Smart TV';
  if (/Macintosh/.test(ua)) return 'MacBook / Mac';
  if (/Windows/.test(ua)) return 'Windows';
  return 'Άλλη συσκευή';
}
export function pingScreen(screen, extra = {}) {
  if (typeof window === 'undefined') return Promise.resolve();
  return request('POST', '/api/entities/screen-presence', {
    screen, device: deviceId(), kind: deviceKind(), w: window.innerWidth, h: window.innerHeight,
    dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100, full: !!document.fullscreenElement, ...extra,
  }).catch(() => {});
}
export const loadPresence = () => request('GET', '/api/entities/screen-presence');
