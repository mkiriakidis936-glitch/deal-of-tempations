import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
const G = await import('../src/lib/gifts.js');
const { WHEELS } = await import('../src/data/modes/movieGames.js');
const { WHEEL_PHOTO, SHOE_STYLES } = await import('../src/data/modes/movieMedia.js');
const { sanitizePublicSession } = await import('../server/entities.js');
const { planSlotLinks, staleDuplicates } = await import('../src/lib/mediaManifestCore.js');

const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γιώτα' }];
const prefs = { a: { size: 37, styles: ['fluffy'], colors: ['ροζ'], heel: 'flat', never: 'πλατφόρμες' }, b: { size: 39, styles: ['thong', 'chain'], colors: ['μαύρο'], heel: 'high', never: '' }, c: { size: 38, styles: ['braided'], colors: ['γαλάζιο'], heel: 'low', never: '' } };

test('20.0.0 · Δώρα: 3 κουτιά ΜΟΝΟ στο νούμερό της, πρώτα όσα ταιριάζουν στο στυλ/όνομα', () => {
  const list = [{ id: 1, title: 'x', size: '39', style: 'thong' }, { id: 2, title: 'y', size: '37' }, { id: 3, title: 'z', size: '' }, { id: 4, title: 'w', size: '39', forName: 'άννα' }, { id: 5, title: 'v', size: '39', used: true }, { id: 6, title: 'u', size: '39', forName: 'Βίκυ' }];
  const opts = G.pickOptions(list, prefs.b, 'Βίκυ', () => 0);
  assert.deepEqual(opts.map((o) => o.giftId), [6, 1, 3]);
  assert.equal(G.pickOptions(list, null, 'Βίκυ').length, 1); // χωρίς νούμερο: μόνο «για όλες»
});

test('20.0.0 · Γυάλινο γοβάκι / Ποια από εμάς: μία σωστή, πόντοι 3 / 1', () => {
  const q = G.makeWhoQuestion('q', players, prefs, { rng: () => 0, now: 1 });
  assert.ok(q && q.answer && q.q.includes('εμάς'));
  const s = G.makeWhoQuestion('shoe', players, prefs, { rng: () => 0, now: 1 });
  assert.ok(s.style && s.q.includes('γοβάκι'));
  const w = G.scoreWho({ answer: 'b' }, { a: { c: 'b', t: 5 }, c: { c: 'b', t: 3 }, b: { c: 'a', t: 1 } });
  assert.deepEqual(w, [{ pid: 'c', pts: 3 }, { pid: 'a', pts: 1 }]);
  assert.equal(G.makeWhoQuestion('q', players.slice(0, 1), prefs), null);
});

test('20.0.0 · 4ος Τροχός: 17 ποινές με φωτογραφία, 6 στυλ παπουτσιών', () => {
  const w4 = WHEELS.find((w) => w.id === 4);
  assert.equal(w4.items.length, 28); // 32.9.2 · + Σούβλα · 25.0.1 · + 9 νέες στάσεις · 26.1.2 · + Δοκός
  for (const it of w4.items) assert.ok(WHEEL_PHOTO[it.id], `${it.id} χωρίς φωτογραφία`);
  assert.equal(SHOE_STYLES.length, 6);
});

test('20.0.0 · Ιδιωτικότητα: απαντήσεις δώρου μόνο στην ίδια, κλειστά κουτιά, κρυφή απάντηση ερώτησης', () => {
  const rec = sanitizePublicSession({ state: { players, giftPrefs: prefs, giftPick: { pid: 'a', at: 1, options: [{ giftId: 1, title: 'x' }], chosen: null }, mg: { cg: { whoq: { at: 1, q: 'q', answer: 'b', revealed: false } } }, polls: { whoq: { at: 1, votes: { a: { c: 'b' }, c: { c: 'a' } } } } } }, 'c');
  assert.deepEqual(Object.keys(rec.state.giftPrefs), ['c']);
  assert.equal(rec.state.mg.cg.whoq.answer, undefined);
  assert.equal(rec.state.polls.whoq.n, 2);
  assert.deepEqual(Object.keys(rec.state.polls.whoq.votes), ['c']);
});

test('20.0.0 · Φωτογραφίες: το ΝΕΟΤΕΡΟ αρχείο με το ίδιο όνομα παίρνει τη θέση· τα παλιά διπλά βρίσκονται', () => {
  const lib = [{ name: 'aaaaaaa-111111-site-hero.jpg', url: '/m/old', kind: 'image', modified: 1 }, { name: 'bbbbbbb-222222-site-hero.jpg', url: '/m/new', kind: 'image', modified: 9 }];
  assert.deepEqual(planSlotLinks([{ id: 's', filename: 'site_hero.jpg', url: '/m/old', status: 'ok' }], lib).map((x) => x.file.url), ['/m/new']);
  assert.deepEqual(staleDuplicates([{ id: 's', filename: 'site_hero.jpg', url: '/m/new', status: 'ok' }], lib).map((f) => f.url), ['/m/old']);
});

test('20.0.0 · Server: ερωτηματολόγιο, νέες ψηφοφορίες, ψήφος κοινού LIVE, Ντουλάπα μόνο για Admin', () => {
  const ent = fs.readFileSync('server/entities.js', 'utf8');
  assert.match(ent, /r\.post\('\/gift-prefs'/);
  assert.match(ent, /'stop', 'look', 'whoq'/);
  assert.match(ent, /ADMIN_ONLY_SETTINGS = new Set\(\[[^\n]*'gift_wardrobe'/); // τα παλιά στοιχεία μένουν μόνο στο Admin
  assert.match(fs.readFileSync('server/camera.js', 'utf8'), /\/live\/:token\/fan/);
});
