// 29.1.2 · ΣΤΟΠ: παγώνει Μάχη Κινητών & Τελικό Εχθρό και συνεχίζει από το ίδιο δευτερόλεπτο.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import * as PX from '../src/lib/partyExtras.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γωγώ' }];
const base = () => E.initCampaign(players, { format: 'quick', now: 1 });

test('ΣΤΟΠ στον Τελικό Εχθρό: δεν τελειώνει, δεν θεραπεύεται, δεν δέχεται χτυπήματα', () => {
  let cg = PX.bossStart(base(), players, 0);
  const left = cg.boss.until - 10000;
  cg = PX.pxFreeze(cg, true, 10000);
  assert.ok(PX.pxPaused(cg));
  const hp = cg.boss.hp;
  assert.equal(PX.bossTick(cg, players, 999999), cg);
  assert.equal(PX.bossHit(cg, 'a', 10, players, 20000).boss.hp, hp);
  cg = PX.pxFreeze(cg, false, 70000);
  assert.ok(!PX.pxPaused(cg));
  assert.equal(cg.boss.until - 70000, left);
  assert.ok(PX.bossHit(cg, 'a', 10, players, 71000).boss.hp < hp);
});

test('ΣΤΟΠ στη Μάχη Κινητών: ο χρόνος μετατοπίζεται όσο κράτησε το ΣΤΟΠ', () => {
  let cg = PX.battleStart(base(), 'tap', players, { now: 0 });
  const { startAt, until } = cg.battle;
  cg = PX.pxFreeze(PX.pxFreeze(cg, true, 1000), false, 6000);
  assert.equal(cg.battle.startAt, startAt + 5000);
  assert.equal(cg.battle.until, until + 5000);
  assert.equal(cg.battle.pausedAt, null);
});
