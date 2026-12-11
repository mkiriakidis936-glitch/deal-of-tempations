// 4.0.0 · Release 4.0: Ήπειρος 6, Κοινό ψηφίζει, Traktor & SmartThings, Πακέτα, Εκδίκηση, Χάρτης βίλας, Κουμάντο νύφης, DJ Tablet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import * as BE from '../src/lib/bacheloretteEngine.js';
import * as R4 from '../src/lib/release4.js';
import * as G from '../src/lib/movieGamesEngine.js';
import { CONTINENTS, FORMATS } from '../src/data/modes/campaignContent.js';
import { CONT_GAMES, gamesForAct } from '../src/data/modes/continentGames.js';
import { SHAPES, REGION_CENTER } from '../src/data/modes/worldShapes.js';
import { GX_PHOTOS } from '../src/data/modes/gamePhotos.js';
import { planHostCmd } from '../src/lib/hostRemote.js';
import { lightScene } from '../src/lib/lightScenes.js';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import { rehearsalBachCfg } from '../src/lib/bachAuto.js';
import { HOST_ACTIONS_REH } from '../src/lib/rehearsalExtras.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const ps = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γιώτα' }];
function seeded(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
function runNight({ format = 'quick', bach = false, seed = 7 } = {}) {
  const rnd = seeded(seed); const players = makeBots([], 5, 1);
  let now = 1_000_000; let cg = E.initCampaign(players, { format, now });
  if (bach) cg = BE.initBach(cg, players, rehearsalBachCfg(players, now));
  let shown = { key: '', at: 0 };
  for (let t = 0; t < 400000; t += 1) {
    now += 500;
    const a = botAction({ cg, players, now, rnd }); if (a) cg = applyMovieAction(cg, a, { players, rnd, now }).cg;
    const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
    if (!s) { if (cg.status === 'finale' && players.every((p) => cg.boxDone?.[p.id]) && (!bach || cg.bach?.finale?.savedAt)) break; continue; }
    if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
    if (now - shown.at >= s.wait) { cg = s.run(cg); shown = { key: '', at: 0 }; }
  }
  return cg;
}

test('4.0 · 6 · Ήπειρος 6 «Φυλακή Υψίστης Ασφαλείας» μόνο σε 48h & 72h, 4 παιχνίδια με φωτογραφίες που υπάρχουν ήδη', () => {
  const c = CONTINENTS.find((x) => x.id === 'max_prison');
  assert.equal(c.no, 6); assert.equal(c.region, 'oc');
  assert.ok(SHAPES.oc?.length && REGION_CENTER.oc);
  assert.ok(!FORMATS.quick.acts.some((a) => a.continent === 'max_prison'));
  assert.equal(FORMATS.h48.acts.filter((a) => a.continent === 'max_prison').length, 1);
  assert.equal(FORMATS.h72.acts.filter((a) => a.continent === 'max_prison').length, 1);
  const g = CONT_GAMES.filter((x) => x.cont === 'max_prison');
  assert.deepEqual(g.map((x) => x.id), ['g61', 'g62', 'g63', 'g64']);
  const gx = new Set(GX_PHOTOS.map(([slot]) => slot));
  for (const x of g) { assert.ok(gx.has(x.photo), `${x.id} φωτογραφία ${x.photo}`); assert.doesNotMatch(JSON.stringify(x), /χαλαρ|loose|κορδέλ|ribbon/i); }
  const i = FORMATS.h48.acts.findIndex((a) => a.continent === 'max_prison');
  assert.deepEqual(gamesForAct('max_prison', 'h48', i).map((x) => x.id), ['g61', 'g62', 'g63', 'g64']);
  assert.ok(!E.actsOf({ format: 'h48', bach: {} }).some((a) => a.continent === 'max_prison'), 'όχι στο Bachelorette');
});

test('4.0 · 15 · Εκδίκηση: κάθε 3η ποινή Τροχού → επιλογή στόχου & ποινής → εκτέλεση', () => {
  let cg = E.initCampaign(ps, { format: 'quick', now: 1 });
  for (let k = 0; k < 3; k += 1) { cg = G.spinWheel(cg, 2, 'a', { now: 10 + k }).cg; cg = G.endWheel(cg, 20 + k); }
  assert.equal(R4.penCount(cg, 'a'), 3);
  assert.equal(cg.revenge.phase, 'pick'); assert.equal(cg.revenge.opts.length, 3);
  assert.equal(R4.revengePick(cg, 'b', 'c', cg.revenge.opts[0]), cg, 'μόνο αυτή που πήρε τις ποινές');
  cg = applyMovieAction(cg, { type: 'cg_revenge', playerId: 'a', target: 'b', value: cg.revenge.opts[1], at: 30 }, { players: ps, now: 30 }).cg;
  assert.equal(cg.revenge.phase, 'exec'); assert.equal(cg.revenge.target, 'b');
  cg = R4.revengeDone(cg, 40);
  assert.equal(cg.revengeLog.length, 1);
  const srv = read('../server/entities.js');
  assert.match(srv, /'cg_revenge'/); assert.match(srv, /action\.type === 'cg_revenge'/);
});

test('4.0 · 8 · Κοινό ψηφίζει: ποινή ή νικήτρια από το ΖΩΝΤΑΝΑ, αποτελέσματα στην TV', () => {
  let cg = E.initCampaign(ps, { format: 'quick', now: 1 });
  cg = R4.openAudPoll(cg, { kind: 'penalty', pid: 'a', players: ps, now: 100 });
  assert.equal(cg.audPoll.options.length, 3); assert.ok(cg.audPoll.open);
  const opt = cg.audPoll.options[2].id;
  cg = R4.closeAudPoll(cg, { [opt]: 4 }, { players: ps, now: 200 });
  assert.equal(cg.audPoll.result, opt); assert.equal(cg.audPoll.open, false);
  cg = R4.openAudPoll(cg, { kind: 'winner', players: ps, now: 300 });
  assert.equal(cg.audPoll.options.length, 3); assert.equal(cg.audPoll.closedAt, null);
  const before = E.statsOf(cg, 'b').points;
  cg = R4.closeAudPoll(cg, { b: 2, c: 1 }, { players: ps, now: 400 });
  assert.equal(E.statsOf(cg, 'b').points, before + R4.AUD_WINNER_POINTS);
  const cam = read('../server/camera.js');
  assert.match(cam, /r\.post\('\/live\/:token\/poll'/); assert.match(cam, /pollVotes/);
  assert.match(read('../server/entities.js'), /export async function saveAudVotes/);
  assert.match(read('../src/pages/LivePage.jsx'), /votePoll\(token/);
  assert.match(read('../src/components/modes/Release4UI.jsx'), /QRCodeSVG/);
});

test('4.0 · 20 · Η νύφη κάνει κουμάντο: μόνο η νύφη, 2 ανά πράξη, από το κινητό (bachx cmd_)', () => {
  let cg = BE.initBach(E.initCampaign(ps, { format: 'quick', now: 1 }), ps, { brideId: 'a', brideName: 'Άννα' });
  cg = { ...cg, bach: { ...cg.bach, brideId: 'a' } };
  assert.equal(R4.brideCommand(cg, 'b', 'barefoot', null, { now: 5 }), cg, 'όχι άλλη παίκτρια');
  cg = R4.brideCommand(cg, 'a', 'tie2', 'b', { now: 10, players: ps });
  assert.equal(cg.bach.cmd.target, 'b'); assert.equal(R4.brideCmdsLeft(cg), 1);
  assert.equal(R4.brideCommand(cg, 'a', 'shot', 'c', { now: 11 }), cg, 'περιμένει το προηγούμενο');
  cg = R4.brideCmdDone(cg, 12);
  const r = BE.applyPhoneEvents(cg, { bachx: { list: [{ pid: 'a', kind: 'cmd_barefoot', at: 13, t: 13 }] } }, { players: ps, now: 13 });
  assert.equal(r.cg.bach.cmd.id, 'barefoot'); assert.equal(R4.brideCmdsLeft(r.cg), 0);
  assert.match(read('../server/entities.js'), /cmd_\[a-z0-9\]\{2,12\}/);
});

test('4.0 · 19 · Χάρτης βίλας · 10 · Πακέτα · 9 · Traktor & SmartThings · 22 · DJ Tablet', () => {
  let cg = E.initCampaign(ps, { format: 'quick', now: 1 });
  cg = { ...cg, villaZones: { [R4.VILLA_MAP[0].zone]: 'b' }, villaZoneSince: { [R4.VILLA_MAP[0].zone]: { pid: 'b', at: 1000 } } };
  assert.equal(R4.villaMap(cg)[0].owner, 'b'); assert.ok(R4.lastCapture(cg, 2000)); assert.equal(R4.lastCapture(cg, 20000), null);
  assert.equal(R4.NIGHT_PACKS.length, 4);
  assert.equal(R4.packPlan('h48').acts.length, 7); assert.equal(R4.packPlan('h72').acts.length, 10); assert.equal(R4.packPlan('h72').vip, true);
  assert.ok(R4.packPlan('intro').acts.every((a) => a.minutes === 45));
  assert.deepEqual(R4.djEvents({ status: 'transition' }, { status: 'active', actStartedAt: 5, wheel: { at: 6 } }), ['act_start', 'wheel']);
  assert.equal(new Set(R4.DJ_EVENTS.map((e) => e.note)).size, R4.DJ_EVENTS.length);
  assert.match(read('../src/lib/djMidi.js'), /requestMIDIAccess/);
  const active = { ...E.startAct(E.initCampaign(ps, { format: 'quick', now: 1 }), ps, 2) };
  assert.equal(planHostCmd({ action: 'wheel', arg: { opt: 3, pid: 'c' } }, { cg: active, players: ps }).do, 'wheel');
  assert.ok(HOST_ACTIONS_REH.includes('wheel'));
  assert.match(read('../server/entities.js'), /'miniEnd', 'wheel'\]/);
  const prisonState = { players: ps, mg: { cg: { ...E.initCampaign(ps, { format: 'h48' }), act: 4, status: 'transition' } } };
  assert.equal(lightScene(prisonState, 1).id, 'transition');
  assert.equal(lightScene({ players: ps, mg: { cg: { ...active, revenge: { phase: 'pick' } } } }, (active.actStartedAt || 0) + 60000).id, 'revenge');
  const app = read('../src/App.jsx');
  assert.match(app, /path="\/dj" element=\{<RequireAdmin><ScreenFrame screen="dj"><DJ \/>/);
  assert.match(read('../src/lib/screens.js'), /id: 'dj'/);
  assert.match(read('../src/pages/Admin.jsx'), /case 'djlights':/);
  const dj = read('../src/pages/DJ.jsx');
  for (const k of ['Τροχός', 'Παύση', 'Επόμενο', 'Ποινή', 'Πόντοι', 'Ήχος']) assert.ok(dj.includes(`label="${k}"`) || dj.includes(`'${k}'`), k);
});

test('4.0 · Πρόβα: όλα τα νέα παίζουν ως το φινάλε (κανονική, 48h, Bachelorette)', () => {
  const q = runNight({ format: 'quick' });
  assert.equal(q.status, 'finale');
  assert.ok((q.revengeLog || []).length > 0, 'Εκδίκηση');
  assert.ok(q.rehAudPenAt && q.rehAudWinAt, 'Κοινό ψηφίζει');
  assert.ok(Object.keys(q.villaZones || {}).length > 0, 'Χάρτης βίλας');
  const h = runNight({ format: 'h48' });
  assert.equal(h.status, 'finale');
  for (const id of ['g61', 'g62', 'g63', 'g64']) assert.ok((h.cgamesPlayed || []).some((x) => x.id === id), id);
  const b = runNight({ bach: true });
  assert.ok((b.bach.cmdLog || []).length >= 1, 'Κουμάντο νύφης');
  const reh = read('../src/components/admin/AdminRehearsal.jsx');
  for (const k of ['😈 Εκδίκηση', '🗳️ Κοινό ψηφίζει', '🏰 Χάρτης βίλας', '🔒 Ήπειρος 6', '👑 Η νύφη κάνει κουμάντο', '🎧 DJ Tablet']) assert.ok(reh.includes(k), k);
});

test('4.0 · 🎬 Βίντεο 4.0: 10 θέσεις tv4_…, μόνο αυτά επιτρέπονται, παίζουν στην TV μία φορά · prompts σε .txt', async () => {
  const { R4_VIDEOS, MOVIE_VIDEO_ALLOWED } = await import('../src/data/lightMedia.js');
  assert.equal(R4_VIDEOS.length, 10);
  assert.deepEqual([...MOVIE_VIDEO_ALLOWED], R4_VIDEOS);
  let cg = E.startAct(E.initCampaign(ps, { format: 'quick', now: 1 }), ps, 1000);
  const ev = R4.r4VideoEvents(cg, (cg.actStartedAt || 1000) + 1000);
  assert.deepEqual(ev[0].ids, ['vid4_opening', 'vid4_cont_classic']);
  assert.deepEqual(R4.r4VideoEvents(cg, (cg.actStartedAt || 1000) + 60000), [], 'όχι ξανά μετά από 20″');
  assert.deepEqual(R4.r4VideoEvents({ status: 'finale', finaleAt: 5, act: 0, format: 'quick' }, 100).map((x) => x.ids[0]), ['vid4_coronation']);
  const srv = read('../server/media.js');
  assert.match(srv, /R4_VIDEO_FILE = \/tv4-\[a-z0-9-\]\+/);
  assert.match(srv, /blockedVideo\(req\.path\)/);
  assert.match(read('../src/components/modes/CampaignTV.jsx'), /<Release4Video state=\{state\} \/>/);
  assert.match(read('../src/lib/mediaKind.js'), /MEDIA_ACCEPT = .*\.mp4/);
  const txt = read('../docs/33.0.0_PROMPTS_ΒΙΝΤΕΟ_4.0.txt');
  for (const f of ['tv4_opening', 'tv4_cont_classic', 'tv4_cont_arrest_heist', 'tv4_cont_lockdown', 'tv4_cont_marathon_4h', 'tv4_cont_villa_takeover', 'tv4_cont_max_prison', 'tv4_slot_arena', 'tv4_coronation', 'tv4_standby_loop']) assert.ok(txt.includes(`Αρχείο: ${f}.mp4`), f);
});

test('33.1.1 · ελαφριές εκδόσεις σερβίρονται (φάκελος .v με dotfiles) · Βίντεο 4.0 και στον Χάρτη πρόβας', () => {
  const srv = read('../server/media.js');
  assert.match(srv, /res\.sendFile\(path\.resolve\(file\), \{ dotfiles: 'allow' \}/);
  const mr = read('../src/components/admin/MediaReview.jsx');
  assert.match(mr, /'🎬 Βίντεο 4\.0'/); assert.match(mr, /\/\^tv4_\/\.test/);
  const prompts = JSON.parse(read('../src/data/mediaPrompts.json'));
  assert.ok(prompts.tv4_opening && prompts.tv4_cont_max_prison);
});
