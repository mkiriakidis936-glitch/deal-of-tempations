// 24.0.0 · Bachelorette Edition: η μηχανή δουλεύει πάνω στην Ταινία χωρίς να αλλάζει τίποτα όταν ΔΕΝ είναι ενεργή.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as B from '../src/lib/bacheloretteEngine.js';
import { HUNT, COPS, STAGE1, STAGE2 } from '../src/data/bachelorette.js';

const players = [{ id: 'b', name: 'Νύφη' }, { id: 'k', name: 'Κική' }, { id: 'm', name: 'Μαρία' }, { id: 'e', name: 'Έλενα' }];
const fresh = () => B.initBach(E.initCampaign(players, { format: 'quick' }), players, {
  brideId: 'b', groomName: 'Νίκος', weddingDate: '2030-06-01', color: 'blush',
  limits: { m: { no: ['hogtie'], tickle: 0 } },
  secrets: [{ id: 's1', text: 'Έχασε το διαβατήριο στο αεροδρόμιο', by: 'k' }, { id: 's2', text: 'Τραγουδά στο ντους', by: 'm' }],
});
const pts = (cg, id) => E.statsOf(cg, id).points;

test('η Ταινία χωρίς Bachelorette μένει ίδια', () => {
  const cg = E.initCampaign(players, { format: 'quick' });
  assert.equal(B.isBach(cg), false);
  assert.equal(cg.bach, undefined);
  assert.equal(B.applyPhoneEvents(cg, {}).cg, cg);
});

test('init, όρια και μετρητής αποστολών', () => {
  const cg = fresh();
  assert.equal(cg.bach.brideId, 'b');
  assert.equal(B.missionsText(cg), '0/10');
  // 29.3.0 · χωρίς όρια φόρμας: τίποτα δεν κλειδώνει
  assert.equal(B.allowedFor(cg, 'm', ['hogtie']), true);
  assert.equal(B.allowedFor(cg, 'm', ['tickle_feet']), true);
  assert.equal(B.allowedFor(cg, 'k', ['hogtie']), true);
  assert.equal(B.missionsText(B.addMission(cg, 1)), '1/10');
  assert.equal(B.daysToWedding(cg, new Date(2030, 4, 30).getTime()), 2);
});

test('Ξεκίνημα: Στάδιο 1 λάθος = παπούτσι, Στάδιο 2 σωστό = +2 & αποστολή, Στάδιο 3 = Κουμπάρα της βραδιάς', () => {
  let cg = B.kickStart(fresh(), 1);
  cg = B.kickAsk(cg, { pid: 'k', index: 3 });
  assert.equal(cg.bach.kick.q.ans, STAGE1.questions[3].ans);
  cg = B.kickAnswer(cg, false, { players });
  assert.equal(E.statsOf(cg, 'k').state.shoeL, 'off');
  cg = B.kickStart(cg, 2);
  cg = B.kickAsk(cg, { index: 0 });
  assert.equal(cg.bach.kick.q.pid, 'b');
  assert.equal(cg.bach.kick.q.text, STAGE2.questions[0]);
  cg = B.kickAnswer(cg, true, { players });
  assert.equal(pts(cg, 'b'), 2);
  assert.equal(cg.bach.missions.done, 1);
  cg = B.kickDuel(cg, 'k', 'm');
  cg = B.kickDuelRound(cg, 'quiz', 'm');
  cg = B.kickCrownKumpara(cg, 'm', { players });
  assert.equal(cg.bach.kumparaNight, 'm');
  assert.equal(cg.bach.kick.stage, 'done');
});

test('Ποια το είπε; σωστή +2, λάθος −1, μπόνους παραπλάνησης', () => {
  let cg = B.startWhoSaid(fresh(), 's1');
  assert.equal(cg.bach.live.data.by, 'k');
  cg = B.resolveWhoSaid(cg, { b: 'm', m: 'e', e: 'k' }, { players });
  assert.equal(pts(cg, 'e'), 2);
  assert.equal(pts(cg, 'b'), -1);
  assert.equal(pts(cg, 'k'), 1); // 2 λάθος > 1 σωστή
  assert.equal(cg.bach.live.data.revealed, true);
});

test('ΠΑΣΟ −2 και Βέτο μία φορά', () => {
  let cg = B.startDilemma(fresh(), 'd1', 'k');
  cg = B.passPlayer(cg, 'k', { players });
  assert.equal(pts(cg, 'k'), -2);
  assert.equal(cg.bach.live.outcome, 'pass');
  cg = B.startOath(cg, 'b', 'o1');
  const r = B.applyVeto(cg, { players });
  assert.equal(r.ok, true);
  assert.equal(r.cg.bach.live.outcome, 'veto');
  assert.equal(B.applyVeto(r.cg, { players }).ok, false);
});

test('Ενέργειες κινητού: εφαρμόζονται μία φορά', () => {
  let cg = B.startOath(fresh(), 'k', 'o1');
  // Λάθος σκηνή (παλιό at): δεν χρεώνεται ΠΑΣΟ.
  const stale = B.applyPhoneEvents(cg, { bachx: { at: 1, list: [{ pid: 'k', kind: 'pass', at: 1, t: Date.now() + 1 }] } }, { players });
  assert.equal(pts(stale.cg, 'k'), 0);
  const at = cg.bach.live.at;
  const polls = { bachx: { at: 1, list: [{ pid: 'k', kind: 'pass', at, t: Date.now() + 5 }, { pid: 'm', kind: 'veto', at, t: Date.now() + 6 }] } };
  const a = B.applyPhoneEvents(cg, polls, { players });
  assert.equal(pts(a.cg, 'k'), -2);
  assert.equal(a.cg.bach.vetoUsed, false); // μόνο η νύφη έχει Βέτο
  const b2 = B.applyPhoneEvents(a.cg, polls, { players });
  assert.equal(pts(b2.cg, 'k'), -2);
  assert.equal(b2.lines.length, 0);
});

test('Ο Γαμπρός ή ο Πρώην: λάθος δένει σταδιακά (29.3.0 · χωρίς όρια: κανένα επίπεδο δεν παρακάμπτεται)', () => {
  let cg = fresh();
  cg = { ...cg, bach: { ...cg.bach, limits: { ...cg.bach.limits, b: { no: ['cuffs'], tickle: 2 } } } };
  cg = B.startGroomEx(cg, 0);
  cg = B.resolveGroomEx(cg, 'wrong', { players });
  assert.equal(cg.bach.groomBind, 1); // 29.3.0 · χωρίς όρια: πρώτο επίπεδο κανονικά
  cg = B.startGroomEx(cg, 1);
  cg = B.resolveGroomEx(cg, 'ok', { players });
  assert.equal(pts(cg, 'b'), 3);
  assert.equal(cg.bach.missions.done, 1);
});

test('Το Πέπλο: σωστό +2 νύφη, λάθος −2 νύφη & +2 Λεία στη φίλη', () => {
  let cg = B.startVeil(fresh(), 2);
  cg = B.veilRound(cg, 'k');
  cg = B.veilGuess(cg, 'k', { players });
  assert.equal(pts(cg, 'b'), 2);
  cg = B.veilRound(cg, 'm');
  cg = B.veilGuess(cg, 'e', { players });
  assert.equal(pts(cg, 'b'), 0);
  assert.equal(E.statsOf(cg, 'm').loot, 2);
  cg = B.veilEnd(cg, { players });
  assert.equal(cg.bach.live.outcome, 'ok');
});

test('Κρυμμένος Θησαυρός: εύρεση +2, πάγωμα, −1 σε όσες δεν βρήκαν', () => {
  let cg = B.huntOpen(fresh());
  cg = B.huntStartRound(cg, 0, 1000);
  cg = B.huntFound(cg, 'k', { players, now: 31000 });
  assert.equal(pts(cg, 'k'), 2);
  assert.equal(cg.bach.hunt.frozenLeft, HUNT.rounds[0].secs - 30);
  assert.equal(cg.bach.live.ref, 'h_flip_dance');
  cg = B.resolveLive(cg, 'ok', { players });
  cg = B.huntNext(cg, 40000);
  assert.equal(cg.bach.hunt.item, 1);
  cg = B.huntFound(cg, 'm', { players });
  assert.equal(cg.bach.live.ref, 'who_said');
  cg = B.huntNext(cg);
  assert.equal(cg.bach.hunt.phase, 'roundEnd');
  cg = B.huntEndRound(cg, players);
  assert.equal(pts(cg, 'e'), -1);
  assert.equal(pts(cg, 'b'), -1);
});

test('Κλέφτες & Αστυνόμοι: σύλληψη, άλλοθι, διαφυγή', () => {
  let cg = B.copsOpen(fresh(), players, { rng: () => 0.1 });
  assert.equal(cg.bach.cops.roles.b, 'thief');
  const cop = Object.keys(cg.bach.cops.roles).find((k) => cg.bach.cops.roles[k] === 'cop');
  const thief = Object.keys(cg.bach.cops.roles).find((k) => cg.bach.cops.roles[k] === 'thief' && k !== 'b');
  cg = B.copsStartRound(cg, 0);
  cg = B.copsChase(cg);
  cg = B.copsArrest(cg, cop, thief, { withLoot: true, players });
  assert.equal(pts(cg, cop), COPS.arrestPoints + COPS.lootBonus);
  cg = { ...cg, bach: { ...cg.bach, kumparaNight: 'e' } };
  cg = B.copsAlibi(cg, { players });
  assert.equal(pts(cg, cop), 0);
  cg = B.copsEndRound(cg, ['b', thief], { players });
  assert.equal(pts(cg, 'b'), 3);
  assert.equal(E.statsOf(cg, 'b').loot, 1);
});

test('Ανθοδέσμη, φινάλε και Βιβλίο της Νύφης', () => {
  let cg = B.spinBouquet(fresh(), players, { rng: () => 0 });
  cg = B.applyBouquet(cg, { players });
  assert.equal(pts(cg, 'b'), 3);
  cg = B.startWhoSaid(cg, 's2');
  cg = B.crownQueen(cg);
  cg = B.sparklers(cg);
  cg = B.crownWinner(cg, players);
  const book = B.buildBook(cg, players, { sessionCode: 'ABC' });
  assert.equal(book.queen, 'Νύφη');
  assert.equal(book.secrets.length, 1);
  assert.ok(book.moments.length >= 4);
  assert.equal(book.winner.name, 'Νύφη');
});

test('Φόρμες → ομάδα βραδιάς → ρυθμίσεις Tablet (νύφη, όρια, μυστικά κρυφά)', async () => {
  const { groupIntakes, groupToConfig, validGroupCode, newGroupCode } = await import('../src/lib/bachIntake.js');
  assert.ok(validGroupCode(newGroupCode()));
  const recs = [
    { id: 'r1', formType: 'bachelorette', bachGroup: 'BCH-AAAAA', bachRole: 'bride', name: 'Νύφη', weddingDate: '2030-06-01', limitsNo: ['hogtie'], ticklish: 1 },
    { id: 'r2', formType: 'bachelorette', bachGroup: 'BCH-AAAAA', bachRole: 'kumpara', name: 'Κική Π.', bachColor: 'lilac', secrets: ['α', 'β', 'γ'], bachFormat: 'h48' },
    { id: 'r3', formType: 'bachelorette', bachGroup: 'BCH-AAAAA', bachRole: 'guest', name: 'Μαρία', relation: 'Ξαδέρφη', secrets: ['δ'] },
    { id: 'r4', formType: 'modes', name: 'Άλλη' },
  ];
  const groups = groupIntakes(recs);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].brideName, 'Νύφη');
  assert.equal(groups[0].format, 'h48');
  const cfg = groupToConfig(groups[0], players);
  assert.equal(cfg.brideId, 'b');
  assert.equal(cfg.kumparaId, 'k'); // «Κική Π.» ↔ «Κική» (μικρό όνομα)
  assert.deepEqual(cfg.limits.b.no, ['hogtie']);
  assert.equal(cfg.limits.b.tickle, 0);
  assert.equal(cfg.secrets.length, 4);
  assert.ok(cfg.secrets.every((s) => s.by !== 'b'));
  const cg = B.initBach(E.initCampaign(players, { format: 'h48' }), players, cfg);
  assert.equal(B.allowedFor(cg, 'b', ['tickle_feet']), true); // 29.3.0 · χωρίς όρια φόρμας
  assert.equal(cg.bach.secrets.find((s) => s.text === 'δ').by, 'm');
});
