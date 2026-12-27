import test from 'node:test'
import assert from 'node:assert/strict'
import {media25} from '../src/v25/media.js'
import {titles,base25,cases,robot25} from '../src/v25/games.js'
import {start,step,view,blank,exercise} from '../src/experience365/engine.js'
import {simulation,advance} from '../src/experience365/runtime.js'
import {readFileSync} from 'node:fs'
const people=Array.from({length:7},(_,i)=>({id:'p'+i,name:'P'+i}))
const make=(kind,story)=>{const a={id:'a',kind,title:kind,original:{},...base25(kind),brief:'QA',loot25:15}
 if(story)a.story=story
 if(!a.cards25.length)a.cards25=[{},{}]
 a.cards25.forEach((v,i)=>{v.m='/media/'+i})
 return {...blank(),items:[a]}}
test('25 photo pairs and prompts',()=>{
 const txt=readFileSync('docs/Deal-25-172.txt','utf8')
 assert.equal(new Set(media25.map(v=>v[1])).size,172)
 for(const [,file] of media25)assert(txt.includes('\n'+file+'\n'))
})
for(const kind of Object.keys(titles))for(const d of kind==='files'?cases:[null])test('25 '+kind+' '+(d?.name||''),()=>{
 const p=make(kind,d)
 for(const result of ['win','loss','tie']){
  let s=start(p,people),session=simulation(p,people)
  function send(a,pid=null){({s,session}=advance(s,a,pid,session,true))}
  send({op:'go',player:'p0',rival:'p1'})
  if(d)assert(!JSON.stringify(view(s,'p1')).includes(d.why))
  for(let i=0;i<200&&!s.stage.done;i++){
   const [a,pid]=robot25(s,p.items[0],result)
   send(a,pid)
   if(pid)assert.throws(()=>send(a,pid))
   s=JSON.parse(JSON.stringify(s))
  }
  assert(s.stage.done)
  if(kind==='heist')assert.equal(Object.values(session.mg.cg.players).reduce((a,b)=>a+b.loot,0),15)
  send({op:'next'});assert.equal(s.phase,'end')
 }
 assert(exercise(p,people).at(-1).done)
})
