import {Stage25,Host25} from '../v25/Studio'
import {selectEdition} from '@/lib/media'
import React,{useEffect,useState} from 'react'
import {request} from '@/api/apiClient'
import {movieArt} from '@/lib/movieArt'
import {SafetyBar} from '@/design/ui'
import {current,environments,selectors,needsOutcome,benefit} from './engine'
import './ui.css'
export const api=body=>request('POST','/api/365',body)
const labels={locked:'Κλειδωμένη',claim:'Διεκδίκηση',transfer:'Μεταβίβαση',ready:'Έτοιμη',open:'Ανοιγμένη'}
export function Select({value,items,onChange,label}){
 return <label>{label}<select value={value??''} onChange={e=>onChange(e.target.value)}>{Object.entries(items).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
}
export function Screen({data:d,screen='tv',send,silent=false}){
 const mobile=screen==='phone',wide=mobile?'':'_tv',b=d?.box
 if(!d)return null
 const graphic=d.cast&&[screen,'all'].includes(d.cast.screen)&&!mobile?d.cast:null
 const live=!d.hidden&&!['ready','end'].includes(d.phase)
 const art=movieArt((d.scene||'')+wide)||movieArt(d.scene)
 const boxArt=b&&(b.art?.[b.status]||movieArt('e365_case_0'+(b.status==='open'?3:b.status==='ready'?2:1)+wide))
 if(!graphic&&!live&&!b)return null
 return <div className={'e365 panel365 '+(mobile?'mobile365':'')}>
 {live&&d.studio&&<div className="stage365"><Stage25 d={d} screen={screen} send={send} silent={silent}/></div>}
 {live&&!d.studio&&<div className="stage365">
 {art&&<img className="back365" src={art} alt=""/>}
 <small>{environments[d.place]} · Ημέρα {d.day} {d.seconds? ' · '+d.seconds+'″':''}</small>
 <h2>{d.title}</h2><b>{d.player}{d.rival?' × '+d.rival:''}</b>
 <div className="choices365">{d.photos?.map((v,i)=>{
 const img=mobile?v.m||v.t:v.t||v.m
 return <div key={i}>{img&&<img src={img} alt={v.label}/>}<strong>{v.label}</strong><p>{v.text}</p>{v.reward&&<b>{v.reward}</b>}{Object.entries(benefit(v)).map(([key,n])=><b key={key}> {n} {({points:'πόντοι',tokens:'tokens',loot:'λεία'})[key]}</b>)}
 {d.picking&&d.canVote&&<button onClick={()=>send({op:'vote',turn:d.turn,i})}>Επιλογή</button>}</div>})}</div>
 {d.phase==='vote'&&<div className="row365">{d.choices.map((v,i)=>d.canVote?<button key={i} onClick={()=>send({op:'vote',turn:d.turn,i})}>{v}</button>:<strong key={i}>{i+1} · {v}{d.route?.[i]?.to?' → '+d.route[i].to:''}</strong>)}</div>}
 {d.result&&<h3>Επιλογή · {d.result}</h3>}{d.voted&&d.phase==='vote'&&<p>Η ψήφος καταγράφηκε</p>}
 </div>}
 {b&&<section className="case365">{boxArt&&<img src={boxArt} alt=""/>}<b>THE UNKNOWN CASE · {labels[b.status]}</b> {b.holder||'Χωρίς κάτοχο'} · {b.count} αλλαγές <strong>{b.content}</strong>{screen==='tv'&&b.sound&&!silent&&<audio autoPlay src={b.sound}/>}</section>}
 {graphic&&<div className={'graphic365 f'+graphic.format}>{graphic.text}</div>}
 </div>
}
export function Controls({s,send,desk=false,connect,hasCampaign,stats=[]}){
 const [chooser,choose]=useState(null)
 const [p,P]=useState(''),[r,R]=useState(''),[to,T]=useState(''),[reason,A]=useState(''),[confirm,C]=useState(false)
 const [screen,S]=useState('tv'),[format,F]=useState('1'),[edit,E]=useState({})
 const x=current(s),people=Object.fromEntries(s.people.map(y=>[y.id,y.name])),player=p||s.people[0]?.id,rival=r||s.people.find(y=>y.id!==player)?.id,b=s.box,c=s.plan.box
 const box=value=>send({op:'box',value,to,reason,confirm})
 const pick=i=>send({op:'decide',i})
 return <div className="e365">
 {!desk&&<><small>{s.plan.title} · {s.phase==='end'?'Τέλος':'Ημέρα '+x?.day}</small><h3>{x?.title}</h3>
 {connect&&!hasCampaign&&!x?.ref?.startsWith('tower:')&&<button onClick={()=>connect({ref:'',format:s.plan.days===2?'h48':s.plan.days===3?'h72':'quick'})}>Έναρξη {s.plan.days===2?'48ώρου':s.plan.days===3?'72ώρου':'βραδιάς'} στο παιχνίδι</button>}
 {connect&&!x?.native&&s.phase==='show'&&/^(trial|card|main):/.test(x?.ref)&&<button onClick={()=>connect({ref:x.ref,player:s.player})}>Άνοιγμα στο παιχνίδι · {x.title}</button>}
 {x?.ref&&<p>Game Library · {x.ref} · {s.nativeId===x.id?'Συνδέθηκε με την παρτίδα':x.native?'Αυτόματη εκκίνηση':'Σκηνή 365'}</p>}
 {s.phase==='ready'&&<div className="row365"><Select label="Παίκτρια" items={people} value={player} onChange={P}/><Select label="Αντίπαλος" items={{'':'—',...people}} value={rival} onChange={R}/>{x.version==='dual'&&x.kind!=='choose'&&<Select label="Επιλογή από" items={selectors} value={chooser?.id===s.id?chooser.by:x.by} onChange={by=>choose({id:s.id,by})}/>}<button onClick={()=>send({op:'go',player,rival,by:chooser?.id===s.id?chooser.by:x.by})}>Έναρξη σκηνής</button></div>}
 {['pick','vote'].includes(s.phase)&&<><p>{s.picking?selectors[s.by||x.by]:'Ψηφοφορία'} · {Object.keys(s.votes).length} ψήφοι {s.tie&&' · Ισοψηφία'}</p>
 {s.choices.map((v,i)=><button key={i} disabled={!!s.voters.length||!!s.tie&&!s.tie.includes(i)} onClick={()=>pick(i)}>{v} · {Object.values(s.votes).filter(n=>n===i).length}</button>)}
 {s.tie&&<button onClick={()=>send({op:'again'})}>Νέα ψηφοφορία</button>}</>}
 {x&&s.stage&&!s.stage.done?<Host25 key={s.id} s={s} x={x} send={send} sim={!connect}/>:s.trialAt&&!s.finished&&connect?<p>Το αποτέλεσμα της δοκιμασίας περνά αυτόματα από το παιχνίδι.</p>:['show','result'].includes(s.phase)&&needsOutcome(x)&&!s.finished?<div className="row365"><button onClick={()=>send({op:'outcome',winner:s.player})}>{x.kind==='match'?people[s.player]:'Επιτυχία'}</button>{x.kind==='match'&&<button onClick={()=>send({op:'outcome',winner:s.rival})}>{people[s.rival]}</button>}<button onClick={()=>send({op:'outcome',winner:null})}>{x.kind==='match'?'Ισοπαλία':'Αποτυχία'}</button></div>:s.phase==='show'&&x.kind==='duel'?<button onClick={()=>send({op:'duel'})}>Ψήφος παρέας</button>:['show','result'].includes(s.phase)&&<button onClick={()=>send({op:'next'})}>Ολοκλήρωση → Επόμενο</button>}
 {s.result&&<b> {s.result}</b>}
 {s.phase!=='ready'&&<button onClick={()=>send({op:'hide'})}>{s.hidden?'Προβολή σκηνής':'Επιστροφή στις οθόνες παιχνιδιού'}</button>}
 <details><summary>Ανταμοιβές · {s.awards?.length||0}</summary>{s.awards?.map(a=><p key={a.key}>{people[a.id]} · {a.text} · {Object.entries(a.delta).map(([k,n])=>n+' '+({points:'πόντοι',tokens:'tokens',loot:'λεία'})[k]).join(' · ')}</p>)}</details>
 {c.enabled&&<details><summary>💼 {labels[b.status]} · {people[b.holder]||'Χωρίς κάτοχο'}</summary>
 <p>{c.claim} · {c.transfer} · {c.condition} {+c.changes>0&&' · '+b.history.length+' / '+c.changes+' αλλαγές'}</p>
 <button onClick={()=>send({op:'boxDisplay'})}>{s.boxOn?'Απόκρυψη':'Προβολή'}</button>
 {b.status==='locked'&&<button onClick={()=>box('claim')}>Διεκδίκηση</button>}
 {['locked','claim'].includes(b.status)&&<button onClick={()=>box('transfer')}>Μεταβίβαση</button>}
 {b.status==='transfer'&&<><Select items={{'':'Νέα κάτοχος',...people}} value={to} onChange={T}/><input placeholder="Αιτιολογία" value={reason} onChange={e=>A(e.target.value)}/><button onClick={()=>box('assign')}>Καταχώριση</button></>}
 {!c.autoOpen&&['locked','ready'].includes(b.status)&&<><label><input type="checkbox" checked={confirm} onChange={e=>C(e.target.checked)}/>Επιβεβαίωση όρων</label><button disabled={!confirm} onClick={()=>{box(b.status==='ready'?'open':'ready');C(false)}}>{b.status==='ready'?'Αποκάλυψη':'Έτοιμη'}</button></>}
 {['ready','transfer','claim'].includes(b.status)&&<button onClick={()=>box('locked')}>Κλείδωμα</button>}
 {b.history.map((h,i)=><p key={i}>{new Date(h.at).toLocaleString('el-GR')} · {h.scene} · {people[h.from]||'—'} → {people[h.to]} · {h.reason}</p>)}</details>}
 <details><summary>Τέλος προγράμματος</summary><button onClick={()=>send({op:'stop'})}>Τερματισμός 365</button></details></>}
 <details open={desk}><summary>Live Story Graphics · {s.events.length}</summary>
 {stats.length>0&&<button onClick={()=>send({op:'capture',entries:stats})}>Στην ουρά · πραγματικά σκορ και γεγονότα</button>}
 <div className="row365"><Select value={screen} onChange={S} items={{tv:'TV 1',tv2:'TV 2',tv3:'TV 3',all:'Όλες'}}/><Select value={format} onChange={F} items={{1:'Μπάρα',2:'Πλευρική',3:'Πλήρης',4:'Σύγκριση',5:'Στατιστικά',6:'Επίδοση'}}/><button onClick={()=>send({op:'clear'})}>Απόσυρση</button></div>
 {s.events.map((e,i)=>{const text=edit[e.at+e.text]??e.text;return <section key={e.at+e.text}><input value={text} onChange={v=>E({...edit,[e.at+e.text]:v.target.value})}/><div className="sample365"><Screen silent data={{phase:'ready',cast:{screen:'tv',format,text}}}/></div><button onClick={()=>send({op:'cast',index:i,text,format,screen})}>Μετάδοση</button><button onClick={()=>send({op:'dismiss',index:i})}>Απόρριψη</button></section>})}</details>
 <details><summary>Ιστορικό</summary>{s.log.map((e,i)=><p key={i}>{new Date(e.at).toLocaleTimeString('el-GR')} · {e.text}</p>)}</details>
 </div>
}
export function Console365({code,screen,playerId,sessionState,update}){
 const host=screen==='host'||screen==='desk'
 const [open,O]=useState(false),[plans,L]=useState([]),[id,I]=useState(()=>new URLSearchParams(location.search).get('plan365')||''),[data,D]=useState(null),[err,B]=useState('')
 const enabled=host?open||sessionState?.experience365:sessionState?.experience365
 const stopped=sessionState?.mg?.stop||sessionState?.suiteStop||sessionState?.stopActive||sessionState?.privacy
 const args={sessionCode:code,playerId}
 const accept=v=>D(old=>old&&old.rev>=v.rev?old:v)
 useEffect(()=>{D(null);B('')},[code,playerId])
 useEffect(()=>{
  if(!code||!enabled||sessionState?.rehearsal)return
  let alive=true,t
  if(host)api({op:'list'}).then(L).catch(e=>B(e.message))
  async function poll(){
   try{const a=await api({op:host?'host':'watch',sessionCode:code,playerId});if(alive){accept(a);B(old=>old==='Επανασύνδεση…'?'':old)}}
   catch{if(alive)B('Επανασύνδεση…')}
   if(alive)t=setTimeout(poll,1200)
  }
  poll();return()=>{alive=false;clearTimeout(t)}
 },[code,enabled,host,playerId,sessionState?.rehearsal])
 async function send(action){
  B('')
  try{
   const op=action.op==='start'?'start':host?'action':'vote'
   const v=await api({...args,op,action,rev:data?.rev,run:data?.run,id})
   accept(v)
   if(v.state?.nativeId===v.state?.id&&v.state?.hidden&&screen==='host')O(false)
  }catch(e){B(e.message)}
 }
 const s=data?.state
 const x=host&&s?current(s):null
 const edition=enabled&&s?.phase!=='end'&&!stopped?(host?(x&&s?.nativeId===x.id?(x.version==='summer'||x.version==='dual'&&s.selected===1?'summer':'winter'):null):s?.edition):null
 React.useLayoutEffect(()=>{
  if(!edition||screen==='desk')return
  selectEdition(edition)
  return ()=>selectEdition(null)
 },[edition,screen])
 if(!code||sessionState?.rehearsal||stopped)return null
 const cg=sessionState?.mg?.cg
 function connect(detail){
  detail.code=code
  window.dispatchEvent(new CustomEvent('experience365',{detail}))
  if(!detail.ok){B('Άνοιξε το ενεργό παιχνίδι στο Tablet. Για ζευγάρια ή μη διαθέσιμη σκηνή χρησιμοποίησε το χειριστήριο του παιχνιδιού.');return}
  if(!s.hidden&&detail.player)send({op:'hide'})
  O(false)
 }
 const stats=host&&open&&cg?[
  ...(cg.log||[]).filter(e=>e.t>=s?.created&&/πόντ|νίκ|προσφορά|ρεκόρ|STREAK|προσπάθεια|τελευταία|ανατροπή|μονομαχία/i.test(e.text)).map(e=>e.text),
  ...(sessionState.players||[]).filter(p=>Number.isFinite(cg.players?.[p.id]?.points)).map(p=>p.name+' · '+cg.players[p.id].points+' πόντοι · Πράξη '+(cg.act+1))
 ]:[]
 if(!host)return enabled&&s?<div className="overlay365"><Screen data={s} screen={screen} send={send}/>{/* Η σκηνή γεμίζει το κινητό: το ΣΤΟΠ μένει πάντα μπροστά της. */}{screen==='phone'&&update&&!s.hidden&&!['ready','end'].includes(s.phase)&&<SafetyBar safeWord={sessionState?.safetyProfile?.safeWord} onStop={()=>update({mg:{stop:true,stopAt:Date.now(),stopBy:playerId}})}/>}{err&&<button onClick={()=>B('')}>{err}</button>}</div>:null
 return <aside className={'e365 dock365 '+screen}><button onClick={()=>O(!open)}>{open?'Κλείσιμο ×':'365'}</button>
 {open&&<section>{err&&<p role="alert">{err}</p>}
 {s?.phase==='end'&&<details><summary>Τελικό ιστορικό · {s.plan.title}</summary>{s.log.map((e,i)=><p key={i}>{new Date(e.at).toLocaleTimeString('el-GR')} · {e.text}</p>)}</details>}
 {s&&s.phase!=='end'?<><Controls stats={stats} hasCampaign={!!cg} connect={screen==='host'?connect:null} s={s} send={send} desk={screen==='desk'}/>{update&&!sessionState.experience365&&<button onClick={()=>update({experience365:true})}>Σύνδεση οθονών</button>}</>:screen==='host'?<><Select value={id} onChange={I} items={{'':'Φόρτωση προγράμματος',...Object.fromEntries(plans.map(x=>[x.key,x.title]))}}/><button disabled={!id} onClick={()=>send({op:'start'})}>Έναρξη 365</button></>:<p>Αναμονή έναρξης από το Tablet</p>}</section>}
 </aside>
}
export function Ballot({token,preview}){
 const [poll,P]=useState(preview),[err,E]=useState('')
 useEffect(()=>{if(token)api({op:'poll',token}).then(P).catch(e=>E(e.message))},[token])
 return <div className="e365"><small>BUILD YOUR SUMMER</small><h2>{poll?.title}</h2>{err}{poll?.voted?'Η ψήφος σου καταγράφηκε':poll?.items.map(x=><button key={x.id} onClick={()=>token?api({op:'submit',token,id:x.id}).then(P).catch(e=>E(e.message)):P({...poll,voted:true})}>{x.title}</button>)}</div>
}
