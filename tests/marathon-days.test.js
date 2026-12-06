import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import * as M from '../src/lib/marathonDays.js';
import { movieGuideStep } from '../src/lib/movieGuide.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const ps = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Μαρία' }];
// Παίζει τις πράξεις [from, to) δίνοντας πόντους· σταματά στο Διάλειμμα/μετάβαση μετά το κλείσιμο.
function playActs(cg, n, gains) {
  let c = cg;
  for (let k = 0; k < n; k += 1) {
    if ((c.conquered || {})[c.act || 0]) { c = E.setStandby({ ...c, mandatory: null }, false); c = E.goNext(c); }
    c = E.startAct(c, ps, 1000 + k);
    for (const [pid, pts] of Object.entries(gains[k] || {})) c = E.applyDelta(c, pid, { points: pts });
    c = E.closeAct(c, ps, 2000 + k);
  }
  return c;
}

test('22.1.0 · μέρες: στιγμιότυπο στο τέλος της μέρας, «Τέλος Ημέρας» στο Διάλειμμα, «Καλημέρα» πριν την 1η πράξη της νέας μέρας', () => {
  let cg = { ...E.initCampaign(ps, { format: 'h48', now: 1 }), kick: { stage: 'done' } };
  assert.ok(M.isMultiDay(cg));
  assert.ok(!M.isMultiDay(E.initCampaign(ps, { format: 'quick' })));
  cg = playActs(cg, 3, [{ a: 5 }, { b: 2 }, { a: 1, b: 9 }]);
  assert.equal(cg.status, 'standby');
  assert.deepEqual(M.dayScreen(cg), { kind: 'dayEnd', day: 1, nextIndex: 3 });
  assert.deepEqual(cg.days[1].scores, { a: 6, b: 11 });
  const sum = M.daySummary(cg, ps, 1);
  assert.equal(sum.queen, 'b');
  assert.equal(sum.acts.length, 3);
  cg = E.setStandby({ ...cg, mandatory: null }, false);
  assert.equal(M.dayScreen(cg), null, 'μετά το Διάλειμμα, πριν τη μετάβαση: κανονική οθόνη');
  cg = E.goNext(cg);
  assert.deepEqual(M.dayScreen(cg), { kind: 'morning', day: 2, nextIndex: 3 });
  cg = E.startAct(cg, ps, 5000);
  assert.equal(M.dayScreen(cg), null);
  cg = E.applyDelta(cg, 'a', { points: 4 });
  const d2 = M.daySummary(cg, ps, 2);
  assert.equal(d2.gains.find((g) => g.id === 'a').gain, 4, 'η 2η μέρα μετρά από το τέλος της 1ης');
});

test('22.1.0 · ώρα έναρξης, πρόγραμμα και υπενθύμιση 15′ πριν', () => {
  const now = 10_000_000;
  let cg = { ...E.initCampaign(ps, { format: 'h72', now: 1 }), kick: { stage: 'done' } };
  cg = M.setActTime(cg, 0, now + 60 * 60_000);
  cg = M.setActTime(cg, 1, now + 3 * 60 * 60_000);
  assert.equal(M.actTime(cg, 0), now + 3_600_000);
  assert.equal(M.reminderDue(cg, now), null, 'πάνω από 15′ → τίποτα');
  assert.equal(M.reminderDue(cg, now + 46 * 60_000).index, 0, 'στα 14′ πριν → υπενθύμιση');
  assert.equal(M.reminderDue({ ...cg, status: 'active' }, now + 46 * 60_000), null, 'σε ενεργή πράξη → τίποτα');
  const prog = M.programOf(cg);
  assert.deepEqual(prog.map((d) => d.acts.length), [3, 3, 3]);
  assert.equal(prog[0].acts[0].state, 'next');
  assert.equal(prog[0].acts[0].at, now + 3_600_000);
  assert.equal(M.actTime(M.setActTime(cg, 0, null), 0), null);
  assert.equal(M.countdownText(now + 3_725_000, now), '01:02:05');
  assert.equal(M.untilText(now + 3_725_000, now), '1ω 02′');
});

test('22.1.0 · οδηγός Tablet στο Διάλειμμα: δείχνει την ώρα της επόμενης πράξης', () => {
  const now = 10_000_000;
  let cg = { ...E.initCampaign(ps, { format: 'h48', now: 1 }), kick: { stage: 'done' } };
  cg = playActs(cg, 3, [{ a: 1 }, { a: 1 }, { a: 1 }]);
  cg = { ...cg, mandatory: null }; // η υποχρεωτική κλήρωση μετά την ήπειρο προηγείται στον οδηγό· εδώ έχει γίνει
  const plain = movieGuideStep({ mg: { cg }, players: ps, now });
  assert.equal(plain.id, 'standby');
  assert.match(plain.title, /Τέλος Ημέρας 1/);
  assert.match(plain.text, /Πρόγραμμα Μαραθωνίου/);
  const timed = movieGuideStep({ mg: { cg: M.setActTime(cg, 3, now + 7_200_000) }, players: ps, now });
  assert.match(timed.text, /σε 2ω 00′/);
});

test('22.1.0 · συνδέσεις: TV, κινητό, Tablet, server', () => {
  const tv = read('src/components/modes/CampaignTV.jsx');
  assert.match(tv, /ds\?\.kind === 'dayEnd'/);
  assert.match(tv, /ds\?\.kind === 'morning'/);
  assert.ok(tv.indexOf("ds?.kind === 'dayEnd'") < tv.indexOf("if (status === 'standby')"), 'το Τέλος Ημέρας πριν το απλό Διάλειμμα');
  assert.match(read('src/components/modes/CampaignMobile.jsx'), /<MarathonPhone /);
  assert.match(read('src/components/modes/ActCampaign.jsx'), /<MarathonControl /);
  assert.match(read('server/push.js'), /reminderDue\(cg, now\)/);
  assert.match(read('server/index.js'), /startMarathonReminders\(\)/);
  assert.match(read('src/lib/campaignEngine.js'), /snapDayEnd\(out, players/);
});
