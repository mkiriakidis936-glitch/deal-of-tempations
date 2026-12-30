import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withSection, sectionUrl } from '../src/components/admin2/photoSlotsCore.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('22.0.0 · νέο Admin: 6 ενότητες, νέα σελίδες, όλα τα παλιά εργαλεία ανοίγουν', () => {
  const ad = read('src/pages/Admin.jsx');
  const groups = [...ad.slice(ad.indexOf('const NAV_GROUPS'), ad.indexOf('const TOOLS')).matchAll(/^ {4}label: '([^']+)'/gm)].map((m) => m[1]);
  for (const id of ['desk', 'mix', 'factory', 'expansions', 'deepclean']) assert.ok(!ad.includes(`{ id: '${id}', label:`), `28.0.0 · έφυγε ${id}`);
  assert.deepEqual(groups, ['Απόψε', 'Περιεχόμενο', 'Φωτογραφίες', 'Επιχείρηση']); // 25.0.0 · 4 ενότητες (ζητήθηκε) // 5.0 // premium: 4 ενότητες · 32.9.0 + 🖥️ Οθόνες
  for (const c of ['<TonightPage ', '<PlayersTonight ', '<ToolsPage ', '<AdminMedia ']) assert.ok(ad.includes(c), c);
  for (const c of ['<GameCatalog ', '<PhotoBoard ', '<AdminLights ']) assert.ok(!ad.includes(c), `28.0.0 · έφυγε ${c}`); // ένα σημείο για φωτογραφίες· φώτα εκτός μενού
  // 24.2.0 · Προχωρημένα: μόνο όσα κράτησε ο Μάριος· Στούντιο, Ζωντανό σόου, Παίκτριες & ρόλοι, Παραγωγή, Αυτόματη πρόσκληση, Κάρτα social, Ενδιαφέρον βγήκαν.
  for (const id of ['links', 'notifications', 'health']) { // 28.0.0 · av, gifts, statistics, invitations, versions, sessions αφαιρέθηκαν // 28.0.0 · χωρίς «Φώτα» και τη συντόμευση «Όλες οι θέσεις»
    assert.match(ad, new RegExp(`\\{ id: '${id}', label:`), `εργαλείο ${id}`);
    assert.match(ad, new RegExp(`case '${id}':`), `οθόνη ${id}`);
  }
  for (const id of ['studio', 'show', 'players', 'production', 'autoinvite', 'events', 'djlights', 'social', 'interest']) assert.doesNotMatch(ad, new RegExp(`case '${id}':`), `βγήκε ${id}`);
  assert.match(ad, /className=\{?[`"]admin-root a2/); // 7.1.0 · + φόντο Admin
  assert.doesNotMatch(ad, /AdminNav|AdminSessionBar|adm-shell|adm-sidebar/);
  assert.match(read('src/pages/admin-v2.css'), /#admin-root\.a2 \{/);
});

test('22.0.0 · φωτογραφία πάνω στο θέμα: γράφει στη θέση του παιχνιδιού (TV & κινητό) χωρίς να πειράζει τις άλλες', () => {
  const ov = { modeMedia: { deal_movie: { sections: [{ id: 'a', image: '/m/a.jpg' }], hero: '/h.jpg' } }, other: 1 };
  const next = withSection(ov, 'v21_c3_b_blind_tickle_tv', '/m/new.jpg');
  assert.equal(sectionUrl(next, 'v21_c3_b_blind_tickle_tv'), '/m/new.jpg');
  assert.equal(sectionUrl(next, 'a'), '/m/a.jpg');
  assert.equal(next.modeMedia.deal_movie.hero, '/h.jpg');
  assert.equal(next.other, 1);
  assert.equal(sectionUrl(withSection(next, 'a', ''), 'a'), '');
  assert.equal(ov.modeMedia.deal_movie.sections.length, 1, 'το αρχικό δεν αλλάζει');
});

test('22.0.0 · «Απόψε»: παρουσία κινητών και TV, Πρόβα (28.0.0: χωρίς «Όλο το παιχνίδι» / «Φωτογραφίες ανά θέμα»)', () => {
  const t = read('src/components/admin2/TonightPage.jsx');
  for (const s of ['player-presence', 'tv-presence', "withCode('/play')", "onNavigate('rehearsal')"]) assert.ok(t.includes(s), s);
  assert.ok(!fs.existsSync(new URL('../src/components/admin2/GameCatalog.jsx', import.meta.url)));
  assert.ok(!fs.existsSync(new URL('../src/components/admin2/PhotoBoard.jsx', import.meta.url)));
  assert.match(read('src/components/admin2/photoSlots.jsx'), /const save = useCallback/);
});
