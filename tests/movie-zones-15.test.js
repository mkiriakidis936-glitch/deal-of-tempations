import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const { MOVIE_ZONES, zoneOf, zoneById } = await import('../src/data/modes/movieZones.js');
const { TRIALS } = await import('../src/data/modes/campaignContent.js');
const { WHEELS } = await import('../src/data/modes/movieGames.js');
const { GAME_MODES, PLAYABLE_MODES, MOVIE_CONTINENT_MODE_IDS, isPlayableMode } = await import('../src/data/gameConfig.js');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('15.0.0 · 5 υποκατηγορίες της Ταινίας όπως το PDF', () => {
  assert.deepEqual(MOVIE_ZONES.map((z) => z.label), ['Αρχή & Υποδήματα', 'Ανάκριση & Εντάλματα', 'Δεσίματα & Πράξεις', 'Νύχτα, Μάσκα & Ύπνος', 'Κρίση & Τελικό Έπαθλο']);
  for (const z of MOVIE_ZONES) {
    assert.ok(z.tv && z.play && z.desc, `${z.id}: TV/κινητό/περιγραφή`);
    assert.ok(z.actions.length && z.actions.every((a) => [1, 2, 3, 4, 5, 7].includes(a.screen)), `${z.id}: κουμπιά σε υπαρκτές οθόνες`);
  }
});

test('15.0.0 · καμία απώλεια: ΚΑΘΕ δοκιμασία και ΚΑΘΕ τροχός ανήκει σε υποκατηγορία', () => {
  const trialIds = new Set(MOVIE_ZONES.flatMap((z) => z.trials));
  for (const t of TRIALS) assert.ok(trialIds.has(t.id), `η δοκιμασία ${t.id} δεν ανήκει πουθενά`);
  const wheels = new Set(MOVIE_ZONES.flatMap((z) => z.wheels));
  for (const w of WHEELS) assert.ok(wheels.has(w.id), `ο τροχός ${w.id} δεν ανήκει πουθενά`);
  for (const g of ['tod', 'beerpong', 'guess', 'dond']) assert.ok(MOVIE_ZONES.some((z) => z.games.includes(g)), g);
});

test('15.0.0 · η υποκατηγορία «τώρα» βγαίνει από την κατάσταση της Ταινίας', () => {
  assert.equal(zoneOf({}), null);
  assert.equal(zoneOf({ trial: { id: 'shoe', done: false } }), 'start');
  assert.equal(zoneOf({ trial: { id: 'hogtie', done: false } }), 'bind');
  assert.equal(zoneOf({ trial: { id: 'nightsock', done: false } }), 'night');
  assert.equal(zoneOf({ trial: { id: 'shoe', done: true } }), null);
  assert.equal(zoneOf({ wheel: { id: 1, done: false } }), 'start');
  assert.equal(zoneOf({ wheel: { id: 2, done: false } }), 'bind');
  assert.equal(zoneOf({ wheel: { id: 3, done: false, reason: 'mandatory' } }), 'crisis');
  assert.equal(zoneOf({ game: 'tod', tod: {} }), 'interro');
  assert.equal(zoneOf({ chair: { active: true } }), 'interro');
  assert.equal(zoneOf({ game: 'guess', guess: {} }), 'night');
  assert.equal(zoneOf({ game: 'dond', dond: {} }), 'crisis');
  assert.equal(zoneOf({ mandatory: { pending: true } }), 'crisis');
  assert.equal(zoneOf({ status: 'standby' }), 'night');
  assert.equal(zoneOf({ status: 'finale' }), 'crisis');
  assert.equal(zoneOf({}, { night: true }), 'night');
  assert.equal(zoneById('bind').icon, '⛓️');
});

test('15.0.0 · ξεκινά/διαλέγεται μόνο η Ταινία· οι πρώην modes μένουν ως ήπειροι (δεν σβήστηκαν)', () => {
  // 23.0.0 · ξεκινούν η Ταινία, η Βραδιά (classic) και το Πιτζάμες & Πεντικιούρ· οι άλλοι πρώην modes μένουν ως ήπειροι
  assert.deepEqual(PLAYABLE_MODES.map((m) => m.id), ['deal_movie', 'classic', 'pedi_glam']);
  for (const id of MOVIE_CONTINENT_MODE_IDS) {
    assert.ok(GAME_MODES.some((m) => m.id === id), `${id} πρέπει να υπάρχει ακόμα (παλιές παρτίδες, ήπειρος)`);
    assert.equal(isPlayableMode(id), id === 'classic');
  }
  const setup = read('../src/components/tablet/SetupScreen.jsx');
  assert.match(setup, /useState\('deal_movie'\)/);
  assert.match(setup, /PLAYABLE_MODES\.map\(\(m\) => <ModeCard/);
  const forms = read('../src/pages/PublicForms.jsx');
  assert.match(forms, /MOVIE_CONTINENT_MODE_IDS\.includes\(rawMode\) && !isPlayableMode\(rawMode\) \? MOVIE_MODE_ID : rawMode/);
  assert.match(read('../src/data/siteContent.js'), /export const SITE_EVENTS = \[\n  \{ id: 'movie'/);
  assert.match(read('../src/pages/Promo.jsx'), /promoModes = \(\) => PLAYABLE_MODES/);
});

test('15.0.0 · υποκατηγορίες σε Tablet, TV και κινητό', () => {
  assert.match(read('../src/components/modes/ActCampaign.jsx'), /<MovieZonesBar cg=\{cg\} screen=\{screen\} setScreen=\{setScreen\} \/>/);
  assert.match(read('../src/components/modes/CampaignTV.jsx'), /<MovieZoneBadge cg=\{cg\} u=\{u\} \/>/);
  assert.match(read('../src/components/modes/CampaignMobile.jsx'), /<MovieZoneCard cg=\{cg\} \/>/);
});
