// 31.6.0 · Release 2.0 Beta 6: η Πρόβα παίζει ΟΛΑ τα καινούργια του Release 2.0, ως το φινάλε.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as BE from '../src/lib/bacheloretteEngine.js';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { rehearsalBachCfg } from '../src/lib/bachAuto.js';
import { R2_FEATURES } from '../src/lib/rehearsalR2.js';

function seeded(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
function runNight({ bach = false, seed = 7, n = 5, format = 'quick' } = {}) {
  const rnd = seeded(seed);
  const players = makeBots([], n, 1);
  let now = 1_000_000;
  {
    let cg = E.initCampaign(players, { format, now });
    if (bach) cg = BE.initBach(cg, players, rehearsalBachCfg(players, now));
    let shown = { key: '', at: 0 };
    const seen = { replay: false, levelUp: false, double: false, split: false, sdWinner: false, sdOut: false, deal: false, nodeal: false, prize: false, shielded: false, two: false, wheelTeam: false };
    for (let tick = 0; tick < 120000; tick += 1) {
      now += 500;
      const a = botAction({ cg, players, now, rnd });
      if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg;
      const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
      if (cg.mini?.pid2) seen.split = true;
      if (cg.mini && [...(cg.mini.throws || [])].some((t) => t.pts >= 10)) seen.replay = true;
      if (cg.levelUp) seen.levelUp = true;
      if (cg.sudden?.winner) seen.sdWinner = true;
      if (cg.sudden?.out?.length) seen.sdOut = true;
      if (cg.tbank?.decision === 'deal') seen.deal = true;
      if (cg.tbank?.decision === 'nodeal') seen.nodeal = true;
      if (cg.tprize) seen.prize = true;
      if (cg.board?.roll?.two) seen.two = true;
      if (cg.wheel?.reason === 'team') seen.wheelTeam = true;
      if ((cg.log || []).some((l) => /Διπλοί πόντοι από το STREAK/.test(l.text))) seen.double = true;
      if (!s) { if (cg.status === 'finale' && players.every((p) => cg.boxDone?.[p.id]) && (!bach || cg.bach?.finale?.savedAt)) break; continue; }
      if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
      if (now - shown.at >= s.wait) { cg = s.run(cg); shown = { key: '', at: 0 }; }
    }
    return { cg, seen, players };
  }
}

test('31.6 · Πρόβα (κανονική): όλα τα νέα του Release 2.0 παίζονται και η βραδιά φτάνει στο φινάλε', () => {
  const { cg, seen, players } = runNight({ seed: 7 });
  assert.equal(cg.status, 'finale');
  assert.deepEqual(R2_FEATURES.filter((f) => !cg.r2?.done.includes(f)), [], 'λείπουν από την πρόβα');
  for (const k of ['split', 'replay', 'levelUp', 'sdWinner', 'sdOut', 'double', 'prize', 'two']) assert.ok(seen[k], `δεν φάνηκε: ${k}`);
  assert.ok(seen.deal || seen.nodeal);
  assert.ok(players.every((p) => cg.players[p.id].cls), 'χαρακτήρας για όλες');
  assert.equal(cg.mini, null); assert.equal(cg.sudden, null); assert.equal(cg.tt, null); assert.equal(cg.tbox, null); assert.equal(cg.tbank, null);
});

test('31.6 · Πρόβα (Bachelorette) και 2 παίκτριες: φτάνει στο φινάλε με όλα τα νέα', () => {
  const b = runNight({ bach: true, seed: 1 });
  assert.equal(b.cg.status, 'finale');
  assert.deepEqual(R2_FEATURES.filter((f) => !b.cg.r2?.done.includes(f)), []);
  const two = runNight({ seed: 3, n: 2 });
  assert.equal(two.cg.status, 'finale');
  assert.deepEqual(R2_FEATURES.filter((f) => !two.cg.r2?.done.includes(f)), []);
});

test('31.6 · «Έλεγχος τώρα» δουλεύει και με κλειστό τον αυτόματο έλεγχο', async () => {
  const { readFileSync } = await import('node:fs');
  const s = readFileSync(new URL('../src/components/admin/AdminSettings.jsx', import.meta.url), 'utf8');
  assert.match(s, /onClick=\{\(\) => check\(\{ manual: true \}\)\}/);
  assert.match(s, /useEffect\(\(\) => \{ if \(autoCheckEnabled\(\)\) check\(\); \}, \[\]\)/);
  const chk = s.slice(s.indexOf('const check = async'), s.indexOf('useEffect(() => { if (autoCheckEnabled'));
  assert.ok(!/autoCheckEnabled/.test(chk), 'ο χειροκίνητος έλεγχος δεν εξαρτάται από τον διακόπτη');
  assert.match(readFileSync(new URL('../src/lib/appVersion.js', import.meta.url), 'utf8'), /api\/version\?t=/);
});

test('31.6 · Φωτογραφίες: οι 32 νέες (Ομαδικές & Μυστικό Κουτί) μετρούν στα «Λείπουν»', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../src/lib/mediaManifest.js', import.meta.url), 'utf8'), /MOVIE_ESSENTIAL = \/\^\(hero\|card\|phone\|tt\|gx\|sa\)_/); // 32.6.0 · + gx_
});

test('Πρόβα · αν το ταμπλό τελείωσε, τα Power-ups δεν μπλοκάρουν τα υπόλοιπα', async () => {
  const { r2Free } = await import('../src/lib/rehearsalR2.js');
  const players = makeBots([], 2, 1);
  const base = E.initCampaign(players, { format: 'quick', now: 1 });
  const before = R2_FEATURES.slice(0, R2_FEATURES.indexOf('pu'));
  const run = (done, act, allDone) => r2Free({ cg: { ...base, act, r2: { done, acts: [] }, board: { on: true, allDone, turn: 0, order: players.map((p) => p.id) } }, players, now: 1, rnd: seeded(1), step: (key, wait, label, fn) => ({ key, run: fn }) });
  const last = E.actsOf(base).length - 1;
  assert.equal(run(before, 0, false).key, 'r2:pu');
  assert.equal(run(before, 0, true).key, `r2:${R2_FEATURES[R2_FEATURES.indexOf('pu') + 1]}`);
  const all = R2_FEATURES.filter((f) => f !== 'pu');
  assert.equal(run(all, 0, true), null);
  assert.equal(run(all, last, true).key, 'r2:pu');
});
