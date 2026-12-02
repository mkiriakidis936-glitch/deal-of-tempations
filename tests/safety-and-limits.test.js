import test from 'node:test';
import assert from 'node:assert/strict';
import { safetySignals, detectSafetyEvents, mergeSafetyLog, safetySummary } from '../src/lib/safetyLog.js';
import { combinedOptOuts, optOutsFromText, pickWithinLimits, SAFE_PASS_CARD } from '../src/lib/consent.js';

test('14.0.0 · ΣΤΟΠ από κινητό, συνέχεια και PASS καταγράφονται μία φορά', () => {
  const names = { p1: 'Μαρία', p2: 'Ελένη' };
  const s0 = safetySignals({ mg: {} });
  const s1 = safetySignals({ mg: { stop: true, stopAt: 100, stopBy: 'p1' } });
  const e1 = detectSafetyEvents(s0, s1, names, 101);
  assert.deepEqual(e1.map((x) => [x.k, x.pid, x.by, x.name]), [['stop', 'p1', 'mobile', 'Μαρία']]);
  const s2 = safetySignals({ mg: { stop: false, playerAction: { playerId: 'p2', type: 'board_pass', at: 200 } } });
  const e2 = detectSafetyEvents(s1, s2, names, 201);
  assert.deepEqual(e2.map((x) => x.k), ['resume', 'pass']);
  assert.deepEqual(detectSafetyEvents(s2, s2, names), [], 'ίδια κατάσταση: τίποτα νέο');
  const villa = safetySignals({ mg: { playerAction: { playerId: 'p1', type: 'villa_response', value: 'pass', at: 5 } } });
  assert.equal(villa.pass.pid, 'p1');
  const central = detectSafetyEvents(null, safetySignals({ stopActive: true, gamePausedAt: 9 }), names);
  assert.equal(central[0].by, 'tablet');
  const log = mergeSafetyLog(mergeSafetyLog([], e1), [...e1, ...e2]);
  assert.equal(log.length, 3, 'διπλό id δεν γράφεται ξανά');
  assert.deepEqual(safetySummary(log).byPlayer.p2, { name: 'Ελένη', stop: 0, pass: 1 });
});

test('14.0.0 · ενιαία όρια: check-in + αποθηκευμένα + φόρμα VIP', () => {
  assert.deepEqual(optOutsFromText('Όχι αλκοόλ και όχι γαργάλημα').sort(), ['alcohol', 'touch']);
  assert.deepEqual(optOutsFromText(''), []);
  const ids = combinedOptOuts({
    mg: { consent: { players: { a: { optOuts: ['camera'], confirmed: true } } } },
    player: { id: 'a', optOuts: ['night', 'bogus'] },
    vipAnswers: { boundaries: 'χωρίς χειροπέδες', activityPreferences: { questions: 'no' } },
  }).sort();
  assert.deepEqual(ids, ['camera', 'night', 'personal', 'restraint']);
});

test('14.0.0 · η κάρτα σέβεται τα όρια· αν καμία δεν ταιριάζει → Ελεύθερη κάρτα (PASS χωρίς ποινή)', () => {
  const deck = [{ name: 'Σφηνάκι', text: 'Πιες ένα σφηνάκι' }, { name: 'Χορός', text: 'Χόρεψε 20″' }];
  for (let i = 0; i < 20; i += 1) assert.equal(pickWithinLimits(deck, [['alcohol']]).name, 'Χορός');
  assert.equal(pickWithinLimits(deck, [['alcohol'], ['physical']]), SAFE_PASS_CARD);
  assert.ok(deck.includes(pickWithinLimits(deck, [])));
  assert.equal(pickWithinLimits([], [['alcohol']]), null);
});
