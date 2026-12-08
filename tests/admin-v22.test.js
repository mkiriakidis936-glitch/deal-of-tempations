import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withSection, sectionUrl } from '../src/components/admin2/photoSlotsCore.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('22.0.0 · νέο Admin: 6 ενότητες, νέα σελίδες, όλα τα παλιά εργαλεία ανοίγουν', () => {
  const ad = read('src/pages/Admin.jsx');
  const groups = [...ad.slice(ad.indexOf('const NAV_GROUPS'), ad.indexOf('const TOOLS')).matchAll(/^ {4}label: '([^']+)'/gm)].map((m) => m[1]);
  assert.deepEqual(groups, ['Απόψε', 'Παίκτριες', 'Περιεχόμενο', 'Σύστημα']); // premium: 4 ενότητες
  for (const c of ['<TonightPage ', '<PlayersTonight ', '<GameCatalog ', '<PhotoBoard ', '<ToolsPage ']) assert.ok(ad.includes(c), c);
  // 24.2.0 · Προχωρημένα: μόνο όσα κράτησε ο Μάριος· Στούντιο, Ζωντανό σόου, Παίκτριες & ρόλοι, Παραγωγή, Αυτόματη πρόσκληση, Κάρτα social, Ενδιαφέρον βγήκαν.
  for (const id of ['links', 'lights', 'av', 'gifts', 'notifications', 'statistics', 'invitations', 'events', 'media', 'versions', 'sessions', 'health']) {
    assert.match(ad, new RegExp(`\\{ id: '${id}', label:`), `εργαλείο ${id}`);
    assert.match(ad, new RegExp(`case '${id}':`), `οθόνη ${id}`);
  }
  for (const id of ['studio', 'show', 'players', 'production', 'autoinvite', 'social', 'interest']) assert.doesNotMatch(ad, new RegExp(`case '${id}':`), `βγήκε ${id}`);
  assert.match(ad, /className="admin-root a2"/);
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

test('22.0.0 · «Παιχνίδι»: όλα τα παιχνίδια, κάρτες, ψηφιακά, Ξεκίνημα και φινάλε με φωτογραφία πάνω στο θέμα', () => {
  const g = read('src/components/admin2/GameCatalog.jsx');
  for (const s of ['CONT_GAMES.map', 'SCENARIOS.map', 'ROUND_GAMES.map', 'V21_CARDS.filter', 'STAGE1_QUESTIONS', 'STAGE2_QUESTIONS', 'v21_d1_command_roulette', 'v21_d2_heist_panel', 'v21_d3_night_radar', 'v21_fin_villa_zones', 'v21_fin_party_vote', 'v21_fin_crowning', '<PhotoPair slot=']) assert.ok(g.includes(s), s);
  const t = read('src/components/admin2/TonightPage.jsx');
  for (const s of ['player-presence', 'tv-presence', "withCode('/play')", "onNavigate('rehearsal')"]) assert.ok(t.includes(s), s);
});

test('22.0.1 · «Φωτογραφίες → Ανά θέμα»: όλες οι θέσεις που εμφανίζει το παιχνίδι, όχι μόνο της v21', () => {
  const b = read('src/components/admin2/PhotoBoard.jsx');
  assert.match(b, /buildMediaManifest\(p\.ov\)/);
  assert.match(b, /e\.need !== 'inactive'/);
  assert.match(b, /setEntryValue\(cur, e, url\)/);
  assert.match(b, /V21_PHOTOS\.map/);
  assert.match(read('src/components/admin2/photoSlots.jsx'), /const save = useCallback/);
});
