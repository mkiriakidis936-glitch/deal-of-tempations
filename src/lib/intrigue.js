// 32.3.0 · Release 3.0 Beta 3 · 🪤 Ενέδρα στο ταμπλό · 🤝 Συμμαχίες με προδοσία.
import * as E from './campaignEngine.js';
import { spinWheel } from './movieGamesEngine.js';
import { BOARD_SQUARES } from '../data/modes/movieBoard.js';

// ---------- 🪤 Ενέδρα (4) ----------
// Μία παίκτρια ανά ταμπλό κρύβει κρυφά παγίδα σε ένα τετράγωνο (όχι Αφετηρία / Τέλος). Όποια άλλη πέσει εκεί πληρώνει: Τροχός Ποινής.
export const AMBUSH_SQUARES = BOARD_SQUARES.map((q, i) => (['start', 'finish'].includes(q.kind) ? -1 : i)).filter((i) => i >= 0);
export const giveAmbush = (cg, pid, now = Date.now()) => (cg.board?.on ? E.logLine({ ...cg, board: { ...cg.board, ambush: { owner: pid, sq: null, at: now, hit: null } } }, '🪤 Μία παίκτρια κρύβει ενέδρα στο ταμπλό…', now) : cg);
export function setAmbush(cg, pid, sq) {
  const a = cg.board?.ambush;
  if (!a || a.owner !== pid || a.sq != null || !AMBUSH_SQUARES.includes(sq)) return cg;
  return { ...cg, board: { ...cg.board, ambush: { ...a, sq } } };
}
// Μετά από κάθε ζαριά: αν η παίκτρια έπεσε στην ενέδρα άλλης → Τροχός (μία φορά).
export function checkAmbush(cg, now = Date.now(), rnd = Math.random) {
  const b = cg.board; const a = b?.ambush; const r = b?.roll;
  if (!a || a.sq == null || a.hit || !r || r.to !== a.sq || r.pid === a.owner) return cg;
  let out = { ...cg, board: { ...b, ambush: { ...a, hit: { pid: r.pid, at: now } } } };
  out = E.logLine(out, `🪤 ΕΝΕΔΡΑ! Στο τετράγωνο ${a.sq} — πληρώνει`, now);
  return spinWheel(out, 2, r.pid, { reason: 'ambush', rng: rnd, now }).cg;
}

// 32.9.2 · 🍢 Όποια πέφτει στην ενέδρα μεταφέρεται σε σούβλα στο επόμενο τετράγωνο (χωρίς το αποτέλεσμα του τετραγώνου).
export const AMBUSH_SOUVLA_TEXT = 'Οι καρποί δένονται σφιχτά με σχοινί στη μία άκρη ενός χοντρού κονταριού και οι αστράγαλοι στην άλλη. Κρέμεται ανάσκελα κάτω από το κοντάρι και δύο παίκτριες τη μεταφέρουν με το κοντάρι στους ώμους στο επόμενο τετράγωνο.';
export const ambushNeedsCarry = (cg) => !!cg.board?.ambush?.hit && !cg.board.ambush.hit.carried;
export function ambushCarry(cg, now = Date.now()) {
  const b = cg.board; const h = b?.ambush?.hit;
  if (!h || h.carried) return cg;
  const from = b.pos?.[h.pid] || 0;
  const to = Math.min(from + 1, BOARD_SQUARES.length - 2); // ποτέ στον Τερματισμό χωρίς ζαριά
  return E.logLine({ ...cg, board: { ...b, pos: { ...b.pos, [h.pid]: to }, ambush: { ...b.ambush, hit: { ...h, carried: true, carriedAt: now, to } } } }, `🍢 Σούβλα από το τετράγωνο ${from} στο ${to}`, now);
}

// ---------- 🤝 Συμμαχίες με προδοσία (5) ----------
// Δύο παίκτριες κάνουν συμμαχία για την πράξη. Η καθεμία διαλέγει κρυφά στο κινητό: 🤝 πίστη ή 🗡️ προδοσία.
// Στο κλείσιμο της πράξης: πίστη/πίστη → +2 και στις δύο · προδοσία/πίστη → +4 η προδότρια, −2 η προδομένη · προδοσία/προδοσία → 0.
export const ALLY_PAY = { both: 2, traitor: 4, betrayed: -2 };
export function makeAlliance(cg, a, b, now = Date.now()) {
  if (!a || !b || a === b || allianceOf(cg, a) || allianceOf(cg, b)) return cg; // μία συμμαχία ανά παίκτρια σε κάθε πράξη
  const id = `al${now.toString(36)}`;
  return E.logLine({ ...cg, alliances: [...(cg.alliances || []), { id, a, b, act: cg.act || 0, at: now, choice: { [a]: 'loyal', [b]: 'loyal' }, done: false }] }, '🤝 Νέα συμμαχία', now);
}
export const allianceOf = (cg, pid) => (cg.alliances || []).find((x) => !x.done && x.act === (cg.act || 0) && (x.a === pid || x.b === pid)) || null;
export function allyChoose(cg, pid, choice) {
  const al = allianceOf(cg, pid);
  if (!al || !['loyal', 'betray'].includes(choice)) return cg;
  return { ...cg, alliances: (cg.alliances || []).map((x) => (x.id === al.id ? { ...x, choice: { ...x.choice, [pid]: choice } } : x)) };
}
// Αποκάλυψη (κλείσιμο πράξης ή από το Tablet).
export function revealAlliances(cg, players = [], now = Date.now()) {
  let out = cg;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  for (const al of (cg.alliances || []).filter((x) => !x.done && x.act === (cg.act || 0))) {
    const ca = al.choice[al.a]; const cb = al.choice[al.b];
    let res = 'none';
    if (ca === 'loyal' && cb === 'loyal') { out = E.applyDelta(E.applyDelta(out, al.a, { points: ALLY_PAY.both }, { undoable: false }), al.b, { points: ALLY_PAY.both }, { undoable: false }); res = 'loyal'; }
    else if (ca !== cb) { const t = ca === 'betray' ? al.a : al.b; const v = t === al.a ? al.b : al.a; out = E.applyDelta(E.applyDelta(out, t, { points: ALLY_PAY.traitor }, { undoable: false }), v, { points: ALLY_PAY.betrayed }, { penalty: true, undoable: false }); res = 'betray'; }
    out = { ...out, alliances: (out.alliances || []).map((x) => (x.id === al.id ? { ...x, done: true, res, revealedAt: now } : x)) };
    out = E.logLine(out, res === 'loyal' ? `🤝 ΠΙΣΤΕΣ: ${nameOf(al.a)} & ${nameOf(al.b)} +${ALLY_PAY.both}` : res === 'betray' ? `🗡️ ΠΡΟΔΟΣΙΑ! ${nameOf(ca === 'betray' ? al.a : al.b)} πρόδωσε την ${nameOf(ca === 'betray' ? al.b : al.a)}` : `🗡️🗡️ Προδόθηκαν και οι δύο: ${nameOf(al.a)} & ${nameOf(al.b)}`, now);
  }
  return out;
}
