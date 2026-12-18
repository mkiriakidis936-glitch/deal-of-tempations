// 26.0.0 · Πλήρης πρόβα: ό,τι δεν έπαιζε μόνο του στην αυτόματη πρόβα.
//  · τα 7 Παιχνίδια & Ειδικά Γεγονότα (Πόκερ, Ρουλέτα Παπουτσιών, Δίκη, Μαντείο, Κουλοχέρης, Θησαυροφυλάκιο, Έφοδος)
//  · και οι 13 έξτρα δοκιμασίες, μοιρασμένες στις πράξεις.
// Καθαρές συναρτήσεις με τις ΙΔΙΕΣ κινήσεις που κάνει η διοργανώτρια στο Tablet. Τι έπαιξε κρατιέται στο cg.rehCov.
import * as E from './campaignEngine.js';
import * as XG from './xGames.js';
import { X_GAMES, xGameOf } from '../data/modes/xGames.js';
import { EXTRA_TRIALS as EXTRA_TRIALS0 } from '../data/modes/extraTrials.js';
import { NEW_CARDS } from '../data/modes/newCards.js';
const EXTRA_TRIALS = [...EXTRA_TRIALS0, ...NEW_CARDS]; // 11.7.2 · και οι 50 νέες κάρτες στην κάλυψη της πρόβας
import * as PX from './partyExtras.js'; // 27.0.0

const covOf = (cg) => cg.rehCov || { x: [], t: [] };
const mark = (c, key, id) => { const v = covOf(c); return { ...c, rehCov: { ...v, [key]: [...new Set([...(v[key] || []), id])] } }; };

// Ένα παιχνίδι που τρέχει τώρα: το ολοκληρώνει όπως θα το έκανε η διοργανώτρια.
export function xDrive({ cg, players, now, step, rnd }) {
  const g = cg.xgame;
  if (!g) return undefined;
  const tag = `${g.id}:${g.at}`;
  if (g.doneAt) return step(`x-close:${tag}`, 9000, `✓ ${xGameOf(g.id)?.title || 'Παιχνίδι'}`, (c) => XG.xClose(c));
  if (g.id === 'poker') {
    const d = g.data;
    if (!d.bid) return step(`x-pk:${tag}:0`, 4000, '🃏 Πρώτη προσφορά', (c) => XG.pokerBid(c, 1, 'truth', players));
    if (d.bid.count < 2 && XG.pokerCanBid(d, d.bid.count + 1, 'dare')) return step(`x-pk:${tag}:${d.bid.count}`, 4000, '🃏 Ανεβάζει', (c) => XG.pokerBid(c, d.bid.count + 1, 'dare', players));
    return step(`x-pk:${tag}:call`, 4000, '🃏 «ΨΕΜΑ!»', (c) => XG.pokerCall(c, players, now));
  }
  if (g.id === 'roulette') return g.step === 'spin'
    ? step(`x-ru:${tag}`, 4500, '👟 Παράδοση κομματιού', (c) => XG.rouletteApply(c, players, now))
    : step(`x-ru:${tag}:empty`, 3000, '👟 Τίποτα να δοθεί', (c) => XG.xClose(c));
  if (g.id === 'trial') {
    if (g.step === 'defense') return step(`x-tr:${tag}:vote`, 6000, '⚖️ Ψηφοφορία από τα κινητά', (c) => XG.trialOpenVote(c, now));
    const voters = players.filter((p) => p.id !== g.pid).length;
    const got = Object.keys(cg.votes?.ballots || {}).filter((id) => id !== g.pid).length;
    if (got < voters && now - (g.data.voteAt || now) < 25000) return null; // ψηφίζουν οι εικονικές
    return step(`x-tr:${tag}:verdict`, 3000, '⚖️ Ετυμηγορία', (c) => XG.trialVerdict(c, players, now));
  }
  if (g.id === 'oracle') {
    if (g.step === 'choose') {
      const i = Math.floor(rnd() * (g.data.letters || []).length);
      return step(`x-or:${tag}:${g.data.idx}`, 3500, '🔮 Το Μαντείο διαλέγει', (c) => XG.oraclePick(c, i));
    }
    const i = (g.data.picks || []).findIndex((_, n) => g.data.settled?.[n] == null);
    if (i >= 0) return step(`x-or:${tag}:s${i}`, 4000, '🔮 Αποκάλυψη μοίρας', (c) => XG.oracleSettle(c, i, rnd() < 0.75, players, now));
    return undefined;
  }
  if (g.id === 'vault' || g.id === 'raid') {
    const wait = Math.min(15000, Math.max(0, (g.until || now) - now)); // στην πρόβα δεν περιμένει όλη τη δοκιμασία
    return step(`x-ev:${tag}`, wait + 3000, `${xGameOf(g.id).icon} Αποτέλεσμα`, (c) => XG.eventResolve(c, rnd() < 0.6, players, now));
  }
  return step(`x-close:${tag}:x`, 3000, '✓ Τέλος παιχνιδιού', (c) => XG.xClose(c));
}

// Επόμενο κομμάτι κάλυψης για αυτή την πράξη (ή undefined).
export function coverNext({ cg, players, now, step, rnd, actsLeft = 1 }) {
  if (cg.xgame) return undefined;
  const v = covOf(cg);
  const act = cg.act || 0;
  const ids = [...players].sort(() => rnd() - 0.5).map((p) => p.id);
  const share = (pendingN, doneHere) => pendingN > 0 && doneHere < Math.ceil((pendingN + doneHere) / Math.max(1, actsLeft));
  // Παιχνίδια & Γεγονότα: πρώτα όσα επιτρέπονται ΜΟΝΟ εδώ (Γεγονότα Ληστείας), μετά τα υπόλοιπα με μερίδιο.
  const xHere = (v.xAct || []).filter((a) => a === act).length;
  const xPend = X_GAMES.filter((d) => !(v.x || []).includes(d.id) && players.length >= (d.min || 1));
  const ev = xPend.find((d) => d.conts && XG.xAllowedHere(cg, d.id));
  const gameNext = xPend.find((d) => !d.conts);
  const want = ev || (share(xPend.filter((d) => !d.conts).length, xHere) ? gameNext : null);
  if (want) {
    const pid = ids[0];
    const def = want;
    const go = (fn) => step(`x-start:${def.id}:${act}`, 4000, `${def.icon} ${def.title}`, (c) => {
      const out = mark(fn(c), 'x', def.id);
      return { ...out, rehCov: { ...out.rehCov, xAct: [...(out.rehCov.xAct || []), act] } };
    });
    if (def.id === 'poker') return go((c) => XG.pokerStart(c, ids.slice(0, Math.min(4, ids.length)), { rng: rnd, now }));
    if (def.id === 'roulette') return go((c) => XG.rouletteSpin(c, players, { rng: rnd, now }));
    if (def.id === 'trial') return go((c) => XG.trialStart(c, pid, def.charges[Math.floor(rnd() * def.charges.length)], now));
    if (def.id === 'oracle') return go((c) => XG.oracleStart(c, pid, players, { rng: rnd, now }));
    if (def.id === 'slots') return go((c) => XG.slotsSpin(c, pid, 'points', { rng: rnd, now }));
    if (def.id === 'vault') return go((c) => XG.vaultStart(c, pid, { rng: rnd, now }));
    if (def.id === 'raid') return go((c) => XG.raidStart(c, ids.slice(0, 3), { rng: rnd, now }));
  }
  // Έξτρα δοκιμασίες (13): όσες δεν έτυχαν από το ταμπλό, μοιρασμένες στις πράξεις.
  if (cg.trial && !cg.trial.done) return undefined;
  const seen = new Set(v.t || []);
  const tPend = EXTRA_TRIALS.filter((t) => !seen.has(t.id) && (!t.pair || players.length >= 2));
  const tHere = (v.tAct || []).filter((a) => a === act).length;
  if (share(tPend.length, tHere)) {
    const t = tPend[0];
    const pid = ids[0];
    const executors = t.executors ? ids.slice(1, 3) : [];
    return step(`xt-start:${t.id}`, 4000, `${t.icon || '⛓️'} Έξτρα δοκιμασία · ${t.title}`, (c) => {
      const out = mark(E.startTrial(c, t.id, pid, { executors, now }), 't', t.id);
      return { ...out, rehCov: { ...out.rehCov, tAct: [...(out.rehCov.tAct || []), act] } };
    });
  }
  return undefined;
}

// Δοκιμασία που έπαιξε (από ταμπλό, κάρτα ή κάλυψη) → σημειώνεται ως καλυμμένη.
export const markTrialSeen = (c, id) => (id && EXTRA_TRIALS.some((t) => t.id === id) ? mark(c, 't', id) : c);

// Για έλεγχο/αναφορά: τι έπαιξε και τι λείπει.
export function coverageReport(cg) {
  const v = covOf(cg);
  const seen = new Set(v.t || []);
  return {
    xgames: { done: v.x || [], missing: X_GAMES.map((d) => d.id).filter((id) => !(v.x || []).includes(id)) },
    extraTrials: { done: EXTRA_TRIALS.map((t) => t.id).filter((id) => seen.has(id)), missing: EXTRA_TRIALS.map((t) => t.id).filter((id) => !seen.has(id)) },
  };
}

// 27.0.0 · Μάχη Κινητών / Τελικός Εχθρός σε εξέλιξη: τελειώνει όταν λήξει ο χρόνος, κλείνει μετά.
export function pxDrive({ cg, players, now, step }) {
  const b = cg.battle;
  if (b) {
    if (b.doneAt) return step(`px-close:b:${b.at}`, 8000, '✓ Τέλος Μάχης Κινητών', (c) => PX.battleClose(c));
    if (now >= b.until + 1500 || Object.keys(b.results || {}).length >= players.length) return step(`px-end:b:${b.at}`, 1500, `📱 Αποτελέσματα · ${PX.BATTLES[b.kind].title}`, (c) => PX.battleFinish(c, players, now));
    return null;
  }
  const k = cg.boss;
  if (k) {
    if (k.doneAt) return step(`px-close:k:${k.at}`, 8000, '✓ Τέλος Τελικού Εχθρού', (c) => PX.bossClose(c));
    if (now >= k.until) return step(`px-end:k:${k.at}`, 1000, '👹 Τέλος χρόνου', (c) => PX.bossFinish(c, players, now));
    return step(`px-tick:${k.at}:${Math.floor(now / PX.BOSS_WINDOW_MS)}`, 0, '👹 Ο Εχθρός παλεύει', (c) => PX.bossTick(c, players, now));
  }
  return undefined;
}

// 27.0.0 · Μυστικοί Στόχοι στην αρχή, οι 3 Μάχες μοιρασμένες στις πράξεις, ο Τελικός Εχθρός στην τελευταία πράξη.
export function pxNext({ cg, players, now, step, actsLeft = 1, lastAct = false }) {
  if (cg.battle || cg.boss || players.length < 2) return undefined;
  const v = covOf(cg);
  const act = cg.act || 0;
  if (!cg.missions) return step('px-missions', 4000, '🕵️ Μυστικοί Στόχοι', (c) => PX.dealMissions(c, players, { now }));
  const done = v.px || [];
  const pend = Object.keys(PX.BATTLES).filter((k) => !done.includes(k));
  const here = (v.pxAct || []).filter((a) => a === act).length;
  if (pend.length && here < Math.ceil((pend.length + here) / Math.max(1, actsLeft))) {
    const kind = pend[0];
    return step(`px-battle:${kind}`, 4000, `📱 Μάχη Κινητών · ${PX.BATTLES[kind].title}`, (c) => {
      const out = mark(PX.battleStart(c, kind, players, { now }), 'px', kind);
      return { ...out, rehCov: { ...out.rehCov, pxAct: [...(out.rehCov.pxAct || []), act] } };
    });
  }
  if (lastAct && !done.includes('boss')) return step('px-boss', 4000, '👹 Ο Τελικός Εχθρός', (c) => mark(PX.bossStart(c, players, now), 'px', 'boss'));
  return undefined;
}
