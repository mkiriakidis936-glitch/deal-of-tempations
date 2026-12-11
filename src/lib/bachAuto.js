// 24.1.0 · Πρόβα Bachelorette: ό,τι θα πατούσε η διοργανώτρια, πάνω στην ίδια πρόβα (movieFullAuto). Καθαρές συναρτήσεις.
// Επιστρέφει βήμα { key, wait, label, run } · null = περίμενε · undefined = τίποτα του Bachelorette τώρα.
import * as B from './bacheloretteEngine.js';
import { BRIDE_CARDS, DILEMMAS, NIGHT_SCENES, TRIAL_GROUPS, KARAOKE, PARTY_VOTES, HUNT, COPS, BACH_DECK, INTERROGATION_GROUPS } from '../data/bachelorette.js';
import * as V from './v21Cards.js'; // 26.0.0 · Τράπουλα Bachelorette στην πρόβα
import * as G from './bachGlam.js'; // 29.0.0 · Glam Party 18+ στην πρόβα
import * as R4 from './release4.js'; // 4.0.0 · 👰 Η νύφη κάνει κουμάντο στην πρόβα
import { PANTIES_COLORS, PANTIES_STYLES } from '../data/bachGlam.js';

const SECRETS = ['Έχασε το διαβατήριο στο αεροδρόμιο.', 'Τραγουδά πάντα στο ντους.', 'Έστειλε λάθος μήνυμα στον γαμπρό.', 'Κοιμήθηκε σε πάρτι πριν τα μεσάνυχτα.', 'Χόρεψε ξυπόλυτη σε γάμο.'];
export function rehearsalBachCfg(players = [], now = Date.now()) {
  const friends = players.slice(1);
  const d = new Date(now + 14 * 86400000);
  return {
    brideId: players[0]?.id, kumparaId: players[1]?.id || null, brideName: players[0]?.name, groomName: 'Ρομπο-Νίκος', color: 'blush',
    weddingDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    secrets: friends.length ? SECRETS.map((text, i) => ({ id: `r${i}`, text, by: friends[i % friends.length].id })) : [],
    limits: players[2] ? { [players[2].id]: { no: ['hogtie'], tickle: 1 } } : {}, // μία με όριο, ώστε να φαίνεται ότι δεν επιλέγεται
  };
}

// Όλο το πρόγραμμα του Bachelorette, μοιρασμένο στις πράξεις.
const AGENDA = [
  { id: 'who', label: '🗣️ Ποια το είπε;', run: (c, p, now) => B.startWhoSaid(c, null, now) },
  // 29.0.0 · 🥂 Glam Party 18+ (18.html): Ταμπλό, Drop Your Panties, Bra Pong
  { id: 'glam_board', label: '🎲 Bach-Ville · Ταμπλό', run: (c, p, now) => G.boardOpen(c, p.all, now) },
  { id: 'glam_panties', label: '👙 Drop Your Panties', run: (c, p, now) => G.pantiesOpen(c, now) },
  { id: 'glam_pong', label: '🎯 Bra Pong', run: (c, p, now) => G.pongOpen(c, now) },
  { id: 'cops', label: '🚓 Κλέφτες & Αστυνόμοι', run: (c, p, now, rnd) => B.copsOpen(c, p.all, { rng: rnd, now }) },
  { id: 'veil', bride: true, needs: ['blindfold'], label: '👰 Το Πέπλο', run: (c, p, now) => B.startVeil(c, 2, now) },
  { id: 'hunt', label: '🗝️ Κρυμμένος Θησαυρός', run: (c, p, now) => B.huntOpen(c, now) },
  { id: 'groom', bride: true, needs: ['ex'], label: '🤵 Ο Γαμπρός ή ο Πρώην;', run: (c, p, now, rnd) => B.startGroomEx(c, null, rnd, now) },
  { id: 'moment', bride: true, label: '👑 Στιγμή της Νύφης', run: (c, p, now, rnd) => B.startBrideMoment(c, { players: p.all, rng: rnd, now }) },
  { id: 'oath', label: '🤞 Ο Όρκος', run: (c, p, now, rnd) => B.startOath(c, p.id, null, rnd, now) },
  ...BRIDE_CARDS.map((x) => ({ id: `card_${x.id}`, bride: x.target === 'bride', other: x.target === 'other', needs: x.needs, label: `🃏 ${x.title}`, run: (c, p, now) => B.playBrideCard(c, x.id, { target: p.id, players: p.all, now }) })),
  ...KARAOKE.map((x) => ({ id: x.id, needs: x.needs, label: `🎤 ${x.title}`, run: (c, p, now) => B.startKaraoke(c, x.id, p.id, now) })),
  ...PARTY_VOTES.map((x) => ({ id: x.id, label: `🗳️ ${x.title}`, run: (c, p, now) => B.startPartyVote(c, x.id, now) })),
  ...DILEMMAS.slice(0, 4).map((x) => ({ id: x.id, needs: x.needs, label: `🔥 ${x.title}`, run: (c, p, now) => B.startDilemma(c, x.id, p.id, now) })),
  ...TRIAL_GROUPS.map((g) => ({ id: g.items[0].id, needs: g.items[0].needs, label: `${g.icon} ${g.items[0].title}`, run: (c, p, now) => B.startTrialB(c, g.items[0].id, p.id, { now }) })),
  ...NIGHT_SCENES.filter((x) => !x.queen).map((x) => ({ id: x.id, needs: x.needs, label: `${x.icon} ${x.title}`, run: (c, p, now) => B.startScene(c, x.id, p.id, now) })),
  // 26.0.0 · Πλήρης πρόβα: ΟΛΕΣ οι δοκιμασίες των Πράξεων του PDF (με αντίπαλη όπου χρειάζεται),
  // μία ανάκριση από κάθε είδος, μία κάρτα από κάθε είδος της Τράπουλας και δύο γυρίσματα του Τροχού Ποινών.
  ...TRIAL_GROUPS.filter((g) => /^act\d/.test(g.id)).flatMap((g) => g.items.slice(1)).map((t) => ({ id: t.id, needs: t.needs, label: `⛓️ ${t.title}`,
    run: (c, p, now) => B.startTrialB(c, t.id, p.id, { exec: (t.vs || t.pair) ? (p.all.find((x) => x.id !== p.id && B.allowedFor(c, x.id, t.needs || []))?.id || null) : null, now }) })),
  ...INTERROGATION_GROUPS.map((g) => DILEMMAS.find((d) => d.group === g.id)).filter(Boolean).map((d) => ({ id: d.id, needs: d.needs, label: `🎙️ Ανάκριση · ${d.title}`, run: (c, p, now) => B.startDilemma(c, d.id, p.id, now) })),
  ...[...new Set(BACH_DECK.map((c) => c.kind))].map((kind) => ({ id: `deck_${kind}`, label: `🎴 Τράπουλα · ${{ event: 'Κάρτα 18+', twist: 'Twist', defense: 'Defense', warrant: 'Warrant', heist: 'Heist' }[kind] || kind}`, run: (c, p, now, rnd) => {
    const r = B.drawBachCard(c, kind, rnd);
    const card = BACH_DECK.find((x) => x.id === r.id);
    if (!card) return c;
    const roles = V.autoRoles(card, r.cg, p.all);
    const pool = [p.id, ...p.all.map((x) => x.id).filter((id) => id !== p.id)].filter((id) => !Object.values(roles).includes(id));
    Object.entries(card.roles).filter(([k, rr]) => !rr.optional && !roles[k]).forEach(([k]) => { roles[k] = pool.shift() || ''; });
    return V.startCard(r.cg, card.id, roles, p.all, now, 0.25);
  } })),
  ...[1, 2].map((n) => ({ id: `wheel_${n}`, label: '🎡 Τροχός Ποινών', run: (c, p, now, rnd) => B.spinPenaltyWheel(c, p.id, { exec: p.all.find((x) => x.id !== p.id)?.id || null, players: p.all, rng: rnd, now }) })),
];

export function bachRunning({ cg, players, now, step, rnd, polls = {} }) {
  const b = cg.bach;
  const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
  const friends = players.filter((p) => p.id !== b.brideId);
  if (b.bouquet && !b.bouquet.applied) return { key: `b-bq:${b.bouquet.at}`, wait: 8000, label: '💐 Απονομή Ανθοδέσμης', run: (c) => B.applyBouquet(c, { players }) };
  if (b.bouquet && now - b.bouquet.at < 10000) return null;
  if (B.bouquetDue(cg)) return step(`b-spin:${cg.act}`, 3000, '💐 Η Ανθοδέσμη', (c) => (B.bouquetDue(c) ? B.spinBouquet(c, players, { rng: rnd, now }) : c));
  // 4.0.0 · 👰 Η νύφη κάνει κουμάντο: μία κάρτα ανά πράξη στην πρόβα, μετά «Εκτελέστηκε»
  if (b.cmd && !b.cmd.done) return step(`b-cmd-done:${b.cmd.at}`, 6000, '👑 Κουμάντο νύφης · εκτελέστηκε', (c) => R4.brideCmdDone(c, now));
  if (cg.status === 'active' && !((b.cmdUsed || {})[cg.act || 0]) && friends.length && !(b.live && !b.live.outcome)) {
    const def = R4.BRIDE_CMDS[(cg.act || 0) % R4.BRIDE_CMDS.length];
    return step(`b-cmd:${cg.act || 0}`, 4000, `👑 Κουμάντο νύφης · ${def.title}`, (c) => R4.brideCommand(c, b.brideId, def.id, def.target ? pick(friends).id : null, { now, players }));
  }
  const l = b.live;
  if (l && !l.outcome) {
    const same = (fn) => (c) => (c.bach.live?.at === l.at && !c.bach.live.outcome ? fn(c) : c);
    if (l.ref === 'veil') {
      const d = l.data;
      if (d.toucher && !d.guess) return step(`b-vg:${l.at}:${d.round}`, 12000, '🙈 Η νύφη μαντεύει', same((c) => B.veilGuess(c, pick(friends).id, { players })));
      if (d.round < d.rounds) return step(`b-vr:${l.at}:${d.round}`, 6000, '🙈 Γύρος Πέπλου', same((c) => B.veilRound(c, pick(friends).id, now)));
      return step(`b-ve:${l.at}`, 6000, '🏁 Τέλος Πέπλου', same((c) => B.veilEnd(c, { players, now })));
    }
    if (l.ref === 'who_said') return { key: `b-who:${l.at}`, wait: 9000, label: '🔓 Αποκάλυψη', run: same((c) => {
      const got = B.liveVotes(c, polls);
      const votes = Object.keys(got).length ? got : Object.fromEntries(players.filter((p) => p.id !== l.data?.by).map((p) => [p.id, pick(players.filter((x) => x.id !== p.id)).id]));
      return B.resolveWhoSaid(c, votes, { players, now });
    }) };
    if (l.ref === 'party_vote') return { key: `b-pv:${l.at}`, wait: 9000, label: '🗳️ Αποτέλεσμα', run: same((c) => {
      const got = B.liveVotes(c, polls);
      return B.resolvePartyVote(c, Object.keys(got).length ? got : Object.fromEntries(players.map((p) => [p.id, pick(players.filter((x) => x.id !== p.id)).id])), { players, now });
    }) };
    if (l.ref === 'glam_panties' && !l.data?.revealed) return { key: `b-pt:${l.at}`, wait: 9000, label: '👙 Αποκάλυψη', run: same((c) => {
      const got = B.liveVotes(c, polls);
      const votes = Object.keys(got).length ? got : Object.fromEntries(players.filter((p) => p.id !== l.data?.owner).map((p) => [p.id, pick(players.filter((x) => x.id !== p.id)).id]));
      return G.pantiesReveal(c, votes, players, { rng: rnd, now });
    }) };
    if (l.ref === 'groom_or_ex') return { key: `b-gx:${l.at}`, wait: 8000, label: '🤵 Κρίση της παρέας', run: same((c) => B.resolveGroomEx(c, rnd() < 0.6 ? 'ok' : 'wrong', { players, now })) };
    const r = rnd();
    return step(`b-live:${l.at}`, 15000, `✓ ${l.title}`, same((c) => B.resolveLive(c, l.ref === 'n8' || r < 0.65 ? 'ok' : r < 0.9 ? 'no' : 'pass', { players, now })));
  }
  if (l) return step(`b-clear:${l.at}`, 10000, '✓ Κλείσιμο σκηνής', (c) => (c.bach.live?.at === l.at ? B.clearLive(c) : c));

  const k = b.kick || {};
  if (k.stage !== 'done' && (cg.act || 0) === 0 && (cg.status || 'transition') === 'transition') {
    if (!k.stage) return { key: 'b-k1', wait: 6000, label: '👟 Στάδιο 1', run: (c) => B.kickStart(c, 1, now) };
    if (k.stage === 1 || k.stage === 2) {
      const used = (k.stage === 1 ? k.used1 : k.used2) || [];
      if (k.q && !k.q.done) return step(`b-ka:${k.q.at}`, 10000, '🚪 Απάντηση', (c) => B.kickAnswer(c, rnd() < 0.5, { players }));
      if (used.length >= (k.stage === 1 ? Math.max(3, friends.length) : 3)) return step(`b-kn:${k.stage}`, 8000, `🚪 Στάδιο ${k.stage + 1}`, (c) => B.kickStart(c, k.stage + 1, now));
      return step(`b-kq:${k.stage}:${used.length}`, 6000, '❓ Ερώτηση', (c) => B.kickAsk(c, { pid: friends[used.length % Math.max(1, friends.length)]?.id, rng: rnd, now }));
    }
    const d = k.duel;
    if (friends.length < 2) return step('b-kf', 3000, '⏭ Τέλος Ξεκινήματος', (c) => B.kickFinish(c, now));
    if (!d?.a) return step('b-kd', 8000, '⚔️ Μονομαχία 1v1', (c) => B.kickDuel(c, friends[0].id, friends[1].id, now));
    const n = (d.rounds || []).length;
    if (n < 3) return step(`b-kr:${n}`, 8000, '⚔️ Γύρος 1v1', (c) => B.kickDuelRound(c, ['quiz', 'tickle', 'balance'][n], rnd() < 0.5 ? d.a : d.b));
    const s = B.duelScore(d);
    return step('b-kc', 6000, '💐 Κουμπάρα της βραδιάς', (c) => B.kickCrownKumpara(c, s.a > s.b ? d.a : d.b, { players, now }));
  }
  if (k.doneAt && now - k.doneAt < 6000) return null;

  // 29.0.0 · Glam Party 18+: ζάρι μέχρι τον τερματισμό (ή 3 γύρους), 3 κομμάτια, 6 βολές
  if (b.glamBoard) {
    const gb = b.glamBoard;
    if (gb.winner || (gb.rolls || 0) >= Math.max(6, gb.order.length * 3)) return step(`b-gb:end:${gb.at}`, 4000, '✓ Τέλος Ταμπλό', (c) => G.boardClose(c));
    return step(`b-gb:${gb.at}:${gb.rolls || 0}`, 6000, `🎲 Ζάρι · ${players.find((p) => p.id === G.boardTurnPid(cg))?.name || ''}`, (c) => G.boardRoll(c, players, { rng: rnd, now }));
  }
  if (b.panties) {
    const pt = b.panties;
    const decl = G.pantiesDecl(cg, polls);
    const all = Object.keys(decl).length ? decl : Object.fromEntries(players.map((p, i) => [p.id, { c: PANTIES_COLORS[i % PANTIES_COLORS.length], s: PANTIES_STYLES[i % PANTIES_STYLES.length] }]));
    if ((pt.used || []).length >= Math.min(3, players.length)) return step(`b-pt:end:${pt.openAt}`, 4000, '✓ Τέλος Panties', (c) => G.pantiesClose(c));
    return step(`b-pt:${pt.openAt}:${(pt.used || []).length}`, 7000, '👙 Νέο κομμάτι', (c) => G.pantiesRound(c, all, players, { rng: rnd, now }));
  }
  if (b.pong) {
    const pg = b.pong;
    if (pg.shots >= 6) return step(`b-pg:end:${pg.at}`, 4000, '✓ Τέλος Bra Pong', (c) => G.pongClose(c));
    const shooter = players[pg.shots % players.length];
    return step(`b-pg:${pg.at}:${pg.shots}`, 6000, `🎯 Βολή · ${shooter?.name || ''}`, (c) => G.pongShot(c, shooter.id, rnd() < 0.7 ? 1 + Math.floor(rnd() * 6) : null, players, { rng: rnd, now }));
  }
  const h = b.hunt;
  if (h) {
    const tag = `${h.at}:${h.round}:${h.item}:${h.phase}`;
    if (h.phase === 'ready') return step(`b-h:${tag}`, 10000, '🗝️ Γύρος 1', (c) => B.huntStartRound(c, 0, now));
    if (h.phase === 'search') return step(`b-h:${tag}`, 12000, '🗝️ Βρέθηκε!', (c) => B.huntFound(c, pick(players).id, { players, now }));
    if (['trial', 'found'].includes(h.phase)) return step(`b-h:${tag}`, 8000, '▶ Επόμενο στοιχείο', (c) => B.huntNext(c, now));
    if (h.phase === 'roundEnd') return step(`b-h:${tag}`, 5000, '🏁 Τέλος γύρου', (c) => B.huntEndRound(c, players, now));
    if (h.phase === 'between') return step(`b-h:${tag}`, 6000, `🗝️ Γύρος ${h.round + 2}`, (c) => B.huntStartRound(c, h.round + 1, now));
    return step(`b-h:${tag}`, 3000, `✓ ${HUNT.title}`, (c) => B.huntClose(c));
  }
  const g = b.cops;
  if (g) {
    const a = B.copsCurrentArrest(g);
    const tag = `${g.at}:${g.round}:${g.phase}:${(g.arrests || []).length}`;
    const of = (role) => players.filter((p) => g.roles[p.id] === role);
    if (g.phase === 'ready' || g.phase === 'between') return step(`b-c:${tag}`, 8000, '🚓 Έναρξη γύρου', (c) => B.copsStartRound(c, g.phase === 'ready' ? 0 : g.round + 1, now));
    if (g.phase === 'prep') return step(`b-c:${tag}`, 8000, '🚨 Καταδίωξη', (c) => B.copsChase(c, now));
    if (g.phase === 'chase') {
      const thief = of('thief').filter((p) => p.id !== b.brideId)[0] || of('thief')[0];
      if (!(g.arrests || []).length && of('cop').length && thief) return step(`b-c:${tag}`, 10000, '🚔 Σύλληψη', (c) => B.copsArrest(c, of('cop')[0].id, thief.id, { withLoot: rnd() < 0.5, players, now }));
      return step(`b-c:${tag}:end`, 8000, '🏁 Λήξη γύρου', (c) => B.copsEndRound(c, of('thief').map((p) => p.id), { players, now }));
    }
    if (g.phase === 'interrogation') {
      if (B.copsNeedsCarry(cg)) return step(`b-c:${tag}:souvla`, 5000, '🍢 Σούβλα ως τη Ζώνη Ανάκρισης', (c) => B.copsCarry(c, now)); // 32.9.2
      const i = a ? COPS.rounds[g.round].trials.findIndex((t, n) => !(a.tried || []).includes(n) && B.allowedFor(cg, a.thief, t.needs)) : -1;
      if (i >= 0) return step(`b-c:${tag}:t${i}`, 6000, `🚔 ${COPS.rounds[g.round].trials[i].title}`, (c) => B.copsTrial(c, i, now));
      return step(`b-c:${tag}:go`, 4000, '▶ Συνέχεια καταδίωξης', (c) => B.copsResume(c, now));
    }
    return step(`b-c:${tag}`, 3000, `✓ ${COPS.title}`, (c) => B.copsClose(c));
  }
  return undefined;
}

// Επόμενη σκηνή του Bachelorette για αυτή την πράξη (όταν δεν τρέχει τίποτε άλλο).
export function bachNext({ cg, players, acts, now, step, rnd }) {
  const done = cg.bach.reh || [];
  const it = AGENDA.find((x, i) => i % acts === (cg.act || 0) && !done.includes(x.id));
  if (!it) return undefined;
  const pool = B.eligible(cg, it.bride ? players.filter((p) => p.id === cg.bach.brideId) : it.other ? players.filter((p) => p.id !== cg.bach.brideId) : players, it.needs || []);
  const target = pool[Math.floor(rnd() * pool.length)];
  return step(`b-go:${it.id}`, target ? 5000 : 500, target ? it.label : `⛔ ${it.label} (όρια)`, (c) => {
    const out = target ? it.run(c, { id: target.id, all: players }, now, rnd) : c;
    return { ...out, bach: { ...out.bach, reh: [...(c.bach.reh || []), it.id] } };
  });
}

// Μετά τα 4 κουτιά: ψηφοφορία → Βασίλισσα → βεγγαλικά → στέψη → Βιβλίο.
export function bachFinale({ cg, players, now }) {
  const f = cg.bach.finale || {};
  const go = (key, label, run) => ({ key, wait: 7000, label, run });
  if (!f.queenAt) return go('b-f1', '👑 Ψηφοφορία Βασίλισσας', (c) => B.startScene(c, 'n8', null, now));
  if (!f.sparklersAt) return go('b-f2', '🎇 Βεγγαλικά', (c) => B.sparklers(c, now));
  if (!f.crownAt) return go('b-f3', '🏆 Στέψη Νικήτριας', (c) => B.crownWinner(c, players, now));
  if (!f.savedAt) return go('b-f4', '📖 Το Βιβλίο της Νύφης', (c) => ({ ...c, bach: { ...c.bach, finale: { ...c.bach.finale, savedAt: now } } }));
  return null;
}
