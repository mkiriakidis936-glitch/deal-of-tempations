import {Router} from 'express'
import {randomUUID} from 'node:crypto'
import {pool,query} from './db.js'
import {advance,realResult,syncStory} from "../src/experience365/runtime.js"
import {pinOk,publish365,hotelDraw} from './entities.js'
import {start,view} from '../src/experience365/engine.js'

export const init365=()=>query('CREATE TABLE IF NOT EXISTS experience365 (key text primary key, data jsonb NOT NULL, rev integer NOT NULL DEFAULT 1)')
const fail=(msg,status=400)=>{throw Object.assign(Error(msg),{http:status})}
const choices=p=>p.items.filter(x=>x.offer).map(({id,title})=>({id,title}))
export function router365(){
 const r=Router()
 r.post('/',async(req,res)=>{
  const {op,id,sessionCode,playerId,pin,action,rev,token}=req.body||{}
  const admin=req.user?.role==='admin'
  let db,changed
  res.set('Cache-Control','no-store')
  try{
   if(!admin&&!['watch','vote','poll','submit'].includes(op))fail('Απαιτείται σύνδεση διαχειριστή',403)
   if(op==='list'){
    const {rows}=await query("SELECT key,rev,data->'plan'->>'title' as title FROM experience365 WHERE key LIKE 'plan:%' ORDER BY title")
    return res.json(rows)
   }
   // Φωτογραφίες και ήχοι που χρησιμοποιούν τα προγράμματα: δεν προτείνονται για σβήσιμο στις Φωτογραφίες.
   if(op==='media'){
    const {rows}=await query("SELECT CASE WHEN key LIKE 'plan:%' THEN data->'plan' ELSE data END as plan FROM experience365 WHERE key LIKE 'plan:%' OR (key LIKE 'live:%' AND data->>'phase'<>'end')")
    return res.json([...new Set(JSON.stringify(rows).match(/\/media\/[^"?\\]+/g)||[])])
   }
   db=await pool.connect();await db.query('BEGIN')
   const finish=async value=>{await db.query('COMMIT');if(changed)publish365(changed);res.json(value)}
   const get=async(k,lock=true)=>(await db.query('SELECT data,rev FROM experience365 WHERE key=$1'+(lock?' FOR UPDATE':''),[k])).rows[0]
   const save=async(k,d)=>(await db.query('INSERT INTO experience365(key,data) VALUES ($1,$2) ON CONFLICT(key) DO UPDATE SET data=excluded.data,rev=experience365.rev+1 RETURNING rev',[k,d])).rows[0].rev
   if(['poll','submit'].includes(op)){
    if(typeof token!=='string'||token.length!==36)fail('Άκυρη πρόσκληση')
    const invite=await get('link:'+token,false)
    if(!invite)fail('Δεν βρέθηκε πρόσκληση')
    const {data}=await get(invite.data.plan)
    const items=choices(data.plan)
    if(op==='submit'){
     if(!items.some(x=>x.id===id)||data.votes[token])fail('Η ψήφος δεν είναι διαθέσιμη')
     data.votes[token]=id;await save(invite.data.plan,data)
    }
    await finish({title:data.plan.title,items,voted:!!data.votes[token]});return
   }
   if(['load','save','invite'].includes(op)){
    const k=id||'plan:'+randomUUID()
    if(typeof k!=='string'||!k.startsWith('plan:'))fail('Άκυρο πρόγραμμα')
    const old=await get(k)
    if(id&&!old)fail('Δεν βρέθηκε πρόγραμμα')
    const data=old?.data||{votes:{},links:[]}
    let v=old?.rev
    if(op==='save'){
     if(old&&rev!==v)fail('Το πρόγραμμα άλλαξε. Φόρτωσέ το ξανά.',409)
     const p=req.body.plan
     if(!p?.title?.trim()||!Array.isArray(p.items))fail('Χρειάζεται τίτλος')
     data.plan=p;v=await save(k,data)
    }else if(!old)fail('Αποθήκευσε πρώτα')
    if(op==='invite'){
     const t=randomUUID()
     await save('link:'+t,{plan:k});data.links.push(t);v=await save(k,data)
    }
    await finish({...data,id:k,rev:v});return
   }
   if(!sessionCode)fail('Δεν υπάρχει παρτίδα')
   const write=['start','action','vote'].includes(op)
   const session=(await db.query("SELECT id,data FROM records WHERE entity='GameSession' AND data->>'sessionCode'=$1 ORDER BY updated_date DESC LIMIT 1"+(write||op==='host'?' FOR UPDATE':''),[String(sessionCode).toUpperCase()])).rows[0]
   if(!session)fail('Η παρτίδα δεν βρέθηκε',404)
   const state=session.data.state||{},key='live:'+session.id
   if(op==='vote'&&(!playerId||!pinOk(state,playerId,pin)))fail('Έλεγξε τη σύνδεσή σου',403)
   if(write)await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[key])
   const old=await get(key,false)
   let s=old?.data,v=old?.rev
   let target=state
   if(op==='host'&&s&&!state.mg?.stop&&!state.suiteStop&&!state.stopActive){
    const result=realResult(s,state)
    if(result){
     const out=advance(s,result,null,state)
     s=out.s;target=out.session;v=await save(key,s)
    }else{
    const fresh=syncStory(s,state)
    if(fresh!==s){s=fresh;v=await save(key,s)}
    }
   }
   if(write){
    if((state.mg?.stop||state.suiteStop||state.stopActive)&&action?.op!=='stop')fail('Η παρτίδα έχει σταματήσει')
    if(op==='start'){
     if(s&&s.phase!=='end')fail('Υπάρχει ενεργό πρόγραμμα')
     const plan=(await get(id,false))?.data?.plan
     if(!plan)fail('Επίλεξε πρόγραμμα')
     s=start(plan,(state.players||[]).map(({id,name})=>({id,name})))
     s.run=randomUUID();s=syncStory(s,state)
    }else{
     if(!s||s.run!==req.body.run||op==='action'&&v!==rev)fail('Άλλαξε η κατάσταση. Δοκίμασε ξανά.',409)
     if(s.phase==='end'||op==='vote'&&!['vote','studio'].includes(action?.op))fail('Μη διαθέσιμη ενέργεια')
     const result=advance(s,action,op==='vote'?playerId:null,state)
     s=result.s;target=result.session
     if(target.tower&&state.tower&&target.tower.floor&&target.tower!==state.tower&&['card','final'].includes(target.tower.phase)&&state.tower.phase!==target.tower.phase){
      await hotelDraw(db,{id:session.id,state:{...state,tower:{...state.tower,player:target.tower.player}}},{type:'draw',dest:target.tower.floor})
     }
    }
    v=await save(key,s)
   }
   if(target!==state||write&&!!state.experience365!==(s.phase!=='end')){
     const next={...target,experience365:s.phase!=='end'}
     changed=(await db.query("UPDATE records SET data=jsonb_set(data,'{state}',$1::jsonb),updated_date=GREATEST(clock_timestamp(),updated_date+interval '1 millisecond') WHERE id=$2 AND entity='GameSession' RETURNING *",[JSON.stringify(next),session.id])).rows[0]
   }
   await finish({rev:v,run:s?.run,state:s?(admin&&op!=='watch'&&op!=='vote'?s:view(s,playerId)):null})
  }catch(e){if(db)await db.query('ROLLBACK').catch(()=>{});res.status(e.http||400).json({error:e.code?'Σφάλμα αποθήκευσης':e.message})}
  finally{db?.release()}
 })
 return r
}
