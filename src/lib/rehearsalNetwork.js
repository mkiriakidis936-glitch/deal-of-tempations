import { initCampaign, openVote } from './campaignEngine.js';
import { applyMovieAction } from './movieActions.js';
import { olderSnapshot } from './sessionClock.js';

// Deterministic transport simulation, independent of the current production session.
export function networkDrill() {
  const players=['a','b','c'].map(id=>({id,name:id}));
  const base=openVote(initCampaign(players,{format:'quick'}),{kind:'vote',q:'Πρόβα'});
  const actions=players.map(p=>({type:'cg_vote',playerId:p.id,value:p.id,at:1000}));
  const apply=(c,a)=>applyMovieAction(c,a,{players}).cg;
  const snapshot=(cg,t)=>({id:'rehearsal',updated_date:new Date(t).toISOString(),cg});
  const offline=snapshot(base,1000);
  const live=snapshot(actions.slice(0,2).reduce(apply,base),2000);
  const restored=olderSnapshot(live,offline)?live:offline;
  const final=apply(restored.cg,actions[2]);
  const complete=c=>players.every(p=>c.votes.ballots[p.id]===p.id);
  return [
    ['Επανασύνδεση μετά από δύο ψήφους',complete(final)],
    ['Καθυστερημένο στιγμιότυπο απορρίπτεται',restored===live && !olderSnapshot(offline,live)],
    ['Τρεις ψήφοι την ίδια στιγμή, σε κάθε σειρά',actions.every((_,i)=>{
      const order=[...actions.slice(i),...actions.slice(0,i)];
      return complete(order.reduce(apply,base)) && complete(order.reverse().reduce(apply,base));
    })],
    ['Επαναποστολή χωρίς δεύτερη καταχώριση',actions.every(a=>apply(final,a)===final)]
  ];
}
