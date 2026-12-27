import {test} from 'node:test'
import assert from 'node:assert/strict'
import {analyze,blank,exercise,start,step,view} from '../src/experience365/engine.js'
import {slots} from '../src/experience365/slots.js'
import {MODE_MEDIA_SECTIONS} from '../src/data/modes/modeRegistry.js'
const people=['a','b','c','d'].map(id=>({id,name:id}))
const original={m:'m',t:'t',label:'Original'},summer={m:'ms',t:'ts',label:'Summer'}
const scene={id:'1',day:1,title:'A',kind:'challenge',original,summer,seconds:10}
const plan=(...items)=>({...blank(),items})
const go={op:'go',player:'a',rival:'b'}
const vote=(s,id,i)=>step(s,{op:'vote',turn:s.turn,i},id)
test('365 · exact filename pairs',()=>{
 assert.equal(slots.length,24)
 const reg=MODE_MEDIA_SECTIONS.deal_movie
 for(const [id] of slots)for(const wide of [false,true])assert.equal(reg.find(x=>x.id===id+(wide?'_tv':'')).filename,id+(wide?'_16x9':'')+'.jpg')
})
for(const by of ['player','rival','host','banker','random','group'])test('365 · Dual '+by,()=>{
 const p=plan({...scene,version:'dual',by})
 const runs=exercise(p,people)
 assert.deepEqual(runs.map(r=>view(r.state).photos[0].t),['t','ts'])
})
test('365 · Photo Duel excludes competitors, rejects duplicates, resolves tie',()=>{
 let s=step(start(plan({...scene,kind:'duel'}),people),go)
 s=step(s,{op:'duel'})
 assert.throws(()=>vote(s,'b',0))
 s=vote(s,'c',0);assert.throws(()=>vote(s,'c',1))
 s=vote(s,'d',1);assert.deepEqual(s.tie,[0,1])
 assert.equal(step(s,{op:'decide',i:1}).result,'b')
})
test('365 · Choose locks the selected photo and rejects late votes',()=>{
 const s=step(start(plan({...scene,kind:'choose',choices:[original,summer]}),people),go)
 assert.throws(()=>vote(s,'b',1))
 const voted=vote(s,'a',1)
 assert.equal(view(voted).photos[0].t,'ts')
 assert.throws(()=>vote(voted,'a',0))
})
test('365 · Multiverse explores branches, rejects loops, preserves unknown duration',()=>{
 const p=plan({...scene,kind:'fork',routes:[{label:'x',to:'2'},{label:'y',to:'3'}]},{...scene,id:'2'},{...scene,id:'3'})
 assert.deepEqual(analyze(p).duration,[20,30,2]);assert.deepEqual(exercise(p,people).filter(r=>r.done).map(r=>r.seconds),[30,20])
 p.items[1].seconds='';assert.equal(analyze(p).duration[1],null)
 p.items[1].next='1';assert.throws(()=>start(p,people))
})
test('365 · Unknown Case, no leakage before reveal and no double opening',()=>{
 const p=plan(scene);p.box={enabled:true,reveal:'1',content:'secret'}
 let s=start(p,people)
 for(const value of ['claim','transfer','assign','ready','open']){
  assert(!JSON.stringify(view(s,'a')).includes('secret'))
  s=step(s,{op:'box',value,to:'a',reason:'won',confirm:true})
 }
 assert.equal(view(s).box.content,'secret');assert.equal(s.box.history.length,1)
 assert.throws(()=>step(s,{op:'box',value:'open',confirm:true}))
})
test('365 · Indoor eligibility and 48/72 hour day bounds',()=>{
 const p={...plan({...scene,day:3}),indoor:true,days:2}
 assert.equal(analyze(p).errors.length,2)
 p.days=3;p.items[0].inside=true;assert.equal(analyze(p).errors.length,0)
})

import {advance,checkScene,simulation,syncStory} from '../src/experience365/runtime.js'
import {traverse} from '../src/experience365/engine.js'
import {TRIALS} from '../src/data/modes/campaignContent.js'
import {applyDelta} from '../src/lib/campaignEngine.js'

test('365 · paths after a merge include each downstream choice',()=>{
 const fork=(id,to)=>({...scene,id,kind:'fork',routes:[{label:'X',to},{label:'Y',to}]})
 const runs=exercise(plan(fork('1','2'),fork('2','3'),{...scene,id:'3',version:'dual',by:'player'}),people)
 const done=runs.filter(r=>r.done)
 assert.equal(done.length,8)
 assert.equal(new Set(done.map(r=>r.route.join('/'))).size,8)
})
test('365 · Duel awards the rival once and opens the case on the configured scene',()=>{
 const p=plan({...scene,kind:'duel',caseRule:'winner',original:{...original,points:7}})
 p.box={enabled:true,initial:1,reveal:'1',autoOpen:true,changes:1,content:'SECRET'}
 let s=start(p,people),session=simulation(p,people)
 function send(action,id=null){({s,session}=advance(s,action,id,session))}
 send(go);send({op:'duel'})
 send({op:'vote',turn:s.turn,i:1},'c')
 assert(!JSON.stringify(view(s)).includes('SECRET'))
 send({op:'vote',turn:s.turn,i:1},'d')
 assert.equal(s.box.holder,'b');assert.equal(view(s).box.content,'SECRET')
 assert.equal(session.mg.cg.players.b.points,7)
 assert.throws(()=>send({op:'vote',turn:s.turn,i:1},'d'))
 send({op:'next'})
 assert.equal(session.mg.cg.ledger.length,1)
})
test('365 · story queue follows ledger and dismissed entries stay dismissed',()=>{
 const p=plan(scene),state=simulation(p,people)
 let s=syncStory(start(p,people),state)
 state.mg.cg=applyDelta(state.mg.cg,'a',{points:5})
 s=syncStory(s,state)
 assert(s.events.some(e=>e.text.includes('+5')))
 s=step(s,{op:'dismiss',index:0})
 assert.equal(syncStory(s,state),s)
})
test('365 · native trial runs with actual roster and selected variant',()=>{
 const p=plan({...scene,kind:'trial',version:'dual',by:'player',ref:'trial:'+TRIALS[0].id,native:true})
 const runs=[...traverse(p,people,checkScene)]
 assert.equal(runs.length,4)
 assert.deepEqual(runs.map(r=>r.session.mg.cg.trial.outcome),['win','lose','win','lose'])
 for(const r of runs){assert.equal(r.session.mg.cg.trial.pid,'a');assert.equal(r.session.mg.cg.trial.id,TRIALS[0].id)}
})
test('365 · case condition reports blocked path instead of inventing a holder',()=>{
 const p=plan({...scene,caseRule:'success'})
 p.box={enabled:true,reveal:'1',autoOpen:true,content:'X'}
 const rows=exercise(p,people)
 assert.equal(rows.filter(r=>r.done).length,1)
 assert.equal(rows.filter(r=>r.error).length,1)
})
