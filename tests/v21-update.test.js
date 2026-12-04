import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import * as E from '../src/lib/campaignEngine.js';
import * as K from '../src/lib/kickoff.js';
import * as DG from '../src/lib/digitalGames.js';
import { roleIssues, gameIssues, stage3Issues, SAFETY_RULES } from '../src/lib/v21Limits.js';
import { ALL_GAMES, contGameOf } from '../src/data/modes/continentGames.js';
import { V21_CARDS } from '../src/data/modes/v21Cards.js';
import { V21_PHOTOS } from '../src/data/modes/v21Media.js';
import { movieGuideStep } from '../src/lib/movieGuide.js';
import { presenterScript } from '../src/lib/showExtras.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
function seeded(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

test('21.1.0 · Ξεκίνημα: όποια δεν βγάζει παπούτσια (φόρμα) δεν μπαίνει στη σειρά', () => {
  const players = [{ id: 'a' }, { id: 'b', movieProfile: { shoesOffOk: false } }, { id: 'c' }];
  const cg = K.startKick(E.initCampaign(players, { format: 'quick', now: 1 }), players, { now: 1, rng: () => 0.3 });
  assert.ok(cg.kick && !cg.kick.order.includes('b'));
  assert.ok(cg.kick.order.includes('a') && cg.kick.order.includes('c'));
});

test('21.1.0 · όρια φόρμας: hogtie/δάχτυλα/μάσκα μπλοκάρουν τον ρόλο', () => {
  const g22 = contGameOf('g22'); // Ένταλμα σε πλήρες hogtie με μάσκα
  const players = [{ id: 'a', movieProfile: { hogtieOk: false, toesOk: true, blindfoldOk: false } }, { id: 'b' }];
  const issues = roleIssues(g22, 't', players, 'a');
  assert.ok(issues.includes('πλήρες hogtie') && issues.includes('μάσκα ύπνου'), JSON.stringify(issues));
  assert.equal(roleIssues(g22, 't', players, 'b').length, 0, 'χωρίς φόρμα = χωρίς περιορισμό');
  assert.equal(roleIssues(g22, 'e', players, 'a').length, 0, 'η εκτελέστρια δεν δένεται');
  assert.ok(stage3Issues(players, { chair: 'b', hog: 'a' }).length > 0);
  assert.equal(SAFETY_RULES.length, 3);
});

test('21.1.0 · Ρουλέτα: ποτέ στόχος που το όριό της απαγορεύει τη δοκιμασία', () => {
  const players = [{ id: 'a' }, { id: 'b', movieProfile: { hogtieOk: false, toesOk: false, blindfoldOk: false, shoesOffOk: false } }, { id: 'c' }];
  for (let i = 0; i < 40; i += 1) {
    const rnd = seeded(i + 1);
    const cg = DG.startRoulette(E.initCampaign(players, { format: 'quick', now: 1 }), players, { now: 1, rng: rnd });
    if (!cg.dgame) continue;
    const def = contGameOf(cg.dgame.test);
    assert.equal(gameIssues(def, { b: cg.dgame.target }, players).filter((x) => x.pid === cg.dgame.target && x.pid === 'b').length, 0);
  }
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
  assert.match(s, /v21Live \?/);
  assert.match(read('src/components/modes/CampaignMobile.jsx'), /!v21Top && !\(mg\.stop/);
});

test('21.1.0 · Admin: έλεγχος φωτογραφιών v21 και πρόβα με μετρητές v21 · Site: «Πώς παίζεται»', () => {
  assert.match(read('src/components/admin/AdminMedia.jsx'), /<AdminV21PhotoCheck ov=\{ov\} \/>/);
  assert.match(read('src/components/admin/AdminV21PhotoCheck.jsx'), /V21_PHOTOS/);
  assert.ok(V21_PHOTOS.length >= 40);
  const r = read('src/components/admin/AdminRehearsal.jsx');
  assert.match(r, /v21 · τι έχει παιχτεί/);
  assert.match(r, /ALL_GAMES\.length/);
  assert.match(read('src/pages/Site.jsx'), /<HowToPlaySection \/>/);
  assert.match(read('src/components/site/SiteV2.jsx'), /id="play"/);
});

test('21.1.0 · ελληνικά: «1 ήπειρος», χωρίς «48/72» στον τίτλο ηπείρου, «Σειρά για ζαριά»', () => {
  assert.match(read('src/components/modes/CampaignTV.jsx'), /top\.conquests === 1 \? 'ήπειρος' : 'ήπειροι'/);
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
    assert.deepEqual(ALL_GAMES.filter((g) => !games.has(g.id) && !skipped.has(g.id)).map((g) => g.id), []);
    assert.deepEqual(V21_CARDS.filter((c) => !cards.has(c.id) && !skipped.has(c.id)).map((c) => c.id), []);
    assert.deepEqual(['roulette', 'hpanel', 'radar'].filter((k) => !dig.has(k) && !skipped.has(k)), []);
  });
}

test('21.2.0 · φωτογραφίες 16:9 ολόκληρες στην TV · Site με αληθινά στιγμιότυπα του app', () => {
  assert.match(read('src/components/modes/ContGamesShows.jsx'), /width: 800, height: 450/);
  assert.match(read('src/components/modes/V21CardsShows.jsx'), /width: 760, height: 428/);
  assert.match(read('src/components/modes/KickoffShows.jsx'), /width: 760, height: 428/);
  const site = read('src/components/site/SiteV2.jsx');
  for (const f of ['screen_tv.jpg', 'screen_tablet.jpg', 'screen_phone.jpg', 'howto_livingroom.jpg']) {
    assert.match(site, new RegExp(`/site/${f.replace('.', '\\.')}`));
    assert.ok(fs.statSync(new URL(`../public/site/${f}`, import.meta.url)).size > 20_000, f);
  }
});
