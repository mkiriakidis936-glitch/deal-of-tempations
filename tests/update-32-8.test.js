// 32.8.0 · Release 3.0 Beta 8 · 🎰 Η ΤΕΛΙΚΗ ΜΟΝΟΜΑΧΙΑ — SLOT ARENA.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as A from '../src/lib/slotArena.js';
import { ARENA_CARDS, ARENA_QUESTIONS, ARENA_ORDERS, SA_PHOTOS, ROUND_MINS, P } from '../src/data/modes/slotArena.js';
import { MOVIE_MEGA_SECTIONS } from '../src/data/modes/movieMedia.js';
import { r5Finale } from '../src/lib/rehearsalR2.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const six = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
const pts = (cg, pid) => cg.players?.[pid]?.points || 0;

function toP2(players = six, rnd = seq([0])) {
  let cg = A.arenaStart({ act: 0 }, players, 0);
  cg = A.lockTeams(cg, 1);
  cg = A.drawLeader(cg, 2, rnd);
  cg = A.confirmLeader(cg, 2 + A.SPIN_MS);
  let t = 10000;
  while (!A.p1Done(cg)) {
    cg = A.spinSlot(cg, t, rnd); t += A.SPIN_MS;
    cg = A.startRound(cg, t); t += 1000;
    cg = A.recordRound(cg, 'done', t); t += 1000;
  }
  return A.startP2(cg, t);
}

test('32.8 · περιεχόμενο αυτούσιο από το PDF: 8 κάρτες, 15 ερωτήσεις, 6 εντολές, 5 γύροι 4/5/5/5/5', () => {
  assert.equal(ARENA_CARDS.length, 8); assert.equal(ARENA_QUESTIONS.length, 15); assert.equal(ARENA_ORDERS.length, 6);
  assert.deepEqual(ROUND_MINS, [4, 5, 5, 5, 5]);
  assert.deepEqual([P.clean, P.viol, P.correct, P.zeroCoins, P.win, P.lose], [3, -2, 5, 5, 15, -8]);
  assert.match(ARENA_CARDS[5].tv, /Πλήρες, κανονικό hogtie \(αστράγαλοι και καρποί δεμένοι πίσω/);
  assert.ok(!JSON.stringify([ARENA_CARDS, ARENA_ORDERS]).match(/κορδέλ|χαλαρ[όο] δέσιμο|μαντήλι/i));
});

test('32.8 · ροή: ομάδες → Αρχηγός → 5 γύροι (καμία δεν λύνεται) → +3 στην ομάδα της', () => {
  const cg = toP2();
  const a = cg.arena;
  assert.equal(a.stage, 'p2');
  assert.equal(a.rounds.length, 5);
  assert.equal(a.tied.length, 5, 'όλες οι δεμένες μένουν δεμένες');
  assert.ok(!a.tied.includes(a.leader), 'η Αρχηγός δεν δένεται στη Φάση 1');
  assert.equal(new Set(a.rounds.map((r) => r.pid)).size, 5);
  assert.deepEqual(a.rounds.map((r) => r.mins), [4, 5, 5, 5, 5]);
  assert.equal(a.score.A + a.score.B, 15);
});

test('32.8 · λιγότερες από 6 παίκτριες → λιγότεροι γύροι', () => {
  const cg = toP2(['p1', 'p2', 'p3', 'p4']);
  assert.equal(cg.arena.rounds.length, 3);
  assert.equal(A.roundsTotal(A.arenaStart({}, ['a', 'b'], 0)), 1);
});

test('32.8 · παραβίαση: −2 στην ομάδα της & +1′', () => {
  let cg = A.arenaStart({}, six, 0); cg = A.lockTeams(cg, 1); cg = A.drawLeader(cg, 2, seq([0])); cg = A.confirmLeader(cg, 9000);
  cg = A.spinSlot(cg, 10000, seq([0])); cg = A.startRound(cg, 20000); cg = A.recordRound(cg, 'viol', 21000);
  const r = A.curRound(cg);
  assert.equal(r.res, 'viol'); assert.equal(r.extra, 1);
  assert.equal(cg.arena.score[A.teamOf(cg, r.pid)], -2);
  assert.equal(A.tiedMinutes(cg, r.pid), r.mins + 1);
});

test('32.8 · Φάση 2: σωστό λύνει 1 (+5 ομάδα Αρχηγού) · λάθος +1′ & +1 DEAD-COIN · κρίση DEAD-COINS > σωστές', () => {
  let cg = toP2();
  const lt = A.teamOf(cg, cg.arena.leader);
  const before = cg.arena.score[lt];
  cg = A.nextQuestion(cg, 100000, seq([0]));
  const free = cg.arena.tied[2];
  cg = A.answer(cg, true, free, 100500);
  assert.ok(!cg.arena.tied.includes(free)); assert.equal(cg.arena.score[lt], before + 5); assert.equal(cg.arena.correct, 1);
  for (let i = 0; i < 2; i += 1) { cg = A.nextQuestion(cg, 101000 + i, seq([0])); cg = A.answer(cg, false, null, 101500 + i); }
  assert.equal(cg.arena.coins, 2); assert.equal(cg.arena.extraMin, 2);
  assert.equal(new Set(cg.arena.asked).size, 3, 'καμία ερώτηση δεν επαναλαμβάνεται');
  assert.equal(A.verdictOf(cg), 'penalty');
  cg = A.endQuestions(cg, 102000);
  cg = A.startPenalty(cg, null, undefined, 102100);
  assert.equal(cg.arena.pen.pid, cg.arena.leader); assert.equal(cg.arena.pen.secs, 120); assert.equal(cg.arena.tied.length, 0, 'λύνονται για να τη συλλάβουν');
});

test('32.8 · ισοβαθμία → 1′ μονομαχία με παίκτρια της αντίπαλης ομάδας · χωρίς νικήτρια → Αρχηγός 1′', () => {
  let cg = toP2();
  cg = A.nextQuestion(cg, 1e5, seq([0])); cg = A.answer(cg, true, null, 1e5 + 1);
  cg = A.nextQuestion(cg, 1e5 + 2, seq([0])); cg = A.answer(cg, false, null, 1e5 + 3);
  cg = A.endQuestions(cg, 1e5 + 4);
  assert.equal(cg.arena.verdict, 'tie');
  cg = A.startTie(cg, 1e5 + 5, seq([0]));
  assert.notEqual(A.teamOf(cg, cg.arena.tie.rival), A.teamOf(cg, cg.arena.leader));
  const none = A.resolveTie(cg, 'none', 1e5 + 6);
  assert.equal(none.arena.pen.pid, cg.arena.leader); assert.equal(none.arena.pen.secs, 60);
  const riv = A.resolveTie(cg, 'rival', 1e5 + 6);
  assert.equal(riv.arena.pen.pid, cg.arena.tie.rival); assert.equal(riv.arena.pen.secs, 120);
  const ld = A.resolveTie(cg, 'leader', 1e5 + 6);
  assert.equal(ld.arena.coins, cg.arena.coins + 1);
});

test('32.8 · 0 DEAD-COINS → πέρασμα +5 · Φάση 3: επιτυχία +15 · αποτυχία −8 & τελική ποινή 03:00 («Τ» ή hogtie)', () => {
  let cg = toP2();
  const lt = A.teamOf(cg, cg.arena.leader);
  const s0 = cg.arena.score[lt];
  cg = A.endQuestions(cg, 2e5);
  assert.equal(cg.arena.verdict, 'safe'); assert.equal(cg.arena.score[lt], s0 + 5);
  cg = A.startP3(cg, 2e5 + 1);
  cg = A.setOrder(cg, 'o3', 2e5 + 2); cg = A.startOrder(cg, 2e5 + 3);
  const win = A.judge(cg, true, 2e5 + 4);
  assert.equal(win.arena.result, 'win'); assert.equal(win.arena.score[lt], s0 + 5 + 15); assert.equal(win.arena.final, null);
  const lose = A.judge(cg, false, 2e5 + 4, seq([0.9]));
  assert.equal(lose.arena.score[lt], s0 + 5 - 8); assert.equal(lose.arena.final.secs, 180); assert.ok(['T', 'hogtie'].includes(lose.arena.final.kind));
  const end = A.finishArena(A.startFinal(lose, 2e5 + 5), 2e5 + 6);
  assert.equal(end.arena.stage, 'end');
});

test('32.8 · 🖼️ 20 θέματα × 2 = 40 θέσεις στο Admin («🎰 Slot Arena») · prompts .txt με τα ίδια αρχεία', () => {
  assert.equal(SA_PHOTOS.length, 20);
  const txt = read('../docs/32.8.0_PROMPTS_ΦΩΤΟΓΡΑΦΙΕΣ_SLOT_ARENA.txt');
  const media = read('../src/data/modes/movieMedia.js');
  assert.match(media, /\.\.\.SA_PHOTOS\.flatMap/);
  for (const [, f] of SA_PHOTOS) { assert.ok(txt.includes(`Αρχείο: ${f}.jpg`), f); assert.ok(txt.includes(`Αρχείο: ${f}_16x9.jpg`), f); }
  assert.equal((txt.match(/^PROMPT:$/gm) || []).length, 40);
  assert.ok(!/loose|gentle|ribbon|soft rope|playful/i.test(txt));
  assert.match(txt, /wrists tied tightly together behind her back and ankles tied tightly together/);
  assert.match(read('../src/lib/mediaManifest.js'), /\|gx\|sa\)_/);
  const sa = MOVIE_MEGA_SECTIONS.filter((s) => s.group === '🎰 Slot Arena');
  assert.equal(sa.length, 40); assert.ok(sa.every((s) => s.need === 'recommended'));
  assert.ok(sa.some((s) => s.id === 'sa_c6_tv' && s.filename === 'sa_card06_16x9.jpg'));
});

test('32.8 · Πρόβα: η Slot Arena παίζεται ολόκληρη στο φινάλε', () => {
  const players = six.map((id) => ({ id, name: id }));
  let cg = { status: 'finale', act: 0 };
  let now = 0;
  const step = (_id, ms, _label, fn) => ({ fn, ms });
  const seen = new Set();
  for (let i = 0; i < 300 && !cg.r5?.done; i += 1) {
    const s = r5Finale({ cg, players, now, step, rnd: Math.random });
    if (s === undefined) break;
    now += 4000;
    if (s) { cg = s.fn(cg); if (cg.arena) seen.add(cg.arena.stage); }
  }
  assert.ok(cg.r5?.done, 'έκλεισε');
  for (const st of ['teams', 'leader', 'p1', 'p2', 'verdict', 'p3', 'result', 'end']) assert.ok(seen.has(st), st);
  assert.equal(r5Finale({ cg, players, now, step, rnd: Math.random }), undefined);
  assert.match(read('../src/lib/movieFullAuto.js'), /r5Finale\(\{ cg, players, now, step, rnd \}\)/);
});

test('32.8 · συνδεδεμένο σε Tablet (Παιχνίδια), TV και κινητά', () => {
  assert.match(read('../src/components/modes/ActCampaign.jsx'), /screen === 7 && !mirror && <React.Suspense fallback={null}><ArenaTablet/ /* 26.1.0 · lazy */);
  assert.match(read('../src/components/modes/CampaignTV.jsx'), /cg\?\.arena && <ArenaTV/);
  assert.match(read('../src/components/modes/CampaignMobile.jsx'), /cg\.arena && <ArenaPhone/);
});
