// 29.3.0 · Αλλαγές από τη σημειωμένη λίστα + πρόβα Κανονικό/VIP/Bachelorette + «Ανά θέμα» ανά οθόνη.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const E = await import('../src/lib/campaignEngine.js');
const B = await import('../src/lib/bacheloretteEngine.js');
const GD = await import('../src/data/bachGlam.js');
const { VIP_WHEEL_WEIGHT } = await import('../src/data/vipContent.js');
const MG = await import('../src/data/modes/movieGames.js');
const T = await import('../src/lib/photoThemes.js');
const { buildMediaManifest } = await import('../src/lib/mediaManifest.js');
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const SOFT = /χαλαρ|σατέν κορδέλ|απαλ[άό]|ελαφρ[ύιά]+ (δέσιμο|hogtie)|glam hogtie|φιόγκ|με συναίνεση|ποτέ γύρω από τον λαιμό|χωρίς αλκοόλ/i;

test('29.3 · Glam: κανονικό δέσιμο / hogtie / γαργάλημα — χωρίς «μαλακά» λόγια, χωρίς κανόνες ασφαλείας, χωρίς «(ή χωρίς αλκοόλ)»', () => {
  assert.equal(GD.SHOT, 'σφηνάκι');
  assert.equal(GD.GLAM_SAFETY, undefined);
  assert.equal(GD.GLAM_FREE, undefined);
  const texts = [...GD.GLAM_BOARD.map((t) => t.desc || t.text), ...GD.PANTIES_ORDERS.map((o) => o.text), ...GD.PONG_TARGETS.map((p) => p.challenge), ...GD.GLAM_TRIALS.map((t) => t.text)];
  for (const t of texts) assert.doesNotMatch(String(t), SOFT, t);
  assert.doesNotMatch(read('src/components/bachelorette/BachTablet.jsx'), /GLAM_SAFETY|Ελεύθερη στάση/);
});

test('29.3 · Τροχοί ποινών της Ταινίας: κανονικά δεσίματα / hogtie (χωρίς «ελαφριά», «μαλακό σχοινί», «σατέν»)', () => {
  const all = JSON.stringify(MG);
  assert.doesNotMatch(all, /ελαφρύ hogtie|δένονται ελαφριά|Δεμένη ελαφριά|Μαλακό σχοινί|σατέν κορδέλα/i);
});

test('29.3 · χωρίς όρια φόρμας πουθενά: το Bachelorette δεν κλειδώνει τίποτα, χωρίς καρτέλα «Όρια»', () => {
  const cg = { bach: { limits: { m: { no: ['hogtie', 'rope'], tickle: 0 } } } };
  assert.equal(B.allowedFor(cg, 'm', ['hogtie']), true);
  assert.equal(B.allowedFor(cg, 'm', ['tickle_feet']), true);
  assert.deepEqual(B.blockedBy(cg, 'm', ['hogtie']), []);
  assert.equal(B.allowedByForm, undefined);
  const tab = read('src/components/bachelorette/BachTablet.jsx');
  assert.doesNotMatch(tab, /LimitsMatrix|id: 'limits'/);
});

test('29.3 · VIP Τροχός 5×', () => {
  assert.equal(VIP_WHEEL_WEIGHT, 5);
});

test('29.3 · Wanted 3 χωρίς −2 στο κλείσιμο · διάλειμμα ημέρας χωρίς λύσιμο/−1 Wanted (μένει +1 Token στην τελευταία)', () => {
  const ps = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }];
  let cg = E.startAct(E.initCampaign(ps, { format: 'quick' }), ps);
  cg = E.applyDelta(cg, 'b', { wanted: 3 });
  cg = E.closeAct(cg, ps);
  assert.equal(E.statsOf(cg, 'b').wanted, 3);
  assert.equal(E.statsOf(cg, 'b').points, 0);
  let c2 = E.applyDelta(E.initCampaign(ps, { format: 'quick' }), 'a', { wanted: 2, points: 5 });
  const before = E.statsOf(c2, 'b').tokens;
  c2 = E.dayBreak(c2, ps);
  assert.equal(E.statsOf(c2, 'a').wanted, 2);
  assert.equal(E.statsOf(c2, 'b').tokens, before + 1);
});

test('29.3 · χωρίς ελαφριά λειτουργία Smart TV · η μουσική ηπείρου δεν σωπαίνει στους τίτλους', () => {
  assert.doesNotMatch(read('src/main.jsx'), /dt-lite|isSmartTV/);
  assert.doesNotMatch(read('src/components/tv/TVSoundscape.jsx'), /CREDITS_AFTER_MS/);
});

test('29.3 · Πρόβα: επιλογή Κανονικό · 💎 VIP · 👰 Bachelorette — το VIP ξεκινά VIP από την αρχή', () => {
  const adm = read('src/components/admin/AdminRehearsal.jsx');
  assert.match(adm, /\['normal', '🎬 Κανονικό'\], \['vip', '💎 VIP'\], \['bach', '👰 Bachelorette'\]/);
  assert.match(adm, /rehearsalVip: kind === 'vip'/);
  const ac = read('src/components/modes/ActCampaign.jsx');
  assert.match(ac, /start\(\['h48', 'h72'\]\.includes\(state\?\.rehearsalFormat\) \? state\.rehearsalFormat : 'quick', \{ vip: !!state\?\.rehearsalVip \}\)/); // 32.2.0 · και 48h/72h
  assert.match(ac, /setMg\(\{ cg: vipOn \? E\.setVip\(base, true\) : base/); // 4.0.0 · vipOn = vip ή πακέτο VIP
  assert.match(ac, /const vipOn = vip \|\| !!plan\.vip;/);
  assert.match(ac, /💎 Πρόβα VIP/);
});

test('29.3 · «📸 Ανά θέμα»: μετρητές ΦΩΤΟΓΡΑΦΙΩΝ ανά οθόνη (Site, Φόρμες, Tablet, Κινητό, TV)', () => {
  const themes = T.buildThemes(buildMediaManifest({}));
  const all = T.slotStats(themes, 'all');
  assert.equal(all.total, all.ok + all.builtIn + all.needed + all.optional);
  for (const s of ['site', 'forms', 'tablet', 'mobile', 'tv']) {
    const st = T.slotStats(themes, s);
    assert.ok(st.total > 0, s);
    assert.ok(st.total <= all.total);
    assert.equal(st.total, st.ok + st.builtIn + st.needed + st.optional, s);
  }
  const glam = themes.find((t) => t.base === 'bach_glam_board');
  assert.deepEqual(T.slotsOf(glam, 'tv').map((e) => e.filename), ['bach_glam_board_16x9.jpg']);
  assert.deepEqual(T.slotsOf(glam, 'mobile').map((e) => e.filename), ['bach_glam_board.jpg']);
  const c = read('src/components/admin/PhotoThemes.jsx');
  assert.match(c, /🧭 Όλες οι οθόνες/);
  assert.match(c, /λείπουν \(απαραίτητες\)/);
});
