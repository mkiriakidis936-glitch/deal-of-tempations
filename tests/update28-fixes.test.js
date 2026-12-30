import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
const { sanitizePublicSession, validatePlayerPatch } = await import('../server/entities.js');
const { canMove } = await import('../src/movie28/tableObjects.js');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('28.0.0 · οι κωδικοί δώρων μένουν μόνο στο Admin', () => {
  const line = read('server/entities.js').split('\n').find((l) => l.includes('ADMIN_ONLY_SETTINGS = '));
  for (const k of ['admin_gift_vault', 'gift_wardrobe', 'admin_factory_v15']) assert.ok(line.includes(`'${k}'`), k);
});

test('28.0.0 · υποθετική συνέχεια: κλειστές βαλίτσες χωρίς περιεχόμενο στα κινητά', () => {
  const boxes = [{ no: 1, open: true, label: 'A', value: 1 }, { no: 2, open: false, label: 'ΚΡΥΦΟ', value: 9 }];
  const s = sanitizePublicSession({ state: { players: [{ id: 'a' }], mg: { cg: { players: {}, dond: { pid: 'a', status: 'deal', boxes, hypo: { status: 'open', boxes, offers: [] } } } } } }, 'a');
  assert.deepEqual(s.state.mg.cg.dond.hypo.boxes, [boxes[0], { no: 2, open: false }]);
  assert.ok(!JSON.stringify(s).includes('ΚΡΥΦΟ'));
});

test('28.0.0 · Escape: γεμάτος πίνακας αποθηκεύεται, κομμάτια μόνο της ομάδας', () => {
  const st = { players: [{ id: 'a' }], mg: {} };
  const p = (value) => ({ mg: { playerAction: { playerId: 'a', type: 'cg_esc', value, at: 1 } } });
  assert.equal(validatePlayerPatch(st, p({ op: 'board', board: { notes: ['x'.repeat(9000)] } }), 'a'), true);
  assert.equal(validatePlayerPatch(st, p({ op: 'answer', value: 'x'.repeat(9000) }), 'a'), false);
  assert.match(read('src/escape/Board.jsx'), /shown\(x, team, r\)/);
  for (const f of ['Phone', 'TV', 'Control']) assert.doesNotMatch(read(`src/escape/${f}.jsx`), /<EvidenceBoard d=\{d\} r=\{r\} board/);
});

test('28.0.0 · η τελευταία Μάρκα δεν επιστρέφει στο τραπέζι', () => {
  const cg = (tokens) => ({ players: { a: { tokens } } });
  assert.equal(canMove(cg(1), 'token', 'a', 'back'), false); assert.equal(canMove(cg(2), 'token', 'a', 'back'), true);
});

test('28.0.0 · χωρίς νεκρούς συνδέσμους · αριθμοί prompt #1–#13', () => {
  for (const f of ['src/components/forms/FormKit.jsx', 'src/pages/PublicForms.jsx', 'server/index.js']) assert.doesNotMatch(read(f), /["']\/scan["']/, f);
  assert.doesNotMatch(read('src/components/admin2/UniversalPreview.jsx') + read('src/components/admin/AdminLinks.jsx'), /\/vip\//);
  const P = JSON.parse(read('src/data/promptIndex.json'));
  for (const [f, x] of [['28.0.0_PROMPTS_ΒΑΛΙΤΣΕΣ_DEAL', ''], ['28.0.0_PROMPTS_ΒΑΛΙΤΣΕΣ_DEAL_SUMMER', '_summer']]) {
    const i = P.files.indexOf(f);
    assert.deepEqual(P.map[`deal_case_freedom${x}_16x9.jpg`], [i, 1]); assert.deepEqual(P.map[`deal_case_m3${x}_16x9.jpeg`], [i, 13]);
  }
});
