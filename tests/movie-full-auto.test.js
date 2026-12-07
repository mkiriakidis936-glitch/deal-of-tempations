import * as C from '../src/data/modes/campaignContent.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fullAutoStep, isFullAutoAllowed } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import * as E from '../src/lib/campaignEngine.js';
import * as BD from '../src/lib/movieBoardEngine.js';
import * as G from '../src/lib/movieGamesEngine.js';


function seeded(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

test('πλήρης αυτόματη: μόνο με εικονικές παίκτριες', () => {
  assert.equal(isFullAutoAllowed([{ id: 'a', bot: true }, { id: 'b', bot: true }]), true);
  assert.equal(isFullAutoAllowed([{ id: 'a', bot: true }, { id: 'r' }]), false);
  assert.equal(isFullAutoAllowed([{ id: 'a', bot: true }]), false);
  const cg = E.initCampaign([{ id: 'r' }, { id: 'a', bot: true }], { format: 'quick' });
  assert.equal(fullAutoStep({ cg, players: [{ id: 'r' }, { id: 'a', bot: true }] }), null);
  assert.equal(fullAutoStep({ cg, players: makeBots([], 3), stopped: true }), null);
});

for (const seed of [1, 7, 42]) {
  test(`πλήρης αυτόματη: η ταινία φτάνει μόνη της στο φινάλε (σενάριο ${seed})`, () => {
    const rnd = seeded(seed);
    const players = makeBots([], 4, 1);
    let now = 1_000_000;
    let cg = E.initCampaign(players, { format: 'quick', now });
    let shown = { key: '', at: 0 };
    let steps = 0;
    for (let tick = 0; tick < 20000 && cg.status !== 'finale'; tick += 1) {
      now += 500;
      cg.__now = now;
      const a = botAction({ cg, players, now, rnd });
      if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg; // 16.0.0 · ο ΙΔΙΟΣ κώδικας με το Tablet
      const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
      if (!s) continue;
      if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
      if (now - shown.at >= s.wait) { cg = s.run(cg); steps += 1; shown = { key: '', at: 0 }; }
    }
    delete cg.__now;
    assert.equal(cg.status, 'finale', `κόλλησε στο: ${JSON.stringify({ status: cg.status, act: cg.act, board: cg.board && { pending: cg.board.pending, allDone: cg.board.allDone }, trial: cg.trial, wheel: cg.wheel, game: cg.game, votes: cg.votes?.open, mandatory: cg.mandatory })}`);
    assert.ok(Object.keys(cg.conquered || {}).length >= 3);
    assert.ok(steps > 10);
  });
}

test('23.0.0 · πρόβα: Token, αποστολές, Question Bank και πλήρες φινάλε (ψήφος, ρίσκο, 4 κουτιά)', () => {
  const rnd = seeded(7);
  const players = makeBots([], 4, 1);
  let now = 1_000_000;
  let cg = E.initCampaign(players, { format: 'quick', now });
  let shown = { key: '', at: 0 };
  let tokens = 0; let ended = false; const seen = [];
  for (let tick = 0; tick < 40000; tick += 1) {
    now += 500;
    const a = botAction({ cg, players, now, rnd });
    if (a) { const r = applyMovieAction(cg, a, { players, rnd, now }); if (a.type === 'cg_token' && r.cg !== cg) tokens += 1; cg = r.cg; }
    const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
    if (!s) { if (cg.status === 'finale' && players.every((p) => cg.boxDone?.[p.id])) { ended = true; break; } continue; }
    if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
    if (now - shown.at >= s.wait) { cg = s.run(cg); shown = { key: '', at: 0 }; seen.push(...(cg.log || []).slice(0, 6).map((l) => l.text)); }
  }
  const log = seen.join('|');
  assert.ok(ended, 'το φινάλε ολοκληρώθηκε');
  assert.equal(cg.finalApplied, true, 'Ψήφος Παρέας εφαρμόστηκε');
  assert.equal(cg.riskAsked, true, 'Τελευταίο Ρίσκο ρωτήθηκε');
  assert.ok(Object.entries(cg.risk || {}).filter(([, v]) => v === 'risk').every(([pid]) => cg.riskDone?.[pid]), 'όποια ρίσκαρε πήρε αποτέλεσμα');
  assert.ok(tokens >= 1, 'χρησιμοποιήθηκε Token από κινητό');
  assert.ok(log.includes('📲'), 'Μυστική Αποστολή');
  assert.ok(log.includes('❓'), 'ερώτηση Question Bank');
  assert.ok(log.includes('📦'), 'κουτιά φινάλε');
  // 23.1.0 · Updates μέσα στην πρόβα
  assert.ok(log.includes('🏅 MVP Πράξης'), 'MVP Πράξης');
  assert.ok(log.includes('⏸️ Παύση ασφαλείας') && log.includes('▶ Συνέχεια σκηνής'), 'Παύση Ασφαλείας & Συνέχεια');
  assert.ok(C.MOVIE_MISSIONS.every((m) => log.includes(`«${m.title}»`)), 'όλες οι αποστολές');
});

test('23.3.0 · Upgrade 2.0 / 3: λίστα πράξης και υπενθυμίσεις (μόνο ανάγνωση)', async () => {
  const { actChecklist, pendingAlerts } = await import('../src/lib/movieGuide.js');
  const players = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }];
  const cg = { ...E.startAct(E.initCampaign(players, { format: 'quick', now: 1 }), players, 10) };
  const mg = { cg, missions: { a: { playerId: 'a', sentAt: 20, expiresAt: 100, status: 'active' } } };
  const before = JSON.stringify(mg);
  const list = actChecklist(mg, 50);
  assert.ok(list.find((x) => x.id === 'missions')?.done, 'η αποστολή μετρά στην πράξη');
  assert.equal(pendingAlerts(mg, 50).length, 0);
  assert.ok(pendingAlerts(mg, 200, (id) => id.toUpperCase())[0].text.includes('A'), 'η αποστολή έληξε');
  const tr = { ...mg, cg: { ...cg, trial: { pid: 'b', at: 10, until: 1000, done: false } } };
  assert.ok(pendingAlerts(tr, 20000).some((x) => x.id === 'trial'));
  assert.equal(JSON.stringify(mg), before, 'δεν αλλάζει τίποτα');
});
