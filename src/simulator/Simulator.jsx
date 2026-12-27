import {Full25} from '@/v25/Tools';
import Builder365 from '@/experience365/Builder';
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
import {clock,speeds,before,BEHAVIORS,campaigns} from './engine';
import {runBatch,batchReport,recordFailures,clearFindings,compareOutcomes,saveLayout,loadLayout} from './pro';
import {readFindings} from '@/intel/audit';
import {createStudio,defaults,board,labels,hasSave} from './studio';
import './simulator.css';
import EscapeSim from '@/escape/Sim'; // 22.0.0
import FirstImpressionSim from '@/site23/Sim'; // 23.0.0
import RehearseOne from '@/v24/RehearseOne'; // 24.0.0
const modes={quick:'Απόγευμα',h48:'48 ώρες',h72:'72 ώρες',vip:'VIP',bach:'Bachelorette',tower:'The Black Tower',cards:'Black Tower · 120 κάρτες',...presets,villa:'Living Villa',scene:'Επιλογή σκηνής'};
const pages=['Κονσόλα','Σκηνές','Αιτήσεις','Photo Check','Αναφορά','Εκβάσεις','Τεχνικός έλεγχος','🔐 Escape','🌐 First Impression','🎬 Πρόβα με ένα κουμπί','365 · 4×4'];
// 19.0.0 · SIMULATOR PRO · έξι τρόποι λειτουργίας
const SIM_MODES=[['full','🎬 Πλήρης εμπειρία','Από την πρώτη επίσκεψη στο Site μέχρι το τέλος'],['free','🎮 Ελεύθερη προσομοίωση','Εσύ χειρίζεσαι τα πάντα'],['auto','🤖 Αυτόματη προσομοίωση','Οι εικονικές παίκτριες παίζουν αυτόματα'],['scene','🎯 Συγκεκριμένη σκηνή','Άνοιγμα οποιουδήποτε σημείου'],['outcomes','🔀 Διαδρομές αποτελεσμάτων','Διαφορετικές εκβάσεις και σύγκριση'],['tech','🔍 Τεχνικός έλεγχος','Αποσυνδέσεις, συγχρονισμός, φόρτος, σφάλματα']];
const LAYOUTS=[[1,'1×1'],[2,'2×2'],[3,'3×3'],[4,'4×4'],['cinema','Cinema'],['custom','Custom']];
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
 useEffect(()=>{if(device.current)device.current.reload=reload},[count,source]);
 const [,tick]=useReducer(x=>x+1,0);useEffect(()=>{const t=setInterval(tick,5000);return ()=>clearInterval(t)},[]);
 const age=device.current?.synced?Math.round((Date.now()-device.current.synced)/1000):null;
 return <section className={'s17-cell'+(zoom?' enlarged':'')} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,slot)}>
  <div className="s17-cellbar" onDoubleClick={toggle}>
   <span draggable={canDrag} onDragStart={e=>e.dataTransfer.setData('text/slot',String(slot))}><GripVertical size={15}/></span>
   <select aria-label={'Θέση '+(slot+1)} value={source} onChange={e=>change(slot,e.target.value)}>{[...board,'forms','vip'].map(x=><option key={x} value={x}>{feedName(x)}</option>)}</select>
   <button title="Αποσύνδεση / επανασύνδεση" disabled={absent} onClick={()=>{if(offline){studio.paused.delete(slot);device.current.sync()}else studio.paused.add(slot);studio.log(feedName(source)+(offline?' · επανασύνδεση':' · αποσύνδεση'))}}>{offline?<WifiOff color="#f88" size={14}/>:<Wifi size={14}/>}</button>
   <button title="Επαναφόρτωση" onClick={()=>reload()}><RotateCcw size={14}/></button>
   <button title="Ήχος από αυτή τη συσκευή" aria-pressed={studio.audioSlot===slot} onClick={()=>{studio.audioSlot=studio.audioSlot===slot?-1:slot;studio.publish();studio.log(studio.audioSlot===slot?'Ήχος · '+feedName(source):'Χωρίς ήχο')}}>{studio.audioSlot===slot?'🔊':'🔈'}</button>
   <button title="Άνοιγμα σε ξεχωριστό παράθυρο" disabled={absent} onClick={()=>{try{studio.popout(source,feedName(source))}catch(e){studio.error(e.message)}}}>↗</button>
   <small className="s19-age" title="Τελευταία ενημέρωση">{offline?'○':'●'} {age==null?'—':age+'″'}</small>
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
// 19.0.0 · 2.8 Διαδρομές αποτελεσμάτων: ίδια παρτίδα με Επιτυχία / Αποτυχία / Ισοπαλία, πλάι-πλάι.
function Outcomes({options,library,open}){
 const [rows,R]=useState(null),[seed,S]=useState(1),[err,E]=useState('');
 const game=library.find(g=>'g:'+g.id===options.kind);
 const kind=game?(game.kind==='floor'?'floor':game.kind):options.kind==='villa'?'hotel':options.kind;
 function run(){E('');try{R(compareOutcomes({kind,count:options.count,seed,behaviors:options.behaviors,rides:options.rides,game}))}catch(e){E(e.message)}}
 return <div className="s17-pane"><div className="s17-tools">
  <span>Διαδρομή: <b>{modes[options.kind]||game?.name||options.kind}</b> · {options.count} παίκτριες</span>
  <label>Seed <input type="number" min="1" value={seed} onChange={e=>S(Math.max(1,+e.target.value||1))}/></label>
  <button className="primary" onClick={run}>Εκτέλεση όλων των εκβάσεων</button></div>
  {err&&<p role="alert">{err}</p>}
  <p>Εμφανίζονται μόνο οι εκβάσεις που δέχεται ο πραγματικός μηχανισμός. Για κάρτες με επιλογές (προσφορά, βαλίτσα, ψηφοφορία) άνοιξε «Σκηνές»: κάθε σκηνή δείχνει τα δικά της κουμπιά εκβάσεων.</p>
  {rows&&<table className="s19-table"><thead><tr><th>Έκβαση</th><th>Ολοκλήρωση</th><th>Βήματα</th><th>Διαδρομή</th><th>Πρώτες θέσεις</th><th>Ευρήματα</th><th/></tr></thead><tbody>
  {rows.map(r=><tr key={r.result}><td>{({win:'Επιτυχία',loss:'Αποτυχία',tie:'Ισοπαλία'})[r.result]}</td><td>{r.finished?'✓':'⚠ '+(r.stoppedAt||'')}</td><td>{r.steps}</td><td>{r.route||'—'}</td><td>{r.top?.join(' · ')||'—'}</td><td>{r.issues.join(' · ')||'—'}</td>
   <td><button onClick={()=>open({...r,kind,count:options.count})}>Άνοιγμα</button></td></tr>)}</tbody></table>}
 </div>
}
// 19.0.0 · 2.10 / 2.12 / 2.13 Τεχνικός έλεγχος, μαζικοί έλεγχοι και αναπαραγωγή σφάλματος.
function Tech({studio:s,options,library,replay,draw}){
 const [n,N]=useState(10),[until,U]=useState(false),[runs,R]=useState(null),[prog,P]=useState(''),[busy,B]=useState(false),[phone,H]=useState(4),[lag,L]=useState(0),[found,F]=useState(()=>readFindings());
 const stop=useRef(false);
 const game=library.find(g=>'g:'+g.id===options.kind);
 const kind=game?(game.kind==='floor'?'floor':game.kind):options.kind==='villa'?'hotel':options.kind;
 async function batch(){
  B(true);stop.current=false;R(null);
  const out=await runBatch({kind,count:options.count,n,untilFail:until,behaviors:options.behaviors,rides:options.rides,game,result:'mixed',stop:()=>stop.current,onProgress:(i,m,r)=>P(`Παρτίδα ${i}/${m} · ${r.ok?'✓':'⚠'}`)});
  R(out);recordFailures(out,modes[options.kind]||game?.name||kind);F(readFindings());P('');B(false);
 }
 const rep=runs&&batchReport(runs);
 const live=!!s.row;
 const act=fn=>{try{fn();draw()}catch(e){s.error(e.message)}};
 return <div className="s17-pane">
  <h3>Προσομοίωση προβλημάτων {live?'':'· ξεκίνα πρώτα μια προσομοίωση στην Κονσόλα'}</h3>
  <div className="s17-tools">
   <select aria-label="Κινητό" value={phone} onChange={e=>H(+e.target.value)}>{Array.from({length:10},(_,i)=><option key={i} value={i+4}>Κινητό {i+1}</option>)}</select>
   <button disabled={!live} onClick={()=>act(()=>{s.paused.add(phone);s.log('Αποσύνδεση · Κινητό '+(phone-3))})}>Αποσύνδεση κινητού</button>
   <button disabled={!live} onClick={()=>act(()=>{s.paused.delete(phone);s.publish();s.log('Επανασύνδεση · Κινητό '+(phone-3))})}>Επανασύνδεση κινητού</button>
   <button disabled={!live} onClick={()=>act(()=>{if(s.paused.has(0)){s.paused.delete(0);s.publish();s.log('Άνοιγμα Tablet')}else{s.paused.add(0);s.log('Κλείσιμο Tablet')}})}>Κλείσιμο / άνοιγμα Tablet</button>
   <button disabled={!live} onClick={()=>act(()=>{s.reloadRole('tv');s.reloadRole('tv2');s.reloadRole('tv3')})}>Ανανέωση TV</button>
   <button disabled={!live} onClick={()=>act(()=>s.internetLoss(10))}>Απώλεια Internet 10″</button>
   <select aria-label="Καθυστέρηση" value={lag} disabled={!live} onChange={e=>{L(+e.target.value);act(()=>s.setLag(+e.target.value))}}><option value={0}>Κανονική σύνδεση</option><option value={800}>Αργή σύνδεση · 0,8″</option><option value={2500}>Πολύ αργή · 2,5″ (καθυστερημένη ειδοποίηση)</option></select>
   <button disabled={!live} onClick={()=>act(()=>s.doubleSubmit())}>Ταυτόχρονο πάτημα · διπλή υποβολή</button>
   <button disabled={!live} onClick={()=>act(()=>s.images(true))}>Αποτυχία φόρτωσης φωτογραφιών</button>
   <button disabled={!live} onClick={()=>act(()=>s.images(false))}>Επαναφορά φωτογραφιών</button>
   <button disabled={!live} onClick={()=>act(()=>s.setServer(!s.serverDown))}>{s.serverDown?'Επαναφορά δοκιμαστικού server':'Διακοπή δοκιμαστικού server'}</button>
   <button disabled={!live||busy} onClick={async()=>{B(true);await s.endurance((i,m)=>P(`Αντοχή ${i}/${m}`));P('');B(false);draw()}}>Πολύωρη συνεχόμενη λειτουργία</button>
   <button disabled={!live} onClick={()=>act(()=>s.test())}>Έλεγχος δικτύου & οθονών</button>
  </div>
  {s.drill.length>0&&<div className="s19-drill">{s.drill.slice(-14).map(([t,ok],i)=><div key={i}>{ok?'✓':'⚠'} {t}</div>)}</div>}
  <p>Όλα γίνονται μόνο μέσα στον browser: καμία πραγματική αποστολή, καμία αλλαγή σε αληθινή παρτίδα. «Επαναφορά αποθηκευμένης παρτίδας» = κουμπί «Συνέχιση» στην Κονσόλα.</p>
  <h3>2.12 · Αυτόματος έλεγχος παρτίδων</h3>
  <div className="s17-tools">
   <span>{modes[options.kind]||game?.name||options.kind} · {options.count} παίκτριες</span>
   <select aria-label="Πλήθος" value={n} onChange={e=>N(+e.target.value)}>{[1,10,100].map(x=><option key={x} value={x}>{x} {x===1?'παρτίδα':'παρτίδες'}</option>)}</select>
   <label><input type="checkbox" checked={until} onChange={e=>U(e.target.checked)}/> Επανάληψη μέχρι να εμφανιστεί πρόβλημα</label>
   <button className="primary" disabled={busy||kind==='scene'} onClick={batch}>Εκτέλεση</button>
   {busy&&<button onClick={()=>{stop.current=true}}>Διακοπή</button>}<span>{prog}</span>
  </div>
  {rep&&<><h3>2.14 · Αναφορά Simulator</h3><table className="s19-table"><tbody>
   <tr><td>Παρτίδες που ολοκληρώθηκαν</td><td>{rep.completed}</td></tr>
   <tr><td>Παρτίδες που σταμάτησαν</td><td>{rep.stopped}</td></tr>
   <tr><td>Παρτίδες με εύρημα</td><td>{rep.withIssues}</td></tr>
   <tr><td>Κάρτες που δοκιμάστηκαν</td><td>{rep.towerCover!=null?rep.towerCover+'% των καρτών Black Tower':rep.trialCover!=null?rep.trialCover+'% των πρόσθετων δοκιμασιών':'—'}</td></tr>
   <tr><td>Διαφορετικές διαδρομές</td><td>{rep.routes||'—'}</td></tr>
   <tr><td>Φωτογραφίες, αντιστοιχίσεις, συγχρονισμός</td><td>Ανεπιβεβαίωτο στους μαζικούς ελέγχους · ελέγχονται με «Έλεγχος δικτύου & οθονών» και στο Photo Check</td></tr>
  </tbody></table>
  {rep.failures.length>0&&<table className="s19-table"><thead><tr><th>Seed</th><th>Έκβαση</th><th>Εύρημα</th><th/></tr></thead><tbody>{rep.failures.slice(0,50).map(r=><tr key={r.seed+r.result}><td>{r.seed}</td><td>{r.result}</td><td>{r.issues.join(' · ')}</td><td><button onClick={()=>replay(r)}>Αναπαραγωγή προβλήματος</button></td></tr>)}</tbody></table>}
  <p>Τα ευρήματα στάλθηκαν στο Content Intelligence → Προβλήματα.</p></>}
  <h3>2.13 · Αποθηκευμένα σφάλματα · {found.length}</h3>
  {found.slice(0,30).map((f,i)=><p key={i}><button onClick={()=>replay({kind:f.run.kind,count:f.run.players,seed:f.run.seed,result:f.run.result,behaviors:f.run.behaviors,rides:f.run.rides,stoppedAt:f.run.stoppedAt})}>Αναπαραγωγή</button> {new Date(f.at).toLocaleString('el-GR',{dateStyle:'short',timeStyle:'short'})} · {f.run.version} · {f.text} <small>{f.detail}</small></p>)}
  {found.length>0&&<button onClick={()=>{clearFindings();F([])}}>Καθαρισμός λίστας</button>}
 </div>
}
// 19.0.0 · 2.7 / 2.11 Χρονολόγιο ανά ημέρα και πράξη.
function Timeline({studio:s,go}){
 const groups=useMemo(()=>{
  const out=[];
  s.rows.forEach((r,i)=>{
   const day=Math.floor(r.at/86400000)+1,act=r.s.prep?'Πριν την άφιξη':/^Πράξη \d+/.test(r.label)?r.label.split(' · ')[0]:r.s.cg?.status==='finale'?'Φινάλε':'Έναρξη';
   const key=(s.duration>=86400000?'ΗΜΕΡΑ '+day+' · ':'')+act;
   if(out.at(-1)?.key!==key)out.push({key,rows:[]});
   out.at(-1).rows.push(i);
  });
  return out;
 },[s.rows,s.duration]);
 return <div className="s19-timeline">{groups.map(g=><details key={g.key+g.rows[0]} open={g.rows.includes(s.index)}>
  <summary className={g.rows.includes(s.index)?'is-now':''}>{g.key} <small>{clock(s.rows[g.rows[0]].at)} · {g.rows.length} βήματα</small></summary>
  {g.rows.slice(0,120).map(i=><button key={i} aria-pressed={i===s.index} onClick={()=>go(i)}>{clock(s.rows[i].at)} · {s.rows[i].label}</button>)}
  {g.rows.length>120&&<small>+{g.rows.length-120}</small>}
 </details>)}</div>
}
// 19.0.0 · 2.9 Τι εμφανίστηκε πραγματικά σε κάθε οθόνη της τρέχουσας σκηνής.
function ShownPhotos({studio:s}){
 const [rows,R]=useState(null);
 function scan(){const out=[];for(const d of s.decks?.()||[]){const info=d.inspect?.();for(const im of info?.images||[])out.push({screen:feedName(d.source),...im})}R(out)}
 return <><h3>Πραγματική προβολή στην τρέχουσα σκηνή</h3>
  <div className="s17-tools"><button disabled={!s.row} onClick={scan}>Έλεγχος εικόνων στις ανοιχτές οθόνες</button>{rows&&<span>{rows.length} εικόνες</span>}</div>
  {rows&&<table className="s19-table"><thead><tr><th>Οθόνη</th><th>Αρχείο</th><th>Φόρτωσε</th><th>Πραγματικό / Προβολή</th><th>Κόβεται</th><th>Χρόνος</th></tr></thead><tbody>
  {rows.map((r,i)=><tr key={i}><td>{r.screen}</td><td>{decodeURIComponent(r.src.split('/').pop()).slice(0,60)}</td><td>{r.ok?'✓':'⚠'}</td><td>{r.natural} · {r.shown}</td><td>{r.cropped?'Ναι':'Όχι'}</td><td>{r.ms==null?'—':r.ms+' ms'}{r.ms>1500?' ⚠':''}</td></tr>)}</tbody></table>}
 </>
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
 // 19.0.0 · Αναπαραγωγή προβλήματος: ίδια διαδρομή, ίδιο seed, ίδιες συμπεριφορές → ακριβώς στο σημείο που σταμάτησε.
 function replay(r){attempt(()=>{
  const game=library.find(g=>g.kind===r.kind&&'g:'+g.id===options.kind);
  s.start({...options,kind:r.kind,count:r.count||options.count,result:r.result||'win',seed:r.seed||1,behaviors:r.behaviors||{},rides:r.rides||options.rides,partial:true,base:0},game);
  O({...s.config,kind:s.config.kind==='hotel'?'villa':s.config.kind,base:0});
  s.go(s.rows.length-1);T(0);Z(-1);
  s.log('Αναπαραγωγή · seed '+(r.seed||1)+(s.stopped?' · σταμάτησε στο «'+s.stopped+'»':' · ολοκληρώθηκε'));
 })}
 const [simMode,M]=useState('auto');
 function pickMode(m){
  M(m);s.playing=false;
  if(m==='scene')return T(1);if(m==='outcomes')return T(5);if(m==='tech')return T(6);
  T(0);
  if(m==='free'||m==='auto'){const mode=m==='free'?'manual':'auto';s.config.mode=mode;O({...options,mode});return}
  if(m==='full'){const kind=campaigns.includes(options.kind)?options.kind:'quick';O({...options,kind,mode:'mixed'});s.config.mode='mixed';}
 }
 function layout(v){
  Z(-1);
  if(v==='custom'){const l=loadLayout();if(l){G(l.grid);U(l.feeds);return}s.log('Δεν υπάρχει αποθηκευμένη διάταξη · αποθήκευσε την τρέχουσα');return}
  G(v);
 }
 const rows=useMemo(()=>s.rows.map((r,i)=>({i,label:r.label})).filter(r=>r.label.toLowerCase().includes(search.toLowerCase())),[s.rows,search]);
 const eventOptions=useMemo(()=>rows.map(r=><option key={r.i} value={r.i}>{clock(s.rows[r.i].at)} · {r.label}</option>),[rows]);
 const prep=s.row?.s.prep;
 const available=Object.keys(modes).filter(x=>x!=='scene');
 return <div className={'s17'+(full?' fullscreen':'')} ref={ref}>
 <div className="s17-head"><strong>SIMULATOR PRO</strong><small>19.0 · Τοπική προσομοίωση · ίδιος κώδικας με το παιχνίδι</small><button title="Πλήρης οθόνη" onClick={()=>B(!full)}><Maximize2 size={17}/></button></div>
 <div className="s19-modes">{SIM_MODES.map(([k,t,h])=><button key={k} aria-pressed={simMode===k} title={h} onClick={()=>pickMode(k)}>{t}</button>)}</div>
 <div className="s17-tools">{pages.map((t,i)=><button key={t} aria-pressed={tab===i} disabled={!s.row&&[2,4].includes(i)} onClick={()=>{s.playing=false;T(i)}}>{t}</button>)}</div>
 {err&&<p role="alert">{err}</p>}
 {tab===1&&<Scenes open={scene}/>}
 {tab===3&&<><Photos studio={s}/><ShownPhotos studio={s}/></>}
 {tab===5&&<Outcomes options={options} library={library} open={r=>replay(r)}/>}
 {tab===6&&<Tech studio={s} options={options} library={library} replay={replay} draw={draw}/>}
 {tab===7&&<EscapeSim/>}{/* 22.0.0 · Escape Simulator */}
 {tab===8&&<FirstImpressionSim/>}{/* 23.0.0 */}
 {tab===10?<Builder365 simulation/>:<div className="e365"><Full25/></div>}{tab===9&&<RehearseOne/>}{/* 24.0.0 */}
 {tab===2&&<div className="s17-pane"><p>Τοπικές αιτήσεις από «Φόρμες» ή «VIP». Η έγκριση τοποθετεί το όνομα σε διαθέσιμη εικονική θέση πριν την έναρξη.</p>{s.forms.map((f,i)=><div key={i} className="s17-tools">{f.name} · {f.status}{['Έγκριση','Απόρριψη'].map(x=><button key={x} onClick={()=>attempt(()=>s.approve(i,x))}>{x}</button>)}</div>)}</div>}
 {tab===4&&<Report studio={s} back={go}/>}
 <div hidden={tab!==0}>
 <div className="s17-tools">
 <select aria-label="Διαδρομή" value={options.kind} onChange={e=>O({...options,kind:e.target.value})}>{available.map(x=><option key={x} value={x}>{modes[x]}</option>)}{library.map(g=><option key={g.id} value={'g:'+g.id}>Factory · {g.name}</option>)}</select>
 <select aria-label="Παίκτριες" value={options.count} onChange={e=>O({...options,count:+e.target.value})}>{Array.from({length:8},(_,i)=><option key={i} value={i+3}>{i+3} παίκτριες</option>)}</select>
 {options.kind==='tower'&&<select value={options.rides} onChange={e=>O({...options,rides:+e.target.value})}>{[6,7,8].map(n=><option key={n} value={n}>{n} διαδρομές</option>)}</select>}
 <select aria-label="Αποτέλεσμα" value={options.result} onChange={e=>O({...options,result:e.target.value})}><option value="win">Επιτυχία</option><option value="loss">Αποτυχία</option><option value="tie">Ισοπαλία</option></select>
 <details className="s19-bots"><summary>Εικονικές παίκτριες · συμπεριφορά</summary>{Array.from({length:options.count},(_,i)=><label key={i}>Παίκτρια {i+1} <select value={options.behaviors?.[i]||'auto'} onChange={e=>O({...options,behaviors:{...options.behaviors,[i]:e.target.value}})}>{Object.entries(BEHAVIORS).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></label>)}<small>Ισχύει στις διαδρομές Ταινίας (Απόγευμα, 48/72 ώρες, VIP, Bachelorette). «Χειροκίνητη»: την ελέγχεις εσύ από το παράθυρο του κινητού της στην Ελεύθερη προσομοίωση.</small></details>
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
 <select aria-label="Διάταξη" value={grid} onChange={e=>layout(isNaN(+e.target.value)?e.target.value:+e.target.value)}>{LAYOUTS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
 <button title="Αποθήκευση της τρέχουσας διάταξης ως Custom" onClick={()=>{saveLayout({grid:grid==='custom'?4:grid,feeds});s.log('Αποθηκεύτηκε η διάταξη Custom')}}>💾 Διάταξη</button>
 {s.duration>=86400000&&<button onClick={()=>s.seek((Math.floor(s.time/86400000)+1)*86400000)}>Επόμενη ημέρα</button>}
 <b>{clock(s.time)} / {clock(s.duration)}</b>
 </div>
 <div className={'s17-grid'+(grid==='cinema'?' s19-cinema':'')} style={{'--n':grid==='cinema'?4:grid}}>
 {(grid==='cinema'?[1,0,...feeds.map((x,i)=>i).filter(i=>/^p\d+$/.test(feeds[i])&&s.row.s.players[+feeds[i].slice(1)])]:feeds.slice(0,grid*grid).map((x,i)=>i)).map(i=>[feeds[i],i]).map(([x,i])=><Monitor key={i} slot={i} studio={s} source={i===15&&x==='site'&&prep?({'Φόρμες':'forms','VIP':'vip'})[prep]||x:x} change={change} zoom={zoom===i} toggle={()=>Z(zoom===i?-1:i)} canDrag drop={drop}/>)}
 </div>
 <div className="s17-tools"><b>{modes[s.config.kind]||s.config.game?.name} · {s.index+1}/{s.rows.length}</b> {s.row.label}
 {prep&&<button onClick={()=>go(before.length)}>Στο παιχνίδι</button>}
 <span>{s.issues.length} προς έλεγχο</span></div>
 <input aria-label="Χρονολόγιο" type="range" min="0" max={s.duration} step="1" value={s.time} onChange={e=>{s.playing=false;s.seek(+e.target.value)}}/>
 <details className="s19-acts"><summary>Χρονολόγιο ανά {s.duration>=86400000?'ημέρα και ':''}πράξη</summary><Timeline studio={s} go={go}/></details>
 {s.stopped&&<p role="alert">Η αυτόματη διαδρομή σταμάτησε στο «{s.stopped}». Το σημείο είναι το τελευταίο βήμα του χρονολογίου.</p>}
 <div className="s17-tools"><input placeholder="Αναζήτηση γεγονότος" value={search} onChange={e=>Q(e.target.value)}/>
 <select aria-label="Γεγονός" value={search&&!rows.some(r=>r.i===s.index)?'':s.index} onChange={e=>go(+e.target.value)}><option value="" disabled>Επιλογή γεγονότος</option>{eventOptions}</select>
 <form onSubmit={e=>{e.preventDefault();const [h,m,ss]=e.target.when.value.split(':').map(Number);s.playing=false;s.seek((h*3600+m*60+(ss||0))*1000)}}><input name="when" placeholder="ΩΩ:ΛΛ:ΔΔ" required pattern="[0-9]{1,3}:[0-5][0-9](:[0-5][0-9])?"/><button>Μετάβαση</button></form></div>
 <small>{s.messages[0]?.text||'Η ταχύτητα αφορά τη γραμμή χρόνου. Σύρε τη λαβή για αλλαγή θέσης.'}</small>
 </>}
 </div></div>
}
