// 11.2.0 · Πρόβα: και τα νέα των 10.x/11.x παίζονται μέσα στη βραδιά, με τον ΙΔΙΟ μηχανισμό της αληθινής:
//  · ✨ Είσοδος κάθε παίκτριας στην TV (ό,τι κάνει το check-in) · 📰 Breaking news (ό,τι στέλνει το Control Room)
//  · ⭐ Χρυσή ερώτηση (οι εικονικές απαντούν από το «κινητό» τους) · 🎲 Γεγονός ηπείρου — μία φορά σε κάθε πράξη.
// Καθαρές συναρτήσεις: επιστρέφουν βήμα { key, wait, label, run, side? } ή null.
import * as X11 from './showExtras11.js';

const rOf = (cg) => cg?.r11 || {};
const mark = (c, patch) => ({ ...c, r11: { ...(c.r11 || {}), ...patch } });
export const ENTRY_SHOW_MS = 4500; // όσο μένει το «ΚΑΛΩΣ ΗΡΘΕΣ» στην TV

// Πριν ξεκινήσει το ταμπλό: μία-μία οι παίκτριες «μπαίνουν» (όνομα & φωτογραφία στην TV).
export function r11Start({ cg, players = [], step }) {
  const r = rOf(cg);
  const n = r.entry || 0;
  if (n >= players.length) return null;
  const p = players[n];
  return { ...step(`r11-entry:${n}`, ENTRY_SHOW_MS, `✨ Είσοδος · ${p.name || ''}`, (c) => mark(c, { entry: n + 1 })), side: (t) => ({ entry: { pid: p.id, at: t } }) };
}

// Ό,τι τρέχει: η Χρυσή ερώτηση κλείνει όταν περάσει ο χρόνος χωρίς σωστή απάντηση.
export function r11Live({ cg, now, step }) {
  const g = cg?.golden;
  if (g && !g.done && now > (g.until || 0) + 1500) return step(`r11-golden-end:${g.at}`, 500, '⭐ Κλείσιμο Χρυσής ερώτησης', (c) => X11.endGolden(c, now));
  return null;
}

// Όταν η πράξη είναι ελεύθερη: Breaking news (μία φορά), Χρυσή ερώτηση & Γεγονός ηπείρου (μία φορά σε κάθε πράξη).
export function r11Free({ cg, players = [], now, step, rnd = Math.random }) {
  const r = rOf(cg);
  const rolls = cg.board?.rolls || 0;
  if (!r.breaking && rolls >= 1) {
    const who = players[Math.floor(rnd() * players.length) % Math.max(1, players.length)]?.name || '';
    const text = `Πρόβα: η ${who} μόλις μπήκε στη μάχη!`;
    return { ...step('r11-breaking', 3000, '📰 Breaking news στην TV', (c) => mark(c, { breaking: now })), side: (t) => ({ breaking: { text, at: t }, dj: { id: 'airhorn', at: t } }) };
  }
  if (rolls >= 1 && !X11.canGolden(cg) && !X11.goldenOpen(cg, now)) return step(`r11-golden:${cg.act || 0}`, 3000, '⭐ Χρυσή ερώτηση', (c) => X11.startGolden(c, rnd, now));
  if (X11.goldenOpen(cg, now)) return null; // οι εικονικές απαντούν από το «κινητό» (GOLDEN_SECS″)
  if (rolls >= 2 && !X11.canTwist(cg)) return step(`r11-twist:${cg.act || 0}`, 4000, '🎲 Γεγονός ηπείρου', (c) => X11.startTwist(c, players, rnd, now));
  return null;
}

// Για τη λίστα της πρόβας.
export function r11Report(cg, live = {}) {
  const r = rOf(cg);
  return [
    ['🎬 Trailer στην TV πριν την έναρξη', !!live.rehTrailerUntil && !!cg],
    [`✨ Είσοδος παικτριών στην TV ${Math.min(r.entry || 0, (live.players || []).length)}/${(live.players || []).length}`, (r.entry || 0) >= (live.players || []).length && (live.players || []).length > 0],
    ['📰 Breaking news', !!r.breaking],
    ['⭐ Χρυσή ερώτηση', (cg?.goldenUsed || []).length > 0],
    ['🎲 Γεγονός ηπείρου', !!cg?.twist],
  ];
}
