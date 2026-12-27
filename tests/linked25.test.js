import test from 'node:test'
import assert from 'node:assert/strict'
import {base25} from '../src/v25/games.js'
import {blank,start} from '../src/experience365/engine.js'
import {advance,simulation} from '../src/experience365/runtime.js'
import {automatic,inner} from '../src/v25/rounds.js'
import {graph} from '../src/v25/dependencies.js'
import {geometry} from '../src/v25/screens.js'
import {MINI_GAMES} from '../src/lib/miniGames.js'
import {ALL_GAMES} from '../src/data/modes/continentGames.js'
import {dondPick,dondStart,dondOpen} from '../src/lib/movieGamesEngine.js'

const ps='abcdefg'.split('').map(id=>({id,name:id}))
const make=kind=>({id:'s',title:kind,kind,original:{},...base25(kind)})
function setup(x){
 const p={...blank(),items:[x]},session=simulation(p,ps)
 return {s:start(p,ps),session}
}
function move(r,action,pid=null,sim=false){
 return advance(r.s,action,pid,r.session,sim)
}
const go={op:'go',player:'a',rival:'b'}
function classic(kind){
 const x={...make(kind),linkDeal:true}
 x.cards25.forEach((v,i)=>{v.t='/media/'+i+'.jpg'})
 const r=setup(x)
 let cg=dondPick(dondStart(r.session.mg.cg,'a'),16)
 for(let i=1;i<=5;i++)cg=dondOpen(cg,i).cg
 r.session.mg.cg=cg
 return r
}
test('real DEAL mirrors fifth opened case without opening or scoring again',()=>{
 const r=classic('cases')
 assert.throws(()=>move(r,{...go,player:'b'}))
 const after=move(r,go)
 assert.equal(after.s.stage.index,4)
 assert.deepEqual(after.session.mg.cg,r.session.mg.cg)
})
for(const i of [0,1,2])test('banker offer selection '+i,()=>{
 let r=move(classic('banker'),go)
 r=move(r,{op:'studio',cmd:'answer',index:i,turn:r.s.turn},'a')
 const next={op:'studio',cmd:'next',turn:r.s.turn}
 const copy=structuredClone(r)
 copy.session.mg.cg.dond.round++
 assert.throws(()=>move(copy,next))
 r=move(r,next)
 assert.equal(r.session.mg.cg.dond.decision,i===2?'nodeal':'deal')
 assert.throws(()=>move(r,next))
})
test('board opens native game for current mover',()=>{
 const x=make('board')
 x.cards25[0].ref='main:dond'
 let r=move(setup(x),go)
 r=move(r,{op:'studio',turn:r.s.turn,cmd:'next',to:1})
 assert.equal(r.session.mg.cg.dond.pid,'a')
 assert.equal(r.s.hidden,true)
 assert.equal(r.s.nativeId,x.id)
})
for(const ref of ['main:dond','main:guess','main:beerpong','main:tod','new:spin',...MINI_GAMES.flatMap(d=>['mini:'+d.id,'party:'+d.id]),...ALL_GAMES.map(d=>'game:'+d.id)]){
 test('native rehearsal '+ref,()=>{
  const x={...make('game'),ref,native:true}
  let r=move(setup(x),go,null,true),n=0
  for(const session of inner(r.s,r.session,'win')){r.session=session;n++}
  assert(n>0)
  r=move(r,...automatic(r.s),true)
  assert.equal(r.s.phase,'end')
 })
}
test('screen alignment by geometry, including irregular panels and mirrored fallback',()=>{
 const screens=[1920,-1280,0].map((left,i)=>({left,width:i===1?1280:1920,height:1080}))
 assert.equal(geometry(screens,screens[0]).index,2)
 assert.equal(Math.abs(geometry(screens,screens[1]).left),0)
 assert.equal(geometry([screens[0],screens[0],screens[2]],screens[0]),null)
})
test('references include transitive impact, branches, missing media and unresolved IDs',()=>{
 const items=[{...make('board'),cards25:[{ref:'game:a',m:'/media/m.jpg'},{ref:'game:unknown'}]},{...make('game'),id:'b',ref:'game:b'}]
 const g=graph([{key:'game:a'},{key:'game:b'}],[{...blank(),items}],[],{})
 assert.deepEqual(g.impact('game:b'),['365/0/b','365/0/s'])
 assert(g.missing.get('365/0/s').has('game:unknown'))
 assert(g.missing.get('365/0/s').has('/media/m.jpg'))
})
test('board requires enough players for an assigned game and rejects a closed finish',()=>{
 const x=make('board')
 x.cards25[0]={tile:0,ref:'event:cup',min:4}
 assert.throws(()=>start({...blank(),items:[x]},ps.slice(0,3)))
 x.cards25.at(-1).closed=true
 assert.throws(()=>setup(x))
})
