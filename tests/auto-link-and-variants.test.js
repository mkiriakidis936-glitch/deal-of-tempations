import test from 'node:test';
import assert from 'node:assert/strict';
import { expectedNames, planAutoLinks, applyLinks, applySceneLinks } from '../src/lib/autoLink.js';
import { pickSectionVariant } from '../src/lib/sectionVariants.js';
import { MEDIA_MODES, MODE_MEDIA_SECTIONS } from '../src/data/modes/modeRegistry.js';
import { MODE_COVER_SLOTS } from '../src/data/mediaSlots.js';
import { SCENES } from '../src/data/sceneLibrary.js';

test('κάθε ενεργό mode έχει cover + hero + ενότητες + 6 gallery (Villa 45 με το MEGA, Ταινία 212 με το MEGA (+3 βίντεο Deal or No Deal 15.1.0), τα βίντεο 13.3.0 και τα 7 νέα, 25 βίντεο δοκιμασιών/καρτών 13.4.0 και τα E1/E2/E4, τα άλλα 7)', () => {
  for (const { id } of MEDIA_MODES) {
    const sections = { villa_takeover: 45, deal_movie: 1625 + 48 + 172 + 6 + 2 + 18 + 1 + 2 + 20 + 52 + 40 + 46 + 13 + 1 + 15 }[id] || 7; // +46 · 27.4.0 Δημοπρασία & Αντοχή · +40 · 27.3.0 Κρυφή Στάση · +52 · 27.2.0 Δεμένες στο Escape · +20 · 27.1.0 Άνοιγμα εφαρμογής · +1 · 25.1.1 Φόντο Admin 16:9 · +18 · 25.0.1 νέες στάσεις τροχού · +2 · 25.0.0 Admin · +6 · Όλες δεμένες · // 23.2.0 · +56 (κάθε οθόνη με εικόνα) · 23.1.1 · +174 · 23.0.3 · +8 · 23.0.1 · +52 (Experience Website) · 11.1.0 · +108 · 11.0.1 · +4 (trailer, Χρυσή ερώτηση, Γεγονός, επιβεβαίωση) · 10.0.2 · +1 (εικονίδιο 6ης ηπείρου) · 8.1.0 · +2 (φόντα εισόδου κινητού & LIVE ψηφοφορίας) · 6.2 · +27 νέες · 5.0 · +6 Scanner · +2 (Mystery Box & Τουρνουά) · −10 (Βίντεο 4.0 αφαιρέθηκαν) · 33.2.1 · +33 (κάρτες Lockdown) · 33.2.0 · +38 (Lockdown & Heels) · 4.0.0 · +10 Βίντεο 4.0 · 32.9.5 · +1 (TV του Κελιού Bachelorette) · 32.9.2 · +7 (Σούβλα: Τροχός, Φυλακή, Ενέδρα, Κλέφτες & Αστυνόμοι) · 32.8.0 · +40 (Slot Arena) · 32.6.0 · +70 (Release 2.0 & 3.0) · 31.3.0 · +32 (Ομαδικές & Μυστικό Κουτί, κινητό/TV) · 29.1.0 · +20 (τα 10 Παιχνίδια v22 με δικές τους φωτογραφίες, κινητό/TV) · 29.0.0 · +30 (Glam Party 18+ 14 × κινητό/TV, VIP 2) · 24.2.0 · +26 θέσεις (13 Έξτρα δοκιμασίες × κινητό/TV) +14 (7 Παιχνίδια & Γεγονότα) · Bachelorette PDF · +42 θέσεις (21 × κινητό/TV) · 24.0.0 · +73 θέσεις Bachelorette · −128: 64 θέματα δείχνουν ήδη ανεβασμένες φωτογραφίες (PHOTO_ALIAS) · 23.1.0 · +34 φωτογραφίες Updates · 23.0.0 · +2 Κάρτες Δράσης +72 φωτογραφίες Οδηγού · 22.6.0 · +20 φωτογραφίες των 10 παιχνιδιών · 21.0.0 · +82 φωτογραφίες v21 // 16.4.0 · +11 φωτογραφίες τροχού · 18.0.0 +6 κοπέλες στούντιο
    const slots = expectedNames([{ id }], MODE_MEDIA_SECTIONS, MODE_COVER_SLOTS);
    assert.equal(new Set(slots.map((s) => s.field)).size, 8 + sections, `${id}: ${slots.length}`);
    assert.equal((MODE_MEDIA_SECTIONS[id] || []).length, sections, `${id} sections`);
  }
});

test('αυτόματη σύνδεση βρίσκει αρχεία με το πρόθεμα του server και δεν πατά γεμάτες θέσεις', () => {
  const library = [
    { name: 'mf3k2a-1b2c3d-classic-setup.jpg', url: '/media/a', kind: 'image' },
    { name: 'mf3k2b-aaaaaa-lockdown-gallery-03.jpg', url: '/media/b', kind: 'image' },
    { name: 'mf3k2c-bbbbbb-random.jpg', url: '/media/c', kind: 'image' },
  ];
  const plan = planAutoLinks(library, expectedNames(MEDIA_MODES, MODE_MEDIA_SECTIONS, MODE_COVER_SLOTS));
  assert.equal(plan.links.length, 2);
  assert.deepEqual(plan.unmatched, ['random']);
  const classic = applyLinks({}, plan.links.filter((l) => l.modeId === 'classic'));
  assert.equal(classic.sections.find((s) => s.id === 'setup').image, '/media/a');
  const lock = applyLinks({}, plan.links.filter((l) => l.modeId === 'lockdown'));
  assert.equal(lock.gallery[2], '/media/b');
  assert.equal(applyLinks({ hero: '/keep' }, [{ field: 'hero', url: '/new' }]).hero, '/keep');
});

test('σκηνές: ταιριάζουν με όνομα και δεν πατούν υπάρχουσες', () => {
  const sc = SCENES.find((s) => s.id === 'classic_sq_police');
  assert.ok(sc, 'classic_sq_police υπάρχει στη βιβλιοθήκη σκηνών');
  const plan = planAutoLinks([{ name: 'x1-abcdef-classic-sq-police.jpg', url: '/media/p', kind: 'image' }], expectedNames([], {}, [], SCENES));
  assert.deepEqual(applySceneLinks({}, plan.links), { classic_sq_police: '/media/p' });
  assert.deepEqual(applySceneLinks({ classic_sq_police: '/old' }, plan.links), { classic_sq_police: '/old' });
});

test('εναλλακτικές ενότητες εναλλάσσονται ζωντανά και δεν εμφανίζονται χωρίς εικόνα', () => {
  const sections = [{ id: 'level1', image: '/a' }, { id: 'briefing', image: '/b', alt: 'level1' }, { id: 'escape', image: '', alt: 'level1' }];
  assert.equal(pickSectionVariant('level1', sections, 0), 'level1');
  assert.equal(pickSectionVariant('level1', sections, 1), 'briefing');
  assert.equal(pickSectionVariant('level1', sections, 2), 'level1');
  assert.equal(pickSectionVariant('level2', sections, 5), 'level2');
  assert.equal(pickSectionVariant('level1', [{ id: 'level1', image: '' }, { id: 'briefing', image: '/b', alt: 'level1' }], 0), 'briefing');
});

test('MEGA: κάθε αρχείο του φακέλου MEGA βρίσκει θέση με το ίδιο όνομα', async () => {
  const { MODE_MEDIA_SECTIONS } = await import('../src/data/modes/modeRegistry.js');
  const { slug } = await import('../src/lib/autoLink.js');
  const keys = new Set(Object.values(MODE_MEDIA_SECTIONS).flat().map((s) => slug(s.filename.replace(/\.[a-z0-9]+$/, ''))));
  const files = ['map_jump_to_cont3.mp4', 'standby_loop.mp4', 'cont4_pajama_heist_arrest_phone_9x16.jpg', 'icon_cont5_villa_takeover.png', 'nails_burgundy.jpg', 'mech_sleep_sock_heist_stealth_16x9.jpg', 'bg_tv_previously_on.jpg', 'act09_grand_finale_9x16.jpg', 'card_crew_vote_16x9.jpg'];
  for (const f of files) assert.ok(keys.has(slug(f.replace(/\.[a-z0-9]+$/, ''))), f);
});
