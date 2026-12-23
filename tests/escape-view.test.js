import test from 'node:test';
import assert from 'node:assert/strict';
import { startEscape, escAct, pauseEscape, timeLeft } from '../src/escape/engine.js';
import { publicEscape } from '../server/escapeView.js';
import { holdClocks } from '../server/holdClocks.js';

const def = {
  id: 'd', name: 'Δοκιμή', start: 'r1', minutes: 10, hintsMax: 3, outcomes: [{ id: 'win', name: 'Απόδραση' }], scoring: { solve: 10 },
  rooms: [
    { id: 'r1', name: 'Σαλόνι', photo: '/a.jpg', spots: [{ id: 's1', action: 'item', ref: 'k', x: 1, y: 1, w: 5, h: 5 }, { id: 's2', action: 'text', needs: 'k', text: 'ΜΥΣΤΙΚΟ-ΣΗΜΕΙΟ' }] },
    { id: 'r2', name: 'ΜΥΣΤΙΚΟ-ΔΩΜΑΤΙΟ', spots: [] },
  ],
  items: [{ id: 'k', name: 'ΜΥΣΤΙΚΟ-ΚΛΕΙΔΙ', kind: 'key', combine: { with: 'z', gives: 'q' } }],
  puzzles: [
    { id: 'p1', title: 'Κωδικός', type: 'code', lock: 'safe', prompt: 'Βρες τον', answer: '58213', hints: ['ΜΥΣΤΙΚΟ-ΒΟΗΘΕΙΑ'], split: [{ dev: 'p1', text: 'ΓΙΑ-ΠΡΩΤΗ' }, { dev: 'p2', text: 'ΓΙΑ-ΔΕΥΤΕΡΗ' }, { dev: 'tv', text: 'ΓΙΑ-TV' }] },
    { id: 'p2', title: 'QR', type: 'qr', data: { codes: ['ΜΥΣΤΙΚΟ-QR', 'άλφα'] } },
    { id: 'p3', title: 'Διαφορές', type: 'diff', data: { spots: [{ x: 77.7, y: 1, w: 2, h: 2 }, { x: 5, y: 5, w: 2, h: 2 }] } },
    { id: 'p4', title: 'Μήνυμα', type: 'message', answer: 'x', data: { tool: 'k', hidden: 'ΜΥΣΤΙΚΟ-ΜΗΝΥΜΑ' } },
    { id: 'p5', title: 'Κλειδί', type: 'code', lock: 'key', needItems: ['k'], prompt: 'ΜΥΣΤΙΚΟ-ΕΚΦΩΝΗΣΗ', answer: '58213', final: 'win' },
  ],
};
const game = () => startEscape({ players: { a: { points: 0 }, b: { points: 0 }, c: { points: 0 } } }, { d: def }, [{ id: 't1', name: '1', pids: ['a', 'b'], def: 'd' }, { id: 't2', name: '2', pids: ['c'], def: 'd' }], 1000);

test('Escape: καμία λύση δεν φτάνει σε κινητό ή TV', () => {
  const cg = game();
  for (const who of ['a', 'b', 'c', 'x', null]) {
    const text = JSON.stringify(publicEscape(cg.escRoom, who));
    for (const no of ['58213', 'ΜΥΣΤΙΚΟ', '77.7', 'combine', 'needs"']) assert.ok(!text.includes(no), `${who}: ${no}`);
  }
  const a = publicEscape(cg.escRoom, 'a');
  assert.deepEqual(Object.keys(a.runs), ['t1']);
  assert.deepEqual(a.defs.d.puzzles[0].split.map((s) => s.text), ['ΓΙΑ-ΠΡΩΤΗ']);
  assert.equal(a.defs.d.puzzles[0].len, 5);
  assert.equal(a.defs.d.puzzles[1].data.codes.length, 2);
  assert.equal(a.defs.d.puzzles[2].data.spots.length, 2);
  const tv = publicEscape(cg.escRoom, null);
  assert.deepEqual(Object.keys(tv.runs), ['t1', 't2']);
  assert.deepEqual(tv.defs.d.puzzles[0].split.map((s) => s.text), ['ΓΙΑ-TV']);
  assert.equal(cg.escRoom.defs.d.puzzles[0].answer, '58213', 'το Tablet κρατά τη λύση');
});

test('Escape: ό,τι βρίσκει η ομάδα εμφανίζεται, και λύνεται ως το τέλος', () => {
  let cg = game();
  const go = (pid, a) => { const r = escAct(cg, pid, a, 2000); cg = r.cg; return r.ok; };
  assert.ok(go('a', { op: 'tap', room: 'r1', spot: 's1' }));
  assert.ok(go('b', { op: 'hint', puzzle: 'p1' }));
  assert.ok(go('b', { op: 'scan', code: 'ΑΛΦΑ' }));
  const d = publicEscape(cg.escRoom, 'b').defs.d;
  assert.equal(d.items[0].name, 'ΜΥΣΤΙΚΟ-ΚΛΕΙΔΙ');
  assert.deepEqual(d.puzzles[0].hints, ['ΜΥΣΤΙΚΟ-ΒΟΗΘΕΙΑ']);
  assert.deepEqual(d.puzzles[1].data.codes, ['', 'αλφα']);
  assert.equal(d.puzzles[3].data.hidden, 'ΜΥΣΤΙΚΟ-ΜΗΝΥΜΑ');
  assert.equal(d.rooms[0].spots[1].text, 'ΜΥΣΤΙΚΟ-ΣΗΜΕΙΟ');
  assert.equal(d.puzzles[4].prompt, 'ΜΥΣΤΙΚΟ-ΕΚΦΩΝΗΣΗ');
  assert.ok(!JSON.stringify(publicEscape(cg.escRoom, 'c')).includes('ΜΥΣΤΙΚΟ'), 'η άλλη ομάδα δεν βλέπει τίποτα');
  assert.equal(go('a', { op: 'answer', puzzle: 'p1', value: 'key' }), false);
  assert.ok(go('a', { op: 'answer', puzzle: 'p5', value: 'key' }));
  assert.equal(cg.escRoom.runs.t1.outcome, 'win');
});

test('Escape: στο ΣΤΟΠ ο χρόνος παγώνει και συνεχίζει από εκεί που έμεινε', () => {
  const live = { mg: { stop: false, cg: game() } };
  const left = timeLeft(live.mg.cg.escRoom.runs.t1, 61_000);
  let s = holdClocks(live, { ...live, mg: { ...live.mg, stop: true } }, 61_000);
  assert.equal(s.mg.cg.escRoom.status, 'paused');
  // παλιό αντίγραφο από το Tablet μέσα στο ΣΤΟΠ δεν ξαναξεκινά τον χρόνο
  s = holdClocks(s, { ...s, mg: { stop: true, cg: live.mg.cg } }, 90_000);
  assert.equal(timeLeft(s.mg.cg.escRoom.runs.t1, 90_000), left);
  const back = holdClocks(s, { ...s, mg: { ...s.mg, stop: false } }, 500_000);
  assert.equal(back.mg.cg.escRoom.status, 'running');
  assert.equal(timeLeft(back.mg.cg.escRoom.runs.t1, 500_000), left);
  // παύση της διοργανώτριας μένει παύση και μετά το ΣΤΟΠ
  const own = { mg: { stop: false, cg: pauseEscape(game(), 5000) } };
  const t = holdClocks(own, { mg: { ...own.mg, stop: true } }, 6000);
  assert.equal(holdClocks(t, { ...t, mg: { ...t.mg, stop: false } }, 7000).mg.cg.escRoom.status, 'paused');
});
