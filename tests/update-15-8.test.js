import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const { buildMediaManifest, manifestSummary } = await import('../src/lib/mediaManifest.js');
const { MOVIE_VIDEO_ALLOWED } = await import('../src/data/lightMedia.js');
const { compressArgs } = await import('../server/videoCompress.js');
const { cellOf } = await import('../src/components/three/scenes/dungeonBoard.js');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('χωρίς βίντεο στο παιχνίδι (ο χρήστης τα έβγαλε όλα)', () => {
  assert.deepEqual([...MOVIE_VIDEO_ALLOWED], []); // 5.0 · κανένα βίντεο, ούτε τα «Βίντεο 4.0»
});

test('15.8.0 · Media: φαίνεται ΜΟΝΟ ό,τι εμφανίζεται πραγματικά· «λείπουν» μόνο τα απαραίτητα', () => {
  const all = buildMediaManifest({}, []);
  const tower=all.filter(x=>x.group==="tower");
  assert.equal(tower.length,258);
  assert.equal(new Set(tower.map(x=>x.filename)).size,258);
  assert.ok(tower.every(x=>x.need==="required" && x.field.startsWith("section:bt_"))); // 25.0.3 · κανόνας Α: ό,τι φαίνεται = «Χρειάζεται»
  const experience = all.filter(x => x.group?.startsWith("xp_"));
  assert.equal(experience.length, 84);
  assert.equal(new Set(experience.map(x=>x.filename)).size,84);
  assert.equal(experience.filter(x=>x.surfaces.includes("tv")).length,42);
  assert.equal(experience.filter(x=>x.surfaces.includes("mobile") && x.surfaces.includes("tablet")).length,42);
  assert.ok(experience.every(x=>x.need==="required" && x.field.startsWith("section:exp_"))); // 25.0.3 · κανόνας Α: ό,τι φαίνεται = «Χρειάζεται»
  const e=all.filter(x=>x.group!=="tower" && !x.group?.startsWith("xp_"));
  const added365=e.filter(x=>x.field?.startsWith('section:e365_'));
  assert.equal(added365.length,48);
  assert.equal(new Set(added365.map(x=>x.filename)).size,48);
  const added25=e.filter(x=>x.field?.startsWith('section:v25_'));assert.equal(added25.length,172);assert.equal(new Set(added25.map(x=>x.filename)).size,172);
  const addedEsc=e.filter(x=>/^esc_b[psu]_/.test(x.filename||''));assert.equal(addedEsc.length,52);assert.equal(new Set(addedEsc.map(x=>x.filename)).size,52); // 27.2.0 · 🔐 Δεμένες στο Escape
  const addedPick=e.filter(x=>/^pick_\d\d/.test(x.filename||''));assert.equal(addedPick.length,40); // 27.3.0 · 🔐 Κρυφή Στάση
  const addedAuc=e.filter(x=>/^(auc_|black_1|hold_)/.test(x.filename||''));assert.equal(addedAuc.length,46); // 27.4.0 · 🔨 Δημοπρασία · ⏱ Αντοχή
  const addedCase=e.filter(x=>/^(deal_case_|site_vault|odos_)/.test(x.filename||''));assert.equal(addedCase.length,29); // 28.0.0 · 💼 Βαλίτσες DEAL · 28.1.0 🔐
  assert.ok(e.length - added365.length - added25.length - addedEsc.length - addedPick.length - addedAuc.length - addedCase.length < 1750, `λιγότερες θέσεις (${e.length})`); // 23.2.0 · +56 (κάθε οθόνη με εικόνα) · 23.1.1 · +174 (87 θέσεις Experience Website & παιχνιδιού) · 11.7.0 · +354 κάρτες · 11.1.0 · +108 (σύνολο 1.000 φωτογραφίες) · 6.3.0 · +62 (3 νέα παιχνίδια) · 6.2.0 · +27 νέες φωτογραφίες · 33.2.1 · +33 κάρτες · 33.2.0 · +38 φωτογραφίες (Lockdown & Heels) // 4.0.0 · +10 Βίντεο 4.0 // 32.8.0 · +40 φωτογραφίες (Slot Arena) · 31.3.0 · +32 φωτογραφίες (Ομαδικές & Μυστικό Κουτί) · 29.1.0 · +20 φωτογραφίες (10 Παιχνίδια v22) // 29.0.0 · +30 φωτογραφίες (Glam 18+ & VIP) // 28.0.0 · +10 ήχοι (DJ Κονσόλα, μουσική μοντάζ) // 23.1.0 · +34 φωτογραφίες Updates // 23.0.0 · +72 φωτογραφίες Οδηγού // 21.0.0 · +82 φωτογραφίες v21 // 20.0.0 · +24 φωτογραφίες (4ος Τροχός, παπούτσια)
  assert.ok(!e.some((x) => x.group === 'scenes'), 'χωρίς τη βιβλιοθήκη σκηνών των παλιών modes');
  assert.ok(!e.some((x) => x.modeId && x.modeId !== 'deal_movie' && x.field?.startsWith('section:')), 'χωρίς φάσεις των παλιών modes');
  assert.ok(!e.some((x) => x.modeId && x.modeId !== 'deal_movie' && (x.field === 'trailer' || x.field === 'intro')), 'χωρίς trailers/intro ηπείρων');
  const sum = manifestSummary(e);
  // 32.7.0 · ΟΛΕΣ οι θέσεις φωτογραφιών του παιχνιδιού μετρούν στα «Λείπουν» (καμία «προαιρετική» στο DEAL OF TEMPATIONS)
  const game = e.filter((x) => x.modeId === 'deal_movie');
  assert.ok(game.length > 550, `θέσεις παιχνιδιού: ${game.length}`);
  assert.deepEqual(game.filter((x) => x.need === 'optional').map((x) => x.id), []);
  assert.ok(game.some((x) => x.field === 'section:invite_poster_bg'), '32.9.5 · το φόντο πρόσκλησης φαίνεται πια στη VIP πρόσκληση');
  assert.equal(sum.missingRequired + sum.missingRecommended, e.filter((x) => x.status === 'missing' && ['required', 'recommended'].includes(x.need)).length);
  assert.match(read('../src/components/admin/AdminMediaMap.jsx'), /useState\('live'\)/); // 21.0.4 · ΟΛΕΣ οι θέσεις από την αρχή
});

test('15.8.0 · συμπίεση βίντεο: H.264 ≤1280px, faststart, ίδιο όνομα', () => {
  const a = compressArgs('in.mov', 'out.mp4');
  assert.ok(a.includes('libx264') && a.includes('+faststart') && a.includes('28'));
  assert.ok(a.some((x) => /min\(1280,iw\)/.test(x)));
  const media = read('../server/media.js');
  assert.match(media, /if \(kind === 'video'\) enqueueCompress\(UPLOAD_DIR, name\)/);
  assert.match(media, /r\.post\('\/compress', requireAdmin/);
});

test('15.8.0 · 3D ταμπλό: διαδρομή «φιδάκι» 3×6 χωρίς κενά', () => {
  for (let i = 1; i < 18; i += 1) {
    const a = cellOf(i - 1); const b = cellOf(i);
    assert.equal(Math.abs(a.row - b.row) + Math.abs(a.col - b.col), 1, `συνεχόμενα δωμάτια ${i - 1}→${i}`);
  }
  assert.match(read('../src/components/modes/MovieBoardTV.jsx'), /buildDungeonBoard/);
});

test('15.8.0 · πρόβα: δεν κολλάει (ξεκλείδωμα ενέργειας & άμεση κίνηση εικονικής)', () => {
  const src = read('../src/components/modes/ActCampaign.jsx');
  assert.match(src, /Date\.now\(\) - \(mg\.playerAction\.at \|\| 0\) > 6000/);
  assert.match(src, /botAction\(\{ cg: mg\.cg, players, think: 0 \}\)/);
});

test('15.8.0 · Site ποτέ άδειο & φόρμα στα ελληνικά', () => {
  const site = read('../src/components/site/SiteV2.jsx');
  assert.match(site, /export function sitePhotoPool/);
  assert.match(site, /setBroken/);
  assert.match(read('../src/pages/ModeForm.jsx'), /NAIL_COLORS\.find\(\(c\) => c\.id === form\.nailColor\)\?\.label/);
});

test('15.9.0 · όλες οι 3D σκηνές του παιχνιδιού με το σκηνικό δωματίου (πυρσοί, πέτρα, low-poly)', () => {
  for (const f of ['dice', 'nameDrum', 'podium', 'gift']) { // 24.2.0 · σβήστηκαν οι αχρησιμοποίητες 3D (κουτιά, φιγούρα, αντικείμενο ποινής, βαλίτσα)
    assert.match(read(`../src/components/three/scenes/${f}.js`), /return dressDungeon\(THREE, /, f);
  }
  assert.match(read('../src/components/three/scenes/wheel.js'), /χωρίς γκρι κουτί/); // 16.1.0
  for (const f of ['globe', 'vault']) assert.match(read(`../src/components/three/scenes/${f}.js`), /lowPolyWarm\(THREE, scene\)/, f);
  // 15.13.0: το σκηνικό έγινε «Grand Lounge» (ελέγχεται στο τεστ της 15.13.0)
  assert.match(read('../src/components/three/dungeon.js'), /export function dressDungeon/);
});

test('15.11.0 · ρεαλιστικά πιόνια-άνθρωποι στο ταμπλό', () => {
  const b = read('../src/components/three/scenes/dungeonBoard.js');
  assert.match(b, /LatheGeometry/);
  assert.match(b, /kneeL: lL\.knee/);
  assert.match(b, /p\.kneeL\.rotation\.x = /);
});

test('15.12.0 · ονόματα πιονιών, κάμερα ταμπλό, ζάρι TV, βαθμολογία κινητού, επανασύνδεση TV', () => {
  const b = read('../src/components/three/scenes/dungeonBoard.js');
  assert.match(b, /if \(!nm\) continue;/);
  assert.match(b, /list\.indexOf\(id\) \* 0\.2/);
  assert.match(b, /focusTo\.x = Math\.max\(-maxX, Math\.min\(maxX, focusTo\.x\)\)/);
  assert.match(read('../src/components/three/Dice3D.jsx'), /bleed = true/);
  assert.match(read('../src/components/modes/MovieBoardTV.jsx'), /bleed=\{false\}/);
  assert.match(read('../src/components/modes/ModeBriefing.jsx'), /if \(!me \|\| mg\.cg\) return null;/);
  assert.match(read('../src/components/modes/ModeMobile.jsx'), /cgRanking\(mg\.cg, players/);
  assert.match(read('../src/pages/TV.jsx'), /timer = setTimeout\(tryJoin, 4000\)/);
});

test('15.13.0 · Grand Lounge (νέες φωτογραφίες): 3D σκηνικό, ρεαλιστικά μέλη στις ποινές, μεταξωτές πιτζάμες, νέο ύφος app', () => {
  const d = read('../src/components/three/dungeon.js');
  assert.match(d, /marbleTexture\(THREE/);
  assert.match(d, /OctahedronGeometry/); // κρύσταλλα πολυελαίου
  assert.match(d, /if \(m\.flatShading\) \{ m\.flatShading = false;/);
  assert.match(read('../src/components/three/kit.js'), /export function marbleTexture/);
  const b = read('../src/components/three/scenes/dungeonBoard.js');
  assert.match(b, /marbleTexture\(THREE/);
  assert.doesNotMatch(b, /barrel/);
  const a = read('../src/components/three/anatomy.js');
  assert.match(a, /export function makeLegFoot/);
  assert.match(a, /νύχι/);
  const pr = read('../src/components/three/props.js');
  assert.match(pr, /makeLegFoot\(THREE, \{ low, legLen: 0\.5 \}\)/);
  assert.match(pr, /const SHOE_FIT = /);
  const sh = read('../src/design/show.css');
  assert.match(sh, /--show-font-display: 'Noto Serif Display'/);
  assert.match(sh, /--ui-bg: (?:var\(--pg-07060a,#07060a\)|#07060a);/); // 7.1.0 · παλέτες
  assert.doesNotMatch(sh, /#6b1cff|#2de2ff/i);
  assert.ok(read('../index.html').includes('/local-fonts/type.css'));
  const font = read('../public/local-fonts/type.css').split("font-family: 'Noto Serif Display';")[1];
  assert.ok(font && /src: url\([\w-]+\.(ttf|woff2)\)/.test(font.split('}')[0]));
});

test('15.14.0 · αληθινή γόβα, σκηνικό χωρίς άκρες, καμία μωβ/κυανή απόχρωση', () => {
  const pr = read('../src/components/three/props.js');
  assert.match(pr, /κόκκινη σόλα/);
  assert.match(pr, /const heelPt = new THREE\.Vector3/);
  assert.match(pr, /lf\.foot\.rotation\.z = SHOE_FIT\.rot \* \(1 - flat\)/);
  assert.match(read('../src/components/three/dungeon.js'), /const WW = w \* 3\.2/);
  assert.doesNotMatch(read('../src/components/modes/MovieShowTV.jsx'), /#6B1CFF|#2DE2FF|#2A0F78/i);
  assert.doesNotMatch(read('../src/lib/shareCard.js'), /#2de2ff|#12073a/i);
  for (const f of ['ambient', 'gift', 'globe', 'wheel']) assert.doesNotMatch(read(`../src/components/three/scenes/${f}.js`), /8b5cff|2de2ff|6b1cff|#2A0F78|#1f1460/i, f);
});

test('15.15.0 · σωστό κάδρο φωτογραφιών, καθαρό Admin, χρώματα όπως οι φωτογραφίες', () => {
  const pf = read('../src/lib/photoFit.js');
  assert.match(pf, /export function focalOf/);
  assert.match(pf, /export function installAutoFocal/);
  assert.match(pf, /tickle/); assert.match(pf, /cuff/); assert.match(pf, /flip \?flop/);
  assert.match(read('../src/components/shared/SmartImg.jsx'), /object-contain/);
  assert.match(read('../src/lib/movieArt.js'), /noteHint\(/);
  assert.match(read('../src/main.jsx'), /installAutoFocal\(document\.body\)/);
  for (const f of ['ActCampaign', 'MovieGameUI']) assert.match(read(`../src/components/modes/${f}.jsx`), /<SmartImg /, f);
  // 28.0.0 · TV & κινητό: κάρτες και δοκιμασίες με την ίδια κάρτα του Admin (GameCard), η φωτογραφία ολόκληρη (object-fit: contain)
  for (const f of ['CampaignTV', 'CampaignMobile']) assert.match(read(`../src/components/modes/${f}.jsx`), /<GameCard /, f);
  assert.match(read('../src/app.css'), /\.dt-card__media img, \.dt-card__media video \{[^}]*object-fit: contain/);
  const am = read('../src/components/admin/AdminMedia.jsx');
  assert.match(am, /Κοντινό: πέλματα/);
  const ad = read('../src/pages/Admin.jsx');
  assert.match(ad, /const sectionOf = /);
  assert.match(ad, /className="a2-seg a2-seg--one"/); // 22.0.0 · νέο Admin · 28.0.1 μία σειρά
  const navCount = (ad.slice(ad.indexOf('const NAV_GROUPS'), ad.indexOf('const NAV_ITEMS')).match(/^ {6}\{ id: '/gm) || []).length;
  assert.ok(navCount <= 12, `μενού Admin: ${navCount} γραμμές`);
  assert.match(read('../src/pages/admin-v2.css'), /\.a2-seg \{/);
});

test('15.15.0 · μέσα στο παιχνίδι: καμία μωβ/κυανή/μπλε απόχρωση (TV, κινητά, Tablet, 3D)', () => {
  const files = ['modes/MovieShowTV.jsx', 'modes/MovieShowMobile.jsx', 'modes/MovieGameUI.jsx', 'modes/CampaignTV.jsx', 'modes/CampaignMobile.jsx', 'modes/ActCampaign.jsx', 'modes/MovieFX.jsx', 'tv/GiftCodeTV.jsx', 'shared/BoardView.jsx', 'modes/XGamesShows.jsx', 'modes/XGamesControl.jsx'];
  for (const f of files) assert.doesNotMatch(read(`../src/components/${f}`), /#(64D2FF|BF5AF2|06b6d4|6b1cff|2de2ff|1C1C1E|2C2C2E)|\b(bg|text|border|from|via|to)-(purple|violet|indigo|fuchsia|sky|cyan)-\d|rgba\((100, ?210, ?255|107, ?28, ?255|45, ?226, ?255)/i, f);
});

test('16.0.1 · χάρτης χωρίς ουράνιο τόξο, Τροχός compact, TV χωρίς μπάρα ενημέρωσης', () => {
  const wm = read('../src/components/modes/WorldMap.jsx');
  assert.doesNotMatch(wm, /#6B0000|#0019A8|#9A9A9A/);
  assert.match(wm, /WORLD_DETAIL/); // 8.0.2 · νέος λεπτομερής χάρτης (η ενεργή ήπειρος σε μπορντό διαβάθμιση)
  assert.match(read('../src/components/modes/MovieShowTV.jsx'), /<Stage compact art=\{art\('wheel'\)\}/);
  assert.match(read('../src/components/UpdateBanner.jsx'), /startsWith\('\/tv'\)/);
});

test('18.0.2 · only Map, Golden Ticket and Hotel remain as presets, retaining Factory and saved media', async () => {
  const {subjects, dimensions, catalog} = await import('../src/experience/catalog.js');
  const files = slots => slots.flatMap(x=>dimensions.map(([suffix])=>x.id+suffix+'.jpg')).sort();
  const expected = Object.entries({map:12,gold:5,hotel:25}).flatMap(([group,count])=>
    Array.from({length:count},(_,i)=>({id:'exp_'+group+'_'+String(i+1).padStart(2,'0')})));
  assert.deepEqual(files(catalog()),files(expected));
  const saved = subjects.map(x=>({...x,image:'/media/'+x.id+'.jpg'}));
  const custom = {id:'xf_own_c1_1', group:'custom',label:'Game Factory',title:'Own'};
  const ov = {experienceSlots:[...saved,custom],modeMedia:{deal_movie:{sections:saved}}};
  const before = structuredClone(ov);
  const all = buildMediaManifest(ov,[]);
  assert.deepEqual(all.filter(x=>x.group?.startsWith('xp_')).map(x=>x.filename).sort(),files([...expected,custom]));
  assert.deepEqual(ov,before);
});
