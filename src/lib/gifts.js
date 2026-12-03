// 20.0.0 · ΔΩΡΑ — Ντουλάπα Δώρων (Admin), επιλογή 1 από 3 κουτιά, «Στιγμή Σταχτοπούτας», «Γυάλινο γοβάκι», «Ποια από εμάς;».
// Οι προτιμήσεις της καθεμιάς (νούμερο, στυλ, χρώματα, τακούνι) έρχονται από το ερωτηματολόγιο στο κινητό (state.giftPrefs).
import { SHOE_STYLES } from '../data/modes/movieMedia.js';

export const GIFT_COLORS = ['μαύρο', 'nude', 'γκρι', 'γαλάζιο', 'χρυσό', 'ροζ', 'λευκό', 'κόκκινο'];
export const HEELS = { flat: 'Χωρίς τακούνι', low: 'Χαμηλό τακούνι', high: 'Ψηλό τακούνι' };
export const styleOf = (id) => SHOE_STYLES.find((s) => s.id === id) || null;

export const newGift = () => ({ id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title: '', photo: '', size: '', style: '', color: '', forName: '', used: false });
const same = (a, b) => String(a || '').trim().toLocaleLowerCase('el') === String(b || '').trim().toLocaleLowerCase('el');

// Ταιριάζει ένα δώρο σε μια παίκτρια; (νούμερο ±0,5 · «για όλες» = χωρίς νούμερο, π.χ. κολιέ)
export function fits(gift, prefs) {
  if (!gift || gift.used) return false;
  if (!gift.size) return true;
  if (!prefs?.size) return false;
  return Math.abs(Number(gift.size) - Number(prefs.size)) <= 0.5;
}
// Βαθμός «πόσο της αρέσει»: στυλ + χρώμα + δικό της δώρο.
export function score(gift, prefs, name) {
  let n = 0;
  if (gift.forName && same(gift.forName, name)) n += 10;
  if (prefs?.styles?.includes(gift.style)) n += 3;
  if (prefs?.colors?.includes(gift.color)) n += 2;
  return n;
}
// 3 κλειστά κουτιά για τη νικήτρια: τα καλύτερα για εκείνη (στο νούμερό της), όχι όσα είναι «για άλλη» (forName).
export function pickOptions(list = [], prefs = null, name = '', rng = Math.random) {
  const ok = list.filter((g) => fits(g, prefs) && (!g.forName || same(g.forName, name)));
  const ranked = ok.map((g) => ({ g, k: score(g, prefs, name) + rng() })).sort((a, b) => b.k - a.k).map((x) => x.g);
  return ranked.slice(0, 3).map((g) => ({ giftId: g.id, title: g.title, photo: g.photo }));
}

// ---------- Λίστα αγορών από τις απαντήσεις ----------
export function prefsSummary(players = [], giftPrefs = {}, { bots = false } = {}) {
  return players.filter((p) => bots || !p.bot).map((p) => {
    const pr = giftPrefs[p.id];
    return { pid: p.id, name: p.name, done: !!pr, size: pr?.size || '', styles: (pr?.styles || []).map((s) => styleOf(s)?.label || s), colors: pr?.colors || [], heel: HEELS[pr?.heel] || '', never: pr?.never || '' };
  });
}

// ---------- «Γυάλινο γοβάκι» & «Ποια από εμάς;» ----------
// Βγάζει μια ερώτηση από τις απαντήσεις των παικτριών. Προτιμά στοιχεία που έχει ΜΟΝΟ μία (ώστε να υπάρχει μία σωστή).
export function makeWhoQuestion(kind, players = [], giftPrefs = {}, { rng = Math.random, now = Date.now(), secs = 25 } = {}) {
  const humans = players.filter((p) => giftPrefs[p.id]);
  if (humans.length < 2) return null;
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
  const uniq = (fn) => humans.filter((p) => { const v = fn(giftPrefs[p.id]); return v && humans.filter((x) => fn(giftPrefs[x.id]) === v).length === 1; });
  const base = { at: now, until: now + secs * 1000, kind, revealed: false };
  if (kind === 'shoe') {
    // Ένα στυλ που αγαπά ΜΟΝΟ μία (αλλιώς οποιοδήποτε δικό της) + το νούμερό της
    const cands = humans.flatMap((p) => (giftPrefs[p.id].styles || []).map((st) => ({ p, st, only: humans.filter((x) => (giftPrefs[x.id].styles || []).includes(st)).length === 1 })));
    if (!cands.length) return null;
    const pool = cands.filter((c) => c.only).length ? cands.filter((c) => c.only) : cands;
    const c = pick(pool);
    const st = styleOf(c.st);
    return { ...base, style: c.st, size: giftPrefs[c.p.id].size, q: `Σε ποια ανήκει το γοβάκι; ${st?.label || ''} · Νο ${giftPrefs[c.p.id].size}`, answer: c.p.id };
  }
  const gens = [
    () => { const u = uniq((x) => String(x.size)); if (!u.length) return null; const p = pick(u); return { q: `Ποια από εμάς φοράει Νο ${giftPrefs[p.id].size};`, answer: p.id }; },
    () => { const u = uniq((x) => x.heel); if (!u.length) return null; const p = pick(u); return { q: `Ποια από εμάς προτιμά: ${HEELS[giftPrefs[p.id].heel]};`, answer: p.id }; },
    () => { const u = humans.filter((p) => giftPrefs[p.id].never); if (!u.length) return null; const p = pick(u); return { q: `Ποια από εμάς δεν θα φορούσε ποτέ: «${giftPrefs[p.id].never}»;`, answer: p.id }; },
    () => {
      const cands = humans.flatMap((p) => (giftPrefs[p.id].colors || []).map((c) => ({ p, c }))).filter(({ c }) => humans.filter((x) => (giftPrefs[x.id].colors || []).includes(c)).length === 1);
      if (!cands.length) return null; const { p, c } = pick(cands); return { q: `Ποια από εμάς λατρεύει το ${c} χρώμα στα παπούτσια;`, answer: p.id };
    },
  ];
  const order = [...gens].sort(() => rng() - 0.5);
  for (const g of order) { const r = g(); if (r) return { ...base, ...r }; }
  return null;
}
// Αποκάλυψη: η πρώτη σωστή +3, οι υπόλοιπες σωστές +1. Επιστρέφει { winners: [{pid, pts}] }.
export function scoreWho(q, votes = {}) {
  const right = Object.entries(votes).filter(([pid, v]) => (v?.c || v) === q.answer && pid !== q.answer).sort((a, b) => (a[1]?.t || 0) - (b[1]?.t || 0));
  return right.map(([pid], i) => ({ pid, pts: i === 0 ? 3 : 1 }));
}
