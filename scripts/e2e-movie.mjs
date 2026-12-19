#!/usr/bin/env node
// 16.0.0 · Τεστ ολόκληρης βραδιάς της ΤΑΙΝΙΑΣ πάνω σε πραγματικό server.
// Τα «κινητά» στέλνουν κινήσεις από τον δημόσιο δρόμο (χωρίς σύνδεση), όπως τα αληθινά.
// Το «Tablet» (σύνδεση διαχειριστή) τις διαβάζει, τις εφαρμόζει με τον ίδιο κώδικα και προχωρά την ταινία ως το φινάλε.
// Ελέγχει: φινάλε, κατακτημένες ήπειροι, ουρά κινήσεων, άκυρες κινήσεις, ιδιωτικότητα (κουτιά Deal or No Deal),
// Επαναφορά, καταγραφή ΣΤΟΠ, καθάρισμα.
//
// Χρήση (με τον server να τρέχει):
//   E2E_BASE_URL=http://localhost:3000 E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npm run test:e2e:movie
//   Προαιρετικά: E2E_MOVIE_FORMAT=quick|h48|h72 (προεπιλογή quick) · E2E_MOVIE_PLAYERS=2..10 (προεπιλογή 4)
// Δημιουργεί μόνο δοκιμαστική βραδιά με κωδικό «E2EM…» και τη σβήνει στο τέλος.
import { trackShow } from '../src/lib/showDesk.js';
import { autoPlan } from '../src/lib/nightFlow.js';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import * as E from '../src/lib/campaignEngine.js';
import { applyMovieAction } from '../src/lib/movieActions.js'; // ο ΙΔΙΟΣ κώδικας με το Tablet

const BASE = (process.env.E2E_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const EMAIL = process.env.E2E_ADMIN_EMAIL;
const PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const FORMAT = ['quick', 'h48', 'h72'].includes(process.env.E2E_MOVIE_FORMAT) ? process.env.E2E_MOVIE_FORMAT : 'quick';
const COUNT = Math.min(10, Math.max(2, Number(process.env.E2E_MOVIE_PLAYERS) || 4));
if (!EMAIL || !PASSWORD) { console.error('Λείπουν E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD.'); process.exit(2); }

let token = '';
const results = [];
const cleanup = [];
const assert = (condition, message) => { if (!condition) throw new Error(message); };

async function api(method, path, body, { auth = true, expect } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* κενό */ }
  if (expect !== undefined && res.status !== expect) throw new Error(`${method} ${path} → ${res.status} (αναμενόταν ${expect}) ${JSON.stringify(data)?.slice(0, 200)}`);
  if (expect === undefined && !res.ok) throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(data)?.slice(0, 200)}`);
  return data;
}
async function step(name, fn) {
  const started = Date.now();
  try { await fn(); results.push({ name, ok: true, ms: Date.now() - started }); console.log(`✔ ${name}`); }
  catch (error) { results.push({ name, ok: false, error: error.message }); console.log(`✖ ${name}\n    ${error.message}`); throw error; }
}

const seeded = (seed) => { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; };

const code = `E2EM${FORMAT==='quick'?'Q':FORMAT==='h48'?'F':'S'}${Math.random().toString(36).slice(2, 3).toUpperCase()}`;
const players = makeBots([], COUNT, Date.now());
let session = null;

const asPlayer = async (playerId, statePatch, expect) => {
  const saved = token; token = '';
  try { return await api('PATCH', `/api/entities/GameSession/${session.id}`, { statePatch, sessionCode: code, playerId }, { auth: false, expect }); }
  finally { token = saved; }
};
const viewAs = async (playerId) => {
  const saved = token; token = '';
  try { return (await api('POST', '/api/entities/GameSession/filter', { query: { sessionCode: code, playerId } }, { auth: false })).items[0]; }
  finally { token = saved; }
};
const tabletRead = async () => (await api('POST', '/api/entities/GameSession/filter', { query: { sessionCode: code } })).items[0];
const tabletWrite = (mg) => api('PATCH', `/api/entities/GameSession/${session.id}`, { statePatch: { mg } });

async function main() {
  await step('Ο server απαντά & σύνδεση διαχειριστή', async () => {
    assert((await api('GET', '/api/health', undefined, { auth: false })).ok === true, 'health');
    token = (await api('POST', '/api/auth/login', { email: EMAIL, password: PASSWORD }, { auth: false })).access_token;
    assert(token, 'δεν δόθηκε token');
  });

  await step(`Το Tablet ξεκινά την Ταινία (${FORMAT}, ${COUNT} παίκτριες)`, async () => {
    const cg = { ...E.initCampaign(players, { format: FORMAT, now: Date.now() }), plan: autoPlan(FORMAT) };
    session = await api('POST', '/api/entities/GameSession', {
      sessionCode: code, mode: 'deal_movie',
      state: { mode: 'deal_movie', players, testMode: true, rehearsal: true, gameStartedAt: Date.now(), mg: { cg, consent: { done: true, players: {} } } },
    });
    assert(session?.id, 'δεν δημιουργήθηκε η βραδιά');
    cleanup.push(() => api('DELETE', `/api/entities/GameSession/${session.id}`).catch(() => {}));
  });

  await step('Κάθε κινητό βλέπει τη βραδιά και τις παίκτριες', async () => {
    for (const p of players) { const v = await viewAs(p.id); assert(v?.state?.players?.length === COUNT, `το κινητό της ${p.name} δεν βλέπει τη βραδιά`); }
  });

  await step('Άκυρες κινήσεις κινητού απορρίπτονται', async () => {
    const p = players[0];
    let rejected = false;
    try { await asPlayer(p.id, { mg: { playerAction: { playerId: p.id, type: 'cg_give_points', at: Date.now() } } }); } catch { rejected = true; }
    assert(rejected, 'δέχτηκε άγνωστη κίνηση');
    rejected = false;
    try { await asPlayer(p.id, { mg: { playerAction: { playerId: players[1].id, type: 'cg_roll', at: Date.now() } } }); } catch { rejected = true; }
    assert(rejected, 'έστειλε κίνηση για άλλη παίκτρια');
    rejected = false;
    try { await asPlayer(p.id, { mg: { cg: { players: { [p.id]: { points: 9999 } } } } }); } catch { rejected = true; }
    assert(rejected, 'το κινητό άλλαξε πόντους');
  });

  await step('Δύο ταυτόχρονες κινήσεις, επανασύνδεση και επανυποβολή', async () => {
    const path='/api/entities/GameSession/'+session.id;
    const actions=players.slice(0,2).map(p=>({playerId:p.id,type:'cg_vote',value:p.id,at:Date.now()}));
    const send=action=>api('PATCH',path,{sessionCode:code,playerId:action.playerId,statePatch:{mg:{playerAction:action}}},{auth:false});
    const responses=await Promise.allSettled(actions.map(send));
    const retry=responses.findIndex(r=>r.status==='rejected' && /503/.test(r.reason.message));
    assert(retry>=0 && responses[1-retry].status==='fulfilled','η ουρά πρέπει να κρατήσει μία κίνηση');
    const first=actions[1-retry],second=actions[retry];
    assert((await tabletRead()).state.mg.playerAction?.playerId===first.playerId,'λείπει η πρώτη κίνηση');
    await tabletWrite({playerAction:null});
    await viewAs(second.playerId);
    await send(second);
    assert((await tabletRead()).state.mg.playerAction?.playerId===second.playerId,'λείπει η δεύτερη κίνηση');
    await tabletWrite({playerAction:null});
    await send(first);
    assert(!(await tabletRead()).state.mg.playerAction,'διπλή κίνηση μετά την επανασύνδεση');
  });

  let maxBytes = 0; let actions = 0; let steps = 0; let busy = 0; let checkedDond = false;
  await step('Η ταινία παίζεται ολόκληρη μέσα από τον server μέχρι το φινάλε', async () => {
    const rnd = seeded(7);
    const started = Date.now();
    const deadline = started + 8 * 60 * 1000;
    // 22.6.2 · Εικονικό ρολόι: όταν η ταινία περιμένει χρονόμετρο (π.χ. γαργάλημα 30″ στο Ξεκίνημα, Τελικός), το test
    // «προχωρά» τον χρόνο αντί να το θεωρεί κόλλημα — όπως θα περίμενε το αληθινό Tablet.
    let skew = 0; let idle = 0;
    // Reuse the server-confirmed PATCH response until another device writes.
    let rec = await tabletRead();
    let lastAct;
    for (;;) {
      const currentAct = rec.state.mg.cg.act;
      if (currentAct !== lastAct) {
        console.log('Πράξη',currentAct+1,'· βήμα',steps,'· χρόνος',Math.round((Date.now()-started)/1000),'s');
        lastAct=currentAct;
      }
      assert(Date.now() < deadline, 'πέρασαν 8′ χωρίς φινάλε · πράξη '+(currentAct+1)+' · βήμα '+steps+' · κινήσεις '+actions);
      maxBytes = Math.max(maxBytes, Buffer.byteLength(JSON.stringify(rec.state)));
      let cg = rec.state.mg.cg;
      if (cg.status === 'finale') break;
      // Ιδιωτικότητα Deal or No Deal: τα κλειστά κουτιά δεν δείχνουν περιεχόμενο στα κινητά.
      if (!checkedDond && cg.dond?.boxes?.some((b) => !b.open)) {
        const v = await viewAs(players[0].id);
        const closed = (v.state.mg.cg.dond?.boxes || []).filter((b) => !b.open);
        assert(closed.length && closed.every((b) => Object.keys(b).every((k) => ['no', 'open'].includes(k))), 'κλειστό κουτί δείχνει περιεχόμενο στο κινητό');
        checkedDond = true;
      }
      // 1) Κινητό: η επόμενη κίνηση μιας παίκτριας, από τον δημόσιο δρόμο.
      const a = botAction({ cg, players, now: Date.now() + skew + 60_000, rnd, think: 0 });
      if (a) {
        const action = { ...a, at: Date.now() + actions };
        try { await asPlayer(a.playerId, { mg: { playerAction: action } }); actions += 1; }
        catch (error) { if (/→ 503/.test(error.message)) busy += 1; else throw new Error(`το κινητό της ${a.playerId} απορρίφθηκε σε έγκυρη κίνηση ${a.type}: ${error.message}`); }
        // 2) Tablet: διαβάζει την κίνηση, την εφαρμόζει και την καθαρίζει.
        const after = await tabletRead();
        rec = after;
        const pa = after.state.mg.playerAction;
        if (pa) { cg = applyMovieAction(after.state.mg.cg, pa, { mg: after.state.mg, players, rnd, now: Date.now() + skew }).cg; rec = await tabletWrite({ cg:trackShow(after.state.mg.cg,cg,players), playerAction: null }); }
      }
      // 3) Tablet: το επόμενο βήμα της ταινίας (χωρίς αναμονή).
      const fresh = rec.state.mg.cg;
      const s = fullAutoStep({ cg: fresh, players, now: Date.now() + skew, speed: 'fast', rnd });
      if (s) { rec = await tabletWrite({ cg: trackShow(fresh,s.run(fresh),players) }); steps += 1; }
      if (a || s) idle = 0;
      else { idle += 1; skew += 1000; }
      if (idle > 300) throw new Error(`κόλλησε (5′ εικονικής αναμονής χωρίς πρόοδο): ${JSON.stringify({ status: fresh.status, act: fresh.act, game: fresh.game })}`);
    }
    const end = (await tabletRead()).state.mg.cg;
    const need = E.actsOf(end).length;
    assert(Object.keys(end.conquered || {}).length >= need, `κατακτήθηκαν μόνο ${Object.keys(end.conquered || {}).length} ήπειροι`);
    assert(end.dondPlayedAt, 'δεν παίχτηκε Deal or No Deal πριν το φινάλε');
    assert(checkedDond, 'δεν ελέγχθηκε η ιδιωτικότητα των κουτιών στο κινητό');
    console.log(`    ${actions} κινήσεις κινητών · ${steps} βήματα Tablet · ${busy} φορές «περίμενε» (ουρά) · μέγιστο μέγεθος βραδιάς ${(maxBytes / 1024).toFixed(0)} KB`);
  });

  await step('Ιδιωτικότητα στο τέλος: κανένα κλειστό κουτί δεν δείχνει περιεχόμενο', async () => {
    const v = await viewAs(players[1].id);
    const boxes = v.state.mg.cg.dond?.boxes || [];
    assert(boxes.filter((b) => !b.open).every((b) => Object.keys(b).every((k) => ['no', 'open'].includes(k))), 'κλειστό κουτί δείχνει περιεχόμενο');
  });

  await step('Ρίσκο · επιλογή κινητού, κοινή κάρτα, αποτέλεσμα', async () => {
    const start = (await tabletRead()).state.mg.cg;
    const vote = E.openVote(start, { kind: 'risk', roster: players, q: 'Τελευταίο Ρίσκο' });
    const [pid] = vote.votes.finalists;
    await tabletWrite({ cg: vote });
    const action = { type: 'cg_risk', at: Date.now()+9000, playerId: pid, turnAt: vote.votes.at, value: 'risk' };
    await asPlayer(pid, { mg: { playerAction: action } });
    const mg = (await tabletRead()).state.mg;
    const chosen = applyMovieAction(mg.cg, mg.playerAction, { players }).cg;
    await tabletWrite({ cg: chosen, playerAction: null });
    const other = players.find(p => p.id !== pid).id;
    const view = (await viewAs(other)).state.mg.cg;
    assert(view.riskResponses.includes(pid) && !view.risk[pid], 'λάθος προβολή επιλογών');
    const card = E.drawRiskCard(E.closeVote(chosen),pid);
    await tabletWrite({ cg: card });
    const phone = (await viewAs(pid)).state.mg.cg;
    assert(phone.riskCard[pid].until === card.riskCard[pid].until, 'διαφορά προθεσμίας');
    await tabletWrite({ cg: E.resolveRisk(card,pid,true) });
    const result = (await viewAs(other)).state.mg.cg;
    assert(E.finalScore(result,pid) === E.finalScore(start,pid)+6 && result.riskReveal.delta === 6, 'λάθος αποτέλεσμα');
  });

  await step('Φινάλε · κλήση από Tablet και άνοιγμα κουτιού από κινητό', async () => {
    const pid = players[0].id;
    const start = (await tabletRead()).state.mg.cg;
    const cg = E.inviteBox(start, pid);
    assert(cg.boxTurn, 'δεν άνοιξε η σειρά της παίκτριας');
    await tabletWrite({ cg });
    const phone = (await viewAs(pid)).state.mg.cg;
    assert(!phone.boxDecks && phone.boxTurn?.pid === pid, 'λάθος προβολή κινητού');
    const action = { type: 'cg_final_box', at: Date.now() + 10000, playerId: pid, turnAt: phone.boxTurn.at, value: 3 };
    await asPlayer(pid, { mg: { playerAction: action } });
    const mg = (await tabletRead()).state.mg;
    const next = applyMovieAction(mg.cg, mg.playerAction, { players }).cg;
    await tabletWrite({ cg: next, playerAction: null });
    const tv = (await viewAs(players[1].id)).state.mg.cg;
    const value = cg.boxDecks[pid][2];
    assert(tv.boxDone?.[pid]?.val === value && tv.boxReveal?.values[2] === value && !tv.boxDecks, 'λάθος αποκάλυψη');
    assert(E.finalScore(tv, pid) === E.finalScore(start, pid) + value, 'λάθος σύνολο');
    await tabletWrite({ cg: E.undo(next) });
    const undo = (await tabletRead()).state.mg.cg;
    assert(!undo.boxDone?.[pid] && E.finalScore(undo, pid) === E.finalScore(start, pid), 'λάθος αναίρεση');
  });

  await step('ΣΤΟΠ από κινητό στην Ταινία', async () => {
    await asPlayer(players[2 % COUNT].id, { mg: { stop: true, stopAt: Date.now(), stopBy: players[2 % COUNT].id } });
    assert((await tabletRead()).state.mg.stop === true, 'το ΣΤΟΠ δεν καταγράφηκε');
  });
}

main()
  .catch(() => {})
  .finally(async () => {
    for (const fn of cleanup.reverse()) await fn();
    const failed = results.filter((r) => !r.ok);
    console.log(`\n${results.length - failed.length}/${results.length} βήματα πέρασαν. Η δοκιμαστική βραδιά σβήστηκε.`);
    process.exit(failed.length ? 1 : 0);
  });
