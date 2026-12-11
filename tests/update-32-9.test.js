// 32.9.0 · Release 3.0 RC · 🖥️ Οθόνες · 🌐 Site χωρίς spoilers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('32.9 · Admin → Οθόνες: σύνδεσμοι/QR, ρυθμίσεις, δοκιμή, κατάσταση · κάθε οθόνη μέσα σε ScreenFrame', () => {
  const ad = read('../src/pages/Admin.jsx');
  assert.match(ad, /label: 'Οθόνες'/); assert.match(ad, /case 'screens':/);
  const s = read('../src/components/admin/AdminScreens.jsx');
  for (const x of ['QRCodeSVG', 'Ζουμ', 'Περιστροφή', 'Περιθώριο', 'Πλήρης οθόνη', 'Δοκιμαστική εικόνα', 'loadPresence', 'MacBook']) assert.ok(s.includes(x), x);
  const app = read('../src/App.jsx');
  for (const k of ['tablet', 'tv', 'tv2', 'play', 'host', 'control']) assert.match(app, new RegExp(`<ScreenFrame screen="${k}">`), k);
  assert.match(app, /path="\/screen-test"/);
  assert.match(read('../server/entities.js'), /r\.post\('\/screen-presence'/);
  assert.match(read('../server/entities.js'), /r\.get\('\/screen-presence', requireAdmin/);
});

test('32.9 · Site: τίποτα από το παιχνίδι στα κείμενα ούτε στις φωτογραφίες', () => {
  const noComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const site = noComments(read('../src/data/siteContent.js') + read('../src/components/site/SiteV2.jsx') + read('../src/pages/Site.jsx') + read('../src/data/bachPublic.js'));
  for (const w of ['Χειροπέδες', 'σχοινί', 'ήπειροι', 'Λεία', 'Tokens', 'Ζώνες', 'σαγιονάρες', 'νύχια, παπούτσια', 'Βασίλισσα της Νύχτας', 'Βιβλίο της Νύφης', 'hogtie']) assert.ok(!site.includes(w), w);
  assert.doesNotMatch(read('../src/components/site/SiteV2.jsx'), /movie\.sections|contArt|movieArt|modeRegistry|modeGuide/);
  assert.doesNotMatch(read('../src/data/brandArt.js'), /from '@\/data\/modes\/modeRegistry'/);
  assert.doesNotMatch(read('../src/components/bachelorette/BachSiteCard.jsx'), /@\/data\/bachelorette'|movieArt/);
});

test('32.9 · Admin → Site: ένα κουμπί σβήνει τα παλιά αποθηκευμένα κείμενα · Πιτζάμες χωρίς κορδέλα/χαλαρό/σατέν', () => {
  const a = read('../src/components/admin/AdminSite.jsx');
  assert.match(a, /const resetAll = \(\) =>/); assert.match(a, /persist\(\{\}, 'Μπήκαν τα νέα κείμενα χωρίς spoilers ✓'\)/);
  assert.doesNotMatch(read('../src/data/pajamaContent.js'), /κορδέλ|χαλαρ|σατέν/);
});

test('32.9.1 · Πρόβα: όλες οι οθόνες (Tablet, TV, TV 2, Control, κάθε κινητό) και όλα τα νέα στη λίστα', () => {
  const r = read('../src/components/admin/AdminRehearsal.jsx');
  for (const x of ['title="Tablet πρόβας"', 'title="TV πρόβας"', 'title="TV 2 πρόβας"', 'title="Control Panel πρόβας"', '/play/preview?code=']) assert.ok(r.includes(x), x);
  for (const x of ['Release 2.0 & 3.0', 'Μονόπολη', 'Φιδάκι', 'Συμμαχίες', 'Αντοχή', 'Φυλακή', 'Τελικό τουρνουά', 'Slot Arena']) assert.ok(r.includes(x), x);
  assert.match(read('../src/lib/movieFullAuto.js'), /r5Finale/);
});

test('32.9.2 · 🍢 Σούβλα σε Τροχό, Φυλακή, Ενέδρα, Κλέφτες & Αστυνόμοι · θέσεις & prompts', async () => {
  const { WHEELS } = await import('../src/data/modes/movieGames.js');
  const { WHEEL_PHOTO } = await import('../src/data/modes/movieMedia.js');
  assert.ok(WHEELS.find((w) => w.id === 4).items.some((i) => i.id === 'w4_souvla'));
  assert.equal(WHEEL_PHOTO.w4_souvla[0], 'wheel_souvla');
  const MP = await import('../src/lib/marathonPlus.js');
  let cg = { act: 0, jail: { p1: { at: 1, act: 1, out: null, carried: false } } };
  assert.ok(MP.jailNeedsCarry({ ...cg, act: 1 }, 'p1'));
  assert.ok(!MP.jailNeedsCarry(MP.jailCarry({ ...cg, act: 1 }, 'p1', 2), 'p1'));
  const IN = await import('../src/lib/intrigue.js');
  cg = { board: { on: true, pos: { p2: 3 }, ambush: { owner: 'p1', sq: 3, hit: { pid: 'p2', at: 5 } } } };
  assert.ok(IN.ambushNeedsCarry(cg));
  const c2 = IN.ambushCarry(cg, 6);
  assert.equal(c2.board.pos.p2, 4); assert.ok(!IN.ambushNeedsCarry(c2));
  const B = await import('../src/lib/bacheloretteEngine.js');
  assert.equal(typeof B.copsCarry, 'function'); assert.equal(typeof B.copsNeedsCarry, 'function');
  const txt = read('../docs/32.9.2_PROMPTS_ΣΟΥΒΛΑ.txt');
  for (const f of ['wheel_souvla.jpg', 'gx_jail_souvla_16x9.jpg', 'gx_jail_souvla.jpg', 'gx_ambush_souvla_16x9.jpg', 'gx_ambush_souvla.jpg', 'bach_cr_souvla_16x9.jpg', 'bach_cr_souvla.jpg']) assert.ok(txt.includes(`Αρχείο: ${f}`), f);
  assert.equal((txt.match(/hangs suspended face-up underneath a long thick wooden pole/g) || []).length, 7);
  assert.doesNotMatch(txt, /loose|gentle|ribbon|soft rope|playful/i);
  for (const f of ['src/lib/rehearsalR2.js', 'src/lib/bachAuto.js']) assert.match(read(`../${f}`), /souvla/);
});

test('32.9.3 · πρόβα: Μπιρ πονγκ, Μάντεψε, Εντάλματα · σφιχτό δέσιμο · Site χωρίς ετικέτες Admin', async () => {
  const fa = read('../src/lib/movieFullAuto.js');
  for (const k of ['G.bpStart(', 'G.bpHit(', 'G.guessStart(', 'G.guessResult(', 'G.issueWarrant(', 'G.raiseWanted(', 'G.setMostWanted(']) assert.ok(fa.includes(k), k);
  assert.match(read('../src/components/admin/AdminRehearsal.jsx'), /rehBpAt[\s\S]*rehMostAt/);
  for (const f of ['src/components/modes/ModeShell.jsx', 'src/components/bachelorette/BachTablet.jsx']) {
    const t = read(`../${f}`); assert.match(t, /Δέσιμο: κανονικό και σφιχτό/); assert.doesNotMatch(t, /χαλαρά και ποτέ/);
  }
  assert.match(read('../src/data/gameConfig.js'), /WHEEL_BINDING_MATERIALS = \['Σχοινί', 'Δεματικά'\];/);
  assert.doesNotMatch(read('../src/data/modes/guideSteps.js'), /Κορδέλες/);
  const MS = await import('../src/data/mediaSlots.js'); const ID = await import('../src/data/mediaSlotIds.js');
  assert.deepEqual(ID.PHOTO_SPOT_IDS, MS.PHOTO_SPOT_IDS);
  assert.deepEqual(ID.MODE_COVER_IDS, MS.MODE_COVER_SLOTS.map((s) => s.id));
  const ba = read('../src/data/brandArt.js'); assert.doesNotMatch(ba, /@\/data\/mediaSlots'/);
  assert.doesNotMatch(read('../src/lib/gameSounds.js'), /GAME_SOUND_SLOTS = \[/);
});
