import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
const { validatePlayerPatch } = await import('../server/entities.js');
const { holdClocks } = await import('../server/holdClocks.js');
const { initCampaign } = await import('../src/lib/campaignEngine.js');
const AU = await import('../src/auction/auction.js');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('27.4.0 · ΣΤΟΠ: ο χρόνος δημοπρασίας & αντοχής παγώνει', () => {
  const run = { mg: { cg: { auc: { phase: 'bid', until: 61000 }, hold: { at: 1000, done: false } } } };
  const stop = holdClocks(run, { ...run, mg: { ...run.mg, stop: true } }, 11000);
  const go = holdClocks(stop, { ...stop, mg: { ...stop.mg, stop: false } }, 31000);
  assert.equal(go.mg.cg.auc.until, 81000); assert.equal(go.mg.cg.hold.at, 21000);
  const act = (type, x = {}) => ({ mg: { playerAction: { playerId: 'a', type, at: 1, ...x } } });
  const st = { players: [{ id: 'a' }, { id: 'b' }], mg: {} };
  for (const p of [act('cg_auc_bid'), act('cg_auc_pick', { target: 'b' }), act('cg_hold_quit')]) {
    assert.equal(validatePlayerPatch(st, p, 'a'), true); assert.equal(validatePlayerPatch({ ...st, mg: { stop: true } }, p, 'a'), false);
  }
  assert.equal(validatePlayerPatch(st, act('cg_auc_pick', { target: 'a' }), 'a'), false);
});

test('27.4.0 · ακύρωση: επιστρέφονται ακριβώς τα tokens που πληρώθηκαν', () => {
  let c = initCampaign([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], { now: 0 });
  for (const n of [4, 5]) {
    c = { ...c, players: { ...c.players, a: { ...c.players.a, tokens: n } } };
    let x = AU.startAuction(c, 'w2_chair', 0);
    x = { ...x, auc: { ...x.auc, top: { pid: 'a', amt: 4 } } };
    x = AU.cancelAuction(AU.closeAuction(x, 60000));
    assert.equal(x.auc, null); assert.equal(x.players.a.tokens, n); assert.equal(x.players.a.points, c.players.a.points);
  }
});

test('27.4.0 · κλείνει από κάθε καρτέλα, δευτερόλεπτα στο κινητό, αριθμοί #1–#46', () => {
  assert.match(read('src/components/modes/ActCampaign.jsx'), /useAuctionTicker\(\{ cg, up, off: mirror/);
  assert.match(read('src/auction/Phone.jsx'), /setInterval/);
  assert.match(read('src/components/modes/CampaignTV.jsx'), /return <AuctionTV/);
  const P = JSON.parse(read('src/data/promptIndex.json'));
  for (const [f, x] of [['27.4.0_PROMPTS_ΔΗΜΟΠΡΑΣΙΑ_ΑΝΤΟΧΗ', ''], ['27.4.0_PROMPTS_ΔΗΜΟΠΡΑΣΙΑ_ΑΝΤΟΧΗ_SUMMER', '_summer']]) {
    const i = P.files.indexOf(f);
    assert.deepEqual(P.map[`auc_1${x}_16x9.jpg`], [i, 1]); assert.deepEqual(P.map[`hold_w2_hogtie${x}_16x9.jpeg`], [i, 20]); assert.deepEqual(P.map[`hold_board${x}_16x9.jpeg`], [i, 46]);
  }
});
