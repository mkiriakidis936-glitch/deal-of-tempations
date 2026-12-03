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
const G = await import('../src/lib/movieGamesEngine.js');
const { DOND_BOXES, DOND_ROUNDS } = await import('../src/data/modes/movieGames.js');
const { amphitheaterSlots } = await import('../src/components/three/scenes/dondStage.js');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const seeded = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

test('15.1.0 · Deal or No Deal: οι κανόνες ίδιοι — 16 κουτιά, ίδιοι γύροι, ίδιες προσφορές', () => {
  assert.equal(DOND_BOXES.length, 16);
  assert.deepEqual(DOND_ROUNDS, [5, 4, 3, 2, 1]);
});

test('15.1.0 · ιστορικό κάθε επιλογής και αντίστροφη μέτρηση (μόνο ένδειξη, δεν αποφασίζει μόνη της)', () => {
  let cg = { players: {} };
  cg = G.dondStart(cg, 'a', 'b', { rng: seeded(3), now: 1000 });
  assert.deepEqual(cg.dond.history.map((h) => h.t), ['start']);
  cg = G.dondPick(cg, 3);
  const others = cg.dond.boxes.filter((b) => b.no !== 3).slice(0, 5);
  for (const b of others) cg = G.dondOpen(cg, b.no, 2000).cg;
  assert.equal(cg.dond.status, 'offer_wait');
  cg = G.dondOffer(cg, '+10 πόντοι & +2 λεία', 5000);
  assert.equal(cg.dond.offerUntil, 5000 + G.DOND_OFFER_SECS * 1000);
  assert.equal(G.dondOfferLeft(cg.dond, 5000), G.DOND_OFFER_SECS);
  assert.equal(G.dondOfferLeft(cg.dond, 5000 + 999_000), 0);
  assert.equal(cg.dond.status, 'offer', 'στο 0″ ΔΕΝ αποφασίζει αυτόματα');
  cg = G.dondDecide(cg, 'nodeal', 6000);
  assert.equal(cg.dond.offerUntil, null);
  assert.equal(G.dondOfferLeft(cg.dond, 6000), null);
  const types = cg.dond.history.map((h) => h.t);
  assert.deepEqual(types, ['start', 'pick', 'open', 'open', 'open', 'open', 'open', 'offer', 'nodeal']);
  assert.equal(cg.dond.history[2].label, others[0].label);
});

test('15.1.0 · DEAL κλειδώνει: δεύτερη απόφαση στην ίδια προσφορά αγνοείται', () => {
  let cg = G.dondStart({ players: {} }, 'a', 'a', { rng: seeded(5), now: 1 });
  cg = G.dondPick(cg, 1);
  for (const b of cg.dond.boxes.filter((x) => x.no !== 1).slice(0, 5)) cg = G.dondOpen(cg, b.no).cg;
  cg = G.dondOffer(cg, 'Ελευθερία της κοπέλας + δώρο');
  cg = G.dondDecide(cg, 'deal');
  const after = G.dondDecide(cg, 'nodeal');
  assert.equal(after.dond.decision, 'deal');
  assert.equal(after.dond.status, 'deal');
  cg = G.dondAward(cg, true);
  assert.equal(cg.dond.history.at(-1).t, 'award');
});

test('15.1.0 · 3D αμφιθέατρο: 16 θέσεις σε 3 κερκίδες, χωρίς επικαλύψεις', () => {
  const s = amphitheaterSlots(16);
  assert.equal(s.length, 16);
  assert.deepEqual([...new Set(s.map((x) => x.y))].sort(), [0, 0.95, 1.9]);
  for (let i = 0; i < s.length; i += 1) for (let j = i + 1; j < s.length; j += 1) {
    if (s[i].y !== s[j].y) continue;
    assert.ok(Math.hypot(s[i].x - s[j].x, s[i].z - s[j].z) > 0.9, `κουτιά ${i + 1} και ${j + 1} πέφτουν το ένα πάνω στο άλλο`);
  }
});

test('15.1.0 · TV/κινητό/Tablet: 3D σκηνή, κάρτα Banker, σφραγίδα απόφασης, ιστορικό, 3 βίντεο', () => {
  const tv = read('../src/components/modes/MovieShowTV.jsx');
  assert.match(tv, /<CaseStairs /); assert.match(tv, /<PrizeBoard side="l"/); // 18.0.0 · στούντιο με σκαλιά
  assert.match(tv, /dondOfferLeft\(d, now\)/);
  assert.match(tv, /🔒 ΣΥΜΦΩΝΙΑ/); // 19.0.0 · στα ελληνικά
  assert.match(tv, /Ελευθερία κοπέλας \+ δώρο/);
  for (const v of ['vid_dond_intro', 'vid_dond_final', 'vid_dond_award']) assert.match(tv, new RegExp(v));
  const media = read('../src/data/modes/movieMedia.js');
  for (const v of ['vid_dond_intro', 'vid_dond_final', 'vid_dond_award']) assert.match(media, new RegExp(`V\\('${v}'`));
  const phone = read('../src/components/modes/MovieShowMobile.jsx');
  assert.match(phone, /disabled=\{!!sent\}/);
  assert.match(read('../src/components/modes/MovieGamesTablet.jsx'), /Ιστορικό επιλογών/);
});
