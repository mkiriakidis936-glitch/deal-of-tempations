// 19.0.0 · «Στούντιο» — καθαρές συναρτήσεις για τα νέα κομμάτια της εκπομπής:
// Χρυσή Βαλίτσα, Τελικός 2 φιναλίστ, Ταμπλό ποινών (Knockout), τόνος στούντιο ανά ήπειρο, κείμενο Παρουσιάστριας.
// Το Tablet είναι ο μόνος που αλλάζει το παιχνίδι· τα κινητά απλώς ψηφίζουν/πατούν (state.polls, βλ. server /poll).
import * as E from './campaignEngine.js';
import { STAGES } from '../data/modes/kickoffContent.js'; // 21.0.0
import { contGameOf } from '../data/modes/continentGames.js'; // 21.0.0
import { v21CardOf } from '../data/modes/v21Cards.js'; // 21.0.0

// Σύνολα ψήφων (ο server τα δίνει έτοιμα στις δημόσιες οθόνες· στο Tablet/Admin τα μετράμε εδώ).
export function pollTally(poll, at) {
  if (!poll || (at !== undefined && Number(poll.at) !== Number(at))) return {};
  if (poll.tally) return poll.tally;
  const t = {};
  for (const v of Object.values(poll.votes || {})) t[v] = (t[v] || 0) + 1;
  return t;
}

// ---------------- Χρυσή Βαλίτσα ----------------
export const GOLD_MS = 20_000;
export const GOLD_GIFT = 5;
export const GOLD_TRAP = 3;
export function startGold(cg, { now = Date.now(), rng = Math.random } = {}) {
  if (!cg || (cg.gold && !cg.gold.result)) return cg;
  const gift = rng() < 0.65;
  return E.logLine({ ...cg, gold: { at: now, until: now + GOLD_MS, prize: gift ? 'gift' : 'trap', amount: gift ? GOLD_GIFT : GOLD_TRAP, result: null } }, '💼 Χρυσή Βαλίτσα στη σκηνή!', now);
}
// Εφαρμόζει το αποτέλεσμα όταν μια παίκτρια την άρπαξε πρώτη (ή όταν έληξε ο χρόνος χωρίς καμία).
export function resolveGold(cg, polls = {}, players = [], now = Date.now()) {
  const g = cg?.gold;
  if (!g || g.result) return cg;
  const win = polls?.gold && Number(polls.gold.at) === Number(g.at) ? polls.gold.winner : null;
  if (win) {
    const name = players.find((p) => p.id === win)?.name || '—';
    const delta = g.prize === 'gift' ? g.amount : -g.amount;
    const out = E.applyDelta(cg, win, { points: delta }, { undoable: false });
    return E.logLine({ ...out, gold: { ...g, result: { pid: win, at: now } } }, g.prize === 'gift' ? `💼 ${name}: η Χρυσή Βαλίτσα είχε ΔΩΡΟ (+${g.amount})` : `💼 ${name}: η Χρυσή Βαλίτσα είχε ΠΑΓΙΔΑ (−${g.amount})`, now);
  }
  if (now > g.until + 3000) return E.logLine({ ...cg, gold: { ...g, result: { pid: null, at: now } } }, '💼 Η Χρυσή Βαλίτσα χάθηκε — καμία δεν πρόλαβε', now);
  return cg;
}
export const goldVisible = (cg, now = Date.now()) => !!cg?.gold && (!cg.gold.result || now - cg.gold.result.at < 9000);

// ---------------- Τελικός 2 φιναλίστ ----------------
export const DUEL_BET_MS = 25_000;
export const DUEL_PICK_MS = 20_000;
export function startDuel(cg, players = [], { now = Date.now(), rng = Math.random, pids = null, tie = false } = {}) {
  const top = pids ? pids.map((id) => players.find((p) => p.id === id)).filter(Boolean).slice(0, 2) : E.ranking(cg, players).filter((p) => !p.bot || players.every((x) => x.bot)).slice(0, 2);
  if (top.length < 2) return cg;
  return E.logLine({ ...cg, duel: { at: now, pids: [top[0].id, top[1].id], phase: 'bet', betUntil: now + DUEL_BET_MS, pickUntil: null, gold: rng() < 0.5 ? 'A' : 'B', choice: null, winner: null, revealAt: null, tie } },
    tie ? `⚖️ Ισοβαθμία στην κορυφή → Μονομαχία: ${top[0].name} εναντίον ${top[1].name}` : `⚔️ Τελικός: ${top[0].name} εναντίον ${top[1].name}`, now);
}
// 27.0.0 · Πραγματική ισοπαλία στην κορυφή: Μονομαχία ανάμεσα στις ισόβαθμες (μία φορά, και στο φινάλε).
export function startTieDuel(cg, players = [], opts = {}) {
  if (cg.duel?.tie && cg.duel.phase !== 'reveal') return cg;
  const tie = E.topTie(cg, players, { final: true });
  if (tie.length < 2) return cg;
  const prior = cg.duel;
  const continuing = prior?.tie && prior.winner && prior.remaining?.length && prior.field?.length === tie.length && prior.field.every((id) => tie.includes(id));
  const queue = continuing ? [prior.winner, ...prior.remaining] : [...tie];
  if (!continuing) {
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor((opts.rng || Math.random)() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
  }
  const next = startDuel(cg, players, { ...opts, pids: queue, tie: true });
  return { ...next, duel: { ...next.duel, field: tie, remaining: queue.slice(2) } };
}
// Προχωρά τον Τελικό: στοιχήματα → επιλογή βαλίτσας → αποκάλυψη.
export function advanceDuel(cg, polls = {}, players = [], { now = Date.now(), rng = Math.random } = {}) {
  const d = cg?.duel;
  if (!d || d.phase === 'reveal') return cg;
  if (d.phase === 'bet' && now >= d.betUntil) return { ...cg, duel: { ...d, phase: 'pick', pickUntil: now + DUEL_PICK_MS } };
  if (d.phase === 'pick') {
    const picked = polls?.duelpick && Number(polls.duelpick.at) === Number(d.at) ? polls.duelpick.choice : null;
    const bot = players.find((p) => p.id === d.pids[0])?.bot;
    if (picked || now >= d.pickUntil || (bot && now >= d.pickUntil - DUEL_PICK_MS + 4000)) {
      const choice = picked || (rng() < 0.5 ? 'A' : 'B');
      const winner = choice === d.gold ? d.pids[0] : d.pids[1];
      const name = players.find((p) => p.id === winner)?.name || '—';
      return E.logLine({ ...cg, duel: { ...d, phase: 'reveal', choice, winner, revealAt: now } }, `🏆 Τελικός: νικήτρια η ${name}`, now);
    }
  }
  return cg;
}
// 21.0.0 · Όπως στο PDF: νικήτρια είναι όποια έχει το μεγαλύτερο Τελικό Σκορ (7.0.0 · ισοβαθμία: Ζώνες, μετά Λεία, μετά Μονομαχία).
// Ο Τελικός 2 φιναλίστ μένει ως σκηνή του στούντιο (στοιχήματα, βαλίτσα), αλλά ΔΕΝ αλλάζει την κατάταξη.
// 27.0.0 · Σε πραγματική ισοπαλία στην κορυφή, η νικήτρια της Μονομαχίας ανεβαίνει πρώτη (μόνο ανάμεσα στις ισόβαθμες).
export function withDuelWinner(rank = [], cg = null) {
  const w = cg?.duel?.tie && !cg.duel.remaining?.length && !cg.finalLock ? cg.duel.winner : null;
  if (!w || rank.length < 2) return rank;
  const top = rank[0];
  const tied = rank.filter((p) => p.score === top.score && p.stats?.loot === top.stats?.loot && p.stats?.zones === top.stats?.zones);
  if (tied.length < 2 || !tied.some((p) => p.id === w)) return rank;
  return [rank.find((p) => p.id === w), ...rank.filter((p) => p.id !== w)];
}
export const duelVisible = (cg, now = Date.now()) => !!cg?.duel && (cg.status !== 'finale' || !!cg.duel.tie) && (cg.duel.phase !== 'reveal' || now - cg.duel.revealAt < 25_000);

// ---------------- Ταμπλό ποινών (Knockout) ----------------
// Το φως τρέχει στα πλακίδια μέχρι η παίκτρια να πατήσει ΣΤΟΠ (ή έως 8″) και μετά «φρενάρει» σε 2,2″
// στο πλακίδιο της κλήρωσης. (Η ποινή κληρώνεται τυχαία· το ΣΤΟΠ ορίζει πότε σταματά το ταμπλό.)
export const BOARD_CHASE_MS = 8000;
export const BOARD_DECEL_MS = 2200;
export const BOARD_STEP_MS = 95;
export const boardOn = (prefs) => prefs?.penaltyBoard !== false;
export function boardStopAt(wl, polls, seenAt) {
  const auto = wl.at + BOARD_CHASE_MS;
  const stopped = polls?.stop && Number(polls.stop.at) === Number(wl.at);
  return stopped ? Math.min(auto, seenAt || auto) : auto;
}
// Πόσο αργότερα ξεκινά ο χρόνος της ποινής σε σχέση με τον κλασικό τροχό (4,5″).
export function boardShift(wl, polls) {
  if (!wl) return 0;
  const auto = wl.at + BOARD_CHASE_MS;
  const stop = polls?.stop && Number(polls.stop.at) === Number(wl.at) ? Math.min(auto, Number(polls.stop.t) || auto) : auto;
  return Math.max(0, stop + BOARD_DECEL_MS - (wl.at + 4500));
}
// Ποιο πλακίδιο είναι αναμμένο τώρα.
export function boardIndex({ at, stopAt, now, n, target }) {
  if (n <= 0) return 0;
  if (now < stopAt) return Math.floor((now - at) / BOARD_STEP_MS) % n;
  const s0 = Math.floor((stopAt - at) / BOARD_STEP_MS) % n;
  const base = 14;
  const steps = base + ((((target - s0 - base) % n) + n) % n); // καταλήγει ακριβώς στο target
  const p = Math.min(1, (now - stopAt) / BOARD_DECEL_MS);
  const done = Math.floor(steps * (1 - (1 - p) * (1 - p)));
  return (s0 + done) % n;
}

// ---------------- Τόνος στούντιο ανά ήπειρο ----------------
export const CONT_TONE = { classic: 'gold', arrest_heist: 'siren', lockdown: 'night', marathon_4h: 'pink', villa_takeover: 'pool' };
export const toneOf = (continentId) => CONT_TONE[continentId] || 'purple';

// ---------------- Παρουσιάστρια: τι λέει τώρα ----------------
export function presenterScript({ cg, players = [], polls = {}, giftPick = null } = {}) {
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  // 20.0.0 · δώρο & παιχνίδια με τις απαντήσεις τους
  if (giftPick && giftPick.chosen == null) return { title: '🎁 Το δώρο', lines: [`${nameOf(giftPick.pid)}, ήρθε η ώρα του δώρου σου!`, 'Τρία κλειστά κουτιά — όλα στο νούμερό σου. Ποιο διαλέγεις;'] };
  // 21.0.0 · ΤΟ ΞΕΚΙΝΗΜΑ
  const kk = cg?.kick;
  if (kk && kk.stage !== 'done') {
    if ((kk.stage === 1 || kk.stage === 2) && kk.q) return { title: `🚪 ${STAGES[kk.stage].short}`, lines: kk.q.done ? [kk.q.ok ? `Σωστά, ${nameOf(kk.q.pid)}!` : `Λάθος, ${nameOf(kk.q.pid)}… ${kk.stage === 1 ? 'βγαίνει ένα παπούτσι!' : 'βγαίνει μία κάλτσα!'}`] : [`${nameOf(kk.q.pid)}, Σωστό ή Λάθος;`, `«${kk.q.text}»`] };
    if (kk.stage === 3 && kk.s3?.free && !kk.s3.freed) return { title: '🔓 Το λύσιμο', lines: [`${nameOf(kk.s3.finalWinner)}, κέρδισες την τελική μάχη!`, 'Ποια από τις δύο δεμένες θα λύσεις;'] };
    if (kk.stage === 3 && kk.s3?.chair) return { title: '⛓️ Σύλληψη & Ανάκριση', lines: [`Η ${nameOf(kk.s3.a)} απέναντι στην ${nameOf(kk.s3.b)}!`, 'Όποια χάνει τον γύρο, γαργαλάει τη δεμένη.'] };
    return { title: `🚪 ${STAGES[kk.stage]?.short || 'Το Ξεκίνημα'}`, lines: [STAGES[kk.stage]?.rule || ''] };
  }
  // 21.0.0 · κάρτα v21
  if (cg?.vcard && !cg.vcard.outcome && v21CardOf(cg.vcard.id)) {
    const c = v21CardOf(cg.vcard.id);
    return { title: `🃏 ${c.name}`, lines: [c.title, c.text] };
  }
  // 21.1.0 · ψηφιακά παιχνίδια
  const dg = cg?.dgame;
  if (dg && !dg.done) {
    if (dg.kind === 'roulette') return { title: '🎡 Ρουλέτα Εντολών', lines: [`Η ρουλέτα σταμάτησε: ${nameOf(dg.target)}!`, `Η ${nameOf(dg.exec)} εκτελεί. Token Ασυλίας ή δοκιμασία;`] };
    if (dg.kind === 'hpanel') return { title: '🦹 Πάνελ Ληστείας', lines: [`Η ${nameOf(dg.att)} επιτίθεται στην ${nameOf(dg.def)}!`, 'Παραδίνεσαι, αντιστέκεσαι ή ζητάς μονομαχία;'] };
    if (dg.kind === 'radar') return { title: '📡 Νυχτερινό Radar', lines: ['Τα φώτα έσβησαν — κάθε μία έχει μυστική αποστολή στο κινητό της.', 'Προσοχή: κάποια σας παρακολουθεί…'] };
  }
  // 21.0.0 · παιχνίδι ηπείρου
  if (cg?.cgame && !cg.cgame.outcome && contGameOf(cg.cgame.id)) {
    const d = contGameOf(cg.cgame.id);
    return { title: `🎮 ${d.no} · ${d.title}`, lines: [d.card.text, 'Ο χρόνος τρέχει — πάμε!'] };
  }
  if (cg?.whoq && !cg.whoq.revealed) return { title: cg.whoq.kind === 'shoe' ? '👠 Γυάλινο γοβάκι' : '❓ Ποια από εμάς;', lines: [cg.whoq.q, 'Απαντήστε γρήγορα από τα κινητά — η πρώτη σωστή παίρνει +3!'] };
  if (!cg) return { title: 'Πριν την έναρξη', lines: ['Καλησπέρα και καλώς ήρθατε στο DEAL OF TEMPATIONS!', 'Ετοιμαστείτε… σε λίγο ανοίγει η αυλαία.'] };
  const act = E.currentAct(cg);
  const cont = act?.info?.name || '';
  const lead = E.ranking(cg, players)[0];
  if (cg.duel && cg.duel.phase !== 'reveal' && cg.status !== 'finale') {
    const [a, b] = cg.duel.pids.map(nameOf);
    return cg.duel.phase === 'bet'
      ? { title: '⚔️ Ο Τελικός', lines: [`Κυρίες μου, φτάσαμε στον ΤΕΛΙΚΟ!`, `Η ${a} απέναντι στην ${b}.`, 'Ποντάρετε τώρα από τα κινητά: ποια θα κερδίσει;'] }
      : { title: '⚔️ Ο Τελικός', lines: [`${a}, διάλεξε βαλίτσα: Α ή Β;`, 'Μόνο μία κρύβει το Μεγάλο Δώρο…'] };
  }
  if (cg.duel?.phase === 'reveal' && cg.status !== 'finale') return { title: '🏆 Νικήτρια', lines: [`Και η νικήτρια του Τελικού είναι… η ${nameOf(cg.duel.winner)}!`, 'Ένα μεγάλο χειροκρότημα!'] };
  if (cg.gold && !cg.gold.result) return { title: '💼 Χρυσή Βαλίτσα', lines: ['ΠΡΟΣΟΧΗ! Η Χρυσή Βαλίτσα είναι στη σκηνή!', 'Όποια πατήσει ΠΡΩΤΗ στο κινητό την κερδίζει.', 'Δώρο… ή παγίδα;'] };
  if (cg.status === 'finale') return { title: '👑 Φινάλε', lines: ['Φτάσαμε στο Μεγάλο Φινάλε!', lead ? `Η μεγάλη νικήτρια της βραδιάς είναι η ${nameOf(withDuelWinner(E.ranking(cg, players, { final: true }), cg)[0]?.id)}!` : '', 'Ευχαριστούμε όλες — ήσασταν υπέροχες!'].filter(Boolean) };
  if (cg.status === 'standby') return { title: '⏸ Διάλειμμα', lines: ['Κάνουμε ένα μικρό διάλειμμα.', 'Μην πάτε μακριά — επιστρέφουμε σε λίγο!'] };
  if (cg.status === 'transition') return { title: `✈️ ${cont}`, lines: [`Ετοιμαστείτε για την επόμενη ήπειρο: ${cont}!`, lead ? `Προηγείται η ${lead.name} με ${lead.score} πόντους.` : '', 'Ποια θα κατακτήσει αυτή την ήπειρο;'].filter(Boolean) };
  const d = cg.dond;
  if (cg.game === 'dond' && d && !['won', 'lost'].includes(d.status)) {
    const n = nameOf(d.pid);
    if (d.status === 'offer_wait') return { title: '📞 Ο Τραπεζίτης', lines: ['Χτυπάει το τηλέφωνο… είναι ο Τραπεζίτης!', 'Ας ακούσουμε την προσφορά του.'] };
    if (d.status === 'offer') {
      const t = pollTally(polls?.banker, d.offerAt);
      return { title: '📞 Η προσφορά', lines: [`${n}, ο Τραπεζίτης προσφέρει: «${d.offer || '…'}»`, `Το κοινό λέει: ΣΥΜΦΩΝΙΑ ${t.deal || 0} · ΟΧΙ ΣΥΜΦΩΝΙΑ ${t.nodeal || 0}`, `Λοιπόν ${n}… ΣΥΜΦΩΝΙΑ ή ΟΧΙ ΣΥΜΦΩΝΙΑ;`] };
    }
    return { title: '💼 Deal or No Deal', lines: [`Η ${n} ανοίγει βαλίτσες.`, 'Ποια βαλίτσα θα ανοίξει τώρα;'] };
  }
  if (cg.wheel && !cg.wheel.done) return { title: '🎡 Κλήρωση ποινής', lines: [`${nameOf(cg.wheel.pid)}, πάτα ΣΤΟΠ στο κινητό σου!`, 'Πού θα σταματήσει το ταμπλό;'] };
  if (cg.trial && !cg.trial.done) return { title: '⛓️ Δοκιμασία', lines: [`Η ${nameOf(cg.trial.pid)} μπαίνει στη δοκιμασία!`, 'Θα τα καταφέρει; Ποντάρετε από τα κινητά!'] };
  return { title: `🎬 ${cont}`, lines: [`Είμαστε ζωντανά από την ήπειρο ${cont}!`, lead ? `Πρώτη αυτή τη στιγμή η ${lead.name} με ${lead.score} πόντους.` : '', 'Πάμε για το επόμενο γύρισμα!'].filter(Boolean) };
}
