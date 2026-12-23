import React,{useEffect,useMemo,useState} from 'react';
import {LibraryBig,Search,Play,ArrowLeft,RefreshCw,Image as ImageIcon} from 'lucide-react';
import {appApi} from '@/api/apiClient';
import {fetchOverrides,listMedia} from '@/lib/media';
import {fetchModesRecord} from '@/lib/modesContentStore';
import Simulator from '@/simulator/Simulator';
import {collectHistory} from './history';
import {entries,openLibrary} from './bridge';
import {formats,continents,fold} from './catalog';
import './library.css';
import ContentIntel from '@/intel/ContentIntel'; // 19.0.0
import {buildMediaManifest} from '@/lib/mediaManifest';
import {defaults} from '@/simulator/studio';

const names={points:'Πόντοι',loot:'Λεία',tokens:'Tokens',wanted:'Καταζητούμενη',label:'Επιλογή',title:'Τίτλος',name:'Όνομα',text:'Κείμενο',effect:'Επίδραση',reward:'Ανταμοιβή',state:'Κατάσταση',bonus:'Μπόνους',needTokens:'Απαιτούμενα Tokens',score:'Βαθμολογία',gain:'Κέρδος',ok:'Επιτυχία',no:'Αποτυχία',win:'Επιτυχία',lose:'Αποτυχία',loss:'Αποτυχία',tie:'Ισοπαλία',secs:'Δευτερόλεπτα',value:'Αξία',vote:'Ψήφος',card:'Κάρτα',rounds:'Γύροι',n:'Πλήθος',answer:'Απάντηση',rules:'Κανόνες',play:'Εκτέλεση',test:'Δοκιμασία',tv:'TV',mobile:'Κινητό',phone:'Κινητό',start:'Έναρξη',middle:'Εξέλιξη',end:'Λήξη',setup:'Προετοιμασία',description:'Περιγραφή',desc:'Περιγραφή',how:'Τρόπος παιχνιδιού',sub:'Περιγραφή',subtitle:'Περιγραφή',optional:'Προαιρετική',p:'Παίκτρια',until:'Λήξη',d:'Μεταβολή',delta:'Μεταβολή',fx:'Αποτέλεσμα',tries:'Προσπάθειες',mins:'Λεπτά',wheel:'Τροχός',kind:'Είδος',okLabel:'Επιλογή',noLabel:'Επιλογή',t:'Τίτλος',after:'Συνέχεια',commands:'Εντολές',unit:'Μονάδα',currency:'Νόμισμα',teams:'Ομάδες',max:'Μέγιστο'};
const has=v=>v!=null&&v!==''&&typeof v!=='function';
function text(v,roles={}){
 if(!has(v))return '';
 if(typeof v==='boolean')return v?'Ναι':'Όχι';
 if(Array.isArray(v))return v.map(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==='string'?(roles?.[x[0]]?.label||x[0])+' → '+text(x[1],roles):text(x,roles)).filter(Boolean).join(' · ');
 if(typeof v==='object')return Object.entries(v).filter(([k,x])=>!['tone','icon','id','photo','images','art','tvImages','mediaKey','slots','dirty'].includes(k)&&has(x)).map(([k,x])=>(names[k]||k)+' '+text(x,roles)).join(' · ');
 return String(v);
}
function Fields({data,keys}){
 return keys.filter(k=>has(data[k])).map(k=><div className="gl-field" key={k}><b>{names[k]||k}</b><span>{text(data[k],data.roles)}</span></div>);
}
function duration(n){return !n?'Χωρίς σταθερή διάρκεια':n%3600===0?n/3600+' ώρες':n%60===0?n/60+'′':n+'″'}
function seats(r){return r.min?(r.maxPlayers?r.min+'–'+r.maxPlayers:'Από '+r.min):'Δεν ορίζεται ελάχιστο'}
function date(t){return new Date(t).toLocaleString('el-GR',{dateStyle:'medium',timeStyle:'short'})}
function options(items){return items.map(x=><option key={x} value={x}>{x}</option>)}
function Sheet({row:r,history,historyStatus,run,amount,failed,onFail}){
 const {d,acts}=r;
 const [choice,choose]=useState(0);
 const [n,setN]=useState(()=>Math.max(r.min||1,Math.min(r.maxPlayers||10,Number(amount)||4)));
 const roles=Object.entries(typeof d.roles==='object'&&d.roles||{});
 const results=d.outcomes||d.opts||[];
 const [tab,setTab]=useState(0);
 const max=Math.min(10,r.maxPlayers||10);
 const min=Math.max(1,r.min||1);
 const noStart=n>max||n<min;
 const details=['Περιγραφή','Κάρτες · '+r.cards.length,'Φωτογραφίες · '+r.photos.length,'Ρόλοι & υλικό','Βαθμολογία','Οθόνες'];
 return <article className="gl-sheet">
 <small>{r.category}　/　{r.key}</small><h2>{r.title}</h2>
 <div className="gl-meta"><span>{duration(r.seconds)}</span><span>{seats(r)}</span><span>Τελευταία καταγραφή · {history.has(r.key)?date(history.get(r.key)):historyStatus||'Δεν βρέθηκε'}</span></div>
 <div className="gl-launch">
 {acts.length>0&&<select aria-label="Έκδοση και πράξη" value={choice} onChange={e=>choose(+e.target.value)}>{acts.map((a,i)=><option value={i} key={i}>{formats[a.format]} · {a.i+1} · {a.title}</option>)}</select>}
 <select aria-label="Παίκτριες προσομοίωσης" value={n} onChange={e=>setN(+e.target.value)}>{Array.from({length:Math.max(0,max-min+1)},(_,i)=><option key={i} value={min+i}>{min+i} παίκτριες</option>)}</select>
 <button className="gl-go" disabled={noStart} onClick={()=>run({row:r,act:acts[choice],count:n})}><Play size={14}/>Στον Simulator</button>
 </div>
 {noStart&&<p>Ο Simulator διαθέτει έως 10 εικονικές παίκτριες.</p>}
 <nav>{details.map((t,i)=><button key={i} aria-pressed={tab===i} onClick={()=>setTab(i)}>{t}</button>)}</nav>
 {tab===0&&<>
 {r.photos.find(p=>!p.missing&&!failed.has(p.url))&&<img className="gl-hero" alt={r.title} src={r.photos.find(p=>!p.missing&&!failed.has(p.url)).url} onError={e=>onFail(e.target.getAttribute('src'))}/>}
 {r.detail&&<p>{r.detail}</p>}
 <Fields data={d} keys={['text','desc','description','sub','subtitle','how','rules','setup','start','middle','end','play','test','card','tries','mins','rounds'].filter(k=>!(k==='rounds'&&r.kind==='girls'))}/>
 {r.deckKind&&<p>{r.deckKind.label}</p>}
 {r.conts.length>0&&<p>{continents.filter(c=>r.conts.includes(c.id)).map(c=>c.name).join(' · ')}</p>}
 {r.kind==='factory'&&<p>{d.act?'Πράξη '+d.act:'Χωρίς περιορισμό πράξης'}</p>}
 {r.kind==='game'&&!acts.length&&<p>Ελεύθερη επιλογή · χωρίς σταθερή θέση στο βασικό πρόγραμμα.</p>}
 {acts.length>0&&<details><summary>{r.kind==='game'||r.kind==='act'?'Θέσεις στο πρόγραμμα':'Διαθέσιμες πράξεις προεπισκόπησης'}</summary>{acts.map((a,i)=><p key={i}>{formats[a.format]} · {a.i+1} · {a.title}</p>)}</details>}
 <p className="gl-note">Το ιστορικό χρησιμοποιεί διαθέσιμα στιγμιότυπα παρτίδων. Διαγραμμένες παρτίδες και κινήσεις χωρίς καταγεγραμμένη ώρα ενδέχεται να λείπουν.</p>
 </>}
 {tab===1&&(r.cards.length?r.cards.map((c,i)=><details key={i}><summary>{i+1} · {c.title||c.t||c.label||c.name||c.text||text(c)}</summary><p>{text(c,c.roles)}</p></details>):<p>{d.card?text(d.card):'Δεν υπάρχει ξεχωριστή λίστα καρτών για αυτή την εγγραφή.'}</p>)}
 {tab===2&&<div className="gl-gallery">{r.photos.length?r.photos.map(p=><figure key={p.url}>{p.missing||failed.has(p.url)?<p>Μη διαθέσιμο αρχείο</p>:<a href={p.url} target="_blank" rel="noreferrer"><img loading="lazy" src={p.url} alt={p.label} onError={()=>onFail(p.url)}/></a>}<figcaption>{p.label} · {p.url.split('/').pop().slice(0,90)}</figcaption></figure>):<p>Δεν βρέθηκε συνδεδεμένη φωτογραφία.</p>}</div>}
 {tab===3&&<><h3>Ρόλοι</h3>{roles.length?roles.map(([id,v])=><p key={id}>{v.label||v.name||text(v)} {v.optional?'· προαιρετική':''}</p>):<p>{typeof d.roles==='string'&&d.roles||'Δεν δηλώνονται ξεχωριστοί ρόλοι στην εγγραφή.'}</p>}<h3>Αντικείμενα και προϋποθέσεις</h3><p>{r.needs.join(' · ')||'Δεν δηλώνονται χωριστά.'}</p><Fields data={d} keys={['setup','teams','rules','play','text']}/></>}
 {tab===4&&<>
 {r.detail&&<p>{r.detail}</p>}
 <Fields data={{...r.score,...d}} keys={['win','lose','loss','tie','ok','no','score','bonus','gain','effect','reward','vote','max','currency','after']}/>
 {results.map((v,i)=><p key={i}>{text(v,d.roles)}</p>)}
 {r.kind==='trial'&&<p>Πάσο · 0 πόντοι</p>}
 {['mini','party'].includes(r.kind)&&<p>Μέχρι 5 πόντοι · Διαίρεση σκορ με {({darts:30,bowling:4,react:100})[d.id]||20} και στρογγυλοποίηση.</p>}
 {r.kind==='main'&&d.id==='dond'&&<p>Deal / No Deal · {r.cards.map(c=>c.label).join(' · ')}</p>}
 <Fields data={d} keys={['text','rules','end','test']}/>{!results.length&&!r.score&&!['win','lose','score','ok','bonus','effect','text','rules'].some(k=>has(d[k]))&&<p>Δεν υπάρχει ξεχωριστός πίνακας βαθμών στην εγγραφή.</p>}
 </>}
 {tab===5&&<><Fields data={d} keys={['tv','tv2','tv3','phone','mobile']}/><p>Άνοιξε τη σκηνή στον Simulator για Tablet, TV 1–3, κινητά και θεατές. Χρησιμοποίησε τη μεγέθυνση κάθε οθόνης για να δεις το πραγματικό κάδρο.</p></>}
 </article>
}
export default function GameLibrary({sessions=[]}){
 const [rows,R]=useState([]),[err,E]=useState(''),[revision,U]=useState(0),[busy,B]=useState(true);
 const [query,Q]=useState(''),[cat,C]=useState(''),[cont,H]=useState(''),[time,T]=useState(''),[num,N]=useState(''),[media,M]=useState('');
 const [id,I]=useState(''),[launch,L]=useState(null),[failed,F]=useState(new Set());
 const [past,P]=useState(new Map()),[status,S]=useState('Έλεγχος…');
 const [section,X]=useState('library'),[mediaData,V]=useState({entries:[],files:null}); // 19.0.0 · Content Intelligence
 useEffect(()=>{
  let active=true;B(true);E('');F(new Set());
  Promise.all([fetchOverrides(),fetchModesRecord(),appApi.entities.AppSetting.filter({key:'admin_factory_v15'},{limit:1}),listMedia({force:true}).catch(()=>null)]).then(([a,b,c,files])=>{
   if(!active)return;
   R(entries(a?.value||{},b?.value||{},c.items?.[0]?.value||[],files));
   try{V({entries:buildMediaManifest(a?.value||{},files||[]),files})}catch{V({entries:[],files})}
   if(!files)E('Η λίστα αρχείων του server δεν φορτώθηκε. Η διαθεσιμότητα δεν επιβεβαιώθηκε.');
  }).catch(e=>{if(active){E(e.message);R([])}}).finally(()=>{if(active)B(false)});
  (async()=>{
   const dates=new Map();S('Έλεγχος…');
   for(const name of ['GameSession','GameSessionSnapshot']){
    for(let skip=0;active;){
     const {items}=await appApi.entities[name].filter({},{limit:25,skip,sort:'-created_date'});
     collectHistory(dates,items);skip+=items.length;if(items.length<25)break;
    }
   }
   if(active){P(dates);S('')}
  })().catch(()=>{if(active)S('Μερικό ιστορικό')});
  return ()=>{active=false};
 },[revision]);
 const history=useMemo(()=>collectHistory(new Map(past),sessions),[sessions,past]);
 const categories=useMemo(()=>[...new Set(rows.map(r=>r.category))],[rows]);
 const list=useMemo(()=>rows.filter(r=>{
  if(cat&&cat!==r.category||cont&&!r.conts.includes(cont)||!r.search.includes(fold(query.trim())))return false;
  if(num&&(!r.min||r.min>+num||r.maxPlayers&&r.maxPlayers<+num))return false;
  if(time&&({short:!(r.seconds>0&&r.seconds<=60),medium:!(r.seconds>60&&r.seconds<=300),long:!(r.seconds>300),free:!!r.seconds})[time])return false;
  const usable=r.photos.filter(p=>!p.missing&&!failed.has(p.url)).length;
  return !media||media==='yes'&&usable||media==='none'&&!r.photos.length||media==='bad'&&usable<r.photos.length||media==='props'&&r.needs.length;
 }),[rows,cat,cont,query,num,time,media,failed]);
 const selected=list.find(x=>x.key===id)||list[0];
 function clear(){Q('');C('');H('');T('');N('');M('');I('')}
 if(launch?.replay){const g=launch.replay;return <div><button className="a2-btn" onClick={()=>L(null)}><ArrowLeft size={16}/> CONTENT INTELLIGENCE · αναπαραγωγή</button><Simulator launch={s=>s.start({...defaults,kind:g.kind,count:g.players,result:g.result,seed:g.seed,rides:g.rides||6,base:0})}/></div>}
 if(launch)return <div><button className="a2-btn" onClick={()=>L(null)}><ArrowLeft size={16}/> THE GAME LIBRARY · {launch.row.title}</button><Simulator launch={s=>openLibrary(s,launch.row,launch.act,launch.count)}/></div>;
 function openSim(key,run){
  if(run)return L({replay:run});
  const row=rows.find(r=>r.key===key);if(!row)return;
  L({row,act:row.acts[0],count:Math.max(row.min||1,Math.min(row.maxPlayers||10,4))});
 }
 const SECTIONS=[['library','Βιβλιοθήκη'],['check','Έλεγχος περιεχομένου'],['map','Χάρτης εξαρτήσεων'],['problems','Προβλήματα'],['reports','Αναφορές']];
 const tabs=<div className="gl-sections">{SECTIONS.map(([k,t])=><button key={k} aria-pressed={section===k} onClick={()=>X(k)}>{t}</button>)}</div>;
 if(section!=='library')return <section className="gl18"><header><LibraryBig size={25}/><h1>THE GAME LIBRARY</h1></header>{tabs}
  <ContentIntel section={section} rows={rows} entries={mediaData.entries} files={mediaData.files} failed={failed} onFail={url=>F(old=>new Set([...old,url]))} openSim={openSim} openRow={k=>{clear();I(k);X('library')}} reload={()=>U(revision+1)} busy={busy}/></section>;
 return <section className="gl18">
 <header><LibraryBig size={25}/><h1>THE GAME LIBRARY</h1><b>{list.length} / {rows.length}</b><button onClick={()=>U(revision+1)} disabled={busy}><RefreshCw size={14}/> Ανανέωση</button></header>
 {tabs}
 <div className="gl-filters">
 <label><Search size={16}/><input aria-label="Αναζήτηση βιβλιοθήκης" placeholder="Τίτλος, κάρτα, ρόλος ή κωδικός" value={query} onChange={e=>Q(e.target.value)}/></label>
 <select aria-label="Ήπειρος" value={cont} onChange={e=>H(e.target.value)}><option value="">Όλες οι ήπειροι</option>{continents.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
 <select aria-label="Κατηγορία" value={cat} onChange={e=>C(e.target.value)}><option value="">Όλες οι κατηγορίες</option>{options(categories)}</select>
 <select aria-label="Διάρκεια" value={time} onChange={e=>T(e.target.value)}><option value="">Διάρκεια</option><option value="short">Έως 1′</option><option value="medium">Πάνω από 1′ έως 5′</option><option value="long">Πάνω από 5′</option><option value="free">Χωρίς σταθερό χρόνο</option></select>
 <select aria-label="Πλήθος" value={num} onChange={e=>N(e.target.value)}><option value="">Παίκτριες</option>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>{i+1} · γνωστό όριο</option>)}</select>
 <select aria-label="Υλικό" value={media} onChange={e=>M(e.target.value)}><option value="">Διαθέσιμο υλικό</option><option value="yes">Με φωτογραφία</option><option value="none">Χωρίς σύνδεση</option><option value="bad">Με πρόβλημα αρχείου</option><option value="props">Με καταχωρισμένα αντικείμενα</option></select>
 <button onClick={clear}>Καθαρισμός φίλτρων</button>
 </div>
 {err&&<p role="alert">{err}</p>}
 {busy?<p>Φόρτωση βιβλιοθήκης…</p>:!selected?<p>Δεν βρέθηκαν εγγραφές με αυτά τα φίλτρα.</p>:<div className="gl-layout">
 <aside>{list.map(r=><button key={r.key} aria-pressed={r===selected} onClick={()=>I(r.key)}><small>{r.category}</small><strong>{r.title}</strong><span>{r.seconds?duration(r.seconds):'—'}　{r.photos.length>0&&<><ImageIcon size={13}/> {r.photos.length}</>}</span></button>)}</aside>
 <Sheet key={selected.key+num} row={selected} history={history} historyStatus={status} amount={num} run={L} failed={failed} onFail={url=>F(old=>new Set([...old,url]))}/>
 </div>}
 </section>
}
