import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
function worker(){
 const handlers={},opened=[],focused=[],messages=[],notifications=[]
 const origin='https://game.test'
 const clients=['/tv','/admin','/play?code=ABCD'].map(path=>({url:origin+path,focus:()=>focused.push(path),postMessage:m=>messages.push([path,m]),navigate:()=>assert.fail('unexpected navigation')}))
 const self={location:{origin},addEventListener:(type,fn)=>handlers[type]=fn,clients:{matchAll:async()=>clients,openWindow:url=>opened.push(url)},registration:{showNotification:(title,body)=>notifications.push({title,body})}}
 runInNewContext(readFileSync('public/sw.js','utf8'),{self,URL})
 const dispatch=async(type,data)=>{const tasks=[];handlers[type]({...data,waitUntil:p=>tasks.push(p)});await Promise.all(tasks)}
 const click=url=>dispatch('notificationclick',{notification:{close(){},data:{url}}})
 return {opened,focused,messages,notifications,dispatch,click}
}
test('An existing phone is focused without navigating a TV or admin',async()=>{
 const w=worker();await w.click('/play?code=ABCD');assert.deepEqual(w.focused,['/play?code=ABCD']);assert.deepEqual(w.opened,[])
})
test('Different session opens separately and an external target is ignored',async()=>{
 const w=worker();await w.click('/play?code=EFGH');await w.click('https://elsewhere.test/');assert.deepEqual(w.focused,[]);assert.deepEqual(w.opened,['https://game.test/play?code=EFGH'])
})
test('Player push creates a notification and a message for the phone',async()=>{
 const w=worker();await w.dispatch('push',{data:{json:()=>({title:'Turn',sessionCode:'ABCD',playerId:'p1',url:'/play?code=ABCD'})}})
 assert.equal(w.messages.length,1);assert.equal(w.messages[0][1].playerId,'p1');assert.equal(w.notifications[0].body.data.url,'/play?code=ABCD')
})
import {webDuration} from '../src/lib/webDuration.js'
test('Recovered campaigns preserve the selected format or an explicit duration',()=>{
 for(const [format,minutes] of Object.entries({quick:240,h48:2880,h72:4320})){
  const state={mode:'deal_movie',mg:{cg:{format}}}
  assert.equal(webDuration(state,300),minutes)
  assert.equal(webDuration({...state,gameDurationMinutes:91},300),91)
 }
 assert.equal(webDuration({},300),300)
})
