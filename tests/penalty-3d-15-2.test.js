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
const P = await import('../src/data/modes/penaltyProps.js');
const { WHEELS } = await import('../src/data/modes/movieGames.js');
const { TRIALS } = await import('../src/data/modes/campaignContent.js');
const { drumSpin } = await import('../src/components/three/scenes/nameDrum.js');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('15.2.0 · κάθε κομμάτι και των 3 Τροχών έχει 3D σύμβολο ποινής', () => {
  for (const w of WHEELS) for (const it of w.items) {
    const p = P.propForWheelItem(it.id, w.id);
    assert.ok(p && P.PROP_KINDS.includes(p.kind), `${it.id} (${it.title}) χωρίς 3D σύμβολο`);
  }
});

test('15.2.0 · κάθε δοκιμασία με αντικείμενο (υποδήματα, δεσίματα, μάσκα, γαργάλημα) έχει 3D μοντέλο', () => {
  for (const t of TRIALS) assert.ok(P.propForTrial(t.id), `δοκιμασία ${t.id} χωρίς 3D αντικείμενο`);
});

test('15.2.0 · σωστό αντικείμενο, πλευρά, κατεύθυνση και χρώμα ένδειξης', () => {
  assert.deepEqual(P.propForWheelItem('w1_shoeL'), { kind: 'shoe', mode: 'off', side: 'L', tone: 'gold' });
  assert.deepEqual(P.propForWheelItem('w1_sockR'), { kind: 'sock', mode: 'off', side: 'R', tone: 'gold' });
  assert.equal(P.propForWheelItem('w1_sleepsocks').night, true);
  assert.deepEqual(P.propForWheelItem('w2_cuffs'), { kind: 'cuffs', mode: 'on', tone: 'red' }); // κόκκινη στον 2ο Τροχό
  assert.equal(P.propForWheelItem('w2_hogtie').kind, 'rope');
  assert.equal(P.propForTrial('flipflops').kind, 'flipflops');
  assert.equal(P.propForTrial('nightsock').night, true);
  for (const k of ['cuffs', 'rope', 'flipflops', 'shoe', 'sock']) assert.ok(P.MAIN_PROPS.includes(k));
});

test('15.2.0 · ο κύλινδρος κλήρωσης σταματά ΠΑΝΤΑ στην κληρωμένη (ίδιο αποτέλεσμα με το 2D)', () => {
  for (let n = 2; n <= 10; n += 1) for (let wi = 0; wi < n; wi += 1) {
    const reps = Math.max(1, Math.ceil(8 / n));
    const faces = n * reps;
    const front = drumSpin(n, wi) % faces; // η έδρα που καταλήγει μπροστά
    assert.equal(front % n, wi, `n=${n}, νικήτρια ${wi}`);
  }
});

test('15.2.0 → 16.1.0 · σύνδεση: TV/κινητό δείχνουν την πραγματική φωτογραφία της ποινής (όχι 3D αντικείμενο)', () => {
  const tv = read('../src/components/modes/MovieShowTV.jsx');
  assert.match(tv, /const target = wheelTarget\(wheel, w\)/); // 8.1.0 · 2D χρυσός τροχός: σταματά στην κληρωμένη (wheel.index μέσα στο wheelTarget)
  assert.match(tv, /wheelPhoto\(item\.id, true\)/);
  assert.doesNotMatch(tv, /<PenaltyProp3D/);
  assert.equal((tv.match(/<NameDrum3D /g) || []).length, 2);
  const ctv = read('../src/components/modes/CampaignTV.jsx');
  assert.match(ctv, /trialArt\(cg\.trial\.id, true\)/);
  assert.doesNotMatch(ctv, /<PenaltyProp3D|<Figure3D/);
  assert.match(read('../src/components/modes/MovieShowMobile.jsx'), /wheelPhoto\(item\.id\)/);
  assert.doesNotMatch(read('../src/components/modes/CampaignMobile.jsx'), /<Figure3D/);
  assert.match(read('../src/components/three/scenes/wheel.js'), /const SHOW_PROPS = false/);
});
