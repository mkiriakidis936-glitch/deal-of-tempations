// 26.1.2 · έλεγχος όλου του κώδικα: κρατήσεις (αντίγραφο, ημερομηνίες), χώρος, Token, κρυφές κινήσεις, αναμονή, ποιο Tablet οδηγεί, παλιά υπολείμματα.
process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const { pool } = await import('../server/db.js');
const { sanitizePublicSession } = await import('../server/entities.js');
const { site23Routes, realDay, todayAthens } = await import('../server/site23.js');
const { driveLeaseRoutes } = await import('../server/driveLease.js');
const { requireAdmin } = await import('../server/auth.js');
const { buildBackup, restoreBackup } = await import('../server/backup.js');
const E = await import('../src/lib/campaignEngine.js');
const G = await import('../src/lib/movieGamesEngine.js');
const N = await import('../src/lib/newGames.js');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
after(() => pool.end());

// Ψεύτικη βάση για τις κρατήσεις (χωρίς σύνδεση, χωρίς server).
const db = new Map();
const realQuery = pool.query.bind(pool);
const fake = async (sql, args = []) => {
  if (/^SELECT id, data FROM site23_records/.test(sql)) return { rows: [...db.values()].filter((r) => r.kind === args[0]) };
  if (/^SELECT data FROM site23_records/.test(sql)) return { rows: [db.get(args[1])].filter((r) => r?.kind === args[0]) };
  if (/^INSERT INTO site23_records/.test(sql)) { db.set(args[0], { id: args[0], kind: args[1], data: JSON.parse(args[2]) }); return { rows: [] }; }
  return { rows: [] };
};
const call = async (router, method, path, req) => {
  const layer = router.stack.find((l) => l.route?.path === path && l.route.methods[method]);
  const out = { code: 200 };
  const res = { status(c) { out.code = c; return res; }, json(b) { out.body = b; return res; }, set() { return res; } };
  await layer.route.stack.at(-1).handle({ params: {}, body: {}, ...req }, res);
  return out;
};
const day = (n) => todayAthens(Date.now() + n * 864e5);

test('κρατήσεις: μόνο πραγματικές, μελλοντικές ημερομηνίες · αλλαγή ημερομηνίας χωρίς διπλή κράτηση', async () => {
  pool.query = fake;
  try {
    assert.equal(realDay('2026-99-99'), false); assert.equal(realDay('2026-02-31'), false); assert.equal(realDay('2028-02-29'), true);
    const r = site23Routes();
    const book = (date) => call(r, 'post', '/booking', { body: { experience: 'classic', date, name: 'Α', email: 'a@b.gr', adult: true, size: 5 } });
    assert.equal((await book('2026-99-99')).code, 400);
    assert.equal((await book(day(-3))).code, 400);
    const a = await book(day(20)); const b = await book(day(25));
    assert.equal(a.code, 200); assert.equal(b.code, 200); assert.equal((await book(day(20))).code, 409);
    const id = a.body.code;
    db.get(id).data.members = [{ token: 't', reminded: ['d7', 'd1'] }];
    const patch = (body) => call(r, 'patch', '/admin/booking/:code', { params: { code: id }, body });
    assert.equal((await patch({ date: day(25) })).code, 409);
    assert.equal((await patch({ date: '2026-13-01' })).code, 400);
    assert.equal((await patch({ date: day(24), days: 2 })).code, 409);
    assert.equal(db.get(id).data.date, day(20));
    const ok = await patch({ date: day(22) });
    assert.equal(ok.code, 200); assert.equal(ok.body.date, day(22)); assert.deepEqual(ok.body.members[0].reminded, []);
    db.get(id).data.members[0].reminded = ['d7'];
    assert.deepEqual((await patch({ arrival: '21:00' })).body.members[0].reminded, ['d7']);
  } finally { pool.query = realQuery; }
});

test('αντίγραφο ασφαλείας: οι κρατήσεις μπαίνουν και επανέρχονται · παλιό αντίγραφο δεν τις αγγίζει', async () => {
  const bookings = [{ id: 'DOT-1', kind: 'booking', data: { date: day(5) } }, { id: day(9), kind: 'block', data: {} }];
  const seen = [];
  const connect = pool.connect;
  pool.query = async () => ({ rows: [{ records: [], villas: [], experiences: [], bookings }] });
  pool.connect = async () => ({ query: async (sql, args) => { seen.push([sql, args]); return { rows: [] }; }, release() {} });
  try {
    const data = await buildBackup();
    assert.deepEqual(data.bookings, bookings);
    await restoreBackup(data, 'replace');
    assert.equal(seen.filter(([s]) => /DELETE FROM site23_records/.test(s)).length, 1);
    assert.deepEqual(seen.filter(([s]) => /INSERT INTO site23_records/.test(s)).map(([, a]) => a[0]), ['DOT-1', day(9)]);
    seen.length = 0;
    const { bookings: _b, ...old } = data;
    await restoreBackup(old, 'replace');
    assert.equal(seen.some(([s]) => /site23_records/.test(s)), false);
    await assert.rejects(restoreBackup({ ...data, bookings: [{ id: 'x', kind: 'άλλο', data: {} }] }, 'merge'), /κρατήσεων/);
  } finally { pool.query = realQuery; pool.connect = connect; }
});

test('χώρος: αναφορές και από τα 365 & τις κρατήσεις, σβήνονται και οι ελαφριές εκδόσεις', () => {
  const src = read('server/storage.js');
  assert.match(src, /data::text FROM experience365/); assert.match(src, /data::text FROM site23_records/);
  assert.match(src, /await removeVariants\(name\)/); assert.match(read('server/index.js'), /manager\(app,UPLOAD_DIR[^\n]*removeVariants\)/);
});

test('με 1 Token δεν γίνεται πληρωμή · με 2 μένει 1', () => {
  const cg = (t) => ({ act: 0, log: [], history: [], players: { a: { points: 9, loot: 0, tokens: t, wanted: 0, zones: 0, flags: { noVote: true }, state: {} }, b: { points: 9, loot: 0, tokens: 3, wanted: 0, zones: 0, flags: {}, state: {} } } });
  const chain = (t) => ({ ...cg(t), ng: { id: 'chain', phase: 'ring', idx: 0, holder: 'a' } });
  const spin = (t) => ({ ...cg(t), ng: { id: 'spin', phase: 'card', target: 'a' } });
  assert.equal(G.buyBackVote(cg(1), 'a').players.a.flags.noVote, true);
  const v = G.buyBackVote(cg(2), 'a'); assert.equal(v.players.a.flags.noVote, false); assert.equal(E.statsOf(v, 'a').tokens, 1);
  assert.equal(N.chainChoice(chain(1), 'a', 'token', 'b').ng.holder, 'a');
  const c = N.chainChoice(chain(2), 'a', 'token', 'b'); assert.equal(c.ng.holder, 'b'); assert.equal(E.statsOf(c, 'a').tokens, 1);
  assert.equal(N.spinChoice(spin(1), 'a', 'token').ng.phase, 'card');
  const s = N.spinChoice(spin(2), 'a', 'token'); assert.equal(s.ng.result, 'token'); assert.equal(E.statsOf(s, 'a').tokens, 1);
});

test('κρυφές κινήσεις δεν φεύγουν στα κινητά των άλλων', () => {
  const rec = { id: 's', sessionCode: 'ABC', state: { players: [{ id: 'a' }, { id: 'b' }], polls: { lockx: { at: 1, list: [{ pid: 'a', kind: 'sab' }] }, bachp: { at: 1, decl: { a: 'Κόκκινο|Χ', b: 'Μαύρο|Ψ' } } }, mg: { cg: { players: {} } } } };
  const mine = sanitizePublicSession(rec, 'a').state.polls;
  assert.equal(mine.lockx, undefined); assert.deepEqual(mine.bachp.decl, { a: 'Κόκκινο|Χ', b: true });
  assert.deepEqual(sanitizePublicSession(rec).state.polls.bachp.decl, { a: true, b: true });
  assert.equal(rec.state.polls.lockx.list.length, 1);
});

test('μόνο Admin παίρνει την οδήγηση του Tablet', () => {
  const layer = driveLeaseRoutes().stack.find((l) => l.route?.path === '/');
  assert.equal(layer.route.stack[0].handle, requireAdmin);
  const src = read('src/lib/useTabLeader.js'); // όταν κλείνει, αφήνει την άδεια με τη σύνδεση Admin
  assert.match(src, /keepalive: true[^\n]*Authorization[^\n]*release: true/); assert.doesNotMatch(src, /navigator\.sendBeacon/);
});

test('αναμονή στα κινητά: η φωτογραφία κερδίζει το γενικό φόντο', () => {
  assert.match(read('src/components/play/WaitingRoom.jsx'), /`:root:not\(:has\(#admin-root\)\) \.ui-page\.dot-lobby\{background-image:/);
});

test('παλιά υπολείμματα: επιτεύγματα παλιών παιχνιδιών και εξαγορά που δεν γινόταν ποτέ έφυγαν', () => {
  assert.equal(existsSync(new URL('../src/data/achievements.js', import.meta.url)), false);
  assert.doesNotMatch(read('src/pages/Tablet.jsx'), /collectAwards|awardAchievements/);
  for (const p of ['server/entities.js', 'src/lib/movieActions.js']) assert.doesNotMatch(read(p), /cg_buyout/);
  assert.equal(E.buyout, undefined);
});
