// 29.1.0 · Η πρόβα δοκιμάζει όλα τα νέα της 28/29: τεστ, φωνή, DJ, κινητό-κονσόλα, VIP, μοντάζ, Glam.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const E = await import('../src/lib/campaignEngine.js');
const { fullAutoStep } = await import('../src/lib/movieFullAuto.js');
const { botAction, makeBots } = await import('../src/lib/rehearsalBots.js');
const { applyMovieAction } = await import('../src/lib/movieActions.js');
const BE = await import('../src/lib/bacheloretteEngine.js');
const { rehearsalBachCfg } = await import('../src/lib/bachAuto.js');
const { planHostCmd } = await import('../src/lib/hostRemote.js');
const { directorNext } = await import('../src/lib/director.js');
const X = await import('../src/lib/rehearsalExtras.js');
const { botPortrait } = await import('../src/lib/nightMontage.js');
const { buildRehearsalReport } = await import('../src/lib/rehearsalReport.js');
const { DJ_PADS } = await import('../src/lib/djDeck.js');
const { cardOf } = await import('../src/data/modes/campaignContent.js');
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function seeded(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

// Ίδια ροή με το Tablet: βήμα → run, side → state, host → εκτέλεση όπως ο ακροατής dot-host (με το σημάδι της πρόβας).
function simulate(mode, seed = 7, { vip = false } = {}) {
  const rnd = seeded(seed);
  const players = makeBots([], 5, 1);
  let now = 1_000_000;
  let cg = E.initCampaign(players, { format: 'quick', now });
  if (mode === 'bach') cg = BE.initBach(cg, players, rehearsalBachCfg(players, now));
  if (vip) cg = E.setVip(cg, true, now); // 29.3.0 · πρόβα «💎 VIP» από την αρχή
  let state = {};
  let stopped = false;
  let shown = { key: '', at: 0 };
  const exec = (cmd) => {
    const next = directorNext({ cg, players, now, rnd });
    const plan = planHostCmd(cmd, { cg, players, directorKey: next?.kind === 'flow' ? next.key : null });
    cg = X.hostMark(cg, plan, cmd.action);
    if (plan.do === 'director') cg = next.run(cg);
    else if (plan.do === 'stop') stopped = !stopped;
    else if (plan.do === 'standby') cg = E.setStandby(cg, cg.status !== 'standby');
    else if (plan.do === 'undo') cg = E.undo(cg);
    else if (plan.do === 'trial') cg = E.resolveTrial(cg, plan.outcome);
    else if (plan.do === 'cardOpt') cg = E.applyCardOpt(cg, cardOf(cg.card.id).opts[plan.opt]);
    else if (plan.do === 'points') cg = E.applyDelta(cg, plan.pid, { points: plan.delta });
    if (cmd.action === 'stop' && stopped) { stopped = false; cg = X.hostMark(cg, { do: 'stop' }, 'stop'); } // η συνέχεια μετά από 4″
  };
  for (let tick = 0; tick < 90000; tick += 1) {
    now += 500;
    const a = botAction({ cg, players, now, rnd });
    if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg;
    const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd, stopped });
    if (!s) { if (X.xOf(cg).montageAt) break; continue; }
    if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
    if (now - shown.at >= s.wait) {
      cg = s.run(cg);
      if (s.side) state = { ...state, ...s.side(now) };
      if (s.host) exec(s.host);
      shown = { key: '', at: 0 };
    }
  }
  return { cg, state, players };
}

test('29.3 · Κανονική πρόβα: χωρίς VIP, Εναλλακτική −2, DJ, φωνή, κινητό, μοντάζ', () => {
  const { cg, state } = simulate('movie');
  const x = X.xOf(cg);
  assert.equal(cg.status, 'finale');
  assert.ok(!cg.vip && !x.vipAt && !x.secretAt, 'καθόλου VIP');
  assert.ok(x.montageAt, 'μοντάζ στην TV');
  assert.equal(state.announcer, true);
  assert.ok(state.testPing?.reh && state.testPing.at);
  assert.equal((x.dj || []).length, DJ_PADS.length);
  assert.ok((x.say || []).length >= 1 && state.say?.text);
  assert.equal(x.skip2?.cost, 2);
  for (const a of ['points', 'undo', 'standby', 'stop', 'trial']) assert.ok((x.host || []).some((h) => h.action === a && h.do), `κινητό: ${a}`);
  assert.ok((x.host || []).some((h) => h.action === 'director'), 'κινητό: σκηνοθέτης δοκιμάστηκε');
  const rows = X.extrasReport(cg);
  assert.ok(!rows.some((r) => r.id === 'vip'));
  for (const id of ['voice', 'dj', 'alt', 'montage']) assert.ok(rows.find((r) => r.id === id).ok, id);
});

test('29.3 · Πρόβα 💎 VIP: VIP από την αρχή — −4, έντονες πρώτες, Τροχός VIP, μυστικό στην TV', () => {
  const { cg, state } = simulate('movie', 7, { vip: true });
  const x = X.xOf(cg);
  assert.ok(cg.vip && x.vipAt && x.secretAt);
  assert.ok(!x.skip2, 'χωρίς κανονική Εναλλακτική');
  assert.equal(x.skip4?.cost, 4);
  assert.ok(state.players?.every((p) => p.vipProfile?.vip29 && p.vipProfile.safeWord));
  const rows = X.extrasReport(cg);
  for (const id of ['vip', 'dj', 'montage']) assert.ok(rows.find((r) => r.id === id).ok, id);
});

test('29.1 · Πρόβα Bachelorette: και τα νέα και το Glam Party', () => {
  const { cg } = simulate('bach', 11);
  const rows = X.extrasReport(cg, { bach: true });
  assert.ok(X.xOf(cg).montageAt);
  assert.ok(cg.bach.finale?.savedAt);
  for (const id of ['dj', 'alt', 'montage', 'glam']) assert.ok(rows.find((r) => r.id === id).ok, id);
});

test('29.1 · Ο Αυτόματος Σκηνοθέτης της αληθινής βραδιάς δεν βλέπει ποτέ τα βήματα της πρόβας', () => {
  const players = makeBots([], 4, 1);
  const cg = E.initCampaign(players, { format: 'quick', now: 1 });
  const s = fullAutoStep({ cg, players, now: 5, director: true });
  assert.ok(!s || !String(s.key).startsWith('rx-'));
  assert.ok(!s?.side && !s?.host);
});

test('29.1 · Λίστα ελέγχου: τεστ με TV & κινητά · 29.3.0 · χωρίς ενότητα «ΝΕΑ 28/29» στο TXT', () => {
  const cg = { rehX: { testAt: 1, test: { tv: true, tvMs: 900, sound: true, voice: false, phones: 4, of: 4 } } };
  const r = X.extrasReport(cg);
  assert.ok(r.find((x) => x.id === 'test').ok);
  assert.match(r.find((x) => x.id === 'test').note, /εικονικά κινητά 4\/4/);
  const txt = buildRehearsalReport({ modeName: 'Ταινία · 💎 VIP' });
  assert.doesNotMatch(txt, /ΝΕΑ 28\.0\.0/);
  assert.ok(!X.extrasReport({ rehX: { testAt: 1, test: { tv: false, phones: 4, of: 4 } } }).find((x) => x.id === 'test').ok);
});

test('29.1 · Μοντάζ: πορτρέτο για τις εικονικές χωρίς σέλφι · σύνδεση Tablet/TV/Admin', () => {
  const u = botPortrait('Ρομπο-Λένα');
  assert.match(u, /^data:image\/svg\+xml/);
  assert.match(decodeURIComponent(u), /Λένα/);
  assert.match(read('src/components/modes/CampaignTV.jsx'), /botPortrait\(/);
  const ac = read('src/components/modes/ActCampaign.jsx');
  assert.match(ac, /useRehearsalExtras\(/);
  assert.match(ac, /hostMark\(c, plan, m\.action\)/);
  assert.match(ac, /!cg\.rehX\?\.montageAt/);
  assert.match(read('src/lib/useRehearsalExtras.js'), /\/api\/entities\/host-cmd/);
  assert.match(read('src/lib/useRehearsalExtras.js'), /\/api\/entities\/test-ack/);
  assert.match(read('src/components/admin/AdminRehearsal.jsx'), /extrasReport\(/);
});
