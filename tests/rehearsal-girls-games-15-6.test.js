import test from 'node:test';
import assert from 'node:assert/strict';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import * as E from '../src/lib/campaignEngine.js';
import * as BD from '../src/lib/movieBoardEngine.js';
import * as G from '../src/lib/movieGamesEngine.js';
import * as GG from '../src/lib/girlsGamesEngine.js';

// Ίδια επεξεργασία ενεργειών κινητού με το Tablet (ActCampaign), μαζί με τις ψήφους των Girls' Games.
function applyBot(c, a, rnd) {
  const pid = a.playerId;
  if (a.type === 'cg_roll' && BD.turnPid(c) === pid && !c.board?.pending) { const r = BD.boardRoll(c, pid, BD.rollDie(rnd), c.__now); return r.ok ? r.cg : c; }
  if (a.type === 'cg_wheel_ok' && c.wheel?.pid === pid) return G.confirmWheel(c);
  if (a.type === 'cg_tod' && c.tod?.pid === pid) return G.todChoose(c, a.value);
  if (a.type === 'cg_vote' && c.votes?.open) return { ...c, votes: { ...c.votes, ballots: { ...c.votes.ballots, [pid]: String(a.value) } } };
  if (a.type === 'cg_final' && c.votes?.open) return { ...c, finalVotes: { ...(c.finalVotes || {}), [pid]: a.target }, votes: { ...c.votes, ballots: { ...c.votes.ballots, [pid]: String(a.target) } } };
  if (a.type === 'cg_risk' && c.votes?.open) return { ...c, votes: { ...c.votes, ballots: { ...c.votes.ballots, [pid]: a.value } } };
  if (a.type === 'cg_nail') return { ...c, players: { ...c.players, [pid]: { ...E.statsOf(c, pid), nail: a.nail, nailLocked: true } } };
  if (a.type === 'cg_gg' && c.game === 'gg') return GG.ggVote(c, pid, a.value);
  return c;
}
const seeded = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

for (const seed of [1, 7, 42]) {
  test(`15.6.0 · η πρόβα παίζει Girls' Games (ψηφίζουν οι εικονικές) και φτάνει στο φινάλε (σενάριο ${seed})`, () => {
    const rnd = seeded(seed);
    const players = makeBots([], 4, 1);
    let now = 1_000_000;
    let cg = E.initCampaign(players, { format: 'quick', now });
    let shown = { key: '', at: 0 };
    const played = new Set(); let finishedGG = 0; let votes = 0;
    for (let tick = 0; tick < 40000 && cg.status !== 'finale'; tick += 1) {
      now += 500; cg.__now = now;
      const a = botAction({ cg, players, now, rnd });
      if (a) { if (a.type === 'cg_gg') votes += 1; cg = applyBot(cg, a, rnd); }
      if (cg.game === 'gg' && cg.gg) { played.add(cg.gg.id); if (cg.gg.phase === 'end') finishedGG += 1; }
      const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
      if (!s) continue;
      if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
      if (now - shown.at >= s.wait) { cg = s.run(cg); shown = { key: '', at: 0 }; }
    }
    assert.equal(cg.status, 'finale', 'η πρόβα κόλλησε');
    assert.ok(played.size >= 1, "δεν παίχτηκε κανένα Girls' Game");
    assert.ok(votes > 0, 'οι εικονικές δεν ψήφισαν');
    assert.ok(finishedGG > 0, "κανένα Girls' Game δεν ολοκληρώθηκε");
  });
}
