// 24.0.0 · 🎬 Πρόβα με ένα κουμπί: όλη η βραδιά με εικονικές παίκτριες (ίδιος κώδικας με την πλήρη αυτόματη πρόβα),
// με εικονικό ρολόι, και στο τέλος αναφορά για ό,τι λείπει ή κόλλησε. Καθαρές συναρτήσεις — χωρίς server, χωρίς δίκτυο.
import * as E from '../lib/campaignEngine.js';
import * as TG from '../lib/teamGames.js';
import { fullAutoStep } from '../lib/movieFullAuto.js';
import { botAction, makeBots } from '../lib/rehearsalBots.js';
import { applyMovieAction } from '../lib/movieActions.js';
import { minutesFor } from '../night/night.js';
import { FORMATS, CONTINENTS } from '../data/modes/campaignContent.js';
import * as V from './engine.js';

// 23.2.0 · Ποιες οθόνες εμφανίστηκαν στην πρόβα (ίδιοι όροι με το κινητό / την TV) → στην αναφορά όσες δεν έχουν φωτογραφία.
export const SCREEN_CHECKS = [
  ['s232_m_judge', '📱 Ο Δικαστής', (c) => !!c.judge24?.ask], ['s232_t_judge', '📺 Ετυμηγορία Δικαστή', (c) => !!c.judge24?.ask],
  ['s232_m_vol', '📱 «Θέλω εγώ!»', (c) => !!c.vol24], ['s232_t_vol', '📺 Εθελόντρια', (c) => !!c.vol24],
  ['s232_m_pause', '📱 Παύση', (c) => Object.keys(c.pause24 || {}).length > 0],
  ['s232_t_twheel', '📺 Τροχός ομάδων', (c) => !!c.twheel24],
  ['s232_m_board', '📱 Ταμπλό', (c) => !!c.board?.on && (c.status || 'active') === 'active'],
  ['s232_m_wheel', '📱 Τροχός', (c) => !!c.wheel && !c.wheel.done],
  ['s232_m_mustdraw', '📱 Υποχρεωτική κλήρωση', (c) => !!c.mandatory],
  ['s232_m_penalty', '📱 Η ποινή καταχωρήθηκε', (c) => c.wheel?.reason === 'mandatory' && !!c.wheel.done],
  ['s232_m_wanted', '📱 Καταζητούμενη / ανακοίνωση', (c) => !!c.announce && c.announce.kind !== 'arrestwheel'],
  ['s232_m_interrog', '📱 Καρέκλα ανάκρισης', (c) => !!c.chair?.pid],
  ['s232_m_guess', '📱 Μάντεψε τι είναι', (c) => c.game === 'guess' && !!c.guess],
  ['s232_m_girls', '📱 Παιχνίδια για κορίτσια', (c) => c.game === 'gg' && !!c.gg],
  ['s232_m_dond', '📱 Deal or No Deal', (c) => c.game === 'dond' && !!c.dond],
  ['s232_t_escape', '📺 Πρόοδος Escape', (c) => !!c.escRoom],
  ['s232_t_dice', '📺 Ζάρι', (c) => !!c.board?.on],
  ['s232_m_rank', '📱 Κατάταξη', (c) => c.status === 'active'], ['s232_m_backpack', '📱 Το σακίδιό μου', (c) => c.status === 'active' || c.status === 'finale'],
];
function noteScreens(r) { for (const [slot, , test] of SCREEN_CHECKS) { if (!r.screens.has(slot)) { try { if (test(r.cg)) r.screens.add(slot); } catch { /* τίποτα */ } } } }

export const TICK_MS = 1000; // εικονικό δευτερόλεπτο ανά βήμα
export const REAL_MS = 5 * 60 * 1000; // ≈ 5 λεπτά πραγματικός χρόνος
const STUCK_MS = 45 * 60 * 1000; // 45′ εικονικά χωρίς καμία κίνηση = κόλλησε
const contName = (id) => CONTINENTS.find((c) => c.id === id)?.short || id;

export function seeded(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

export function createRun({ n = 4, format = 'quick', seed = Date.now() % 100000, now = 1_000_000 } = {}) {
  const rnd = seeded(seed);
  const players = makeBots([], Math.max(2, Math.min(10, n)), now);
  const cg = E.initCampaign(players, { format, now });
  const minutes = FORMATS[cg.format]?.minutes || 240;
  return { cg, players, rnd, now, start: now, shown: { key: '', at: 0 }, steps: 0, lastMove: now, acts: [], errors: [], labels: [], done: false, stuck: null,
    budget: Math.round(minutes * 60 * 1.6), ticks: 0, expected: minutes * 60, v24: {}, v24act: -1, screens: new Set() };
}

function noteAct(r) {
  const { cg, now } = r; const last = r.acts[r.acts.length - 1];
  if (cg.status === 'active' && (!last || last.act !== (cg.act || 0))) {
    if (last && !last.end) last.end = now;
    const a = E.currentAct(cg); const i = cg.act || 0;
    r.acts.push({ act: i, continent: a.continent, title: a.title || '', start: now, end: 0, planned: minutesFor(a, i) });
  }
  if (cg.status !== 'active' && last && !last.end) last.end = now;
}

// Τα νέα της 24.0.0 μέσα στην πρόβα: μία φορά ανά πράξη, με τις ίδιες κινήσεις κινητού (applyMovieAction).
function drive24(r) {
  const { players, rnd, now } = r; let cg = r.cg;
  if (cg.status !== 'active' || r.v24act === (cg.act || 0)) return;
  r.v24act = cg.act || 0;
  const bot = () => players[Math.floor(rnd() * players.length) % players.length];
  const act = (pid, type, extra = {}) => { cg = applyMovieAction(cg, { playerId: pid, type, at: now, ...extra }, { players, rnd, now }).cg; };
  const c = V.v24();
  try {
    if (c.judge.enabled && V.judgeOn(cg)) {
      cg = V.randomJudge(cg, players, rnd, now);
      const target = players.find((p) => p.id !== cg.judge24?.pid);
      cg = V.judgeAsk(cg, target?.id, 'Πρόβα', now);
      const verdict = rnd() < 0.5 ? 'pass' : 'again';
      act(cg.judge24?.pid, 'cg_judge', { value: verdict });
      if (verdict === 'again') { act(target?.id, 'cg_judge_obj'); if (cg.judge24?.ask?.objected) cg = V.judgeOverride(cg, 'pass', now); }
      const ok = !!cg.judge24?.ask?.final;
      r.v24.judge = (r.v24.judge || 0) + (ok ? 1 : 0); if (!ok) r.errors.push({ at: now, label: '⚖️ Δικαστής', msg: 'η ετυμηγορία δεν καταγράφηκε' });
      cg = V.judgeClose(cg);
    }
    if (c.vol.enabled) {
      cg = V.volOpen(cg, 'Πρόβα', now); const p = bot(); act(p.id, 'cg_vol');
      if (cg.vol24?.pid !== p.id) r.errors.push({ at: now, label: '🙋 Εθελόντρια', msg: 'το «Θέλω εγώ!» δεν πέρασε' }); else r.v24.vol = (r.v24.vol || 0) + 1;
      cg = V.volClose(cg);
    }
    if (c.pause.enabled) {
      const p = bot(); act(p.id, 'cg_pause', { value: 'on' });
      if (!V.isPaused(cg, p.id)) r.errors.push({ at: now, label: '⏸ Παύση', msg: 'η παύση δεν έφτασε στο Tablet' });
      else { cg = V.pauseRelease(cg, p.id, now); r.v24.pause = (r.v24.pause || 0) + (V.isPaused(cg, p.id) ? 0 : 1); }
    }
    if (c.wheel.enabled && V.wheelSectors(c).length) {
      // Σε αντίγραφο με ομάδες: ελέγχεται ότι ο Τροχός δεν χάνει ούτε διπλασιάζει παίκτρια (η πρόβα συνεχίζει όπως ήταν).
      const pids = players.map((p) => p.id);
      const copy = TG.teamsOf(cg).length >= 2 ? cg : TG.autoTeams({ ...cg, teams: [] }, pids);
      const spun = V.spinTeams({ ...copy, twheel24: null }, players, rnd, now);
      const after = TG.teamsOf(spun).flatMap((t) => t.pids).sort().join(',');
      const before = TG.teamsOf(copy).flatMap((t) => t.pids).sort().join(',');
      if (after !== before) r.errors.push({ at: now, label: '🎡 Τροχός ομάδων', msg: 'χάθηκε ή διπλασιάστηκε παίκτρια' }); else r.v24.wheel = (r.v24.wheel || 0) + 1;
      if (copy === cg) cg = spun;
    }
  } catch (e) { r.errors.push({ at: now, label: '24.0.0', msg: e.message || String(e) }); }
  r.cg = cg;
}

const finished = (r) => r.cg.status === 'finale' && r.players.every((p) => r.cg.boxDone?.[p.id]);

export function advance(r, ticks = 100) {
  for (let k = 0; k < ticks && !r.done; k++) {
    r.now += TICK_MS; r.ticks += 1;
    try {
      const a = botAction({ cg: r.cg, players: r.players, now: r.now, rnd: r.rnd });
      if (a) { const res = applyMovieAction(r.cg, a, { players: r.players, rnd: r.rnd, now: r.now }); if (res.cg !== r.cg) r.lastMove = r.now; r.cg = res.cg; }
      drive24(r); noteScreens(r); // 23.2.0
      const s = fullAutoStep({ cg: r.cg, players: r.players, now: r.now, speed: 'normal', rnd: r.rnd });
      if (s) {
        if (s.key !== r.shown.key) r.shown = { key: s.key, at: r.now, label: s.label };
        else if (r.now - r.shown.at >= s.wait) {
          try { r.cg = s.run(r.cg); } catch (e) { r.errors.push({ at: r.now, label: s.label || s.key, msg: e.message || String(e) }); }
          r.steps += 1; r.lastMove = r.now; if (s.label) r.labels.push(s.label); r.shown = { key: '', at: 0 };
        }
      }
    } catch (e) { r.errors.push({ at: r.now, label: r.shown.label || 'βήμα', msg: e.message || String(e) }); r.lastMove = r.now; }
    noteAct(r);
    if (finished(r)) { r.done = true; break; }
    if (r.now - r.lastMove > STUCK_MS) { r.stuck = { at: r.now, status: r.cg.status, act: r.cg.act, step: r.shown.label || r.shown.key || '' }; r.done = true; break; }
    if (r.ticks >= r.budget) { r.done = true; break; }
    if (r.errors.length > 30) { r.done = true; break; }
  }
  return r;
}
export const progress = (r) => Math.min(1, r.done ? 1 : r.ticks / Math.max(1, r.expected));

const mm = (ms) => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}ω ${m % 60}′` : `${m}′`; };

// ctx: { media: [{ label, status, need, groupLabel }] από buildMediaManifest, night, world: { enabled, plan }, escape: { rooms, links, validate, simulate } }
export function report(r, ctx = {}) {
  const out = []; const add = (area, level, text) => out.push({ area, level, text });
  // 1 · Πρόβα
  if (finished(r)) add('Πρόβα', 'ok', `Η βραδιά ολοκληρώθηκε: ${r.acts.length} πράξεις, ${r.steps} βήματα, εικονικός χρόνος ${mm(r.now - r.start)}.`);
  else if (r.stuck) add('Πρόβα', 'bad', `Κόλλησε στην πράξη ${(r.stuck.act || 0) + 1} (${r.stuck.status}) — τελευταίο βήμα: ${r.stuck.step || 'κανένα'}.`);
  else add('Πρόβα', 'bad', `Δεν έφτασε στο τέλος: σταμάτησε στην κατάσταση «${r.cg.status}», πράξη ${(r.cg.act || 0) + 1}.`);
  r.errors.slice(0, 20).forEach((e) => add('Πρόβα', 'bad', `Σφάλμα στο «${e.label}»: ${e.msg}`));
  // 2 · Χρόνοι
  for (const a of r.acts) {
    const real = Math.round(((a.end || r.now) - a.start) / 60000);
    const diff = real - a.planned;
    add('Χρόνοι', Math.abs(diff) > Math.max(10, a.planned * 0.3) ? 'warn' : 'ok', `Πράξη ${a.act + 1} · ${contName(a.continent)}: πρόβα ≈ ${real}′ · ορισμένο ${a.planned}′${diff ? ` (${diff > 0 ? '+' : ''}${diff}′)` : ''}`);
  }
  if (!r.acts.length) add('Χρόνοι', 'warn', 'Δεν καταγράφηκε καμία πράξη σε εξέλιξη.');
  // 3 · Φωτογραφίες
  if (ctx.media) {
    const live = ctx.media.filter((e) => e.need !== 'inactive' && e.group !== 'sounds' && e.kind !== 'audio'); // 27.0.1 · χωρίς ήχους
    const req = live.filter((e) => e.status === 'missing' && e.need === 'required');
    const rec = live.filter((e) => e.status === 'missing' && e.need === 'recommended');
    const broken = live.filter((e) => e.status === 'broken');
    if (!req.length && !broken.length) add('Φωτογραφίες', 'ok', `Όλες οι απαραίτητες φωτογραφίες υπάρχουν (${live.length} θέσεις).`);
    req.slice(0, 40).forEach((e) => add('Φωτογραφίες', 'bad', `Λείπει: ${e.label || e.id}${e.groupLabel ? ` · ${e.groupLabel}` : ''}`));
    if (req.length > 40) add('Φωτογραφίες', 'bad', `…και άλλες ${req.length - 40} απαραίτητες (Admin → Φωτογραφίες).`);
    broken.slice(0, 20).forEach((e) => add('Φωτογραφίες', 'bad', `Χαλασμένη: ${e.label || e.id}`));
    if (rec.length) add('Φωτογραφίες', 'warn', `${rec.length} προτεινόμενες θέσεις χωρίς φωτογραφία.`);
  } else add('Φωτογραφίες', 'warn', 'Δεν φόρτωσε ο χάρτης φωτογραφιών.');
  // 4 · Ρυθμίσεις
  const n = ctx.night || {}; const c = V.v24();
  if (n.wild?.enabled && !(n.wild.events || []).some((e) => e.name)) add('Ρυθμίσεις', 'warn', 'Wild events ενεργά χωρίς κανένα event (Admin → 🕒 Βραδιά).');
  if (!Object.values(n.actMinutes || {}).some(Boolean)) add('Ρυθμίσεις', 'info', `Χρόνοι πράξεων: παντού η προεπιλογή ${n.defaultMinutes || 30}′ (Admin → 🕒 Βραδιά).`);
  if (ctx.world?.enabled && !ctx.world.plan) add('Ρυθμίσεις', 'warn', 'World ενεργό χωρίς ενεργή κάτοψη βίλας (World Designer).');
  if (c.seats.enabled && !ctx.world?.plan) add('Ρυθμίσεις', 'warn', 'Θέσεις ενεργές χωρίς κάτοψη βίλας.');
  if (c.seats.enabled && ctx.world?.plan && !Object.values(c.seats.plan || {}).some((row) => Object.values(row || {}).some(Boolean))) add('Ρυθμίσεις', 'warn', 'Θέσεις ενεργές αλλά δεν έχει οριστεί καμία θέση.');
  if (c.wheel.enabled && !V.wheelSectors(c).length) add('Ρυθμίσεις', 'warn', 'Τροχός ομάδων ενεργός με όλες τις πιθανότητες 0.');
  const links = ctx.escape?.links || {}; const rooms = ctx.escape?.rooms || [];
  Object.entries(links).filter(([, l]) => l?.enabled).forEach(([k, l]) => { if (!l.room) add('Ρυθμίσεις', 'warn', `Escape · σύνδεση «${k}» ενεργή χωρίς δωμάτιο.`); else if (!rooms.some((x) => x.id === l.room)) add('Ρυθμίσεις', 'bad', `Escape · σύνδεση «${k}» δείχνει σε δωμάτιο που δεν υπάρχει.`); });
  if (!out.some((x) => x.area === 'Ρυθμίσεις')) add('Ρυθμίσεις', 'ok', 'Καμία κενή ή λάθος ρύθμιση.');
  // 5 · Escape
  if (!rooms.length) add('Escape', 'info', 'Δεν υπάρχουν αποθηκευμένα Escape Rooms.');
  for (const d of rooms) {
    try {
      const v = ctx.escape.validate(d); const s = ctx.escape.simulate(d);
      add('Escape', v.ok && s.outcome ? 'ok' : 'bad', `«${d.name || d.id}»: ${v.ok ? 'έγκυρο' : 'σφάλματα'} · γρίφοι ${v.reachable}/${v.total} · δοκιμαστική εκτέλεση: ${s.outcome || 'δεν ολοκληρώθηκε'}`);
      v.issues.slice(0, 8).forEach((x) => add('Escape', x.level === 'error' ? 'bad' : 'warn', `«${d.name || d.id}»: ${x.text}`));
    } catch (e) { add('Escape', 'bad', `«${d.name || d.id}»: ${e.message || e}`); }
  }
  // 5β · 23.2.0 · Οθόνες που εμφανίστηκαν χωρίς φωτογραφία
  if (ctx.art) {
    const shown = SCREEN_CHECKS.filter(([slot]) => r.screens?.has(slot));
    const miss = shown.filter(([slot]) => !ctx.art(slot));
    if (!shown.length) add('Οθόνες', 'info', 'Δεν καταγράφηκε καμία από τις ελεγχόμενες οθόνες.');
    else if (!miss.length) add('Οθόνες', 'ok', `Όλες οι ${shown.length} οθόνες που εμφανίστηκαν έχουν φωτογραφία.`);
    miss.forEach(([slot, label]) => add('Οθόνες', 'warn', `Εμφανίστηκε χωρίς φωτογραφία: ${label} (${slot}.jpg / ${slot}_16x9.jpg)`));
  }
  // 6 · Νέα 24.0.0
  const f = [['judge', '⚖️ Δικαστής', c.judge.enabled], ['vol', '🙋 Εθελόντρια', c.vol.enabled], ['pause', '⏸ Παύση', c.pause.enabled], ['wheel', '🎡 Τροχός ομάδων', c.wheel.enabled]];
  for (const [k, l, on] of f) add('24.0.0', !on ? 'info' : r.v24[k] ? 'ok' : 'warn', !on ? `${l}: κλειστό` : r.v24[k] ? `${l}: δοκιμάστηκε σε ${r.v24[k]} πράξεις` : `${l}: δεν δοκιμάστηκε (δεν ισχύει σε καμία πράξη της πρόβας)`);
  return out;
}
