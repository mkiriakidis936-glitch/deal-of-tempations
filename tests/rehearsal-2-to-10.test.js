import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

// 14.0.0 · Η Πρόβα τελειώνει σε ΚΑΘΕ mode με 2–10 παίκτριες, και η Ταινία με έως 10 Ρομπο-παίκτριες.
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const { createInitialState } = await import('../src/lib/gameLogic.js');
const { initVilla } = await import('../src/lib/villaEngine.js');
const { fullAutoStep } = await import('../src/lib/movieFullAuto.js');
const { botAction, makeBots, BOT_NAMES } = await import('../src/lib/rehearsalBots.js');
const E = await import('../src/lib/campaignEngine.js');
const { applyMovieAction } = await import('../src/lib/movieActions.js');

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const merge = (a, b) => { if (!isObj(a) || !isObj(b)) return b; const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = isObj(v) && isObj(a[k]) ? merge(a[k], v) : v; return o; };
const viaDb = (a, b) => JSON.parse(JSON.stringify(merge(a, JSON.parse(JSON.stringify(b))))); // όπως περνά από τη βάση
const seeded = (seed) => { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; };
const NAMES = ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'Ζ', 'Η', 'Θ', 'Ι', 'Κ'];

test('14.0.0 · πρόβα Ταινίας: έως 10 Ρομπο-παίκτριες με διαφορετικά ονόματα, φτάνει στο φινάλε', () => {
  assert.ok(BOT_NAMES.length >= 10);
  for (const n of [2, 10]) {
    const players = makeBots([], n, 1);
    assert.equal(players.length, n);
    assert.equal(new Set(players.map((p) => p.name)).size, n);
    const rnd = seeded(5 + n);
    let now = 1e6; let cg = E.initCampaign(players, { format: 'quick', now }); let shown = { key: '', at: 0 };
    for (let t = 0; t < 300000 && cg.status !== 'finale'; t += 1) {
      now += 500; cg.__now = now;
      const a = botAction({ cg, players, now, rnd });
      if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg; // 16.0.0 · ο ΙΔΙΟΣ κώδικας με το Tablet
      const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
      if (!s) continue;
      if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
      if (now - shown.at >= s.wait) { cg = s.run(cg); shown = { key: '', at: 0 }; }
    }
    assert.equal(cg.status, 'finale', `Ταινία με ${n}`);
  }
});
