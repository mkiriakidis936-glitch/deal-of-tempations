import {geometry} from './screens'
import React,{useEffect,useState} from 'react'
import {movieArt} from '@/lib/movieArt'
import {uploadMedia} from '@/lib/media'
import {titles,question,surface,styles,layouts,tiles,cases,minimum,roles} from './games'
import './studio.css'

const field=(v,set,k,name,type='text')=><label>{name}<input type={type} checked={type==='checkbox'?!!v[k]:undefined} value={v[k]??''} onChange={e=>set({[k]:type==='checkbox'?e.target.checked:e.target.value})}/></label>
const select=(v,set,k,name,values)=><label>{name}<select value={v[k]??0} onChange={e=>set({[k]:+e.target.value})}>{values.map((z,i)=><option value={i} key={i}>{z}</option>)}</select></label>
export function Editor25({x,change,lib}){
 const k=x.kind,arr=x.cards25||[],d=x.story
 const [q,Q]=useState('')
 const setStory=o=>change({story:{...d,...o}})
 const set=cards25=>change({cards25})
 const visible=lib.filter(a=>a.title.toLowerCase().includes(q.toLowerCase())).slice(0,40)
 return <div className="studio25"><strong>{titles[k]} · ≥ {minimum(x)}</strong>
 {roles[k]?.join(' · ')}
 {field(x,change,'brief','Περιγραφή / οδηγίες')}
 {k==='court'&&field(x,change,'fromLog','Τελευταίο γεγονός της ροής','checkbox')}
 {['cases','banker'].includes(k)&&<>{field(x,change,'linkDeal','Σύνδεση με ενεργό κλασικό DEAL','checkbox')}{x.linkDeal&&<p>{k==='cases'?'Εμφανίζεται η τελευταία βαλίτσα που άνοιξε στο DEAL.':'Ξεκίνα όταν ο Τραπεζίτης περιμένει προσφορά. Η επιλογή κλείνει τη διαπραγμάτευση στον ίδιο γύρο.'}</p>}</>}
 {k==='heist'&&field(x,change,'loot25','Συνολική λεία','number')}
 {k==='files'&&d&&<>
 <select value={d.key} onChange={e=>{const story=cases.find(v=>v.key===e.target.value);change({story,title:story.name,cards25:[]})}}>{cases.map(z=><option key={z.key} value={z.key}>{z.name}</option>)}</select>
 <details><summary>Επεξεργασία υπόθεσης</summary>
 {field(d,setStory,'name','Όνομα')}{field(d,setStory,'question','Ερώτημα')}
 {['clues','choices'].map(key=><section key={key}>{key==='clues'?'Στοιχεία':'Επιλογές'}{d[key].map((v,i)=><input key={i} value={v} onChange={e=>setStory({[key]:d[key].map((z,j)=>j===i?e.target.value:z)})}/>)}<button onClick={()=>setStory({[key]:[...d[key],'']})}>+</button></section>)}
 {select(d,setStory,'answer','Σωστή απάντηση',d.choices)}{field(d,setStory,'why','Εξήγηση')}</details></>}
 {k==='compare'&&field(x,change,'useShot','Τελευταία λήψη Perfect Shot','checkbox')}
 {k==='cinema'&&select(x,change,'style','Παρουσίαση',styles)}
 {k==='pano'&&<>{field(x,change,'detect','Αυτόματη ευθυγράμμιση TV','checkbox')}{x.detect&&<Detect/>}{select(x,change,'style','Διάταξη',layouts)}{field(x,change,'order','Από αριστερά · 1,2,3')}{field(x,change,'gap','Κενό πλαισίων σε %','number')}
 <label>Πανοραμική θέση<select value={x.panImage||1} onChange={e=>change({panImage:+e.target.value})}>{Array.from({length:8},(_,i)=><option key={i}>{i+1}</option>)}</select></label></>}
 {['cinema','pano'].includes(k)&&<>{field(x,change,'caption','Λεζάντα')}{field(x,change,'music','URL μουσικής')}{field(x,change,'track','TV ήχου · 1–3','number')}{field(x,change,'interval','Δευτερόλεπτα ανά εικόνα','number')}</>}
 <h3>{k==='board'?'Θέσεις ταμπλό':k==='cases'?'16 βαλίτσες':'Φωτογραφίες και κάρτες'}</h3>
 <input placeholder="Αναζήτηση στη βιβλιοθήκη" value={q} onChange={e=>Q(e.target.value)}/>
 {arr.map((v,i)=>{
 const patch=o=>set(arr.map((a,j)=>j===i?{...a,...o}:a))
 return <details key={i}><summary>{i+1} · {v.label||'Φωτογραφία'} {(v.m||v.t)?'✓':''}</summary>
 {k==='board'&&<>{select(v,patch,'tile','Τύπος',tiles)}{v.tile===7&&field(v,patch,'to','Εναλλακτικός προορισμός','number')}{field(v,patch,'closed','Κλειστή θέση','checkbox')}</>}
 <select value="" onChange={e=>{const row=visible[+e.target.value];if(!row)return
 const photo=label=>row.photos?.find(p=>!p.missing&&p.label.includes(label))?.url||''
 patch({ref:row.key,auto:true,wheel:row.wheel,min:row.min,maxPlayers:row.maxPlayers,definition:['escape','factory'].includes(row.kind)?row.d:undefined,label:row.title,text:row.d.text||row.d.desc||'',m:photo('Κινητό'),t:photo('TV')})}}><option value="">Σύνδεση καταχώρισης</option>{visible.map((r,j)=><option key={j} value={j}>{r.title}</option>)}</select>
 {v.ref}{k==='board'&&v.ref==='bach:who_said'&&field(v,patch,'secret','Κείμενο μόνο για τον Simulator')}{k==='board'&&v.ref&&field({...v,auto:v.auto!==false},patch,'auto','Αυτόματη εκκίνηση συνδεδεμένου παιχνιδιού','checkbox')}{field(v,patch,'label','Όνομα')}{field(v,patch,'text','Αποστολή')}
 {['m','t'].map(key=><label key={key}>{key==='m'?'Κινητό':'TV'}<input list="pictures365" value={v[key]||''} onChange={e=>patch({[key]:e.target.value})}/>{v[key]&&<img src={v[key]} alt=""/>}</label>)}
 {['banker','cases'].includes(k)&&<>{field(v,patch,'reward','Έπαθλο')}{field(v,patch,'points','Πόντοι','number')}</>}
 {i>0&&<button onClick={()=>{const a=arr.slice();a[i]=a[i-1];a[i-1]=v;set(a)}}>↑</button>}
 {k!=='cases'&&<button onClick={()=>set(arr.filter((_,j)=>j!==i))}>Αφαίρεση</button>}</details>})}
 {k!=='cases'&&<button onClick={()=>set([...arr,{label:'',tile:0}])}>+ Θέση</button>}
 </div>
}

function Detect(){
 const [msg,M]=useState('')
 async function scan(){
  try{
   if(!window.getScreenDetails)throw Error('Χρησιμοποίησε τη χειροκίνητη σειρά TV σε αυτόν τον browser.')
   const {screens}=await window.getScreenDetails()
   const found=screens.map(s=>geometry(screens,s)).filter(Boolean)
   M(found.length===3?'Εντοπίστηκαν 3 οθόνες. Άνοιξε τις TV σε πλήρη οθόνη στον ίδιο browser.':'Χρειάζονται τρεις οθόνες σε οριζόντια επέκταση. Θα χρησιμοποιηθεί η σειρά TV.')
  }catch(e){M(e.message)}
 }
 return <><button type="button" onClick={scan}>Ανίχνευση οθονών</button><small>{msg}</small></>
}
function usePanels(enabled,gap){
 const [panel,set]=useState(null)
 useEffect(()=>{
  if(!enabled||!window.getScreenDetails)return
  let alive=true,details
  const update=()=>{if(alive&&details)set(geometry(details.screens,details.currentScreen,gap))}
  async function load(){
   try{
    const permission=await navigator.permissions.query({name:'window-management'})
    if(!alive||permission.state!=='granted')return
    details=await window.getScreenDetails()
    if(!alive)return
    for(const ev of ['screenschange','currentscreenchange'])details.addEventListener(ev,update)
    update()
   }catch{if(alive)set(null)}
  }
  load()
  return()=>{alive=false;for(const ev of ['screenschange','currentscreenchange'])details?.removeEventListener(ev,update)}
 },[enabled,gap])
 return enabled?panel:null
}
function Sound({src,start}){
 const ref=React.useRef(null)
 useEffect(()=>{
  const a=ref.current
  const sync=()=>{if(a.duration>0&&Number.isFinite(a.duration)){
   const t=Math.max(0,(Date.now()-start)/1000)%a.duration
   if(Math.abs(a.currentTime-t)>.45)a.currentTime=t
  }}
  const timer=setInterval(sync,2000)
  a.addEventListener('loadedmetadata',sync)
  return()=>{clearInterval(timer);a.removeEventListener('loadedmetadata',sync)}
 },[src,start])
 return <audio ref={ref} autoPlay loop src={src}/>
}

export function Stage25({d,screen,send,silent=false}){
 const z=d.studio,k=d.kind,phone=screen==='phone',tv=['tv','tv2','tv3'].indexOf(screen)+1
 const [time,T]=useState(Date.now())
 useEffect(()=>{if(!['cinema','pano'].includes(k))return;T(Date.now());if(!+z.interval)return
 const timer=setInterval(()=>T(Date.now()),250);return()=>clearInterval(timer)},[z.at,z.interval,k])
 const image=(v)=>phone?v.m||v.t:v.t||v.m
 const src=movieArt(z.art+(phone||k==='pano'?'':'_tv'))||movieArt(z.art)
 // 25.1.0 · κάρτα μόνο με κείμενο: κρατά το κείμενο της κάρτας και δείχνει την εικόνα της σκηνής
 const list=z.list.some(v=>image(v))?z.list:src?(z.list.length?z.list:[{}]).map(v=>({...v,t:src,m:src})):z.list
 const index=(z.index+(+z.interval>0?Math.floor(Math.max(0,time-z.at)/(1000*z.interval)):0))%Math.max(1,list.length)
 const panel=usePanels(k==='pano'&&z.n===3&&z.detect&&tv>0&&!silent,z.gap||0)
 const order=panel?.index??(z.order||'1,2,3').split(',').indexOf(String(tv))
 let pics=list
 if(k==='cinema'&&list.length){
  const count=z.n===4?9:[3,6].includes(z.n)?2:1
  pics=Array.from({length:Math.min(count,list.length)},(_,i)=>list[(index+i)%list.length])
 }
 if(k==='pano'){
  if(tv&&order>=(z.n===0?1:z.n===1?2:3))return null
  pics=[list[((z.n===3||z.n===5||!tv)?index:index+order)%list.length]].filter(Boolean)
 }
 if(k==='compare'&&tv)pics=tv===3?list:list.slice(tv-1,tv)
 const panorama=k==='pano'&&z.n===3&&tv>0
 const extra=tv===2||tv===3
 const side=k==='heist'&&extra?tv===2?'Διαδρομή · '+(z.n+1)+' / 7':'Λεία · Επαναλήψεις '+(z.misses||0):k==='court'&&extra?tv===2?'Τεκμήρια':'Ετυμηγορία':k==='files'&&extra?tv===2?'Φάκελος':'Έρευνα':null
 const gap=Number(z.gap)||0
 if(panorama)return <div className="wide25">{image(pics[0]||{})?<img style={{width:(panel?.width??(300+2*gap))+'%',left:(panel?.left??-order*(100+gap))+'%'}} src={image(pics[0])} alt="Panorama"/>:<p>Λείπει η πανοραμική εικόνα</p>}{tv===+z.track&&!silent&&z.music&&<Sound src={z.music} start={z.at}/>}</div>
 return <div className={'screen25 '+(k==='cinema'?'style'+z.n:'')}>
 <small>{side||titles[k]}</small><h2>{z.label}</h2>
 {z.role&&<b>{z.role}</b>}{z.hint&&<p>{z.hint}</p>}
 {k==='board'&&<><h3>{z.actor}</h3><div className="tiles25">{z.tiles.map((t,i)=><span className={z.index===i&&z.n?'on25':''} key={i}>{i+1} · {t}</span>)}</div>{z.positions.join(' / ')}</>}
 {!(side&&tv===3)&&<div className="frames25" key={index} style={{'--duration25':(+z.interval||8)+'s'}}>{pics.map((a,i)=><figure key={i} style={{'--i25':i}}>{image(a)&&<img key={image(a)} src={image(a)} alt={a.label||''}/>}<figcaption>{a.label} {a.text} {a.reward} {a.points&&' · '+a.points+' π.'}</figcaption></figure>)}</div>}
 <p>{z.text}</p>{z.caption&&<h3>{z.caption}</h3>}
 {z.answer&&<h3>{z.answer}</h3>}{z.clues.map((a,i)=><p key={i}>{i+1}. {a}</p>)}
 {(!phone||!z.role)&&z.roles.length>0&&<p>{z.roles.join(' / ')}</p>}
 {z.shares?.join(' / ')}
 {z.q&&<div className="tiles25">{z.q.map((v,i)=>v!=null&&<button key={i} disabled={!z.can} onClick={()=>send({op:'studio',cmd:'answer',index:i,turn:d.turn})}>{v}</button>)}</div>}
 {z.q&&<p>{z.progress}</p>}{z.verdict&&<h2>{z.verdict}</h2>}{d.result&&<h2>{d.result}</h2>}
 {tv===+z.track&&!silent&&z.music&&<Sound src={z.music} start={z.at}/>}
 </div>
}
export function Host25({s,x,send,sim}){
 const g=s.stage,z=surface(s,x),k=x.kind
 const [a,A]=useState(''),[b,B]=useState(''),[msg,M]=useState(''),[url,U]=useState(''),[file,F]=useState(null),[err,E]=useState('')
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url])
 const act=(cmd,data={})=>send({op:'studio',cmd,turn:s.turn,...data})
 const select=(v,set)=><select value={v} onChange={e=>set(e.target.value)}><option value="">—</option>{s.people.map(p=><option value={p.id} key={p.id}>{p.name} · {g.roles[p.id]}</option>)}</select>
 const top=z.counts.flatMap((v,i)=>v===Math.max(...z.counts)?[i]:[])
 return <section className="studio25"><h3>{z.label} · {z.progress}</h3>
 <details><summary>Προεπισκόπηση TV</summary><Stage25 d={{studio:z,kind:k}} screen="tv" silent/></details>
 {roles[k]&&g.n===(k==='court'?2:1)&&<>{select(a,A)}{select(b,B)}<button disabled={!a||!b} onClick={()=>act('role',{one:a,two:b})}>Ανταλλαγή ρόλων</button></>}
 {k==='court'&&<><input value={msg} onChange={e=>M(e.target.value)} placeholder="Κατάθεση ή τεκμήριο"/><button disabled={!msg.trim()} onClick={()=>{act('note',{text:msg});M('')}}>Παρουσίαση</button></>}
 {k==='shot'&&g.n===1&&!sim&&<><input type="file" capture="environment" accept="image/*" onChange={e=>{const f=e.target.files[0];if(f){F(f);U(URL.createObjectURL(f))}}}/>
 {url&&<><img src={url} alt="Προεπισκόπηση λήψης"/><button onClick={async()=>{try{const result=await uploadMedia(file);act('capture',{url:result.url});U('');F(null)}catch(e){E(e.message)}}}>Αποθήκευση και μετάδοση</button><button onClick={()=>{U('');F(null)}}>Απόρριψη</button></>}{err}</>}
 {['cinema','pano','court','shot'].includes(k)&&x.cards25?.map((v,i)=><button key={i} onClick={()=>act('photo',{index:i})}>{v.label||i+1}</button>)}
 {k==='board'&&!g.n&&<><p>{z.actor}</p>{x.cards25.map((c,i)=><button key={i} disabled={c.closed||i<(g.positions[g.queue[g.i]]||0)} onClick={()=>act('next',{to:i+1})}>{i+1}</button>)}</>}
 {k==='board'&&g.n===1&&x.cards25[g.index].tile===7&&<button onClick={()=>act('next',{branch:true})}>Διακλάδωση → {x.cards25[g.index].to}</button>}
 {z.q&&<button onClick={()=>act('replay')}>Επανάληψη ψηφοφορίας</button>}
 {top.length>1&&x.tie!=='random'&&!(k==='heist'&&g.n>0)?top.map(i=><button key={i} onClick={()=>act('next',{tie:i})}>Ισοψηφία · {question(x,g)[i]}</button>):['banker','cases'].includes(k)&&g.n===1?<><button onClick={()=>act('next',{ok:true})}>Επιτυχία</button><button onClick={()=>act('next',{ok:false})}>Αποτυχία</button></>:<button disabled={!z.ready} onClick={()=>act('next')}>{k==='board'&&!g.n?'Ζάρι':'Συνέχεια →'}</button>}</section>
}
