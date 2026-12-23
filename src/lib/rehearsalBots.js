// 12.0.0 · Πρόβα με εικονικές παίκτριες (Ταινία).
// Οι εικονικές παίκτριες (player.bot === true) στέλνουν ΤΙΣ ΙΔΙΕΣ ενέργειες που θα έστελνε ένα κινητό
// (cg_roll, cg_wheel_ok, cg_dond_box, cg_dond, cg_tod, cg_vote, cg_final, cg_nail), ώστε να δοκιμάζεται ο αληθινός μηχανισμός.
// Καθαρή συνάρτηση: επιστρέφει μία ενέργεια ή null. Δεν αγγίζει ποτέ τις πραγματικές παίκτριες.

import { escBot } from '../escape/bots.js'; // 22.0.0
import { turnPid } from './movieBoardEngine.js';
import { ggBotBallot } from './girlsGamesEngine.js'; // 15.6.0/15.7.0
import { NAIL_COLORS } from '../data/modes/campaignContent.js';
import { goldenOf } from '../data/modes/showExtras11.js'; // 11.2.0
import { voteVoters, statsOf, roundKey, tokenUsedThisRound, canPayTokens } from './campaignEngine.js';

export const BOT_NAMES = ['Ρομπο-Λένα', 'Ρομπο-Ντίνα', 'Ρομπο-Κική', 'Ρομπο-Ζωή', 'Ρομπο-Μαίρη', 'Ρομπο-Νίνα', 'Ρομπο-Έφη', 'Ρομπο-Σίσσυ', 'Ρομπο-Βίκυ', 'Ρομπο-Τζένη']; // 14.0.0 · έως 10
export const VOTE_OPTIONS = { truth: ['Ισχύει', 'Μπλόφα'], believe: ['Την πιστεύω', 'Την κρίνω'], verdict: ['Αθώα', 'Ένοχη', 'Ασυλία'], choice: ['Σίγουρα +3', 'Ρίσκο 50/50'] };

export const isBot = (players, pid) => { const p = players.find((x) => x.id === pid); return !!p?.bot && !p.botOff; }; // 5.0 · Πρόβα: OFF = το κινητό «σιωπά»
export const hasBots = (players = []) => players.some((p) => p.bot);

export function makeBots(existing = [], n = 4, now = Date.now()) {
  const used = new Set(existing.map((p) => p.name));
  return BOT_NAMES.filter((name) => !used.has(name)).slice(0, n).map((name, i) => ({ id: `bot_${now.toString(36)}_${i}`, name, bot: true, joinedAt: now }));
}

const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];

// «Σκέψη» ~2,5–4″ πριν από κάθε κίνηση, ώστε να φαίνεται φυσικό στην TV.
export function botAction({ cg, players = [], now = Date.now(), rnd = Math.random, think = 2500 } = {}) {
  if (!cg || !hasBots(players)) return null;
  const bot = (pid) => isBot(players, pid);
  const others = (pid) => players.filter((p) => p.id !== pid);

  // 11.2.0 · ⭐ Χρυσή ερώτηση: κάθε εικονική απαντά μία φορά από το «κινητό» της (περίπου οι μισές σωστά)
  const gq = cg.golden;
  if (gq && !gq.done && now <= (gq.until || 0)) {
    const q = goldenOf(gq.id);
    const list = players.filter((p) => p.bot && !p.botOff && cg.players?.[p.id]);
    for (let i = 0; q && i < list.length; i += 1) {
      const b = list[i];
      if ((gq.answers || {})[b.id] != null) continue;
      if (now - gq.at < think + 1500 * (i + 1)) break;
      return { playerId: b.id, type: 'cg_golden', value: rnd() < 0.45 ? q.a : Math.floor(rnd() * q.o.length) % q.o.length };
    }
  }
  // Νύχια
  if (cg.nailsOpen) {
    const b = players.find((p) => p.bot && !(cg.players?.[p.id]?.nailLocked));
    if (b) return { playerId: b.id, type: 'cg_nail', nail: pick(NAIL_COLORS, rnd) };
  }
  // Τροχός: επιβεβαίωση όταν σταματήσει
  const w = cg.wheel;
  if (w && !w.done && !w.confirmed && bot(w.pid) && now - w.at > 4500 + think) return { playerId: w.pid, type: 'cg_wheel_ok' };
  // 22.0.0 · Escape: οι εικονικές παίκτριες εξερευνούν, συλλέγουν και λύνουν
  if (cg.escRoom) { const e = escBot(cg, players.filter((p) => bot(p.id)), now, rnd, think); if (e) return e; }
  // 20.1.0 · επιλογή κάρτας από το κινητό
  if (cg.cardPick && bot(cg.cardPick.pid) && now - cg.cardPick.at > think) return { playerId: cg.cardPick.pid, type: 'cg_card_pick', value: Math.floor(rnd() * (cg.cardPick.options?.length || 1)) };
  // Deal or No Deal
  const d = cg.dond;
  // 20.1.0 · DEAL Signature: ψήφος ομάδας, γρίφοι, ανταλλαγή, τελική επιλογή
  if (cg.game === 'dond' && d?.dp) {
    const pend = d.dp.pending;
    if (d.dp.type === 'team' && d.status === 'offer' && now - (d.offerAt || 0) > think) { const voted = new Set(Object.keys(d.dp.votes || {}).filter((k) => k.startsWith(d.offerAt + ':')).map((k) => k.split(':')[1])); const b = players.find((p) => bot(p.id) && !voted.has(p.id)); if (b) return { playerId: b.id, type: 'cg_dp_vote', value: rnd() < 0.4 ? 'deal' : 'nodeal' }; }
    if (bot(d.pid) && pend && (pend.kind === 'unlock' || pend.kind === 'escape')) return { playerId: d.pid, type: 'cg_dp_answer', value: rnd() < 0.7 ? pend.a : 'x' };
    if (bot(d.pid) && pend && (pend.kind === 'swap' || pend.kind === 'exchange')) { const c2 = (d.boxes || []).filter((x) => !x.open && x.no !== d.myBox); return { playerId: d.pid, type: 'cg_dp_swap', value: rnd() < 0.5 && c2.length ? pick(c2, rnd).no : 0 }; }
    if (bot(d.pid) && d.dp.type === 'final' && d.status === 'final' && d.dp.finalOptions?.length) return { playerId: d.pid, type: 'cg_dp_final', value: Math.floor(rnd() * d.dp.finalOptions.length) };
    if (d.dp.type === 'team' && d.status === 'offer') return null;
  }
  // 12.2.1 · «Σκέψη» από την πιο πρόσφατη αλλαγή (π.χ. μετά την προσφορά, όχι από το τελευταίο κουτί).
  if (cg.game === 'dond' && d && bot(d.pid) && now - Math.max(d.lastOpened?.at || 0, d.offerAt || 0, d.decidedAt || 0, d.at || 0) > think) {
    const closed = (d.boxes || []).filter((x) => !x.open && x.no !== d.myBox);
    if (d.status === 'pick' && d.boxes?.length) return { playerId: d.pid, type: 'cg_dond_box', value: pick(d.boxes, rnd).no };
    if (d.status === 'open' && closed.length) return { playerId: d.pid, type: 'cg_dond_box', value: pick(closed, rnd).no };
    if (d.status === 'offer' && !d.dp?.pending) { const t = d.dp?.type; const alt = t === 'double' ? 'deal2' : t === 'mystery' ? 'mystery' : t === 'exchange' ? 'swap' : 'deal'; return { playerId: d.pid, type: 'cg_dond', value: rnd() < 0.35 ? (rnd() < 0.5 ? alt : 'deal') : 'nodeal' }; }
  }
  // 15.6.0 · Girls' Games: οι εικονικές ψηφίζουν/απαντούν (όχι η ίδια που παρουσιάζει στο Glam Queen)
  const gg = cg.game === 'gg' ? cg.gg : null;
  if (gg && gg.phase === 'vote') {
    for (const p of players.filter((x) => x.bot)) { const v = ggBotBallot(gg, p.id, rnd); if (v !== undefined) return { playerId: p.id, type: 'cg_gg', value: v }; }
  }
  // 27.0.0 · Μάχη Κινητών: κάθε εικονική στέλνει ένα αποτέλεσμα · Τελικός Εχθρός: δέσμες χτυπημάτων
  const bt = cg.battle;
  if (bt && !bt.doneAt && now >= (bt.kind === 'react' ? bt.goAt + 300 : bt.until)) {
    const b = players.find((p) => p.bot && (bt.results || {})[p.id] == null);
    if (b) return { playerId: b.id, type: 'cg_battle', value: bt.kind === 'react' ? (rnd() < 0.1 ? -1 : 180 + Math.round(rnd() * 500)) : 20 + Math.round(rnd() * 50) };
  }
  const bs = cg.boss;
  if (bs && !bs.doneAt && now >= bs.startAt && now < bs.until) {
    const b = pick(players.filter((p) => p.bot), rnd);
    if (b && rnd() < 0.8) return { playerId: b.id, type: 'cg_boss', value: 6 + Math.round(rnd() * 10) };
  }
  // 34.0.0 · 📦 Μυστικό Κουτί «ΔΟΚΙΜΑΣΙΑ!»: η εικονική απαντά από το κινητό
  const mb = cg.mbox;
  if (mb && mb.kind === 'trial' && !mb.choice && bot(mb.pid) && now - (mb.at || 0) > 7500 + think) {
    const r = rnd();
    return { playerId: mb.pid, type: 'cg_mbox', value: r < 0.55 || !canPayTokens(cg, mb.pid, 1) ? (r < 0.8 ? 'try' : 'pass') : 'token' };
  }
  // Αλήθεια ή Θάρρος
  if (cg.game === 'tod' && cg.tod && bot(cg.tod.pid) && !cg.tod.choice && now - (cg.tod.at || 0) > think) return { playerId: cg.tod.pid, type: 'cg_tod', value: rnd() < 0.5 ? 'truth' : 'dare' };
  // Ψηφοφορίες
  const v = cg.votes;
  if (v?.open && now - (v.at || 0) > think) {
    // 12.2.1 · Μόνο όσες δικαιούνται (choice: η ίδια· risk: Top 3) και μόνο μία φορά (και στην τελική/ρίσκο).
    const voters = voteVoters(cg, players);
    const b = players.find((p) => p.bot && voters.includes(p.id) && (v.ballots || {})[p.id] == null
      && !(v.kind === 'final' && (cg.finalVotes || {})[p.id]) && !(v.kind === 'risk' && (cg.risk || {})[p.id]));
    if (b) {
      if (v.kind === 'final') return { playerId: b.id, type: 'cg_final', target: pick(others(b.id), rnd)?.id };
      if (v.kind === 'player') return { playerId: b.id, type: 'cg_vote', value: pick(others(b.id), rnd)?.id };
      if (v.kind === 'risk') return { playerId: b.id, type: 'cg_risk', value: rnd() < 0.5 ? 'lock' : 'risk' };
      if (VOTE_OPTIONS[v.kind]) return { playerId: b.id, type: 'cg_vote', value: pick(VOTE_OPTIONS[v.kind], rnd) };
    }
  }
  // 23.0.0 · Token (Πλήρης Οδηγός): μία εικονική ανά παιχνίδι ξοδεύει 1 Token από το κινητό (ακύρωση ποινής ή +2).
  if (cg.cgame && !cg.cgame.outcome && now - (cg.cgame.at || 0) > think && !players.some((p) => statsOf(cg, p.id).flags?.tokenRound === roundKey(cg))) {
    const tb = players.find((p) => p.bot && canPayTokens(cg, p.id) && !tokenUsedThisRound(cg, p.id));
    if (tb) return { playerId: tb.id, type: 'cg_token', use: rnd() < 0.5 ? 'cancel' : 'cash' };
  }
  // Ταμπλό: ρίχνει όταν είναι η σειρά της
  const bd = cg.board;
  if (bd?.on && (cg.status || 'active') === 'active' && !bd.pending && !bd.allDone && !(cg.cgame && !cg.cgame.outcome)) {
    const t = turnPid(cg);
    if (t && bot(t) && now - Math.max(bd.roll?.at || 0, bd.at || 0) > think + 1500) return { playerId: t, type: 'cg_roll' };
  }
  return null;
}
