import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

// 11.2.0 · Ρεαλιστική πρόβα: ίδια ροή με την αληθινή βραδιά (Αυτόματος Σκηνοθέτης), χωρίς τα βήματα «μόνο για δοκιμή».
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const { fullAutoStep } = await import('../src/lib/movieFullAuto.js');
const { botAction, makeBots } = await import('../src/lib/rehearsalBots.js');
const E = await import('../src/lib/campaignEngine.js');
const { applyMovieAction } = await import('../src/lib/movieActions.js');
const seeded = (seed) => { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; };
const TEST_ONLY = /^(reh-|rx-|r2-|r3-|r4-(ally|amb|mono|snake)|r5-|r6-|r7-|r8-|r9-|cg-pause)/; // ό,τι προστίθεται μόνο στην πρόβα-δοκιμή

function play(format, n, seed) {
  const players = makeBots([], n, 1);
  const rnd = seeded(seed);
  let now = 1e6; let cg = E.initCampaign(players, { format, now }); let shown = { key: '', at: 0 };
  const keys = [];
  for (let t = 0; t < 400000; t += 1) {
    now += 500;
    const a = botAction({ cg, players, now, rnd });
    if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg;
    const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd, real: true });
    if (!s) { if (cg.status === 'finale' && cg.finalApplied && cg.riskAsked && players.every((p) => (cg.boxDone || {})[p.id])) break; continue; }
    if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
    if (now - shown.at >= s.wait) { keys.push(s.key); cg = s.run(cg); shown = { key: '', at: 0 }; }
  }
  return { cg, keys, players };
}

const BE = await import('../src/lib/bacheloretteEngine.js');
const { rehearsalBachCfg } = await import('../src/lib/bachAuto.js');
const { coverageReport } = await import('../src/lib/rehearsalCoverage.js');
function rehearse({ format = 'quick', n = 5, seed = 7, bach = false, vip = false } = {}) {
  const players = makeBots([], n, 1);
  const rnd = seeded(seed);
  let now = 1e6; let cg = E.initCampaign(players, { format, now, ...(vip ? { vip: true } : {}) });
  if (bach) cg = BE.initBach(cg, players, rehearsalBachCfg(players, now));
  let shown = { key: '', at: 0 }; const sides = []; const goldenActs = new Set(); const twistActs = new Set(); let answers = 0;
  for (let t = 0; t < 400000; t += 1) {
    now += 500;
    const a = botAction({ cg, players, now, rnd });
    if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg;
    if (cg.golden) { goldenActs.add(cg.golden.act); answers = Math.max(answers, Object.keys(cg.golden.answers || {}).length); } if (cg.twist) twistActs.add(cg.twist.act);
    const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
    if (!s) { if (cg.status === 'finale' && players.every((p) => cg.boxDone?.[p.id]) && (!bach || cg.bach?.finale?.savedAt)) break; continue; }
    if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
    if (now - shown.at >= s.wait) { cg = s.run(cg); if (s.side) sides.push(s.side(now)); shown = { key: '', at: 0 }; }
  }
  return { cg, players, sides, goldenActs, twistActs, answers };
}

for (const kind of [{ name: 'Απόγευμα', format: 'quick' }, { name: '48h', format: 'h48', seed: 9 }, { name: '72h', format: 'h72', seed: 5 }, { name: 'VIP', format: 'quick', vip: true, seed: 3 }, { name: 'Bachelorette', bach: true, seed: 1 }]) {
  test(`11.2.0 · πλήρης πρόβα (${kind.name}): ΟΛΑ, και τα νέα 10.x/11.x, ως το τέλος του φινάλε`, () => {
    const { cg, players, sides, goldenActs, twistActs, answers } = rehearse(kind);
    assert.equal(cg.status, 'finale');
    assert.ok(players.every((p) => cg.boxDone?.[p.id]), 'όλα τα κουτιά του φινάλε');
    assert.deepEqual(coverageReport(cg).xgames.missing, [], 'όλα τα Παιχνίδια/Γεγονότα');
    // ✨ είσοδος: μία για κάθε παίκτρια, με όνομα της βραδιάς
    const entries = sides.filter((x) => x.entry).map((x) => x.entry.pid);
    assert.deepEqual(entries, players.map((p) => p.id));
    assert.ok(sides.some((x) => x.breaking?.text), '📰 Breaking news');
    const acts = E.actsOf(cg).length;
    assert.equal(goldenActs.size, acts, `⭐ Χρυσή ερώτηση σε κάθε πράξη (${[...goldenActs]} / ${acts})`);
    assert.ok(twistActs.size >= 1, '🎲 Γεγονός ηπείρου');
    assert.equal((cg.goldenUsed || []).length, acts, 'μία Χρυσή ερώτηση σε κάθε πράξη');
    assert.ok(answers > 0, 'οι εικονικές απάντησαν από το «κινητό»');
    assert.ok(!cg.golden || cg.golden.done, 'η Χρυσή ερώτηση κλείνει πάντα');
  });
}

test('11.2.0 · Tablet, κινητά, Control Room, VIP αναμονή, ιστορικό, είσοδος, χρώματα', () => {
  const rd = (p) => fs.readFileSync(path.resolve(SRC, '..', p), 'utf8');
  const ent = rd('server/entities.js'); const suite = rd('server/suite.js');
  assert.match(ent, /r\.post\('\/tablet-beat'/);
  assert.match(ent, /Το Tablet της βραδιάς δεν είναι ανοιχτό/);
  assert.match(rd('src/components/modes/ActCampaign.jsx'), /\/api\/entities\/tablet-beat/);
  assert.match(rd('src/components/modes/ActCampaign.jsx'), /real: !!ra\.real/);
  assert.match(rd('src/components/admin/AdminRehearsal.jsx'), /rehTrailerUntil/);
  assert.match(rd('src/components/admin/AdminRehearsal.jsx'), /r11Report\(cg, live\)/);
  assert.match(rd('src/pages/Play.jsx'), /getActiveSessionCode\(\{ strict: true, real: true \}\)/);
  assert.match(rd('src/pages/Play.jsx'), /\}, \{ real: true \}\), \[joinByCode\]\);/);
  assert.match(suite, /r\.get\('\/suite\/entry'/);
  assert.match(suite, /entity IN \('PajamaIntake','PlayerIntake','VIPInvitationSubmission'\) AND data->>'dotEventId'=\$1/);
  assert.match(suite, /vipProfileOf\(/);
  assert.match(suite, /data->'participants' AS people/);
  assert.match(rd('src/components/play/PlayEntry.jsx'), /\/api\/entities\/suite\/entry/);
  assert.match(rd('src/components/admin2/EventStudio.jsx'), /wa\.me/);
  assert.match(rd('src/components/admin2/ControlRoom.jsx'), /startAt: new Date\(t\)\.toISOString\(\)/);
});

test('11.2.0 · κοινό προφίλ VIP (έγκριση & αυτόματη άνοδος)', async () => {
  const { vipProfileOf } = await import('../server/vipProfile.js');
  const p = vipProfileOf({ id: 's1', name: 'Μαρία Π.', submissionId: 'sub1', invitationId: 'i1', answers: { displayName: 'Μαίρη', shoeSize: '38' } }, { dotEventId: 'e1', roomCode: 'R1', gameMode: 'deal_movie' }, 'D');
  assert.equal(p.name, 'Μαίρη'); assert.equal(p.dotEventId, 'e1'); assert.equal(p.formType, 'vip');
  assert.equal(p.sourceEntity, 'VIPInvitationSubmission'); assert.equal(p.sourceIntakeId, 's1'); assert.equal(p.approved, true); assert.equal(p.shoeSize, '38');
});
