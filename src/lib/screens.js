// 32.9.0 · Release 3.0 RC · 🖥️ Εξωτερικές οθόνες του παιχνιδιού.
// Λίστα οθονών και σήμα «είμαι ανοιχτή» (28.0.0 · οι ρυθμίσεις «Οθόνες» αφαιρέθηκαν).
import { request } from '@/api/apiClient';

export const SCREENS = [
  { id: 'tv', icon: '📺', label: 'TV (κεντρική)', path: '/tv', desc: 'Η μεγάλη οθόνη της βραδιάς. Smart TV, Apple TV/Chromecast ή MacBook με HDMI.' },
  { id: 'tv2', icon: '🖥️', label: 'TV 2 (4 οθόνες)', path: '/tv2', desc: 'Δεύτερη οθόνη 2×2· τι δείχνει κάθε κομμάτι το διαλέγεις από το Control Panel.' },
  { id: 'tv3', icon: '🎥', label: 'TV 3 (κάμερες & στιγμές)', path: '/tv3', desc: 'Τρίτη οθόνη: οι κάμερες ζωντανά και οι στιγμές που κράτησες.' }, // 10.0.0
  { id: 'control', icon: '🎛️', label: 'Control Panel', path: '/control', desc: 'MacBook ή υπολογιστής της βραδιάς.' },
  { id: 'tablet', icon: '📋', label: 'Tablet διοργανώτριας', path: '/', desc: 'iPad ή MacBook στη θέση του Tablet.' },
  { id: 'host', icon: '🎚️', label: 'Κονσόλα στο κινητό', path: '/host', desc: 'Το κινητό της διοργανώτριας.' },
  { id: 'play', icon: '📱', label: 'Κινητά παικτριών', path: '/play', desc: 'Κάθε παίκτρια με το κινητό της.' },
];
export const screenOf = (id) => SCREENS.find((s) => s.id === id) || null;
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
