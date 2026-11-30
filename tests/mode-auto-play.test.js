import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

// Το gameLogic χρησιμοποιεί το «@/» του Vite· εδώ το αντιστοιχίζουμε στο src/.
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });

const { autoPlayStep, AUTO_PLAY_MODES, autoPlayStatus } = await import('../src/lib/modeAutoPlay.js');
const { createInitialState } = await import('../src/lib/gameLogic.js');
const { initVilla } = await import('../src/lib/villaEngine.js');

// Ίδια συγχώνευση με τον server: αντικείμενα ενώνονται, λίστες/τιμές αντικαθίστανται.
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const merge = (a, b) => { if (!isObj(a) || !isObj(b)) return b; const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = isObj(v) && isObj(a[k]) ? merge(a[k], v) : v; return o; };
const seeded = (seed) => { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; };

function rehearsalState(mode) {
  const st = createInitialState(mode, 'medium', ['Δοκιμή Α', 'Δοκιμή Β', 'Δοκιμή Γ', 'Δοκιμή Δ'].map((name) => ({ name, footwearLevel: 1 })));
  st.mg = { ...(st.mg || {}), briefingRequired: false, consentRequired: false, consent: { done: true, players: {} }, rehearsal: true };
  if (mode === 'villa_takeover') st.mg.villa = initVilla(st.players, { rng: seeded(3), now: 1 });
  return st;
}

for (const mode of AUTO_PLAY_MODES) {
  for (const seed of [1, 9]) {
    test(`αυτόματη πρόβα: ${mode} φτάνει από την αρχή ως το τέλος με 4 παίκτριες (σενάριο ${seed})`, () => {
      const rnd = seeded(seed);
      let st = rehearsalState(mode);
      assert.equal(st.players.length, 4);
      let now = 1_000_000; let steps = 0; const labels = new Set();
      for (; steps < 3000; steps += 1) {
        now += 30000;
        const s = autoPlayStep(st, { now, rnd, speed: 'fast' });
        if (!s) break;
        labels.add(s.label.split(':')[0]);
        st = merge(st, s.patch());
      }
      assert.ok(steps < 3000, `κόλλησε: ${autoPlayStatus(st)}`);
      assert.ok(st.rehearsalDone || st.mg?.finishedAll, `δεν τελείωσε: ${autoPlayStatus(st)}`);
      assert.ok(steps >= 10, `πολύ λίγα βήματα (${steps})`);
      if (mode === 'marathon_4h') assert.ok(st.mg.loungeQueen);
      if (mode === 'villa_takeover') { assert.ok(st.mg.villaQueen); assert.equal(st.mg.villa.sq, 48); }
      if (mode === 'lockdown') assert.equal(st.mg.lockdownResult, 'won');
      if (mode === 'classic') assert.equal(st.stage, 3);
      if (mode === 'arrest_heist') assert.ok(['A', 'B'].includes(st.grandHeist?.winner));
    });
  }
}

test('αυτόματη πρόβα: σταματά σε ΣΤΟΠ και δεν αγγίζει την Ταινία', () => {
  const st = rehearsalState('classic');
  assert.equal(autoPlayStep({ ...st, stopActive: true }), null);
  assert.equal(autoPlayStep({ ...st, mode: 'deal_movie' }), null);
});
