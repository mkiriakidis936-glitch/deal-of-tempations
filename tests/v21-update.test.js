import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import * as E from '../src/lib/campaignEngine.js';
import * as K from '../src/lib/kickoff.js';
import * as DG from '../src/lib/digitalGames.js';
import { ALL_GAMES, contGameOf, TEN_BY_ACT } from '../src/data/modes/continentGames.js';
import { V21_CARDS } from '../src/data/modes/v21Cards.js';
import { V21_PHOTOS } from '../src/data/modes/v21Media.js';
import { movieGuideStep } from '../src/lib/movieGuide.js';
import { presenterScript } from '../src/lib/showExtras.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
function seeded(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

test('21.3.0 · χωρίς όρια φόρμας στα v21: όλες παίζουν σε όλα, χωρίς κουτί ασφαλείας', () => {
  const players = [{ id: 'a' }, { id: 'b', movieProfile: { shoesOffOk: false } }, { id: 'c' }];
  const cg = K.startKick(E.initCampaign(players, { format: 'quick', now: 1 }), players, { now: 1, rng: () => 0.3 });
  assert.ok(cg.kick.order.includes('b'), 'μπαίνουν όλες στα Στάδια 1–2');
  assert.ok(!fs.existsSync(new URL('../src/lib/v21Limits.js', import.meta.url)));
  for (const f of ['src/components/modes/ContGamesControl.jsx', 'src/components/modes/KickoffControl.jsx', 'src/components/modes/V21CardsControl.jsx', 'src/components/modes/DigitalControl.jsx', 'src/components/play/DigitalPhone.jsx', 'src/lib/digitalGames.js', 'src/components/site/SiteV2.jsx']) {
    assert.doesNotMatch(read(f), /v21Limits|SafetyBox|duelAllowed|V21_SAFETY/, f);
  }
  assert.doesNotMatch(read('src/pages/ModeForm.jsx'), /hogtieOk|toesOk/);
});

test('21.1.0 · οδηγός Tablet: πρώτα «Το Ξεκίνημα» (καρτέλα 9), μετά η πράξη', () => {
  const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Μαρία' }];
  const nameOf = (id) => players.find((p) => p.id === id)?.name;
  const cg = E.initCampaign(players, { format: 'quick', now: 1 });
  const s1 = movieGuideStep({ mg: { cg }, players, nameOf });
  assert.deepEqual([s1.id, s1.tab], ['kick-start', 9]);
  const s2 = movieGuideStep({ mg: { cg: { ...cg, kick: { stage: 'done', skipped: true } } }, players, nameOf });
  assert.equal(s2.id, 'act');
  const s3 = movieGuideStep({ mg: { cg: { ...cg, kick: { stage: 1, q: { pid: 'b' } } } }, players, nameOf });
  assert.equal(s3.tab, 9);
  assert.match(s3.title, /Μαρία/);
});

test('21.1.0 · Παρουσιάστρια: λόγια για Ρουλέτα, Πάνελ Ληστείας και Radar', () => {
  const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Μαρία' }];
  assert.match(presenterScript({ cg: { dgame: { kind: 'roulette', exec: 'a', target: 'b', done: false } }, players }).lines.join(' '), /Μαρία/);
  assert.match(presenterScript({ cg: { dgame: { kind: 'hpanel', att: 'a', def: 'b', done: false } }, players }).title, /Πάνελ Ληστείας/);
  assert.match(presenterScript({ cg: { dgame: { kind: 'radar', done: false } }, players }).title, /Radar/);
});

test('21.1.0 · κινητό: τα v21 μπαίνουν πρώτα και κρύβουν selfie/δώρα όσο τρέχουν', () => {
  const s = read('src/components/modes/ModeMobile.jsx');
  assert.ok(s.indexOf('<KickoffPhone') > 0 && s.indexOf('<KickoffPhone') < s.indexOf('<SelfieCard'));
  assert.match(s, /\{v21Live && \(/); // 29.4.0 · σκηνή χειριστηρίου· selfie/δώρα στο «☰ Εγώ»
  assert.ok(s.indexOf('className="pc-stage"') < s.indexOf('<SelfieCard') && s.indexOf('<SelfieCard') > s.indexOf('className="pc-sheet"'));
  assert.match(read('src/components/modes/CampaignMobile.jsx'), /!v21Top && !\(mg\.stop/);
});

test('21.1.0 · Admin: έλεγχος φωτογραφιών v21 και πρόβα με μετρητές v21 · Site: «Πώς παίζεται»', () => {
  // 28.0.0 · οι φωτογραφίες v21 ανεβαίνουν από το «Όλες οι θέσεις» (έλεγχος κάλυψης στο update-28-d)
  assert.ok(V21_PHOTOS.length >= 40);
  const r = read('src/components/admin/AdminRehearsal.jsx');
  assert.match(r, /v21 · τι έχει παιχτεί/);
  assert.match(r, /ALL_GAMES\.length/);
  assert.doesNotMatch(read('src/pages/Site.jsx'), /<HowToPlaySection \/>/); // premium Site: 6 ενότητες
  assert.doesNotMatch(read('src/components/site/SiteV2.jsx'), /id="play"|HowToPlaySection/); // 32.9.0 · βγήκε (προδίδει το παιχνίδι)
});

test('21.1.0 · ελληνικά: «1 ήπειρος», χωρίς «48/72» στον τίτλο ηπείρου, «Σειρά για ζαριά»', () => {
  assert.match(read('src/components/modes/FinalePoster.jsx'), /top\.conquests === 1 \? 'ήπειρος' : 'ήπειροι'/); // 34.0.0 · στην αφίσα του φινάλε
  assert.doesNotMatch(read('src/data/modes/campaignContent.js'), /name: 'ΚΑΤΑΛΗΨΗ ΤΗΣ ΒΙΛΑΣ 48\/72'/);
  assert.match(read('src/lib/movieGuide.js'), /Σειρά για ζαριά/);
});

for (const [format, n, seed] of [['h48', 4, 3], ['h72', 5, 11]]) {
  test(`21.1.0 · πρόβα ${format} με ${n}: Ξεκίνημα, όλα τα παιχνίδια, όλες οι κάρτες, τα 3 ψηφιακά, φινάλε`, () => {
    const rnd = seeded(seed);
    const players = makeBots([], n, 1);
    let now = 1_000_000;
    let cg = E.initCampaign(players, { format, now });
    let shown = { key: '', at: 0 };
    for (let tick = 0; tick < 400000 && cg.status !== 'finale'; tick += 1) {
      now += 500;
      cg.__now = now;
      const a = botAction({ cg, players, now, rnd });
      if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg;
      const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
      if (!s) continue;
      if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
      if (now - shown.at >= s.wait) { cg = s.run(cg); shown = { key: '', at: 0 }; }
    }
    delete cg.__now;
    assert.equal(cg.status, 'finale');
    assert.equal(cg.kick?.stage, 'done');
    assert.ok(cg.kick.s3?.freed, 'το Στάδιο 3 τελείωσε με λύσιμο');
    const games = new Set((cg.cgamesPlayed || []).map((g) => g.id));
    const cards = new Set((cg.vcardsPlayed || []).map((c) => c.id));
    const dig = new Set((cg.dgamesPlayed || []).map((d) => d.kind));
    const skipped = new Set(cg.rehearsalSkip || []);
    // 22.7.0 · σταθερή κατανομή: κάθε πράξη παίζει ακριβώς τα δικά της από τα 10 παιχνίδια
    TEN_BY_ACT[format].forEach((ids, act) => {
      const got = (cg.cgamesPlayed || []).filter((g) => g.act === act).map((g) => g.id);
      assert.deepEqual(ids.filter((id) => !got.includes(id) && !skipped.has(id)), [], `πράξη ${act + 1}`);
    });
    assert.ok(games.size > 0);
    assert.deepEqual(V21_CARDS.filter((c) => !c.conts && !cards.has(c.id) && !skipped.has(c.id)).map((c) => c.id), []);
    assert.deepEqual(['roulette', 'hpanel', 'radar'].filter((k) => !dig.has(k) && !skipped.has(k)), []);
  });
}

test('21.2.0 · φωτογραφίες 16:9 ολόκληρες στην TV · Site με αληθινά στιγμιότυπα του app', () => {
  assert.match(read('src/components/modes/ContGamesShows.jsx'), /width: 800, height: 450/);
  assert.match(read('src/components/modes/V21CardsShows.jsx'), /<GameCard variant="canvas"/); // 28.0.0 · ίδια κάρτα με το Admin
  assert.match(read('src/components/modes/KickoffShows.jsx'), /width: 900, height: 506/); // 8.0.0 · μεγαλύτερη, πάλι 16:9 ολόκληρη
  const site = read('src/components/site/SiteV2.jsx');
  for (const f of ['screen_tv.jpg', 'screen_tablet.jpg', 'screen_phone.jpg', 'howto_livingroom.jpg']) { // 32.9.0 · στιγμιότυπα του app βγήκαν από το Site
    assert.doesNotMatch(site, new RegExp(`/site/${f.replace('.', '\\.')}`));
    assert.ok(!fs.existsSync(new URL(`../public/site/${f}`, import.meta.url)), f);
  }
});
