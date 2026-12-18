import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/lib/campaignEngine.js';
import { applyMovieAction } from '../src/lib/movieActions.js';

const players = ['a','b','c','d'].map((id,i) => ({ id, name: String(i) }));
const game = () => E.openVote(E.toFinale(players.reduce((cg,p,i) => E.applyDelta(cg,p.id,{points: 15-i*4}), E.initCampaign(players))), {kind:'risk', roster:players}, 500);
const pick = (cg,playerId,turnAt = 500) => applyMovieAction(cg,{type:'cg_risk',playerId,value:'risk',turnAt},{players}).cg;

test('11.4 · σταθερή τριάδα και εκπρόθεσμες επιλογές', () => {
  const cg = E.applyDelta(game(),'d',{points:30});
  assert.deepEqual(E.voteVoters(cg,players),['a','b','c']);
  assert.equal(pick(cg,'d'),cg);
  assert.equal(pick(cg,'c',499),cg);
  assert.equal(pick(cg,'c').risk.c,'risk');
  const end = E.closeVote(cg);
  assert.equal(pick(end,'b'),end);
  assert.equal(E.openVote(end,{kind:'risk',roster:players}),end);
});
test('11.4 · μία κάρτα κάθε φορά, κοινή προθεσμία και αναίρεση', () => {
  const vote = pick(pick(game(),'a'),'b');
  assert.equal(E.drawRiskCard(vote,'a'),vote);
  const closed = E.closeVote(vote);
  assert.equal(E.inviteBox(closed,'c'),closed);
  assert.equal(E.lockFinal(closed,players),closed);
  const c = E.drawRiskCard(closed,'a',()=>0,500);
  assert.equal(c.riskCard.a.until,60500);
  assert.equal(E.drawRiskCard(c,'b'),c);
  assert.equal(E.resolveRisk(c,'b',true),c);
  const end = E.resolveRisk(c,'a',false,60501);
  assert.equal(E.finalScore(end,'a'),9);
  assert.equal(E.resolveRisk(end,'a',false),end);
  assert.equal(E.activeRisk(E.undo(end)),'a');
  const done = E.resolveRisk(E.drawRiskCard(end,'b'), 'b',true);
  assert.equal(E.pendingRisk(done),false);
  assert.equal(E.inviteBox(done,'c').boxTurn.pid,'c');
});
test('11.4 · προεπισκόπηση θέσης με μπόνους ηπείρων χωρίς αλλαγή σκορ', () => {
  const cg = {...game(),conquered:{0:{winner:'b',continent:'asia'},1:{winner:'b',continent:'asia'}}};
  assert.deepEqual(E.riskProjection(cg,players,'b',-6),{place:2,score:10});
  assert.equal(E.finalScore(cg,'b'),16);
  assert.equal(JSON.parse(E.exportCampaign(cg,players).json).ranking[0].πόντοι_ηπείρων,5);
});
