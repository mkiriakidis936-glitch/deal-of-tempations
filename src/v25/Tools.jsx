import {graph} from './dependencies.js'
import React,{useEffect,useMemo,useRef,useState} from 'react'
import {openLibrary} from '@/library/bridge'
import {request} from '@/api/apiClient'
import {buildMediaManifest} from '@/lib/mediaManifest'
import {fetchOverrides,listMedia} from '@/lib/media'
import {withSeason} from '@/lib/season'
const Simulator=React.lazy(()=>import('@/simulator/Simulator'))
const api=data=>request('POST','/api/365',data)
const clean=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
export function Full25({p}){
 const ref=useRef(null),[kind,K]=useState(p?'program':'quick'),[count,C]=useState(''),[rows,R]=useState([]),[busy,B]=useState(false),[filter,F]=useState(false)
 const stop=()=>{ref.current?.worker?.terminate();ref.current=null;B(false)}
 useEffect(()=>()=>{ref.current?.worker?.terminate();ref.current=null},[])
 async function run(){
  const job={};ref.current=job;R([]);B(true)
  const add=row=>{if(ref.current===job)R(old=>[...old,row])}
  try{
   if(kind==='media'){
    const [overrides,inventory]=await Promise.all([fetchOverrides(),listMedia({force:true})])
    const data=overrides?.value||{},seen=new Map()
    const register=(url,label)=>{
     if(!url){add({label,error:'Χωρίς αντιστοίχιση'});return}
     if(!seen.has(url))seen.set(url,new Set())
     seen.get(url).add(label)
    }
    for(const mode of ['winter','summer']){
     for(const m of buildMediaManifest(withSeason({...data,season:{mode}}),inventory))
      if(m.kind==='image')register(m.url,mode+' · '+m.id)
    }
    for(const file of inventory)if(String(file.kind).startsWith('image')||/\.(png|jpe?g|gif|webp|avif)$/i.test(file.url))register(file.url,file.name||file.url)
    const saved=await api({op:'list'})
    for(const plan of [p,...await Promise.all(saved.map(async a=>(await api({op:'load',id:a.key})).plan))].filter(Boolean))
     for(const x of plan.items)for(const c of [x.original,x.summer,...(x.choices||[]),...(x.cards25||[])].filter(Boolean))
      for(const url of [c.m,c.t])if(url)register(url,plan.title+' · '+x.title)
    const queue=[...seen].values()
    await Promise.all(Array.from({length:4},async()=>{
     for(const [url,ids] of queue){
      if(ref.current!==job)return
      const im=new Image(),label=[...ids].join(' / ')
      im.src=url
      try{await im.decode();add({label:label+' · '+im.naturalWidth+'×'+im.naturalHeight,end:true})}
      catch{add({label,error:url})}
     }
    }))
   }else{
    const worker=job.worker=new Worker(new URL('./suite.worker.js',import.meta.url),{type:'module'})
    for(const n of count?[+count]:Array.from({length:8},(_,i)=>i+3))for(const result of ['win','loss','tie']){
     if(ref.current!==job)return
     const value=await new Promise((resolve,reject)=>{
      worker.onmessage=e=>resolve(e.data);worker.onerror=e=>reject(Error(e.message||'Σφάλμα Simulator'))
      worker.postMessage({kind,count:n,result,program:p})
     })
     add({...value,label:n+' · '+result})
    }
   }
  }catch(e){add({error:e.message})}finally{if(ref.current===job)stop()}
 }
 const ok=rows.filter(v=>v.end).length
 return <details className="studio25"><summary>Full Simulation Engine · 25.0.0</summary>
 <div className="row365"><select disabled={busy} value={kind} onChange={e=>K(e.target.value)}>
 {p&&<option value="program">Ενεργό πρόγραμμα Builder</option>}
 {Object.entries({quick:'Μία βραδιά',h48:'48 ώρες',h72:'72 ώρες',vip:'VIP',bach:'Bachelorette',tower:'Black Tower',media:'Φωτογραφίες server'}).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select>
 <select disabled={busy} value={count} onChange={e=>C(e.target.value)}><option value="">Όλες οι συνθέσεις Simulator 3–10</option>{Array.from({length:8},(_,i)=><option key={i} value={i+3}>{i+3} παίκτριες</option>)}</select>
 <button onClick={busy?stop:run}>{busy?'Διακοπή':'Εκτέλεση ελέγχων'}</button></div>
 <p>Ολοκληρωμένα {ok} · Εκκρεμότητες {rows.length-ok}</p><label><input type="checkbox" checked={filter} onChange={e=>F(e.target.checked)}/> Μόνο εκκρεμότητες</label>
 <div className="scroll365">{rows.map((r,i)=>filter&&r.end?null:<p key={i}>{r.end?'✓':'⚠'} {r.label} · {r.scene} {r.steps!=null&&' · '+r.steps+' βήματα · '+r.rejoined+' επαναφορές κατάστασης'} {r.error}</p>)}</div></details>
}
export function Map25({lib:library,p,links,plans,files,simulate}){
 const [q,Q]=useState(''),[key,K]=useState(''),[all,A]=useState([]),[error,E]=useState(''),[launch,L]=useState(false),[url,U]=useState('')
 const g=useMemo(()=>graph(library,[p,...all],files,links),[library,p,all,files,links])
 const lib=g.rows
 const row=lib.find(r=>r.key===key)
 const entries=useMemo(()=>lib.filter(r=>clean([r.title,r.key,...r.photos.map(f=>f.url),...r.cards.map(c=>c?.title||c?.name||c?.id||c)].join(' ')).includes(clean(q))),[lib,q])
 const photos=row?.photos||[],related=lib.filter(r=>r!==row&&(url?r.photos.some(f=>f.url===url||g.variants.get(f.url)?.has(url)):r.photos.some(f=>photos.some(t=>t.url===f.url))||r.cards.some(c=>c?.id&&row?.cards.some(a=>a?.id===c.id))))
 const usage=[p,...all].flatMap(a=>a.items.filter(x=>url?JSON.stringify(x).includes(JSON.stringify(url)):row?.scene===x||x.ref===key||x.cards25?.some(v=>v.ref===key)).map(x=>a.title+' / '+x.title))
 async function refresh(){
  try{A(await Promise.all(plans.map(async a=>(await api({op:'load',id:a.key})).plan)));E('')}catch(e){E(e.message)}
 }
 const jump=k=>{Q('');K(k);U('');L(false)}
 return <details className="studio25" onToggle={e=>{if(e.target===e.currentTarget&&e.target.open)refresh()}}><summary>Game Dependency Map · {lib.length} καταχωρίσεις</summary>
 {error}<input placeholder="Παιχνίδι, κάρτα, ID ή URL φωτογραφίας" value={q} onChange={e=>Q(e.target.value)}/>
 <select value={key} onChange={e=>jump(e.target.value)}><option value="">Επιλογή · {entries.length}</option>{entries.map((r,i)=><option key={i} value={r.key}>{r.title} · {r.key}</option>)}</select>
 {row&&<><div className="columns365"><section><h3>Επηρεάζονται · {g.impact(key).length}</h3>
 <div className="scroll365">{g.impact(key).map(k=>g.nodes.has(k)?<button key={k} onClick={()=>jump(k)}>{g.nodes.get(k).title}</button>:<p key={k}>{k}</p>)}</div>
 <h3>Συνδέσεις →</h3>{[...g.out.get(key)||[]].map(k=><button key={k} onClick={()=>jump(k)}>{g.nodes.get(k).title}</button>)}
 {[...g.missing.get(key)||[]].map(k=><p key={k}>🔴 Λείπει · {k}</p>)}
 <h3>Χρήσεις</h3>{usage.map((s,i)=><p key={i}>{s}</p>)}<p>Κοινό υλικό · {related.length}</p><div className="scroll365">{related.map((r,i)=><button key={i} onClick={()=>jump(r.key)}>{r.title}</button>)}</div></section>
 <section className="active365"><h3>{row.title}</h3>{row.scene&&<p>{row.scene.devices} · {row.scene.version} · {row.scene.room}</p>}<p>{row.category} · ≥ {row.min||'—'} · {row.seconds?row.seconds+'″':'Άγνωστη διάρκεια'}</p>
 <p>{row.roles?.map(r=>r.label||r.name||r).filter(v=>typeof v==='string').join(' · ')}</p><p>{row.needs?.join(' · ')}</p>
 <p>{row.acts?.map(a=>a.format+' / '+(a.i+1)).join(' · ')}</p>
 <p>Βαθμολογία · {JSON.stringify(row.score||row.d.win||row.d.points||row.d.outcomes||'Ανά έκβαση')}</p>
 <button onClick={()=>row.scene?simulate(row.plan):L(!launch)}>{row.scene?'Πρόγραμμα στον Simulator':launch?'Κλείσιμο':'Άνοιγμα στον Simulator'}</button></section>
 <section><h3>→ Κάρτες και εικόνες</h3><div className="scroll365">{row.cards.map((v,i)=><p key={i}>{v?.title||v?.name||v?.text||v?.id||String(v)}</p>)}
 {photos.map(f=><div key={f.url}><button onClick={()=>U(url===f.url?'':f.url)}>{f.missing?'🔴 Λείπει':f.label}{url===f.url?' ✓':''}<img src={f.url} alt="Original"/></button>
 {Object.keys(links).filter(k=>k.startsWith('original:')&&links[k]===f.url).map(k=>{const alt=links[k.replace('original:','summer:')];return <p key={k}>{k.slice(9)}{alt?<button onClick={()=>U(alt)}>Summer<img src={alt} alt={files.some(f=>f.url===alt)?'Summer':'Έλεγχος'}/></button>:' · χωρίς Summer'}</p>})}</div>)}
 {!photos.length&&'Χωρίς συνδεδεμένη εικόνα'}</div></section></div>
 {launch&&!row.scene&&<React.Suspense fallback="Φόρτωση…"><Simulator launch={s=>openLibrary(s,row,row.acts?.[0],Math.max(4,row.min||0))}/></React.Suspense>}</>}
 </details>
}
