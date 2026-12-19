// 12.0.0 · Έλεγχοι τηλεοπτικής ροής, περιεχομένου και οικονομίας.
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
const {cardOf}=await import('../src/data/modes/campaignContent.js');
const {networkDrill}=await import('../src/lib/rehearsalNetwork.js');
const {trackShow,suggestShow,flashFor,resumeDesk}=await import('../src/lib/showDesk.js');
const {libraryIndex,inspectList}=await import('../src/lib/auditContent.js');
const roster=['a','b','c'].map(id=>({id,name:id}));
const initial=(id='who')=>({...E.initCampaign(roster,{format:'quick',now:1}),status:'active',card:{id,pid:'a',pid2:'b',at:10}});
test('12 · Token transfer is atomic and bounded',()=>{
 const cg=initial('blackmarket'),o=cardOf('blackmarket').opts[1];
 assert.equal(E.applyCardOpt(cg,o),cg);
 cg.players.a.tokens=3;
 const x=E.applyCardOpt(cg,o);
 assert.deepEqual([x.players.a.tokens,x.players.b.tokens,x.ledger.length],[2,2,2]);
 assert.equal(E.applyCardOpt(x,o),x);
 cg.players.b.tokens=5;
 assert.equal(E.applyCardOpt(cg,o),cg);
});
test('12 · exact swap and reopen result only for same card',()=>{
 const cg={...initial('swap'),actRule:{act:0,id:'double'}};
 const o=cardOf('swap').opts[1],x=E.applyCardOpt(cg,o);
 assert.deepEqual([x.players.a.points,x.players.b.points],[-2,2]);
 const y=E.undo(x);
 assert.deepEqual(y.players,cg.players);
 assert.ok(!y.card.done);
 assert.ok(E.applyCardOpt(y,o).card.done);
 assert.equal(E.undo({...x,card:null}).card,null);
});
test('12 · live leader, elapsed minutes, manual precedence and expiry',()=>{
 let cg=initial();
 cg.players.a.points=10;
 cg=trackShow(null,cg,roster,100);
 const t=100+47*60000;
 const x=trackShow(cg,E.applyDelta(cg,'b',{points:11}),roster,t);
 const state={mg:{cg:x}};
 assert.match(flashFor(state,t).text,/47/);
 assert.equal(flashFor({...state,breaking:{text:'live',at:t}},t).text,'live');
 assert.equal(flashFor(state,t+12000),null);
 assert.equal(flashFor({...state,autoNewsOff:true},t),null);
 assert.equal(flashFor({...state,stopActive:true},t),null);
 assert.equal(resumeDesk(x.desk,500).since,t+500);
});
test('12 · tight race threshold, card history, director, new session reset',()=>{
 let cg=initial();
 cg.players.a.points=10;cg.players.b.points=9;
 cg=trackShow(null,cg,roster,100);
 const x=trackShow(cg,E.applyDelta(cg,'c',{points:8}),roster,200);
 assert.equal(x.desk.news.kind,'tight');
 assert.equal(x.desk.history.a['card/who'].n,1);
 assert.match(suggestShow(x,roster,{remaining:120},500).hint,/ψηφοφορία/);
 assert.match(suggestShow(x,roster,null,240100).hint,/εκτός/);
 assert.equal(trackShow(x,{...initial(),startedAt:400,card:null},roster,400).desk.history.a,undefined);
});
test('12 · grouped aliases and normalized text',()=>{
 const item={id:'a',text:'Διάλεξε μία παίκτρια'};
 const data=libraryIndex([...inspectList('α',[item]),...inspectList('β',[item,{id:'b',text:'διαλεξε μια παικτρια'}])]);
 assert.equal(data.length,2);
 assert.equal(data[0].similar[0],data[1].uid);
});
test('12 · network drill',()=>{ for(const [name,ok] of networkDrill())assert.ok(ok,name); });
