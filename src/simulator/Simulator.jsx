import React,{useEffect,useState,useRef,useMemo,useReducer} from 'react';
import {Expand,Minimize,Pause,Play,SkipBack,SkipForward,RotateCcw,Maximize2,Wifi,WifiOff,GripVertical} from 'lucide-react';
import {fetchModesRecord} from '@/lib/modesContentStore';
import {appApi} from '@/api/apiClient';
import {fetchOverrides,fetchSiteRecord} from '@/lib/media';
import {useAssets} from '@/components/admin2/StudioChecks';
import {scenes,branches,runBranch} from '@/components/admin2/ScenePicker';
import {actsOf} from '@/lib/campaignEngine';
import {presets} from '@/experience/practice';
import {frameDoc,mountDevice} from './frame';
import {clock,speeds,before} from './engine';
import {createStudio,defaults,board,labels,hasSave} from './studio';
import './simulator.css';
const modes={quick:'Απόγευμα',h48:'48 ώρες',h72:'72 ώρες',vip:'VIP',bach:'Bachelorette',tower:'The Black Tower',cards:'Black Tower · 120 κάρτες',...presets,villa:'Living Villa',scene:'Επιλογή σκηνής'};
const pages=['Κονσόλα','Σκηνές','Αιτήσεις','Photo Check','Αναφορά'];
function feedName(x){return labels[x]||'Κινητό '+(+x.slice(1)+1)}
function Monitor({studio,slot,source,change,zoom,toggle,canDrag,drop}){
 const ref=useRef(),box=useRef(),device=useRef();
 const [count,reload]=useReducer(x=>x+1,0);
 const offline=studio.paused.has(slot);
 const phone=source.startsWith('p')||['forms','vip'].includes(source);
 const w=phone?390:source==='tablet'?1180:source==='site'?1440:1920;
 const h=phone?844:source==='tablet'||source==='site'?820:1080;
 const absent=source.startsWith('p')&&!studio.row.s.players[+source.slice(1)];
 useEffect(()=>{
  if(absent)return;
  const frame=ref.current;
  const d=studio.attach(source,slot);device.current=d;
  const resize=()=>{frame.style.setProperty('transform','translate(-50%,-50%) scale('+Math.min(box.current.clientWidth/w,box.current.clientHeight/h)+')','important')};
  const observer=new ResizeObserver(resize);observer.observe(box.current);resize();
  const load=()=>{try{mountDevice(frame,d)}catch(e){d.note(e.message)}};
  frame.onload=load;
  frame.srcdoc=frameDoc;
  const timeout=setTimeout(()=>{if(!frame.contentDocument?.querySelector('#root')?.innerText.trim())d.note('Δεν εμφανίστηκε περιεχόμενο σε 30″')},30000);
  return ()=>{clearTimeout(timeout);observer.disconnect();frame.onload=null;d.close()};
 },[source,slot,absent,count,studio.generation]);
 const control=source==='site'||source==='vip'||source==='forms'||studio.config.mode!=='auto';
 return <section className={'s17-cell'+(zoom?' enlarged':'')} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,slot)}>
  <div className="s17-cellbar" onDoubleClick={toggle}>
   <span draggable={canDrag} onDragStart={e=>e.dataTransfer.setData('text/slot',String(slot))}><GripVertical size={15}/></span>
   <select aria-label={'Θέση '+(slot+1)} value={source} onChange={e=>change(slot,e.target.value)}>{[...board,'forms','vip'].map(x=><option key={x} value={x}>{feedName(x)}</option>)}</select>
   <button title="Αποσύνδεση / επανασύνδεση" disabled={absent} onClick={()=>{if(offline){studio.paused.delete(slot);device.current.sync()}else studio.paused.add(slot);studio.log(feedName(source)+(offline?' · επανασύνδεση':' · αποσύνδεση'))}}>{offline?<WifiOff color="#f88" size={14}/>:<Wifi size={14}/>}</button>
   <button title="Επαναφόρτωση" onClick={()=>reload()}><RotateCcw size={14}/></button>
   <button title="Μεγέθυνση" onClick={toggle}>{zoom?<Minimize size={15}/>:<Expand size={15}/>}</button>
  </div>
  <div className="s17-view" ref={box} onDoubleClick={toggle}>
   {absent?<span>Χωρίς παίκτρια</span>:<iframe ref={ref} title={feedName(source)} sandbox="allow-scripts allow-same-origin" allow="camera 'none'; microphone 'none'; geolocation 'none'" style={{width:w,height:h,pointerEvents:offline||!control?'none':'auto'}}/>}
   {offline&&<b>Εκτός σύνδεσης</b>}
  </div>
 </section>
}
function Photos({studio}){
 const {entries=[],broken=[],error,reload}=useAssets();
 const [q,Q]=useState(''),[filter,F]=useState('all'),[id,I]=useState(''),[sizes,S]=useState({});
 const photos=useMemo(()=>entries.filter(e=>e.kind.startsWith('image')&&e.need!=='inactive'),[entries]);
 const urls=useMemo(()=>{const n=new Map();for(const e of photos)if(e.url)n.set(e.url,(n.get(e.url)||0)+1);return n},[photos]);
 const list=photos.filter(e=>(filter==='all'||filter==='missing'&&!e.url||filter==='broken'&&(broken.includes(e)||e.status==='broken'||sizes[e.url]==='error')||filter==='repeat'&&urls.get(e.url)>1)&&[e.label,e.id,e.groupLabel,e.filename,e.where].join(' ').toLowerCase().includes(q.toLowerCase()));
 const item=list.find(e=>e.id===id)||list[0];
 return <div className="s17-pane"><div className="s17-tools">
  <input placeholder="Κάρτα, αρχείο ή θέση" value={q} onChange={e=>Q(e.target.value)}/>
  <select value={filter} onChange={e=>F(e.target.value)}><option value="all">Όλες οι θέσεις</option><option value="missing">Κενές</option><option value="broken">Βλάβες</option><option value="repeat">Κοινό αρχείο</option></select>
  <button onClick={reload}>Ανανέωση</button><span>{list.length} / {photos.length}</span></div>
  {error?'Αποτυχία φόρτωσης βιβλιοθήκης':item&&<>
   <select aria-label="Φωτογραφία" value={item.id} onChange={e=>I(e.target.value)}>{list.map((e,i)=><option key={i} value={e.id}>{e.groupLabel} · {e.label} · {e.id}</option>)}</select>
   <p>{item.filename} · {item.where} · {item.surfaces?.join(' / ')}</p>
   {item.url?<><div className="s17-photos">{['Πρωτότυπο','Tablet · 4∶3','TV · 16∶9','Κινητό · 9∶16'].map((name,i)=><div key={name}>{name}<img src={item.url} alt={item.label} style={{aspectRatio:['auto','4/3','16/9','9/16'][i],objectFit:i?'cover':'contain'}} onLoad={i?undefined:e=>S({...sizes,[item.url]:e.target.naturalWidth+' × '+e.target.naturalHeight})} onError={i?undefined:()=>{S({...sizes,[item.url]:'error'});studio.error('Εικόνα · '+item.id)}}/></div>)}</div>
   <p>{sizes[item.url]} · Χρήσεις του αρχείου {urls.get(item.url)} · Ενδεικτικά κάδρα. Για το πραγματικό κάδρο άνοιξε την αντίστοιχη σκηνή.</p></>:<p>Δεν έχει οριστεί φωτογραφία.</p>}
  </>}
 </div>
}
function Scenes({open}){
 const [q,Q]=useState(''),[idx,I]=useState(0),[act,A]=useState(0),[format,F]=useState('quick');
 const filtered=scenes.map((s,i)=>({...s,i})).filter(s=>s.title.toLowerCase().includes(q.toLowerCase()));
 const current=filtered.some(s=>s.i===idx)?idx:filtered[0]?.i;
 return <div className="s17-pane"><div className="s17-tools">
  <input placeholder="Παιχνίδι ή κάρτα" value={q} onChange={e=>Q(e.target.value)}/>
  <select value={format} onChange={e=>{F(e.target.value);A(0)}}>{['quick','h48','h72'].map(x=><option key={x} value={x}>{modes[x]}</option>)}</select>
  <label>Πράξη <input type="number" value={act+1} min="1" max={actsOf({format}).length} onChange={e=>A(Math.min(actsOf({format}).length,Math.max(1,Math.floor(+e.target.value)))-1)}/></label>
  </div>{current==null?'Δεν βρέθηκε σκηνή':<>
  <select aria-label="Σκηνή" value={current} onChange={e=>I(+e.target.value)}>{filtered.map(s=><option key={s.i} value={s.i}>{s.title}</option>)}</select>
  <div className="s17-tools">{['Άνοιγμα',...branches(current)].map((t,i)=><button key={i} onClick={()=>open(current,format,act,i-1)}>{t}</button>)}</div></>}</div>
}
function Report({studio:s,back}){
 const r=s.report();
 function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}));a.download='Simulator-17.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 return <div className="s17-pane"><div className="s17-tools"><button onClick={()=>s.test()}>Έλεγχος δικτύου & οθονών</button><button onClick={download}>Λήψη αναφοράς JSON</button></div>
 <p>{r.finished?'Φινάλε':'Σε εξέλιξη'} · Επισκέψεις σε βήματα {r.displayed} / {r.events} · Αδοκίμαστα {r.events-r.displayed}</p>
 {r.unseenTower&&<p>Κάρτες Πύργου {r.cards.length} / 120</p>}
 {r.campaign&&<p>Στην κατάσταση του παιχνιδιού απομένουν {r.campaign.xgames.missing.length} ειδικά παιχνίδια και {r.campaign.extraTrials.missing.length} πρόσθετες δοκιμασίες.</p>}
 {s.drill.map(([t,ok])=><div key={t}>{ok?'✓':'⚠'} {t}</div>)}
 <h3>Συμβάντα προς έλεγχο · {s.issues.length}</h3>
 {[...s.issues,...s.messages].map(({text,index},i)=><p key={i}><button onClick={()=>back(index)}>#{index+1} ↗</button> {text}</p>)}
 </div>
}
export default function Simulator({launch}={}){
 const [,draw]=useReducer(n=>n+1,0);
 const [s]=useState(()=>createStudio(draw));
 const [options,O]=useState(defaults),[tab,T]=useState(0),[grid,G]=useState(4),[feeds,U]=useState(board),[zoom,Z]=useState(-1),[full,B]=useState(false),[err,E]=useState(''),[search,Q]=useState(''),[library,L]=useState([]),[loaded,ready]=useState(false);
 const ref=useRef();
 const [busy,setBusy]=useState(false);
 function attempt(fn){try{E('');fn();draw()}catch(e){s.playing=false;E(e.message)}}
 useEffect(()=>{
  let alive=true;
  Promise.all([fetchOverrides(),fetchSiteRecord(),appApi.entities.AppSetting.filter({key:'admin_factory_v15'},{limit:1}),appApi.entities.GameContent.filter({},{sort:'order',limit:1000}),fetchModesRecord()]).then(([a,b,c,d,m])=>{
   if(!alive)return;s.content=d.items||[];s.settings=[a,b,m].filter(Boolean);const list=c.items?.[0]?.value;L(Array.isArray(list)?list:[]);ready(true);
   if(launch)attempt(()=>{launch(s);O({...s.config,kind:s.config.game?'g:'+s.config.game.id:s.config.kind==='scene'?'quick':s.config.kind,base:0})})
  }).catch(e=>{if(alive){ready(true);E(e.message)}});
  const timer=setInterval(()=>{if(s.playing)attempt(()=>{const n=performance.now();if(s.config.libraryClock){s.elapsed=(s.elapsed||0)+(n-s.last)*s.config.speed;draw()}else s.seek(s.time+(n-s.last)*s.config.speed);s.last=n})},250);
  return ()=>{alive=false;clearInterval(timer)};
 },[]);
 useEffect(()=>{const key=e=>{if(e.key==='Escape'){if(zoom>=0)Z(-1);else B(false)}};window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)},[zoom]);
 function change(i,x){U(old=>old.map((a,j)=>j===i?x:a))}
 function drop(e,j){const x=e.dataTransfer.getData('text/slot');if(!x)return;const i=+x;U(old=>old.map((a,k)=>k===i?old[j]:k===j?old[i]:a))}
 async function init(resume=false){if(busy)return;setBusy(true);E('');try{
  if(resume)await s.resume();else{
   const game=library.find(g=>'g:'+g.id===options.kind);
   const kind=game?(game.kind==='floor'?'floor':game.kind):options.kind==='villa'?'hotel':options.kind;
   s.start({...options,kind,base:0},game)
  }
  O({...s.config,kind:s.config.game?'g:'+s.config.game.id:s.config.kind,base:0});T(0);Z(-1);U(board);Q('');
 }catch(e){E(e.message)}finally{setBusy(false)}}
 async function save(){
  setBusy(true);E('');
  try{await s.save()}catch(e){E(e.message)}finally{setBusy(false)}
 }
 function scene(i,format,act,result){attempt(()=>{
  const {state,applied}=runBranch(i,format,act,result);if(applied===false)throw Error('Το αποτέλεσμα δεν εφαρμόστηκε σε αυτή τη σκηνή.');const a={kind:'scene',players:state.players,side:state,cg:state.mg.cg,now:Date.now()};
  s.reset(a,[{s:a,label:scenes[i].title,at:0}],{...options,kind:'scene',base:a.now,mode:'manual'});Z(-1);T(0)
 })}
 function go(i){s.go(i);T(0)}
 const rows=useMemo(()=>s.rows.map((r,i)=>({i,label:r.label})).filter(r=>r.label.toLowerCase().includes(search.toLowerCase())),[s.rows,search]);
 const eventOptions=useMemo(()=>rows.map(r=><option key={r.i} value={r.i}>{clock(s.rows[r.i].at)} · {r.label}</option>),[rows]);
 const prep=s.row?.s.prep;
 const available=Object.keys(modes).filter(x=>x!=='scene');
 return <div className={'s17'+(full?' fullscreen':'')} ref={ref}>
 <div className="s17-head"><strong>THE SIMULATOR</strong><small>18.0 · Τοπική προσομοίωση</small><button title="Πλήρης οθόνη" onClick={()=>B(!full)}><Maximize2 size={17}/></button></div>
 <div className="s17-tools">{pages.map((t,i)=><button key={t} aria-pressed={tab===i} disabled={!s.row&&i>1&&i!==3} onClick={()=>{s.playing=false;T(i)}}>{t}</button>)}</div>
 {err&&<p role="alert">{err}</p>}
 {tab===1&&<Scenes open={scene}/>}
 {tab===3&&<Photos studio={s}/>}
 {tab===2&&<div className="s17-pane"><p>Τοπικές αιτήσεις από «Φόρμες» ή «VIP». Η έγκριση τοποθετεί το όνομα σε διαθέσιμη εικονική θέση πριν την έναρξη.</p>{s.forms.map((f,i)=><div key={i} className="s17-tools">{f.name} · {f.status}{['Έγκριση','Απόρριψη'].map(x=><button key={x} onClick={()=>attempt(()=>s.approve(i,x))}>{x}</button>)}</div>)}</div>}
 {tab===4&&<Report studio={s} back={go}/>}
 <div hidden={tab!==0}>
 <div className="s17-tools">
 <select aria-label="Διαδρομή" value={options.kind} onChange={e=>O({...options,kind:e.target.value})}>{available.map(x=><option key={x} value={x}>{modes[x]}</option>)}{library.map(g=><option key={g.id} value={'g:'+g.id}>Factory · {g.name}</option>)}</select>
 <select aria-label="Παίκτριες" value={options.count} onChange={e=>O({...options,count:+e.target.value})}>{Array.from({length:8},(_,i)=><option key={i} value={i+3}>{i+3} παίκτριες</option>)}</select>
 {options.kind==='tower'&&<select value={options.rides} onChange={e=>O({...options,rides:+e.target.value})}>{[6,7,8].map(n=><option key={n} value={n}>{n} διαδρομές</option>)}</select>}
 <select aria-label="Αποτέλεσμα" value={options.result} onChange={e=>O({...options,result:e.target.value})}><option value="win">Επιτυχία</option><option value="loss">Αποτυχία</option><option value="tie">Ισοπαλία</option></select>
 <button className="primary" disabled={!loaded||busy} onClick={()=>init()}>Νέα προσομοίωση</button>
 <button disabled={busy||!hasSave()} onClick={()=>init(true)}>Συνέχιση</button>
 {s.row&&<button disabled={busy} onClick={save}>{busy?"Αναμονή…":"Αποθήκευση"}</button>}
 </div>
 {!s.row?<div className="s17-pane"><h2>Από το Site μέχρι το φινάλε</h2><p>Διάλεξε διαδρομή και πάτησε «Νέα προσομοίωση». Η αναπαραγωγή ξεκινά σε παύση. Τα δεδομένα μένουν σε αυτόν τον browser.</p><p>Σύρε τη λαβή μιας οθόνης για αλλαγή θέσης. Διπλό κλικ στον τίτλο για μεγέθυνση.</p></div>:<>
 <div className="s17-tools">
 <select aria-label="Λειτουργία" value={s.config.mode} onChange={e=>{s.config.mode=e.target.value;s.playing=false;O({...options,mode:e.target.value})}}><option value="auto">Αυτόματη</option><option value="manual">Χειροκίνητη</option><option value="mixed">Μικτή</option></select>
 <button title="Προηγούμενο" onClick={()=>s.go(s.index-1)}><SkipBack size={16}/></button>
 {s.config.libraryClock?<button className="primary" onClick={()=>attempt(()=>{s.last=performance.now();s.playing=!s.playing})}>{s.playing?'Παύση χρόνου':'Έναρξη χρόνου'} · {clock(s.elapsed||0)}</button>:<button className="primary" disabled={s.config.mode==='manual'||s.rows.length===1} title={s.playing?'Παύση':'Αναπαραγωγή'} onClick={()=>attempt(()=>s.playing?s.playing=false:s.play())}>{s.playing?<Pause size={17}/>:<Play size={17}/>}</button>}
 <button title="Επόμενο" onClick={()=>attempt(()=>s.next())}><SkipForward size={16}/></button>
 <button title="Επανάληψη σκηνής" onClick={()=>{s.generation++;s.go(s.index)}}><RotateCcw size={15}/></button>
 <select aria-label="Ταχύτητα" value={s.config.speed} onChange={e=>{s.config.speed=+e.target.value;O({...options,speed:+e.target.value})}}>{speeds.map(x=><option key={x} value={x}>×{x}</option>)}</select>
 <select aria-label="Διάταξη" value={grid} onChange={e=>{Z(-1);G(+e.target.value)}}>{[1,2,3,4].map(n=><option key={n} value={n}>{n}×{n}</option>)}</select>
 {s.duration>=86400000&&<button onClick={()=>s.seek((Math.floor(s.time/86400000)+1)*86400000)}>Επόμενη ημέρα</button>}
 <b>{clock(s.time)} / {clock(s.duration)}</b>
 </div>
 <div className="s17-grid" style={{'--n':grid}}>
 {feeds.slice(0,grid*grid).map((x,i)=><Monitor key={i} slot={i} studio={s} source={i===15&&x==='site'&&prep?({'Φόρμες':'forms','VIP':'vip'})[prep]||x:x} change={change} zoom={zoom===i} toggle={()=>Z(zoom===i?-1:i)} canDrag drop={drop}/>)}
 </div>
 <div className="s17-tools"><b>{modes[s.config.kind]||s.config.game?.name} · {s.index+1}/{s.rows.length}</b> {s.row.label}
 {prep&&<button onClick={()=>go(before.length)}>Στο παιχνίδι</button>}
 <span>{s.issues.length} προς έλεγχο</span></div>
 <input aria-label="Χρονολόγιο" type="range" min="0" max={s.duration} step="1" value={s.time} onChange={e=>{s.playing=false;s.seek(+e.target.value)}}/>
 <div className="s17-tools"><input placeholder="Αναζήτηση γεγονότος" value={search} onChange={e=>Q(e.target.value)}/>
 <select aria-label="Γεγονός" value={search&&!rows.some(r=>r.i===s.index)?'':s.index} onChange={e=>go(+e.target.value)}><option value="" disabled>Επιλογή γεγονότος</option>{eventOptions}</select>
 <form onSubmit={e=>{e.preventDefault();const [h,m,ss]=e.target.when.value.split(':').map(Number);s.playing=false;s.seek((h*3600+m*60+(ss||0))*1000)}}><input name="when" placeholder="ΩΩ:ΛΛ:ΔΔ" required pattern="[0-9]{1,3}:[0-5][0-9](:[0-5][0-9])?"/><button>Μετάβαση</button></form></div>
 <small>{s.messages[0]?.text||'Η ταχύτητα αφορά τη γραμμή χρόνου. Σύρε τη λαβή για αλλαγή θέσης.'}</small>
 </>}
 </div></div>
}
