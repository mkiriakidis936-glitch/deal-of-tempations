// 32.3.0 · Release 3.0 Beta 3 · Επιτραπέζια: 🏠 ΜΟΝΟΠΟΛΗ (Ήπειρος 2) και 🐍 ΦΙΔΑΚΙ (Ήπειρος 4).
// Μονόπολη: οικόπεδα = οι 5 ήπειροι της βίλας, αγορά με tokens, «νοίκι» = Τροχός Ποινής, Φυλακή, Τύχη, Κοινωνικό Ταμείο.
// Φιδάκι: δικό του ταμπλό· φίδι = κατεβαίνεις + ποινή (Τροχός), σκάλα = ανεβαίνεις + δώρο.
// Οι παίκτριες ρίχνουν από το κινητό· όλα με τις ίδιες συναρτήσεις του παιχνιδιού (applyDelta, spinWheel).
import * as E from './campaignEngine.js';
import { spinWheel } from './movieGamesEngine.js';
import { titleBuy, titleVisit } from '../movie28/titles.js'; // 28.0.0 · 14
import { CONTINENTS, continentOf } from '../data/modes/campaignContent.js';
import { squareOf, BOARD_SQUARES } from '../data/modes/movieBoard.js';

const roll = (rnd) => 1 + Math.floor(rnd() * 6);
const nextTurn = (order, turn) => (order.length ? (turn + 1) % order.length : 0);

// ======================= 🏠 ΜΟΝΟΠΟΛΗ =======================
// Τιμή σε tokens και ποιος Τροχός είναι το «νοίκι»: φθηνές ήπειροι → 1ος, μεσαίες → 2ος, η Βίλα → 3ος.
const PROP = { classic: [1, 1], arrest_heist: [1, 1], lockdown: [2, 2], marathon_4h: [2, 2], villa_takeover: [3, 3] };
const S = (kind, extra = {}) => ({ kind, ...extra });
export const MONO_BOARD = [
  S('go', { title: 'ΑΦΕΤΗΡΙΑ', icon: '🏁' }),
  S('prop', { cont: 'classic' }),
  S('chest', { title: 'ΚΟΙΝΩΝΙΚΟ ΤΑΜΕΙΟ', icon: '💰' }),
  S('prop', { cont: 'arrest_heist' }),
  S('chance', { title: 'ΤΥΧΗ', icon: '❓' }),
  S('jail', { title: 'ΦΥΛΑΚΗ', icon: '⛓️' }),
  S('prop', { cont: 'lockdown' }),
  S('chest', { title: 'ΚΟΙΝΩΝΙΚΟ ΤΑΜΕΙΟ', icon: '💰' }),
  S('free', { title: 'ΕΛΕΥΘΕΡΗ ΣΤΑΘΜΕΥΣΗ', icon: '🅿️' }),
  S('prop', { cont: 'marathon_4h' }),
  S('chance', { title: 'ΤΥΧΗ', icon: '❓' }),
  S('gojail', { title: 'ΠΗΓΑΙΝΕ ΦΥΛΑΚΗ', icon: '🚓' }),
  S('prop', { cont: 'villa_takeover' }),
  S('chest', { title: 'ΚΟΙΝΩΝΙΚΟ ΤΑΜΕΙΟ', icon: '💰' }),
  S('chance', { title: 'ΤΥΧΗ', icon: '❓' }),
  S('free', { title: 'ΑΣΦΑΛΕΣ', icon: '🛡️' }),
].map((q) => (q.kind === 'prop' ? { ...q, title: continentOf(q.cont).short, icon: '🏠', price: PROP[q.cont][0], wheel: PROP[q.cont][1], no: continentOf(q.cont).no } : q));
export const MONO_JAIL = MONO_BOARD.findIndex((q) => q.kind === 'jail');
export const MONO_GO_TOKENS = 1; // περνώντας από την Αφετηρία: +1 token
export const MONO_JAIL_TOKENS = 1; // έξοδος από τη Φυλακή
export const MONO_ROUNDS = 3; // γύροι ζαριών ανά παίκτρια
export const MONO_START_TOKENS = 2; // «αρχικά χρήματα» για αγορές

// Τύχη: κινήσεις · Κοινωνικό Ταμείο: δώρα (πόντοι, tokens, λεία) και ποινές (Τροχός).
export const MONO_CHANCE = [
  { id: 'c_go', text: 'Πήγαινε στην ΑΦΕΤΗΡΙΑ (+1 token)', to: 0 },
  { id: 'c_villa', text: 'Πήγαινε στην ΚΑΤΑΛΗΨΗ ΤΗΣ ΒΙΛΑΣ', to: MONO_BOARD.findIndex((q) => q.cont === 'villa_takeover') },
  { id: 'c_jail', text: 'Πήγαινε κατευθείαν στη ΦΥΛΑΚΗ', jail: true },
  { id: 'c_back', text: 'Πήγαινε 3 τετράγωνα πίσω', back: 3 },
  { id: 'c_wheel2', text: 'Γυρίζει ο 2ος Τροχός για σένα', wheel: 2 },
  { id: 'c_points', text: '+3 πόντοι', delta: { points: 3 } },
];
export const MONO_CHEST = [
  { id: 'm_points', text: '+2 πόντοι', delta: { points: 2 } },
  { id: 'm_token', text: '+1 token', delta: { tokens: 1 } },
  { id: 'm_loot', text: '+1 λεία', delta: { loot: 1 } },
  { id: 'm_wheel1', text: 'Γυρίζει ο 1ος Τροχός για σένα', wheel: 1 },
  { id: 'm_free', text: 'Κάρτα «Έξοδος από τη Φυλακή»', freeCard: true },
  { id: 'm_minus', text: '−1 πόντος', delta: { points: -1 } },
];

export function monoStart(cg, players = [], now = Date.now(), rnd = Math.random) {
  const order = [...players.map((p) => p.id)].sort(() => rnd() - 0.5);
  const map = (v) => Object.fromEntries(order.map((id) => [id, v]));
  // Όπως τα «αρχικά χρήματα» της Μονόπολης: όλες ξεκινούν με +MONO_START_TOKENS tokens για αγορές
  let out = cg;
  for (const id of order) out = E.applyDelta(out, id, { tokens: MONO_START_TOKENS }, { undoable: false });
  return E.logLine({ ...out, mono: { at: now, order, turn: 0, rolls: 0, pos: map(0), jail: map(false), freeCard: map(false), owner: {}, pending: null, last: null, done: false, doneAt: null } }, '🏠 ΜΟΝΟΠΟΛΗ · ξεκινά', now);
}
export const monoTurnPid = (cg) => (cg?.mono && !cg.mono.done ? cg.mono.order[cg.mono.turn] : null);
const monoAdvance = (m) => {
  const rolls = m.rolls + 1;
  const done = rolls >= m.order.length * MONO_ROUNDS;
  return { ...m, rolls, turn: nextTurn(m.order, m.turn), pending: null, done };
};
function applyCard(cg, pid, card, now, rnd) {
  let out = cg;
  let m = out.mono;
  if (card.delta) out = E.applyDelta(out, pid, card.delta);
  if (card.wheel) out = spinWheel(out, card.wheel, pid, { reason: 'mono', rng: rnd, now }).cg;
  m = out.mono;
  if (card.freeCard) m = { ...m, freeCard: { ...m.freeCard, [pid]: true } };
  if (card.jail) m = { ...m, pos: { ...m.pos, [pid]: MONO_JAIL }, jail: { ...m.jail, [pid]: !m.freeCard[pid] }, freeCard: { ...m.freeCard, [pid]: false } }; // όπως το «Πήγαινε Φυλακή»: η κάρτα «Έξοδος» σώζει
  if (card.to != null) {
    if (card.to < m.pos[pid]) out = E.applyDelta(out, pid, { tokens: MONO_GO_TOKENS });
    m = { ...out.mono, ...m, pos: { ...m.pos, [pid]: card.to } };
  }
  if (card.back) m = { ...m, pos: { ...m.pos, [pid]: (m.pos[pid] - card.back + MONO_BOARD.length) % MONO_BOARD.length } };
  return { ...out, mono: m };
}
// Ζαριά από το κινητό (μόνο η παίκτρια που έχει σειρά, όχι όσο εκκρεμεί αγορά ή γυρίζει Τροχός).
export function monoRoll(cg, pid, now = Date.now(), rnd = Math.random) {
  const m = cg?.mono;
  if (!m || m.done || m.pending || monoTurnPid(cg) !== pid || (cg.wheel && !cg.wheel.done)) return { cg, line: '' };
  let out = cg;
  if (m.jail[pid]) { // στη Φυλακή: χάνει τη σειρά της (ή πληρώνει με monoJailPay)
    return { cg: E.logLine({ ...out, mono: { ...monoAdvance(m), jail: { ...m.jail, [pid]: false }, last: { pid, kind: 'jailwait', at: now } } }, '⛓️ Μονόπολη: έμεινε στη Φυλακή αυτόν τον γύρο', now), line: '⛓️ Φυλακή' };
  }
  const v = roll(rnd);
  const from = m.pos[pid];
  const to = (from + v) % MONO_BOARD.length;
  if (to < from) out = E.applyDelta(out, pid, { tokens: MONO_GO_TOKENS }); // πέρασε από την Αφετηρία
  const sq = MONO_BOARD[to];
  let mm = { ...m, pos: { ...m.pos, [pid]: to }, last: { pid, value: v, from, to, at: now, kind: sq.kind } };
  out = { ...out, mono: mm };
  let line = `🎲 ${v} → ${sq.title}`;
  if (sq.kind === 'prop') {
    const own = mm.owner[sq.cont];
    if (!own) { out = { ...out, mono: { ...mm, pending: { pid, kind: 'buy', cont: sq.cont, at: now } } }; return { cg: out, line }; }
    if (own !== pid) { out = spinWheel({ ...out, mono: titleVisit(out.mono, sq.cont, pid, now) }, sq.wheel, pid, { reason: 'mono', rng: rnd, now }).cg; line += ` · νοίκι: ${sq.wheel}ος Τροχός`; }
  } else if (sq.kind === 'gojail') {
    mm = { ...out.mono, pos: { ...out.mono.pos, [pid]: MONO_JAIL }, jail: { ...out.mono.jail, [pid]: !out.mono.freeCard[pid] }, freeCard: { ...out.mono.freeCard, [pid]: false } };
    out = { ...out, mono: mm }; line += m.freeCard[pid] ? ' · κάρτα «Έξοδος»' : ' · ΦΥΛΑΚΗ';
  } else if (sq.kind === 'chance' || sq.kind === 'chest') {
    const deck = sq.kind === 'chance' ? MONO_CHANCE : MONO_CHEST;
    const card = deck[Math.floor(rnd() * deck.length)];
    out = applyCard(out, pid, card, now, rnd);
    out = { ...out, mono: { ...out.mono, last: { ...out.mono.last, card: card.text } } };
    line += ` · ${card.text}`;
    // Η κάρτα την έστειλε σε άλλο τετράγωνο: οικόπεδο → αγορά ή νοίκι · «Πήγαινε Φυλακή» → Φυλακή
    const at = out.mono.pos[pid];
    const sq2 = MONO_BOARD[at];
    if ((card.to != null || card.back) && sq2.kind === 'prop') {
      const own2 = out.mono.owner[sq2.cont];
      if (!own2) { out = { ...out, mono: { ...out.mono, pending: { pid, kind: 'buy', cont: sq2.cont, at: now } } }; return { cg: E.logLine(out, `🏠 ${line}`, now), line: `🏠 ${line}` }; }
      if (own2 !== pid) { out = spinWheel({ ...out, mono: titleVisit(out.mono, sq2.cont, pid, now) }, sq2.wheel, pid, { reason: 'mono', rng: rnd, now }).cg; line += ` · νοίκι: ${sq2.wheel}ος Τροχός`; }
    } else if (card.back && sq2.kind === 'gojail') {
      const fc = out.mono.freeCard[pid];
      out = { ...out, mono: { ...out.mono, pos: { ...out.mono.pos, [pid]: MONO_JAIL }, jail: { ...out.mono.jail, [pid]: !fc }, freeCard: { ...out.mono.freeCard, [pid]: false } } };
      line += fc ? ' · κάρτα «Έξοδος»' : ' · ΦΥΛΑΚΗ';
    }
  }
  out = { ...out, mono: monoAdvance(out.mono) };
  if (out.mono.done) out = { ...out, mono: { ...out.mono, doneAt: now } };
  return { cg: E.logLine(out, `🏠 ${line}`, now), line: `🏠 ${line}` };
}
// Αγορά (tokens) ή πάσο, από το κινητό της παίκτριας που έπεσε στο ελεύθερο οικόπεδο.
export function monoBuy(cg, pid, buy, now = Date.now()) {
  const m = cg?.mono; const p = m?.pending;
  if (!p || p.kind !== 'buy' || p.pid !== pid) return { cg, line: '' };
  const sq = MONO_BOARD.find((q) => q.cont === p.cont);
  let out = cg;
  let line = '⏭ Πάσο';
  if (buy && E.canPayTokens(cg, pid, sq.price)) {
    out = E.applyDelta(out, pid, { tokens: -sq.price });
    out = { ...out, mono: titleBuy({ ...out.mono, owner: { ...out.mono.owner, [p.cont]: pid } }, p.cont, pid, now) };
    line = `🏠 Αγόρασε ${sq.title} (${sq.price} token)`;
  }
  out = { ...out, mono: monoAdvance(out.mono) };
  if (out.mono.done) out = { ...out, mono: { ...out.mono, doneAt: now } };
  return { cg: E.logLine(out, line, now), line };
}
export function monoJailPay(cg, pid, now = Date.now()) {
  const m = cg?.mono;
  if (!m?.jail[pid] || !E.canPayTokens(cg, pid, MONO_JAIL_TOKENS)) return { cg, line: '' };
  const out = E.applyDelta(cg, pid, { tokens: -MONO_JAIL_TOKENS });
  return { cg: E.logLine({ ...out, mono: { ...out.mono, jail: { ...out.mono.jail, [pid]: false } } }, `🪙 Έξοδος από τη Φυλακή (${MONO_JAIL_TOKENS} token)`, now), line: '🪙 Έξοδος από τη Φυλακή' };
}
export const monoClose = (cg) => ({ ...cg, mono: null });
export const monoOwned = (cg, pid) => Object.entries(cg?.mono?.owner || {}).filter(([, o]) => o === pid).map(([c]) => c);

// ======================= 🐍 ΦΙΔΑΚΙ =======================
export const SNAKE_SIZE = 30;
// Σκάλες: ανεβαίνεις + δώρο · Φίδια: κατεβαίνεις + ποινή (Τροχός ανάλογα με το ύψος του κεφαλιού).
export const LADDERS = { 3: 11, 8: 16, 14: 22, 19: 27 };
export const SNAKES = { 13: 4, 17: 7, 24: 15, 29: 18 };
export const LADDER_GIFTS = [{ points: 2 }, { tokens: 1 }, { loot: 1 }, { points: 3 }];
const giftText = (d) => (d.points ? `+${d.points} πόντοι` : d.tokens ? `+${d.tokens} token` : `+${d.loot} λεία`);
export const snakeWheel = (head) => (head <= 10 ? 1 : head <= 20 ? 2 : 3);
// Νικήτρια: όποια φτάσει πρώτη στο 30· παίρνει τους πόντους του «ΤΕΛΟΣ ΗΠΕΙΡΟΥ» του ταμπλό.
export const SNAKE_WIN_POINTS = Number(BOARD_SQUARES.find((q) => q.kind === 'finish')?.value) || 5;

export function snakeStart(cg, players = [], now = Date.now(), rnd = Math.random) {
  const order = [...players.map((p) => p.id)].sort(() => rnd() - 0.5);
  return E.logLine({ ...cg, snake: { at: now, order, turn: 0, pos: Object.fromEntries(order.map((id) => [id, 1])), last: null, winner: null, wonAt: null } }, '🐍 ΦΙΔΑΚΙ · ξεκινά', now);
}
export const snakeTurnPid = (cg) => (cg?.snake && !cg.snake.winner ? cg.snake.order[cg.snake.turn] : null);
export function snakeRoll(cg, pid, now = Date.now(), rnd = Math.random) {
  const s = cg?.snake;
  if (!s || s.winner || snakeTurnPid(cg) !== pid || (cg.wheel && !cg.wheel.done)) return { cg, line: '' };
  const v = roll(rnd);
  const from = s.pos[pid];
  let to = Math.min(SNAKE_SIZE, from + v);
  let out = cg;
  let line = `🎲 ${v} → ${to}`;
  let kind = 'step';
  if (LADDERS[to]) {
    const gift = LADDER_GIFTS[Object.keys(LADDERS).indexOf(String(to)) % LADDER_GIFTS.length];
    out = E.applyDelta(out, pid, gift);
    line += ` · 🪜 σκάλα → ${LADDERS[to]} · ${giftText(gift)}`; to = LADDERS[to]; kind = 'ladder';
  } else if (SNAKES[to]) {
    const head = to;
    out = spinWheel(out, snakeWheel(head), pid, { reason: 'snake', rng: rnd, now }).cg;
    line += ` · 🐍 φίδι → ${SNAKES[to]} · ${snakeWheel(head)}ος Τροχός`; to = SNAKES[to]; kind = 'snake';
  }
  const won = to >= SNAKE_SIZE;
  if (won) out = E.applyDelta(out, pid, { points: SNAKE_WIN_POINTS });
  out = { ...out, snake: { ...out.snake, pos: { ...out.snake.pos, [pid]: to }, last: { pid, value: v, from, to, kind, at: now }, turn: nextTurn(s.order, s.turn), winner: won ? pid : null, wonAt: won ? now : null } };
  if (won) line += ` · 👑 ΝΙΚΗΤΡΙΑ +${SNAKE_WIN_POINTS}`;
  return { cg: E.logLine(out, `🐍 ${line}`, now), line: `🐍 ${line}` };
}
export const snakeClose = (cg) => ({ ...cg, snake: null });

export const MONO_CONT = 'arrest_heist';
export const SNAKE_CONT = 'marathon_4h';
export const contHere = (cg) => E.currentAct(cg).continent;
export { CONTINENTS, squareOf };
