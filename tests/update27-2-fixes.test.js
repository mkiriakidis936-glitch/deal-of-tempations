import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { startEscape, holdForTies, resumeEscape, escAct, expire, ctlSolve, timeLeft } from '../src/escape/engine.js';
import { applyLinks } from '../src/escape/links.js';
import { lockedCount } from '../src/escape/bound.js';
import { endBound, losersOf, nextLoser, spinNextLoser } from '../src/escape/boundEnd.js';

registerHooks({
  resolve(s, c, next) {
    if (!s.startsWith('@/')) return next(s, c);
    const base = new URL(`../src/${s.slice(2)}`, import.meta.url).href;
    const hit = ['', '.js', '.jsx', '/index.js'].map((e) => base + e).find((u) => /\.\w+$/.test(u) && existsSync(new URL(u)));
    return next(hit || base, c);
  },
});
const { boundScene, boundRun } = await import('../src/escape/boundArt.js');

const def = (bound) => ({ id: 'd', name: 'Δοκιμή', start: 'r1', minutes: 10, teams: 1, rooms: [{ id: 'r1', name: 'Σαλόνι' }], items: [], outcomes: [{ id: 'win', name: 'Νίκη' }, { id: 'lose', name: 'Ήττα' }],
  puzzles: [{ id: 'p1', title: 'Α', type: 'code', answer: '11' }, { id: 'p2', title: 'Β', type: 'code', answer: '22', final: 'win' }], bound });
const people = [{ id: 'a' }, { id: 'b' }];
const team = (id, pids) => ({ id, name: id, pids, def: 'd' });
const game = (bound = { on: true, per: 2 }) => startEscape({ players: { a: { points: 0 }, b: { points: 0 } } }, { d: def(bound) }, [team('t1', ['a', 'b'])], 1000);

test('27.2.0 · ο χρόνος ξεκινά αφού δεθούν όλες', () => {
  let cg = holdForTies(game(), people, 1000);
  assert.equal(cg.escRoom.status, 'paused'); assert.equal(cg.escRoom.tying, true);
  assert.equal(timeLeft(cg.escRoom.runs.t1, 300000), 600000);
  cg = resumeEscape(cg, 300000);
  assert.equal(cg.escRoom.tying, false); assert.equal(cg.escRoom.status, 'running');
  assert.equal(timeLeft(cg.escRoom.runs.t1, 300000), 600000);
  assert.equal(holdForTies(game({ on: false }), people, 1000).escRoom.status, 'running', 'χωρίς δεσίματα όπως πριν');
  assert.equal(holdForTies(game(), [{ id: 'a', bot: true }], 1000).escRoom.status, 'running', 'πρόβα με εικονικές: αμέσως');
});

test('27.2.0 · Escape που ανοίγει μόνο του (μαραθώνιος): μένει σε παύση ώσπου να δεθούν', () => {
  const cg0 = { status: 'active', format: 'h48', act: 0, players: { a: {}, b: {} } };
  const links = { marathon: { enabled: true, room: 'd' } };
  const cg = applyLinks(cg0, people, links, [def({ on: true, per: 1 })], 1000);
  assert.equal(cg.escRoom.tying, true);
  assert.equal(applyLinks(cg, people, links, [def({ on: true, per: 1 })], 2000).escRoom.status, 'paused');
  assert.equal(applyLinks({ ...cg0 }, people, links, [def()], 1000).escRoom.status, 'running');
});

test('27.2.0 · ο Τροχός που τρέχει δεν σβήνεται και όποια είναι ελεύθερη μένει έξω', () => {
  const cg = endBound(game(), 5000);
  const first = cg.wheel;
  assert.equal(spinNextLoser(cg, 6000), cg);
  assert.equal(cg.wheel, first);
  const busy = endBound({ ...game(), wheel: { id: 1, pid: 'b', done: false } }, 5000);
  assert.equal(busy.wheel.id, 1); assert.deepEqual(busy.escBound.spun, []); assert.ok(nextLoser(busy));
  const g = game(); const free = { ...g, players: { ...g.players, a: { ...g.players.a, flags: { free: true } } } };
  assert.deepEqual(losersOf(free), ['b']);
});

test('27.2.0 · φωτογραφία φάσης: «Λήξη χρόνου» μόνο όταν τέλειωσε ο χρόνος · πολλές ομάδες', () => {
  let cg = escAct(game(), 'a', { op: 'answer', puzzle: 'p2', value: '22' }, 2000).cg;
  assert.equal(cg.escRoom.runs.t1.outcome, 'win');
  assert.equal(boundScene(cg.escRoom.bound, cg.escRoom.runs.t1, 0), 2);
  cg = expire(game(), 700000);
  assert.equal(boundScene(cg.escRoom.bound, cg.escRoom.runs.t1, 0), 6);
  const e = { teams: [{ id: 'x' }, { id: 'y' }], runs: { x: { outcome: 'win' }, y: { outcome: null, left: 5 } } };
  assert.equal(boundRun(e, (r) => r.left), e.runs.y);
});

test('27.2.0 · λύση από το Tablet: ανοίγει δέσιμο της πιο δεμένης', () => {
  let cg = escAct(game(), 'b', { op: 'answer', puzzle: 'p1', value: '11' }, 2000).cg;
  cg = startEscape(cg, { d: def({ on: true, per: 2 }) }, [team('t1', ['a', 'b'])], 1000);
  const b = cg.escRoom.bound; b.players.a.locks[0].open = true;
  cg = ctlSolve(cg, 't1', 'p1', 3000);
  assert.equal(lockedCount(cg.escRoom.bound, 'a'), 1); assert.equal(lockedCount(cg.escRoom.bound, 'b'), 1);
});

test('27.2.0 · αριθμοί prompt #1–#52, κανονικές & καλοκαιρινές', () => {
  const P = JSON.parse(readFileSync(new URL('../src/data/promptIndex.json', import.meta.url), 'utf8'));
  for (const f of ['27.2.0_PROMPTS_ΔΕΜΕΝΕΣ_ESCAPE', '27.2.0_PROMPTS_ΔΕΜΕΝΕΣ_ESCAPE_SUMMER']) {
    const i = P.files.indexOf(f); assert.ok(i > 0, f);
    const nums = Object.entries(P.map).filter(([k, v]) => v[0] === i && k.endsWith('.jpg')).map(([, v]) => v[1]).sort((x, y) => x - y);
    assert.deepEqual(nums, Array.from({ length: 52 }, (_, n) => n + 1));
  }
  const media = readFileSync(new URL('../src/data/modes/movieMedia.js', import.meta.url), 'utf8');
  assert.match(media, /esc_bs_\$\{i \+ 1\}_16x9\.jpg/);
  assert.ok(P.map['esc_bs_8.jpg'] && P.map['esc_bp_w2_chair_16x9.jpg'] && P.map['esc_bu_w2_cuffs_summer_16x9.jpg']);
});
