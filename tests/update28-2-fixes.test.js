// 28.2.0 · 🗺️ Η Οδός: σειρά στην TV, ΣΤΟΠ, διπλό πάτημα, αριθμοί prompt
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { odosStart, odosTvVisible } from '../src/odos/odos.js';
import { holdClocks } from '../server/holdClocks.js';

const r = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('η Οδός δίνει τη θέση της σε δοκιμασία, νέα κάρτα και φινάλε, και ξαναβγαίνει', () => {
  const c = odosStart({ status: 'active' }, 'a', 1000);
  assert.ok(odosTvVisible(c));
  assert.ok(!odosTvVisible({ ...c, status: 'finale' }));
  assert.ok(!odosTvVisible({ ...c, trial: { id: 'x' } }));
  assert.ok(odosTvVisible({ ...c, trial: { id: 'x', done: true } }));
  assert.ok(!odosTvVisible({ ...c, card: { id: 'x', at: 2000 } }));
  assert.ok(odosTvVisible({ ...c, card: { id: 'x', at: 500 } }));
  const tv = r('src/components/modes/CampaignTV.jsx');
  assert.ok(tv.indexOf('<OdosTV') > tv.indexOf('if (show) return'));
  assert.ok(tv.indexOf('<OdosTV') < tv.indexOf("if (status === 'finale') {"));
});
test('ΣΤΟΠ: ο χρόνος της φωτογραφίας παγώνει και τα κουμπιά κλειδώνουν', () => {
  const s = { mg: { cg: odosStart({}, 'a', 1000) } };
  const halt = holdClocks(s, { ...s, stopActive: true }, 3000);
  const back = holdClocks(halt, { ...halt, stopActive: false }, 13000);
  assert.equal(back.mg.cg.odos.since, 11000);
  assert.match(r('src/components/modes/ActCampaign.jsx'), /<OdosTablet[^>]*stopped=\{stopped\}/);
  assert.match(r('src/odos/OdosUI.jsx'), /step\(\(c\) => odosNext\(c\)\)/);
});
test('χάρτης στα μέτρα της TV', () => assert.doesNotMatch(r('src/odos/odos.css'), /position: fixed|100v[wh]/));
test('αριθμοί prompt #0–#14, κανονικές & Summer', () => {
  const d = JSON.parse(r('src/data/promptIndex.json'));
  for (let n = 0; n < 15; n++) for (const v of ['', '_summer']) for (const e of ['jpg', 'jpeg']) {
    const hit = d.map[`odos_${n}${v}_16x9.${e}`];
    assert.equal(hit[1], n); assert.equal(d.files[hit[0]], '28.2.0_PROMPTS_Η_ΟΔΟΣ');
  }
});
