import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
const { validatePlayerPatch } = await import('../server/entities.js');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('27.3.0 · Κρυφή Στάση: κάρτα 1–20, ποτέ με ΣΤΟΠ', () => {
  const st = (x = {}) => ({ players: [{ id: 'a' }], mg: {}, ...x });
  const pick = (value) => ({ mg: { playerAction: { playerId: 'a', type: 'cg_pick', value, at: 1 } } });
  assert.equal(validatePlayerPatch(st(), pick(7), 'a'), true);
  assert.equal(validatePlayerPatch(st(), pick(21), 'a'), false);
  assert.equal(validatePlayerPatch(st({ mg: { stop: true } }), pick(7), 'a'), false);
  assert.equal(validatePlayerPatch(st({ stopActive: true }), pick(7), 'a'), false);
});

test('27.3.0 · link: ζητά PIN, ελαφριές φωτογραφίες, αποκάλυψη στην TV', () => {
  const p = read('src/pick/PickPage.jsx');
  assert.match(p, /setAskPin\(true\)/); assert.match(p, /setPlayerPin\(room, pin\)/); assert.match(p, /if \(stopped\) return/);
  assert.match(read('src/lib/movieArt.js'), /\(play\|pick\)/);
  assert.match(read('src/components/modes/CampaignTV.jsx'), /return <PickRevealTV/);
});

test('27.3.0 · αριθμοί prompt #1–#40, κανονικές & καλοκαιρινές', () => {
  const P = JSON.parse(read('src/data/promptIndex.json'));
  for (const [f, x] of [['27.3.0_PROMPTS_ΚΡΥΦΗ_ΣΤΑΣΗ', ''], ['27.3.0_PROMPTS_ΚΡΥΦΗ_ΣΤΑΣΗ_SUMMER', '_summer']]) {
    const i = P.files.indexOf(f);
    assert.deepEqual(P.map[`pick_01${x}_16x9.jpg`], [i, 1]); assert.deepEqual(P.map[`pick_20${x}.jpeg`], [i, 40]);
  }
});
