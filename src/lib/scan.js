// 5.0 · 👣 Barefoot & Pedicure Match Scanner — καθαρές συναρτήσεις (κινητό, Tablet, TV, τεστ).
// Η φωτογραφία ΔΕΝ ανεβαίνει πουθενά: το χρώμα διαβάζεται μέσα στο κινητό, κρατιέται μόνο το αποτέλεσμα.
import * as E from './campaignEngine.js';
import { openMysteryBox } from './mysteryBox.js';
import { SCAN_CATALOG, SCAN_TONES, SCAN_STYLES } from '../data/scanCatalog.js';

// Χρώμα από ένα σημείο του νυχιού (r,g,b 0–255) → ένα από τα SCAN_TONES.
export function toneOfRGB(r, g, b) {
  const mx = Math.max(r, g, b); const mn = Math.min(r, g, b);
  const v = mx / 255; const s = mx ? (mx - mn) / mx : 0;
  let h = 0;
  if (mx !== mn) {
    if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4;
    h = (h * 60 + 360) % 360;
  }
  if (v < 0.22) return 'dark';
  if (s < 0.12 && v > 0.85) return 'white';
  if ((h >= 330 || h < 20) && s > 0.45) return v < 0.45 ? 'dark' : 'red';
  if (h >= 20 && h < 55 && s > 0.55 && v > 0.55) return 'glitter';
  if (s > 0.7 && v > 0.7) return 'neon';
  if (h >= 275 && h < 330 && s > 0.25) return s > 0.6 ? 'neon' : 'pastel';
  if (s < 0.35 && v > 0.7 && (h >= 330 || h < 40)) return s < 0.18 ? 'natural' : 'pastel';
  if (h >= 10 && h < 45 && s < 0.5) return 'nude';
  return 'natural';
}
// Ενεργός κατάλογος της βραδιάς (cfg από το Admin: { off: [ids], gifts: { id: { points, tokens, loot, wanted } } }).
export function scanCatalog(cfg = {}) {
  const off = new Set(cfg?.off || []);
  return SCAN_CATALOG.filter((x) => !off.has(x.id)).map((x) => ({ ...x, gift: { ...x.gift, ...(cfg?.gifts?.[x.id] || {}) } }));
}
// Ταίριασμα 0–100: χρώμα (65) + ύφος (35). Κανένα τυχαίο νούμερο.
export function matchOf(entry, tone, style) {
  const ti = entry.tones.indexOf(tone); const si = entry.styles.indexOf(style);
  const t = ti < 0 ? 0 : ti === 0 ? 65 : ti === 1 ? 55 : 45;
  const st = si < 0 ? 0 : si === 0 ? 35 : 28;
  return t + st;
}
export const scanMatches = (tone, style, cfg = {}) => scanCatalog(cfg).map((x) => ({ ...x, match: matchOf(x, tone, style) })).sort((a, b) => b.match - a.match);
export const scanList = (cg) => (Array.isArray(cg?.scans) ? cg.scans : []);
export const scanOf = (cg, pid) => scanList(cg).find((x) => x.pid === pid) || null;
export const validScan = (a) => SCAN_TONES.some((t) => t.id === a?.tone) && SCAN_STYLES.some((s) => s.id === a?.style) && SCAN_CATALOG.some((x) => x.id === a?.pick);
// Από το κινητό: αποθήκευση επιλογής (όσο δεν έχει δοθεί το δώρο).
export function scanSave(cg, pid, a, now = Date.now()) {
  if (!pid || !cg?.players?.[pid] || !validScan(a)) return cg;
  const old = scanOf(cg, pid);
  if (old?.claimed) return cg;
  const entry = { pid, tone: a.tone, style: a.style, pick: a.pick, at: now, claimed: false };
  return { ...cg, scans: [...scanList(cg).filter((x) => x.pid !== pid), entry] };
}
// Από το Tablet: «Ήρθε με αυτά» → δώρο και ενημέρωση εμφάνισης.
export function scanClaim(cg, pid, players = [], cfg = {}, now = Date.now()) {
  const sc = scanOf(cg, pid);
  if (!sc || sc.claimed) return cg;
  const entry = scanCatalog(cfg).find((x) => x.id === sc.pick) || SCAN_CATALOG.find((x) => x.id === sc.pick);
  if (!entry) return cg;
  const g = entry.gift || {};
  let c = E.applyDelta(cg, pid, { points: g.points || 0, tokens: g.tokens || 0, loot: g.loot || 0, wanted: g.wanted || 0 }, { undoable: true });
  if (g.flag && g.flag !== 'mbox') { const s = E.statsOf(c, pid); c = { ...c, players: { ...c.players, [pid]: { ...s, flags: { ...(s.flags || {}), [g.flag]: true } } } }; }
  if (g.flag === 'mbox') c = { ...c, scanBox: [...new Set([...(c.scanBox || []), pid])] };
  if (entry.id === 'barefoot') c = E.setState(c, pid, { shoeL: 'off', shoeR: 'off' });
  c = { ...c, scans: scanList(c).map((x) => (x.pid === pid ? { ...x, claimed: true, claimedAt: now } : x)) };
  const name = players.find((p) => p.id === pid)?.name || '';
  return E.logLine(c, `👣 ${name}: ${entry.name} · ${entry.giftText}`);
}
// 📦 Δώρο «Μυστικό Κουτί στην 1η πράξη»: ανοίγει από το Tablet όταν τρέχει πράξη.
export function scanOpenBox(cg, pid, players = [], now = Date.now()) {
  if (!(cg.scanBox || []).includes(pid)) return cg;
  const c = openMysteryBox(cg, pid, players, { now });
  return { ...c, scanBox: (c.scanBox || []).filter((x) => x !== pid) };
}
export const SCAN_REVEAL_MS = 25000;
export const scanReveal = (cg, now = Date.now()) => ({ ...cg, scanReveal: { at: now } });
export const scanRevealOn = (cg, now = Date.now()) => !!cg?.scanReveal?.at && now - cg.scanReveal.at < SCAN_REVEAL_MS;
