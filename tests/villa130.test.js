import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,game,direct,visitor,guestView,publicShow,ghost,comment} from '../server/villaCore.js'
import {initCampaign} from '../src/lib/campaignEngine.js'
function villa(){
 const d=fresh('Villa')
 const g={id:'s',rank:[{id:'a',name:'A',score:12},{id:'b',name:'B',score:5}],act:1}
 const send=(type,a={})=>direct(d,g,{type,...a})
 send('guest',{name:'B',pid:'b',packing:'bag\nbag',agenda:'One\nTwo'})
 const p=d.guests[0]
 return {d,g,p,send,visit:(type,a={})=>visitor(d,p,g,{type,...a}),view:()=>guestView(d,p,g)}
}
test('Design stays private, take snapshots the scene, timer and clear return to the game',()=>{
 const {d,g,send}=villa()
 send('save',{title:'Original',seconds:10})
 assert.equal(publicShow(d,g).live,null)
 const saved=d.scenes[0].id
 send('take',{saved});send('save',{id:saved,title:'Changed'})
 assert.equal(publicShow(d,g).live.title,'Original')
 assert.equal(publicShow(d,g,d.live.at+10000).live,null)
 assert.equal(publicShow(d,{...g,paused:true}).live,null)
 send('clear');assert.equal(d.live,null)
})
test('Personal chapters, hidden hour and code are gated by act',()=>{
 const {send,view,g,visit}=villa()
 send('story',{chapters:'α | One\n7 | Two',secret:'final'})
 send('save',{title:'guest',listed:true});send('save',{title:'private'})
 assert.equal(view().schedule.length,1);send('hour',{on:true});assert.deepEqual(view().schedule,[])
 assert.equal(view().secret,'');assert.equal(view().agenda.length,1);assert.equal(view().chapters.length,1)
 assert.throws(()=>visit('code',{answer:'α7'}))
 g.act=2;visit('code',{answer:'Α7'});assert.equal(view().secret,'final')
})
test('QR scan idempotency, disabled codes and one-use vault rewards',()=>{
 const {d,p,visit,send}=villa()
 send('station',{title:'x',reward:'key',text:'found'})
 const t=d.stations[0],a={station:t.token}
 visit('scan',a);visit('scan',a)
 assert.equal(p.items.length,1)
 const spend=()=>send('spend',{id:p.id,item:p.items[0].id})
 spend();assert.throws(spend)
 send('removeStation',{id:t.id});assert.throws(()=>visit('scan',a))
})
test('Capacity, arrival, revoked pass and checklists',()=>{
 const {p,send,visit}=villa()
 send('room',{name:'Suite',capacity:1,text:'Welcome'})
 send('guest',{...p,packing:'bag',room:'Suite'})
 assert.throws(()=>send('guest',{name:'A',room:'Suite'}))
 visit('pack',{item:'bag',checked:true});assert.deepEqual(p.packed,['bag'])
 const pass=p.pass;send('admit',{pass});assert.throws(()=>send('admit',{pass}))
 send('revoke',{id:p.id});assert.throws(()=>send('admit',{pass}))
})
test('Negotiation and Iris leave game scores unchanged',()=>{
 const {d,g,p,visit,send,view}=villa(),original=structuredClone(g)
 send('options',{bank:true,persona:'Σύμμαχος',comment:true})
 assert.equal(ghost(d,g).pid,p.pid);visit('ghost');assert.throws(()=>visit('ghost'))
 const b=view().banker;visit('counter',{...b,ask:b.value+3})
 const c=view().banker;assert.ok(c.value>b.value)
 visit('accept',c);assert.throws(()=>visit('accept',c));assert.equal(p.items.length,2)
 assert.equal(publicShow(d,g).comment,comment(g))
 assert.deepEqual(g,original);g.act++;assert.equal(view().banker.round,0)
})
test('Visual timeline follows each campaign format',()=>{
 for(const [format,n] of [['quick',4],['h48',7],['h72',10]]){
 const players=[{id:'p',name:'P'}]
 assert.equal(game({players,mg:{cg:initCampaign(players,{format})}}).acts.length,n)
 }
})
test('Banker adapts to completed counteroffers on the next act',()=>{
 const {p,send,visit,view,g}=villa()
 send('options',{bank:true})
 const b=view().banker
 visit('counter',{...b,ask:b.value+1})
 visit('accept',view().banker)
 g.act++
 const learned=view().banker.value
 delete p.negotiations
 assert.equal(learned,view().banker.value+1)
})
