import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
const { validatePlayerPatch } = await import('../server/entities.js');
const { applyMovieAction } = await import('../src/lib/movieActions.js');
const { fullAutoStep } = await import('../src/lib/movieFullAuto.js');
const { botAction, makeBots } = await import('../src/lib/rehearsalBots.js');
const E = await import('../src/lib/campaignEngine.js');
const GG = await import('../src/lib/girlsGamesEngine.js');

const state = { mode: 'deal_movie', players: [{ id: 'p1', name: 'Α' }, { id: 'p2', name: 'Β' }], mg: { cg: {} } };
const act = (playerId, extra) => ({ mg: { playerAction: { playerId, type: 'cg_gg', at: Date.now(), ...extra } } });

// 16.0.0 · ΣΦΑΛΜΑ: στα Girls' Games τα αληθινά κινητά έπαιρναν 403 και δεν μπορούσαν να ψηφίσουν.
test('16.0.0 · Girls\' Games: ο server δέχεται τις ψήφους των κινητών (και μόνο έγκυρες)', () => {
  assert.equal(validatePlayerPatch(state, act('p1', { value: { c: 5, s: 3, p: 0 } }), 'p1'), true, 'βαθμολογία');
  assert.equal(validatePlayerPatch(state, act('p1', { value: 'red' }), 'p1'), true, 'RED FLAG');
  assert.equal(validatePlayerPatch(state, act('p1', { value: 'green' }), 'p1'), true, 'GREEN FLAG');
  assert.equal(validatePlayerPatch(state, act('p1', { value: 'Η απάντησή μου' }), 'p1'), true, 'απάντηση');
  assert.equal(validatePlayerPatch(state, act('p1', { value: '' }), 'p1'), true, 'PASS');
  assert.equal(validatePlayerPatch(state, act('p1', { value: 'p2' }), 'p1'), true, 'ψήφος σε άλλη');
  assert.equal(validatePlayerPatch(state, act('p1', { value: 'p1' }), 'p1'), false, 'ψήφος στον εαυτό της');
  assert.equal(validatePlayerPatch(state, act('p1', { value: { c: 9, s: 3, p: 0 } }), 'p1'), false, 'βαθμός > 5');
  assert.equal(validatePlayerPatch(state, act('p1', { value: { c: 1, s: 1, p: 1, extra: 1 } }), 'p1'), false, 'έξτρα πεδίο');
  assert.equal(validatePlayerPatch(state, act('p1', { value: 'x'.repeat(201) }), 'p1'), false, 'πολύ μεγάλη απάντηση');
  assert.equal(validatePlayerPatch(state, act('p2', { value: 'red' }), 'p1'), false, 'για άλλη παίκτρια');
});

test('16.0.0 · κοινή συνάρτηση Tablet/τεστ: η ψήφος Girls\' Games καταγράφεται', () => {
  const players = [{ id: 'p1', name: 'Α' }, { id: 'p2', name: 'Β' }, { id: 'p3', name: 'Γ' }];
  let cg = E.initCampaign(players, { format: 'quick', now: 1 });
  cg = GG.ggStart(cg, 'redgreen', { players, mode: 'round', round: 0, now: 1 });
  if (cg.gg?.phase !== 'vote') cg = { ...cg, gg: { ...cg.gg, phase: 'vote' } };
  const out = applyMovieAction(cg, { playerId: 'p2', type: 'cg_gg', value: 'green', at: 2 }, { players }).cg;
  assert.equal(out.gg.ballots.p2, 'green');
});

// 16.0.0 · Η Πρόβα δεν έπαιζε ποτέ Deal or No Deal (ξεκινούσε μόνο με το χέρι) — τώρα πριν το φινάλε.
for (const [format, n] of [['quick', 2], ['h48', 6], ['h72', 10]]) {
  test(`16.0.0 · Πρόβα ${format} με ${n}: παίζει Deal or No Deal και φτάνει στο φινάλε`, () => {
    let s = 11 + n;
    const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    const players = makeBots([], n, 1);
    let now = 1_000_000; let cg = E.initCampaign(players, { format, now }); let shown = { key: '', at: 0 };
    for (let t = 0; t < 400_000 && cg.status !== 'finale'; t += 1) {
      now += 500;
      const a = botAction({ cg, players, now, rnd });
      if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg;
      const st = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
      if (!st) continue;
      if (st.key !== shown.key) { shown = { key: st.key, at: now }; continue; }
      if (now - shown.at >= st.wait) { cg = st.run(cg); shown = { key: '', at: 0 }; }
    }
    assert.equal(cg.status, 'finale');
    assert.ok(cg.dondPlayedAt, 'δεν παίχτηκε Deal or No Deal');
    assert.ok(['won', 'lost', 'revealed', 'deal'].includes(cg.dond?.status) || cg.dond === null || cg.game === null);
  });
}

// 16.1.0 · φωτογραφίες ποινών: TV παίρνει τη σωστή φωτογραφία του κινητού όταν η _16x9 είναι λάθος· ταμπλό ολόκληρο στην TV
test('16.1.0 · trialArt TV → φωτογραφία κινητού για τις λάθος _16x9 · ταμπλό TV ολόκληρο', async () => {
  const { TRIAL_TV_FROM_MOBILE } = await import('../src/data/modes/movieMedia.js');
  for (const t of ['feettie', 'tiptoe', 'toetie', 'mask', 'tickle', 'flipflops', 'onefoot', 'shoe', 'cuffs', 'bounddance', 'hogtie']) assert.ok(TRIAL_TV_FROM_MOBILE.has(t), t);
  const fs = await import('node:fs');
  const b = fs.readFileSync(new URL('../src/components/three/scenes/dungeonBoard.js', import.meta.url), 'utf8');
  assert.match(b, /camera\.aspect >= 1\.05/);
  assert.match(b, /Math\.max\(needW, needH\)/);
});

test('16.1.1 · καμία λάθος φωτογραφία: χωρίς φωτογραφία όπου δεν δείχνει ακριβώς την ποινή', async () => {
  const { TRIAL_PHOTO_WRONG } = await import('../src/data/modes/movieMedia.js');
  for (const t of ['cuffs', 'bounddance', 'hogtie', 'tiptoe']) assert.ok(TRIAL_PHOTO_WRONG.has(t), t);
  const fs = await import('node:fs');
  const s = fs.readFileSync(new URL('../src/lib/movieArt.js', import.meta.url), 'utf8');
  for (const w of ['w1_barefoot', 'w3_tickle_arms', 'w3_tickle_both']) assert.doesNotMatch(s.slice(s.indexOf('const WHEEL_TRIAL')), new RegExp(`${w}:`), w);
});

test('16.3.0 · ο Admin ενεργοποιεί μόνος του τις νέες σωστές φωτογραφίες ποινών', async () => {
  const fs = await import('node:fs');
  const ma = fs.readFileSync(new URL('../src/lib/movieArt.js', import.meta.url), 'utf8');
  assert.match(ma, /TRIAL_PHOTO_WRONG\.has\(trialId\) && !TRIAL_PHOTO_OK\.has\(trialId\)/);
  const ba = fs.readFileSync(new URL('../src/data/brandArt.js', import.meta.url), 'utf8');
  assert.match(ba, /o\.trialPhotoOk/);
  assert.match(fs.readFileSync(new URL('../src/components/admin/AdminMedia.jsx', import.meta.url), 'utf8'), /<PenaltyPhotoApproval /);
});
