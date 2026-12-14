// 34.0.0 · 📦 Μυστικό Κουτί (PDF «DEAL OF TEMPATIONS»: Mystery Box Evolution · εικόνα 3).
// Η διοργανώτρια ανοίγει κουτί για μία παίκτρια από το Tablet. Η TV παίζει αποκάλυψη σε 3 στάδια
// (κλειστό κουτί → αγωνία → αποκάλυψη). Το περιεχόμενο εφαρμόζεται ΜΙΑ φορά, από το κεντρικό σκορ (E.applyDelta).
// «ΔΟΚΙΜΑΣΙΑ!»: η παίκτρια διαλέγει στο κινητό ΔΟΚΙΜΑΖΩ (+2 πόντοι & +1 Λεία) · ΠΑΣΟ (−2 πόντοι) · ΧΡΗΣΗ TOKEN (ακύρωση ποινής).
import * as E from './campaignEngine.js';
import { WHEELS } from '../data/modes/movieGames.js';

export const MBOX_CLOSED_MS = 2500; // κλειστό κουτί
export const MBOX_SUSPENSE_MS = 5000; // αγωνία (το κουτί τρέμει)
export const MBOX_SHOW_MS = 14000; // πόσο μένει η αποκάλυψη στην TV
export const MBOX_TRY = { points: 2, loot: 1 };
export const MBOX_PASS = 2;

// Κατηγορίες κουτιών με πιθανότητα εμφάνισης (weight) και τι κάνουν.
export const MBOX_KINDS = [
  { id: 'trial', weight: 30, icon: '📦', title: 'ΔΟΚΙΜΑΣΙΑ!', color: '#E8C26B' },
  { id: 'gift', weight: 15, icon: '🎁', title: 'ΚΡΥΦΟ ΔΩΡΟ', text: '+2 Λεία', delta: { loot: 2 }, color: '#F4A7B9' },
  { id: 'bonus', weight: 15, icon: '⭐', title: 'ΜΠΟΝΟΥΣ ΒΑΘΜΟΛΟΓΙΑΣ', text: '+3 πόντοι', delta: { points: 3 }, color: '#FFD60A' },
  { id: 'twist', weight: 12, icon: '🌀', title: 'ΑΝΑΤΡΟΠΗ', text: 'Κλέβεις 1 Λεία από την πρώτη της κατάταξης', color: '#FF6B3D' },
  { id: 'team', weight: 12, icon: '🤝', title: 'ΟΜΑΔΙΚΗ ΑΝΤΑΜΟΙΒΗ', text: '+1 πόντος σε όλες τις παίκτριες', color: '#30D158' },
  { id: 'token', weight: 10, icon: '🛡️', title: 'ΠΡΟΣΩΠΙΚΗ ΑΠΟΣΤΟΛΗ', text: '+1 Token για να ακυρώσεις την επόμενη ποινή', delta: { tokens: 1 }, color: '#3FA9F5' },
  { id: 'rare', weight: 6, icon: '💎', title: 'ΣΠΑΝΙΟ ΣΥΛΛΕΚΤΙΚΟ', text: 'Διαμάντι της βραδιάς · +2 πόντοι & +1 Token', delta: { points: 2, tokens: 1 }, color: '#B98CFF' },
  // 34.0.0 · PDF «Mystery Box Evolution»: κρυφή προσωπική αποστολή (μόνο στο κινητό της) και συλλεκτικό badge.
  { id: 'mission', weight: 10, icon: '🕵️', title: 'ΜΥΣΤΙΚΗ ΑΠΟΣΤΟΛΗ', text: 'Έλαβε μυστική αποστολή — μόνο εκείνη ξέρει ποια', color: '#7BD3C4' },
  { id: 'badge', weight: 8, icon: '🏅', title: 'ΣΥΛΛΕΚΤΙΚΟ BADGE', color: '#FFB86B' },
];
// Κρυφές αποστολές του κουτιού: φαίνονται ΜΟΝΟ στο κινητό της κατόχου· η διοργανώτρια τις επιβεβαιώνει από το Tablet (+3 πόντοι).
export const MBOX_MISSION_POINTS = 3;
export const MBOX_MISSIONS = [
  'Κάνε μια άλλη παίκτρια να πει «συμφωνία» μέσα στην επόμενη πράξη χωρίς να καταλάβει γιατί.',
  'Πάρε ένα κομπλιμέντο για το look σου από 2 διαφορετικές παίκτριες πριν το διάλειμμα.',
  'Ψήφισε την ίδια παίκτρια σε 2 ψηφοφορίες στη σειρά χωρίς να το πεις σε κανέναν.',
  'Κάνε την πρώτη της κατάταξης να γελάσει δυνατά στην επόμενη δοκιμασία.',
  'Βγάλε φωτογραφία Paparazzi με 3 παίκτριες μαζί μέσα στην πράξη.',
  'Κράτα το ίδιο ποτήρι μέχρι το τέλος της πράξης χωρίς να το αφήσεις κάτω.',
];
export const MBOX_BADGES = [
  { id: 'lucky', icon: '🍀', title: 'Τυχερή της βραδιάς' },
  { id: 'bold', icon: '🔥', title: 'Η πιο τολμηρή' },
  { id: 'queen', icon: '👑', title: 'Βασίλισσα του κουτιού' },
  { id: 'star', icon: '🌟', title: 'Αστέρι της σκηνής' },
  { id: 'mystery', icon: '🗝️', title: 'Κάτοχος μυστικού' },
];
export const mboxKind = (id) => MBOX_KINDS.find((k) => k.id === id) || MBOX_KINDS[0];

const pickKind = (rng) => {
  const total = MBOX_KINDS.reduce((t, k) => t + k.weight, 0);
  let r = rng() * total;
  for (const k of MBOX_KINDS) { r -= k.weight; if (r < 0) return k; }
  return MBOX_KINDS[0];
};
// Δοκιμασίες του κουτιού: από τον 1ο Τροχό (παπούτσια, κάλτσες, μάσκα…) — ό,τι δεν έχει ήδη «βγει» στην παίκτρια.
function pickTrial(cg, pid, rng) {
  const st = E.statsOf(cg, pid).state || {};
  const items = WHEELS[0].items.filter((it) => !it.effect || Object.entries(it.effect).some(([k, v]) => st[k] !== v));
  return (items.length ? items : WHEELS[0].items)[Math.floor(rng() * (items.length || WHEELS[0].items.length))];
}

export const mboxActive = (cg, now = Date.now()) => !!cg?.mbox && (cg.mbox.kind === 'trial' ? !cg.mbox.choice || now - (cg.mbox.choiceAt || 0) < 6000 : now - cg.mbox.at < MBOX_CLOSED_MS + MBOX_SUSPENSE_MS + MBOX_SHOW_MS);
export const mboxPhase = (mb, now = Date.now()) => (now - mb.at < MBOX_CLOSED_MS ? 'closed' : now - mb.at < MBOX_CLOSED_MS + MBOX_SUSPENSE_MS ? 'suspense' : 'open');

// Άνοιγμα κουτιού (Tablet). kind: αν η διοργανώτρια το διαλέξει, αλλιώς με πιθανότητα.
export function openMysteryBox(cg, pid, players = [], { kind = null, rng = Math.random, now = Date.now() } = {}) {
  if (!pid || !cg?.players?.[pid]) return cg;
  const k = kind ? mboxKind(kind) : pickKind(rng);
  const name = players.find((p) => p.id === pid)?.name || '';
  let out = cg;
  const box = { at: now, pid, kind: k.id, choice: null };
  if (k.id === 'trial') {
    const it = pickTrial(cg, pid, rng);
    box.item = { id: it.id, title: it.title, effect: it.effect || null };
  } else if (k.id === 'twist') {
    const leader = E.ranking(cg, players).find((p) => p.id !== pid && E.statsOf(cg, p.id).loot > 0);
    if (leader) { out = E.applyDelta(E.applyDelta(out, leader.id, { loot: -1 }), pid, { loot: 1 }); box.victim = leader.id; box.text = `Κλέβεις 1 Λεία από την ${leader.name}`; }
    else { out = E.applyDelta(out, pid, { points: 2 }); box.text = 'Καμία δεν έχει Λεία · παίρνεις +2 πόντους'; }
  } else if (k.id === 'team') {
    players.forEach((p) => { out = E.applyDelta(out, p.id, { points: 1 }, { undoable: false }); });
  } else if (k.delta) {
    out = E.applyDelta(out, pid, k.delta);
  }
  if (k.id === 'mission') {
    const used = new Set(Object.values(cg.boxMissions || {}).map((m) => m.text));
    const pool = MBOX_MISSIONS.filter((t) => !used.has(t));
    const text = (pool.length ? pool : MBOX_MISSIONS)[Math.floor(rng() * (pool.length || MBOX_MISSIONS.length))];
    out = { ...out, boxMissions: { ...(cg.boxMissions || {}), [pid]: { at: now, text, done: false } } };
  }
  if (k.id === 'badge') {
    const st = E.statsOf(out, pid);
    const have = new Set((st.badges || []).map((b) => b.id));
    const b = MBOX_BADGES.find((x) => !have.has(x.id)) || MBOX_BADGES[0];
    out = { ...out, players: { ...out.players, [pid]: { ...st, badges: [...(st.badges || []).filter((x) => x.id !== b.id), { id: b.id, icon: b.icon, title: b.title }] } } };
    box.text = `${b.icon} ${b.title}`;
  }
  if (k.id === 'rare') {
    const st = E.statsOf(out, pid);
    out = { ...out, players: { ...out.players, [pid]: { ...st, rare: (st.rare || 0) + 1 } } };
  }
  out = { ...out, mbox: box, mboxLog: [{ at: now, pid, kind: k.id }, ...(cg.mboxLog || [])].slice(0, 30) };
  return E.logLine(out, `📦 Μυστικό Κουτί · ${name}: ${k.title}${box.item ? ` — ${box.item.title}` : ''}`, now);
}

// Η απόφαση της παίκτριας στο «ΔΟΚΙΜΑΣΙΑ!» (μία φορά): try · pass · token.
export function mboxChoose(cg, pid, choice, now = Date.now()) {
  const mb = cg?.mbox;
  if (!mb || mb.kind !== 'trial' || mb.pid !== pid || mb.choice || !['try', 'pass', 'token'].includes(choice)) return { cg, ok: false };
  let out = cg;
  if (choice === 'try') {
    out = E.applyDelta(out, pid, MBOX_TRY);
    if (mb.item?.effect) out = E.setState(out, pid, mb.item.effect);
  } else if (choice === 'pass') {
    out = E.addPass(E.applyDelta(out, pid, { points: -MBOX_PASS }), pid);
  } else {
    const res = E.spendToken(out, pid, 'cancel');
    if (!res.ok) return { cg, ok: false, reason: res.reason };
    out = res.cg;
  }
  out = { ...out, mbox: { ...mb, choice, choiceAt: now } };
  const label = choice === 'try' ? `ΔΟΚΙΜΑΖΕΙ (+${MBOX_TRY.points} πόντοι & +${MBOX_TRY.loot} Λεία)` : choice === 'pass' ? `ΠΑΣΟ (−${MBOX_PASS} πόντοι)` : 'ΧΡΗΣΗ TOKEN (ακύρωση ποινής)';
  return { cg: E.logLine(out, `📦 ${label}`, now), ok: true };
}

export const mboxClose = (cg) => (cg?.mbox ? { ...cg, mbox: null } : cg);

// Επιβεβαίωση κρυφής αποστολής από το Tablet: +3 πόντοι, μία φορά.
export function mboxMissionDone(cg, pid, now = Date.now()) {
  const m = cg?.boxMissions?.[pid];
  if (!m || m.done) return cg;
  const out = E.applyDelta(cg, pid, { points: MBOX_MISSION_POINTS });
  return E.logLine({ ...out, boxMissions: { ...cg.boxMissions, [pid]: { ...m, done: true, doneAt: now } } }, `🕵️ Μυστική αποστολή κουτιού: ολοκληρώθηκε (+${MBOX_MISSION_POINTS})`, now);
}
