// 28.0.0 · Ομάδα Α: Φωνή παρουσιαστή, DJ Κονσόλα, Μοντάζ φινάλε.
import test from 'node:test';
import assert from 'node:assert/strict';
import { announceKey, announcerLine, leadLine } from '../src/lib/announcer.js';
import { DJ_PADS, djPad, djFresh, djPress, sayPatch } from '../src/lib/djDeck.js';
import { montageSlides } from '../src/lib/nightMontage.js';
import { soundscapeKey } from '../src/lib/soundscape.js';

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];
const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
const say = (before, after) => announcerLine(announceKey(before), after, nameOf);

test('φωνή: κάρτα, δοκιμασία (αρχή και αποτέλεσμα)', () => {
  const base = { status: 'active', act: 0 };
  assert.match(say(base, { ...base, card: { id: 'who', at: 5, pid: 'a' } }), /Κάρτα για την Άννα: Ποια το είπε/);
  const started = { ...base, trial: { id: 'shoe', at: 7, pid: 'b' } };
  assert.match(say(base, started), /Βίκυ, σειρά σου! Βγάλσιμο/);
  assert.match(say(started, { ...base, trial: { ...started.trial, done: true, outcome: 'win' } }), /Τα κατάφερε! Μπράβο Βίκυ/);
  assert.match(say(started, { ...base, trial: { ...started.trial, done: true, outcome: 'lose' } }), /πληρώνει την ποινή/);
});

test('φωνή: αφίσα, Μάχη Κινητών, Τελικός Εχθρός, ανατροπή', () => {
  const base = { status: 'active', act: 0 };
  assert.match(say(base, { ...base, wantedPoster: { pid: 'a', at: 9 } }), /Καταζητείται! Άννα/);
  assert.match(say(base, { ...base, battle: { kind: 'tap', at: 3 } }), /Μάχη Κινητών! Ποια πατάει/);
  const boss = { ...base, boss: { at: 4 } };
  assert.match(say(base, boss), /Τελικός Εχθρός εμφανίστηκε/);
  assert.match(say(boss, { ...base, boss: { at: 4, doneAt: 9, won: true } }), /έπεσε/);
  assert.equal(leadLine('a', 'b', nameOf), 'Ανατροπή! Βίκυ, μόλις πέρασες στην πρώτη θέση!');
  assert.equal(leadLine('a', 'a', nameOf), null);
  assert.equal(leadLine(null, 'a', nameOf), null);
});

test('φωνή: ίδια κατάσταση δεν ξαναλέει τίποτα', () => {
  const s = { status: 'active', act: 0, card: { id: 'who', at: 5, pid: 'a' } };
  assert.equal(say(s, s), null);
});

test('DJ Κονσόλα: κουμπιά, φρέσκο πάτημα, «Πες στην TV»', () => {
  assert.ok(DJ_PADS.length >= 10);
  assert.equal(new Set(DJ_PADS.map((p) => p.id)).size, DJ_PADS.length);
  assert.deepEqual(djPress('airhorn', 100), { dj: { id: 'airhorn', at: 100 } });
  assert.deepEqual(djPress('nope', 100), {});
  assert.ok(djFresh({ id: 'airhorn', at: 1000 }, 3000));
  assert.ok(!djFresh({ id: 'airhorn', at: 1000 }, 9000));
  assert.ok(!djFresh({ id: 'nope', at: 1000 }, 1000));
  assert.equal(djPad('party').icon, '🎉');
  assert.deepEqual(sayPatch('  Γεια   σας  ', 5), { say: { text: 'Γεια σας', at: 5 } });
  assert.deepEqual(sayPatch('   '), {});
  assert.equal(sayPatch('x'.repeat(300)).say.text.length, 220);
});

test('μοντάζ: σέλφι με σειρά κατάταξης, μετά Paparazzi και στιγμές, χωρίς διπλά', () => {
  const selfieOf = (id) => ({ a: 'sa.jpg', b: 'sb.jpg' })[id] || '';
  const rank = [{ id: 'b', name: 'Βίκυ', score: 30 }, { id: 'a', name: 'Άννα', score: 20 }];
  const snaps = [{ url: 's2.jpg', at: 2, by: 'a', trial: { pid: 'b' } }, { url: 's1.jpg', at: 1, by: 'b', trial: { pid: 'a' } }];
  const cg = { log: [{ t: 1, text: '✅ Βίκυ · Βγάλσιμο' }, { t: 2, text: 'κάτι άλλο' }] };
  const out = montageSlides(cg, players, { snaps, selfieOf, rank });
  assert.equal(out[0].url, 'sb.jpg');
  assert.match(out[0].caption, /👑 Βίκυ · 1η θέση · 30 πόντοι/);
  assert.equal(out[1].url, 'sa.jpg');
  assert.equal(out[2].url, 's1.jpg'); // πρώτη τραβηγμένη πρώτη
  assert.match(out[2].caption, /Η Άννα σε δοκιμασία · φωτό: Βίκυ/);
  assert.ok(out.some((s) => s.kind === 'moment' && /Βγάλσιμο/.test(s.caption)));
  assert.deepEqual(montageSlides({}, players, {}), []);
});

test('29.3.0 · η μουσική ΔΕΝ σωπαίνει στους τίτλους τέλους', () => {
  assert.equal(soundscapeKey({ status: 'finale', finaleAt: 1000 }, 'classic', 2000), 'finale');
  assert.equal(soundscapeKey({ status: 'finale', finaleAt: 1000 }, 'classic', 50000), null); // 30.5.0 · στους τίτλους τέλους μόνο η μουσική του μοντάζ
});
