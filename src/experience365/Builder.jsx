import {stripRoom} from '@/escape/engine'
import {advance,checkScene,simulation as simulate,nativeRef} from './runtime'
import {Tower} from '@/tower/LazyTower'
import EscapeTV from '@/escape/TV'
import CampaignTV from '@/components/modes/CampaignTV'
import ModeMobile from '@/components/modes/ModeMobile'
import {Live as FactoryLive} from '@/factory/Show'
import {applyMediaOverrides} from '@/data/brandArt'
import React,{useEffect,useMemo,useState} from 'react'
import {appApi} from '@/api/apiClient'
import {fetchOverrides,listMedia} from '@/lib/media'
import {fetchModesRecord} from '@/lib/modesContentStore'
import {entries} from '@/library/bridge'
import {buildMediaManifest} from '@/lib/mediaManifest'
import {activePlan} from '@/world/config'
import {api,Ballot,Controls,Screen,Select} from './Live'
import {slots} from './slots'
import {traverse,needsOutcome,analyze,blank,environments,kinds,selectors,start,variants,view} from './engine'
const uuid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)
const text=d=>[d?.text,d?.cmd,d?.description,d?.desc,d?.rules,d?.t].find(t=>typeof t==='string')||''
const media=(label,t='')=>({label,text:t,m:'',t:'',reward:''})
function field(data,set,k,label,type='text'){
 return <label>{label}<input type={type} min={type==='number'?0:undefined} checked={type==='checkbox'?!!data[k]:undefined} value={data[k]??''} onChange={e=>set({[k]:type==='checkbox'?e.target.checked:e.target.value})}/></label>
}
function Native({state,screen,pid}){
 const me=state.players.find(v=>v.id===pid)
 const noop=async()=>false
 return <div inert="" style={{position:'relative',height:'100%',overflow:'auto',transform:'translateZ(0)'}}>
 {state.factory?.status?<FactoryLive state={state} screen={screen} me={me} update={noop} silent/>:state.tower?<Tower state={state} screen={screen} me={pid} update={noop} silent/>:me?<ModeMobile state={state} me={me} updateState={noop} sessionCode="" onChangePlayer={noop}/>:state.mg.cg.escRoom?<EscapeTV cg={state.mg.cg} players={state.players} screen={screen}/>:<CampaignTV state={state}/>}
 </div>
}
function Sim({p,exit}){
 const [session,J]=useState(null),[busy,U]=useState(false),[page,F]=useState(0)
 const cancel=React.useRef(0)
 useEffect(()=>()=>{cancel.current++},[])
 async function explore(){
  const job=++cancel.current,rows=[]
  E('');U(true);F(0);W([])
  try{
   for(const r of traverse(p,people(),checkScene)){
    if(job!==cancel.current)return
    if(r.done||r.error)rows.push(r)
    if((r.done||r.error)&&rows.length%32===0){W([...rows]);await new Promise(resolve=>setTimeout(resolve,0))}
   }
  }catch(e){E(e.message)}
  finally{if(job===cancel.current){W(rows);U(false)}}
 }

 const [runs,W]=useState([])
 const [count,N]=useState(()=>Math.max(8,analyze(p).min)),[offset,O]=useState(0),[s,D]=useState(null),[err,E]=useState(''),[zoom,Z]=useState(-1),[speed,H]=useState(1)
 const people=()=>Array.from({length:Math.max(1,Math.min(200,+count))},(_,i)=>({id:'sim'+i,name:'Π'+(i+1)}))
 function reset(){try{J(simulate(p,people()));D(start(p,people()));E('');O(0)}catch(e){E(e.message)}}
 function send(a,pid){try{const result=advance(s,a,pid??null,session,true);D(result.s);J(result.session);E('')}catch(e){E(e.message)}}
 useEffect(()=>{
  if(!s||s.phase!=='show'||!+p.items.find(x=>x.id===s.id)?.seconds||!+speed)return
  const x=p.items.find(x=>x.id===s.id)
  if(needsOutcome(x)||x.native||s.box.status!=='open'&&p.box.enabled&&p.box.reveal===s.id)return
  const t=setTimeout(()=>send({op:x.kind==='duel'?'duel':'next'}),Math.min(2147483647,1000*x.seconds/speed))
  return()=>clearTimeout(t)
 },[s?.id,s?.phase,s?.started,speed])
 const labels=['Tablet','TV 1','TV 2','TV 3',...Array.from({length:8},(_,i)=>'Κινητό '+(offset+1+i)),'Θεατές','Site',"Director’s Desk",'Κατάσταση']
 return <div className="e365"><div className="row365"><button onClick={exit}>← Builder</button><input type="number" min="1" value={count} onChange={e=>N(e.target.value)}/><button onClick={reset}>Έναρξη / επαναφορά</button><Select label="Χρονισμένες σκηνές" value={speed} onChange={H} items={{0:'Χειροκίνητα',1:'1×',2:'2×',5:'5×',10:'10×',60:'60×'}}/><button onClick={()=>O(offset+8<s?.people.length?offset+8:0)}>Άλλα κινητά</button>
 <button onClick={busy?()=>{cancel.current++;U(false);E('Ο έλεγχος διακόπηκε')}:explore}>{busy?'Διακοπή':'Αυτόματος έλεγχος διακλαδώσεων'}</button></div>{err}
 {runs.length>0&&<details open><summary>{runs.length} διαδρομές · {runs.filter(r=>r.error).length} εμπόδια · επιλογή για προβολή</summary>
 {page>0&&<button onClick={()=>F(page-1)}>←</button>}{(page+1)*20<runs.length&&<button onClick={()=>F(page+1)}>→</button>}
 {runs.slice(page*20,page*20+20).map((r,i)=><button key={i} onClick={()=>{H(0);O(0);J(r.session||simulate(p,r.state.people));D(r.state)}}>{r.route.join(' → ')} · {r.to} · {r.seconds==null?'Άγνωστη διάρκεια':r.seconds+'″'}</button>)}</details>}
 {s&&<div className="grid365">{labels.map((l,i)=>{
 const pid=s.people[i-4+offset]?.id
 return <section key={i} className={zoom===i?'zoom365':''}><button onClick={()=>Z(zoom===i?-1:i)}>{l} ⤢</button>
 {i===0||i===14?<Controls desk={i===14} s={s} send={a=>send(a)}/>:i===13?<Ballot preview={{title:p.title,items:p.items.filter(x=>x.offer)}}/>:i===15?<><p> {s.phase} · {s.id}</p>{Object.entries(s.scores||{}).map(([key,n])=><p key={key}>{s.people.find(p=>p.id===key)?.name} · {n}</p>)}{s.log.map((e,j)=><p key={j}>{e.text}</p>)}</>:i>=4&&i<12&&!pid?'—':s.hidden&&session&&s.nativeId===s.id?<Native state={session} screen={i===1?'tv':i<4?'tv'+i:i===12?'watch':'phone'} pid={i>=4&&i<12?pid:null}/>:<Screen silent data={view(s,pid)} screen={i===1?'tv':i<4?'tv'+i:i===12?'watch':'phone'} send={a=>send(a,pid)}/>}
 </section>})}</div>}</div>
}
export default function Builder({simulation=false}){
 const [p,P]=useState(blank),[meta,M]=useState({}),[plans,L]=useState([]),[lib,B]=useState([]),[files,F]=useState([]),[links,U]=useState({}),[msg,G]=useState(''),[id,I]=useState(''),[q,Q]=useState(''),[sim,H]=useState(false),[preview,V]=useState(false),[kind,K]=useState('game'),[group,Y]=useState(''),[dirty,A]=useState(false)
 const report=useMemo(()=>analyze(p),[p])
 const missingURLs=useMemo(()=>{const set=new Set(files.map(f=>f.url));return [...report.need.images].filter(u=>u.startsWith('/media/')&&!set.has(u.split('?')[0]))},[files,report])
 const refresh=()=>api({op:'list'}).then(L).catch(e=>G(e.message))
 useEffect(()=>{
  refresh()
  Promise.all([fetchOverrides(),fetchModesRecord(),appApi.entities.AppSetting.filter({key:'admin_factory_v15'},{limit:1}),listMedia({force:true})]).then(([a,b,c,files])=>{
   const ov=a?.value||{}
   try { B([...entries({...ov,season:{mode:'winter'}},b?.value||{},c.items?.[0]?.value||[],files),...(ov.escapeRooms||[]).map(d=>({d:stripRoom(d),kind:'escape',key:'escape:'+d.id,title:d.name,category:'Escape',cards:[],seconds:d.minutes?d.minutes*60:null}))]) } finally { applyMediaOverrides(ov) }
   const map={},summerURLs=JSON.stringify(ov.summer||{})
   for(const [key,source] of [['original',ov],['summer',ov.summer||{}]]){
    const rows=buildMediaManifest(source,files)
    for(const e of rows)if(e.url&&e.kind==='image'&&(key==='original'||summerURLs.includes(JSON.stringify(e.url))))map[key+':'+e.id]=e.url
   }
   U(map);F(files)
  }).catch(e=>G(e.message))
 },[])

 function patch(o){A(true);G('');P({...p,...o})}
 const x=p.items.find(r=>r.id===id),index=p.items.indexOf(x)
 const change=o=>patch({items:p.items.map(r=>r===x?{...r,...o}:r)})
 const box=o=>patch({box:{...p.box,...o}})
 const destinations=Object.fromEntries(p.items.map((r,i)=>[r.id,(i+1)+' · '+r.title]))
 function add(r,card){
  const title=card?(typeof card==='string'?card:card.title||card.label||card.t||card.text||r.title):r?.title||kinds[kind]
  const original=media('Original',card?(typeof card==='string'?card:text(card)):text(r?.d))
  const photos=r?.photos?.filter(f=>!f.missing)||[]
  original.m=photos.find(f=>f.label?.includes('Κινητό'))?.url||photos[0]?.url||''
  original.t=photos.find(f=>f.label?.includes('TV'))?.url||''
  if(card?.photo){
   const slot='original:deal_movie:section:'+card.photo
   original.m=links[slot]||links[slot+'_tv']||''
   original.t=links[slot+'_tv']||links[slot]||''
  }
  const summer=media('Summer',original.text)
  for(const key of ['m','t']){
   const candidates=Object.keys(links).filter(k=>k.startsWith('original:')&&links[k]===original[key])
   const matches=[...new Set(candidates.map(k=>links[k.replace('original:','summer:')]).filter(Boolean))]
   if(matches.length===1&&matches[0]!==original[key])summer[key]=matches[0]
  }
  const item={id:uuid(),kind:card?'card':r?(['trial','act','card','bank'].includes(r.kind)?r.kind:'game'):kind,ref:r?.key,wheel:r?.wheel,choice:card??null,definition:['escape','factory'].includes(r?.kind)?r.d:undefined,native:!!(nativeRef(r?.key)&&r.d.kind!=='floor'&&(card==null||['main:guess','main:tod'].includes(r.key))),title:String(title),seconds:r?.seconds||'',min:r?.min||'',roles:r?.roles?.map(t=>t.label||t.name||String(t)).join(', ')||'',props:r?.needs?.join(', ')||'',day:1,version:'original',by:'player',original,summer,choices:[media('1'),media('2')],routes:[{label:'',to:''},{label:'',to:''}],tie:'host',devices:'Tablet, TV, Κινητό'}
  patch({items:[...p.items,item]});I(item.id)
 }
 function move(from,to){
  if(from<0||to<0||to>=p.items.length)return
  const items=[...p.items];items.splice(to,0,items.splice(from,1)[0]);patch({items})
 }
 async function run(op,id=meta.id){
  try{
   const res=await api({op,id,rev:meta.rev,plan:op==='save'?{...p,items:p.items.map(({secret:_secret,...item})=>item)}:undefined})
   M(res);P(res.plan);I(res.plan.items[0]?.id||'');A(false);G(op==='save'?'Αποθηκεύτηκε':'');refresh()
  }catch(e){G(e.message)}
 }
 const input=(key,label,type)=>field(x,change,key,label,type)
 const images=useMemo(()=>files.filter(f=>String(f.kind).startsWith('image')),[files])
 const list=useMemo(()=>lib.filter(r=>(!group||r.category===group)&&(r.search+' '+r.title).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())),[lib,group,q])
 function pic(v,set){
  return <section><b>{v.label}</b><div className="row365">{['m','t'].map(k=><label key={k}>{k==='m'?'Κινητό':'TV'}
  {v[k]&&<img src={v[k]} alt=""/>}<input list="pictures365" placeholder="Όνομα αρχείου ή URL" value={v[k]||''} onChange={e=>set({[k]:e.target.value})}/></label>)}</div>
  {field(v,set,'label','Όνομα επιλογής')}{field(v,set,'text','Αποστολή / περιγραφή')}{field(v,set,'reward','Ανταμοιβή')}<details><summary>Πρόσθετη ανταμοιβή επιτυχίας</summary>{field(v,set,'points',x.ref?.startsWith('tower:')?'Black Chips':'Πόντοι','number')}{!x.ref?.startsWith('tower:')&&<>{field(v,set,'loot','Λεία','number')}{field(v,set,'tokens','Tokens','number')}</>}</details></section>
 }
 if(sim)return <Sim p={p} exit={()=>H(false)}/>
 return <div className="e365 builder365">
 <small>24.0.0 · 365 EXPERIENCE</small><h2>{simulation?'Simulator · 4×4':'Experience Builder'}</h2>
 <div className="row365"><Select label="Προγράμματα" value={meta.id||''} items={{'':'Νέο πρόγραμμα',...Object.fromEntries(plans.map(v=>[v.key,v.title]))}} onChange={k=>{if(dirty&&!window.confirm('Να αφήσεις τις μη αποθηκευμένες αλλαγές;'))return;if(k)run('load',k);else{P(blank());M({});A(false);I('')}}}/>
 {field(p,patch,'title','Όνομα')}<Select label="Διάρκεια" value={p.days} items={{1:'Μία βραδιά',2:'Summer Weekend · 48ωρο',3:'Summer Weekend · 72ωρο'}} onChange={n=>patch({days:+n})}/>
 <Select label="Περιβάλλον" value={p.place} items={environments} onChange={place=>patch({place,items:p.items.map(r=>({...r,scene:''}))})}/>
 {field(p,patch,'indoor','Indoor Summer','checkbox')}</div>
 <div className="row365">{!simulation&&<button onClick={()=>run('save')}>Αποθήκευση{dirty?' •':''}</button>}<button onClick={()=>V(!preview)}>Προεπισκόπηση</button><button onClick={()=>H(true)}>Simulator 4×4</button>
 {!simulation&&<a href={meta.id&&!dirty?"/?plan365="+encodeURIComponent(meta.id):"/"} target="_blank" rel="noreferrer">Φόρτωση στο Tablet ↗</a>}</div>
 {msg&&<p role="status">{msg}</p>}
 <details open={!!report.errors.length||missingURLs.length>0}><summary>Έλεγχος απαιτήσεων · {report.duration[2]} διαδρομές · {report.duration.slice(0,2).map(n=>n==null?'Άγνωστη':n+'″').join(' – ')} · ≥ {report.min} παίκτριες</summary>
 {missingURLs.map(url=><p key={url} role="alert">Δεν βρέθηκε στη βιβλιοθήκη · {url}</p>)}{report.errors.map(e=><p role="alert" key={e}>{e}</p>)}{report.missing.map((e,i)=><p key={i}>{e}</p>)}
 {Object.entries(report.need).map(([k,v],i)=><p key={k}>{['Ρόλοι','Αντικείμενα','Συσκευές','Χώροι','Φωτογραφίες'][i]} ({v.size}) · {[...v].join(' · ')}</p>)}</details>
 <details><summary>Build Your Summer · {Object.keys(meta.votes||{}).length} ψήφοι</summary>
 <p>Διάλεξε τις δραστηριότητες στη ροή και αποθήκευσε. Ένας σύνδεσμος ανά συμμετέχουσα.</p>
 {p.items.filter(r=>r.offer).map(r=><p key={r.id}>{r.title} · {Object.values(meta.votes||{}).filter(v=>v===r.id).length}</p>)}
 {!simulation&&<><button disabled={dirty||!meta.id||!p.items.some(r=>r.offer)} onClick={()=>run('invite')}>Νέα πρόσκληση</button><button disabled={dirty||!meta.id} onClick={()=>run('load')}>Ενημέρωση ψήφων</button></>}
 {meta.links?.map(t=><input key={t} readOnly onClick={e=>e.target.select()} value={location.origin+'/site?summer365='+t}/>)}</details>
 <details><summary>The Unknown Case</summary>
 {field(p.box,box,'enabled','Ενεργή','checkbox')}
 {p.box.enabled&&<>{['initial','content','claim','transfer','condition'].map((k,i)=><div key={k}>{field(p.box,box,k,['Αρχική κάτοχος · αριθμός θέσης','Κρυφό περιεχόμενο','Τρόπος διεκδίκησης','Όροι μεταβίβασης','Όροι ανοίγματος'][i],i?'text':'number')}</div>)}
 {field(p.box,box,'autoOpen','Αυτόματο άνοιγμα στη σκηνή αποκάλυψης','checkbox')}{field(p.box,box,'changes','Ελάχιστες αλλαγές κατόχου','number')}
 <Select label="Αποκάλυψη"  items={{'':'Με επιβεβαίωση',...destinations}} value={p.box.reveal} onChange={reveal=>box({reveal})}/>
 <Select label="Ήχος" items={{'':'Χωρίς ήχο',...Object.fromEntries(files.filter(f=>String(f.kind).startsWith('audio')).map(f=>[f.url,f.name]))}} value={p.box.sound} onChange={sound=>box({sound})}/>
 {['locked','ready','open'].map((k,i)=><label key={k}>{['Κλειδωμένη','Έτοιμη','Ανοιγμένη'][i]} · προαιρετική εικόνα<input list="pictures365" value={p.box.art?.[k]||''} onChange={e=>box({art:{...p.box.art,[k]:e.target.value}})}/></label>)}</>}</details>
 <datalist id="pictures365">{images.map(f=><option key={f.url} value={f.url}>{f.name}</option>)}</datalist>
 <datalist id="rooms365">{activePlan()?.rooms?.map(r=><option key={r.id}>{r.name}</option>)}</datalist>
 <div className="columns365"><section><h3>Game Library</h3><input placeholder="Αναζήτηση…" value={q} onChange={e=>Q(e.target.value)}/>
 <Select items={{'':'Όλες',...Object.fromEntries(lib.map(r=>[r.category,r.category]))}} value={group} onChange={Y}/>
 <div className="scroll365">{list.map((r,i)=><details key={r.key+i} draggable onDragStart={e=>e.dataTransfer.setData('lib',String(i))}><summary>{r.title}</summary><button onClick={()=>add(r)}>+ Προσθήκη</button>{r.cards.map((v,j)=><button key={j} onClick={()=>add(r,v)}>+ {String(v?.title||v?.label||v?.t||v?.text||v?.name||(typeof v==='string'?v:j+1))}</button>)}</details>)}</div></section>
 <section onDragOver={e=>e.preventDefault()} onDrop={e=>{const i=e.dataTransfer.getData('lib');if(i)add(list[+i])}}><h3>Χρονολόγιο</h3>
 <Select items={kinds} value={kind} onChange={K}/><button onClick={()=>add()}>+ Προσθήκη σκηνής</button>
 {p.items.map((r,i)=><section key={r.id} draggable onDragStart={e=>e.dataTransfer.setData('row',String(i))} onDrop={e=>{const n=e.dataTransfer.getData('row');if(n)move(+n,i)}} className={r===x?'active365':''}>
 <button onClick={()=>I(r.id)}>{i+1}. {r.title}</button><p>Ημ. {r.day} · {r.time} · {r.seconds!==''?r.seconds+'″':'Άγνωστη διάρκεια'}</p>
 <button onClick={()=>move(i,i-1)}>↑</button><button onClick={()=>move(i,i+1)}>↓</button>
 {r.kind==='fork'&&r.routes.map((v,j)=><p key={j}>↳ {v.label} → {destinations[v.to]||v.to||'—'}</p>)}</section>)}</section>
 <section>{x?<><h3>Σκηνή {index+1}</h3>
 {input('title','Τίτλος')}<Select label="Τύπος" items={kinds} value={x.kind} onChange={kind=>change({kind,native:false,caseRule:''})}/>
 <div className="row365"><Select label="Ημέρα" value={x.day} items={Object.fromEntries(Array.from({length:p.days},(_,i)=>[i+1,i+1]))} onChange={day=>change({day:+day})}/>{input('time','Ώρα','time')}{input('seconds','Διάρκεια (″)','number')}</div>
 {x.ref==='bach:who_said'&&input('secret','Κείμενο δοκιμής μόνο για τον Simulator')}
 {nativeRef(x.ref)&&x.definition?.kind!=='floor'&&input('native','Εκκίνηση στο ενεργό παιχνίδι','checkbox')}
 {x.kind==='fork'&&input('showRoute','Προβολή προορισμών πριν την απόφαση','checkbox')}
 {p.box.enabled&&<Select label="The Unknown Case" value={x.caseRule} onChange={caseRule=>change({caseRule})} items={{'':'Χειροκίνητα',claim:'Έναρξη διεκδίκησης',player:'Στην παίκτρια',rival:'Στην αντίπαλο',...(['match','duel'].includes(x.kind)?{winner:'Στη νικήτρια'}:{success:'Στην επιτυχία'})}}/>}
 {input('inside','Κατάλληλο για εσωτερικό χώρο','checkbox')}{input('offer','Στην ψηφοφορία πριν τη βραδιά','checkbox')}
 {p.place!=='plain'&&<Select label="Σκηνικό" value={x.scene} items={{'':'Κεντρικό',...Object.fromEntries(slots.filter(([key])=>key.startsWith('e365_'+p.place+'_')).map(([key,,name])=>[key,name]))}} onChange={scene=>change({scene})}/>}
 {x.kind==='choose'?<>{x.choices.map((v,i)=><div key={i}>{pic(v,o=>change({choices:x.choices.map(w=>w===v?{...v,...o}:w)}))}<button onClick={()=>change({choices:x.choices.filter(w=>w!==v)})}>Αφαίρεση επιλογής</button></div>)}<button onClick={()=>change({choices:[...x.choices,media(String(x.choices.length+1))]})}>+ Φωτογραφία</button></>:<>
 <Select label="Έκδοση" value={x.version} items={variants} onChange={version=>change({version})}/>
 {x.version==='dual'&&<Select label="Επιλογή από" value={x.by} items={selectors} onChange={by=>change({by})}/>}
 {['original','summer'].filter(k=>x.version==='dual'||x.version===k).map(k=><div key={k}>{pic(x[k],o=>change({[k]:{...x[k],...o}}))}</div>)}</>}
 {['vote','fork'].includes(x.kind)&&<>{x.routes.map((v,i)=>{
 const update=o=>change({routes:x.routes.map(w=>w===v?{...w,...o}:w)})
 return <div key={i}>{field(v,update,'label','Επιλογή '+(i+1))}{x.kind==='fork'&&<Select items={{'':'Προορισμός',...destinations,end:'Τέλος'}} value={v.to} onChange={to=>update({to})}/>}<button onClick={()=>change({routes:x.routes.filter(w=>w!==v)})}>−</button></div>})}<button onClick={()=>change({routes:[...x.routes,{label:'',to:''}]})}>+ Επιλογή</button></>}
 <Select label="Ισοψηφία" value={x.tie} items={{host:'Tablet / επανάληψη',random:'Κλήρωση'}} onChange={tie=>change({tie})}/>
 {x.kind!=='fork'&&<Select label="Μετάβαση" items={{'':'Επόμενη σκηνή',...destinations,end:'Τέλος'}} value={x.next} onChange={next=>change({next})}/>}
 <details><summary>Απαιτήσεις</summary>{input('min','Ελάχιστες παίκτριες','number')}{input('roles','Ρόλοι')}{input('props','Αντικείμενα')}{input('devices','Συσκευές')}<label>Χώροι<input list="rooms365" value={x.rooms||''} onChange={e=>change({rooms:e.target.value})}/></label></details>
 <button onClick={()=>{patch({items:p.items.filter(r=>r!==x)});I('')}}>Αφαίρεση από πρόγραμμα</button></>:<p>Επίλεξε σκηνή για επεξεργασία.</p>}</section></div>
 {preview&&x&&<div className="zoom365"><button onClick={()=>V(false)}>Κλείσιμο ×</button>{['tv','phone'].map(k=><Screen key={k} silent screen={k} data={{phase:'show',title:(k==='tv'?'TV · ':'Κινητό · ')+x.title,place:p.place,scene:x.scene||'e365_'+p.place+'_01',day:x.day,photos:x.kind==='choose'?x.choices:x.version==='dual'?[x.original,x.summer]:[x[x.version]]}}/>)}</div>}
 </div>
}
