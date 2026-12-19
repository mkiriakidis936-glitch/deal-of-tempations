import ScenePicker from './ScenePicker';
import PreviewDeck from './PreviewDeck';
import AdminRehearsal from '../admin/AdminRehearsal';
import { MODE_REGISTRY } from '@/data/gameConfig';
import React, { useEffect, useMemo, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Library, ListChecks, WandSparkles, CalendarRange } from 'lucide-react';
import { auditLibrary } from '@/lib/auditLibrary';
import { normalized, inspectList, libraryIndex } from '@/lib/auditContent';
import { useModesContentRev, fetchModesRecord, saveModesContent } from '@/lib/modesContentStore';
import { saveAdminSettingVersion } from '@/lib/adminVersionHistory';
import { saveTemplate, loadTemplates, templateFromPlan } from '@/lib/nightTemplates';
import { CONTINENTS, FORMATS, continentOf } from '@/data/modes/campaignContent';
import { MINI_GAMES } from '@/lib/miniGames';
import { MISSIONS, BATTLE_PRIZE, MISSION_BONUS } from '@/lib/partyExtras';
import { ESCAPE_REWARD, MVP_PERKS } from '@/lib/campaignEngine';
import { WHEELS } from '@/data/modes/movieGames';
import { buildCustom, groups, gameTitle, selections, moveAct, minutesOf, planIssues, studioPlan } from '@/lib/studioPlan';
import StudioChecks, { useAssets } from './StudioChecks';
import { uploadMedia, patchOverrides } from '@/lib/media'; // 11.7.0 · φωτογραφία της νέας κάρτας
import { applyMediaOverrides } from '@/data/brandArt';
import { withSection } from './photoSlotsCore';
import { IMAGE_ACCEPT } from '@/lib/mediaKind';
import './studio.css';

const tabs=[['Βιβλιοθήκη',Library],['Νέο παιχνίδι',WandSparkles],['Σχεδιασμός',CalendarRange],['Έλεγχος',ListChecks],['Προεπισκόπηση οθονών',Library],['Άμεση σκηνή',WandSparkles]];
const kinds=[['Παιχνίδια',/game|παιχνιδ|σεναρι|mini/],['Κάρτες',/card|καρτ|τραπουλ|deck/],['Τροχοί',/τροχο|wheel/],['Δοκιμασίες',/δοκιμασ|trial|challenge|dare/],['Αποστολές',/αποστολ|mission|στοχο/],['Ανταμοιβές',/ανταμοιβ|επιτευγ|rewar|gift|δωρ|prize|perk|bonus/],['Αρχεία',/αρχεια/]];
function catalogue(files) {
  const extra=[
    ['Παιχνίδια κινητού',MINI_GAMES],['Αποστολές',MISSIONS],
    ['Ανταμοιβές',[{title:'Απόδραση',...ESCAPE_REWARD},{title:'Μυστική αποστολή',points:MISSION_BONUS},{title:'Μάχη',points:BATTLE_PRIZE},...MVP_PERKS]],
    ...WHEELS.map(w=>['Τροχός · '+w.name,w.items]),
    ['Αρχεία',files]
  ];
  return libraryIndex([...extra.flatMap(([label,rows])=>inspectList(label,rows)),...auditLibrary()]).map(row=>({...row,group:normalized(row.label)}));
}
const labels={name:'Όνομα',text:'Κείμενο',title:'Τίτλος',id:'Κωδικός',secs:'Δευτερόλεπτα',points:'Πόντοι',win:'Επιτυχία',lose:'Αποτυχία',how:'Πώς παίζεται',q:'Ερώτηση',o:'Επιλογές',a:'Σωστή απάντηση',tv:'TV',play:'Κινητό',score:'Σκορ',reward:'Ανταμοιβή',setup:'Προετοιμασία',middle:'Συνέχεια',end:'Τέλος',start:'Αρχή',value:'Περιεχόμενο'};
function LibraryPane({rows,assets,navigate}) {
  const [query,search]=useState(''),[category,choose]=useState('Όλα'),[limit,more]=useState(24),[detail,show]=useState(null);
  const [duplicates,filterCopies]=useState(false);
  const pattern=kinds.find(([k])=>k===category)?.[1];
  const needle=normalized(query);
  const results=rows.filter(x=>(!duplicates || x.similar) && (!pattern || pattern.test(x.group)) && x.search.includes(needle));
  return <div className="ns-stack">
    <div className="ns-line"><label>Αναζήτηση σε {rows.length.toLocaleString('el-GR')} εγγραφές<input type="search" value={query} placeholder="Τίτλος, κείμενο, αρχείο ή κωδικός" onChange={e=>{search(e.target.value);more(24);show(null);}}/></label></div>
    <details><summary>Μητρώο παιχνιδιών</summary>{Object.values(MODE_REGISTRY).map(m=><p key={m.id}>{m.name} · {m.availability}</p>)}</details>
    <div className="ns-tags"><button type="button" aria-pressed={duplicates} onClick={()=>{filterCopies(!duplicates);more(24);show(null);}}>Πιθανά διπλότυπα · {rows.filter(r=>r.similar).length}</button></div>
    <div className="ns-tags">{['Όλα',...kinds.map(k=>k[0])].map(k=><button key={k} aria-pressed={k===category} onClick={()=>{choose(k);more(24);show(null);}}>{k}</button>)}</div>
    {category==='Αρχεία' && <div className="ns-line"><span>{assets.error?'Δεν φορτώθηκαν τα αρχεία.':assets.files?assets.files.length+' αρχεία στον server':'Φόρτωση…'}</span><button onClick={()=>navigate('media')}>Διαχείριση αρχείων →</button></div>}
    {detail && <aside>
      <div className="ns-line"><small>{detail.label}</small><button onClick={()=>show(null)}>Κλείσιμο ×</button></div>
      <PreviewDeck key={detail.uid} start={detail} rows={results}/>
      <h3>Στοιχεία αρχικής επιλογής · {detail.title}</h3>
      <small>{detail.uid} · {detail.sources.join(' / ')}</small>
      {detail.similar && <p>Ίδιο κείμενο σε {detail.similar.join(' · ')}</p>}
      {detail.label==='Αρχεία' && detail.data.url?.startsWith('/media/') && <a className="ns-link" href={detail.data.url} target="_blank" rel="noreferrer">Άνοιγμα αρχείου ↗</a>}
      <div className="ns-scroll">{Object.entries(typeof detail.data==='object' && detail.data || {text:detail.data}).filter(([,v])=>v!=null && v!=='' && typeof v!=='function').map(([k,v])=><p key={k}><small>{labels[k]||k}</small>{k==='a' && detail.data.o?.[v] ? detail.data.o[v] : typeof v==='object'?JSON.stringify(v,null,2):String(v)}</p>)}</div>
    </aside>}
    <small>{results.length} αποτελέσματα</small>
    <div className="ns-grid">{results.slice(0,limit).map((x,i)=><article className="ns-card" key={i}><div><small>{x.label} · {x.index}</small><b>{x.title}</b></div><button onClick={e=>{show(x);e.currentTarget.closest('.ns').scrollIntoView({block:'start'});}}>Προβολή →</button></article>)}</div>
    {results.length>limit && <button onClick={()=>more(limit+24)}>Εμφάνιση επόμενων 24</button>}
  </div>;
}

const blank={title:'',text:'',kind:'custom_trials',secs:60,win:3,lose:2,play:'',bonus:1,vote:false,wheel:2};
function Creator({created}) {
  const [d,set]=useState(blank),[busy,wait]=useState(false),[message,notify]=useState('');
  const [photo,setPhoto]=useState(null); // 11.7.0 · 🃏 φωτογραφία κάρτας (TV & κινητό)
  const team=d.kind==='custom_team';
  const field=k=>({value:d[k],onChange:e=>set({...d,[k]:e.target.value})});
  const save=async e=>{
    e.preventDefault();wait(true);notify('');
    try {
      const row=buildCustom(d,crypto.randomUUID().replaceAll('-','').slice(0,20));
      const saved=(await fetchModesRecord())?.value || {};
      const current=saved[d.kind] || [];
      if(current.some(r=>normalized(r.title)===normalized(row.title)))throw new Error('Υπάρχει ήδη παιχνίδι με αυτό τον τίτλο.');
      await saveAdminSettingVersion('modes_content',saved,'Προσθήκη '+row.title);
      await saveModesContent({...saved,[d.kind]:[...current,row]});
      // 11.7.0 · η φωτογραφία της κάρτας: ίδια θέση με αυτή που διαβάζουν TV, Tablet και κινητά (cph_cu_… / cph_ck_…)
      if(photo){
        const up=await uploadMedia(photo);
        if(!up?.url)throw new Error('Η κάρτα αποθηκεύτηκε, αλλά η φωτογραφία δεν ανέβηκε.');
        const slot='cph_'+(team?'ck_':'cu_')+String(row.id).replace(/[^\w]/g,'').slice(-24);
        applyMediaOverrides(await patchOverrides(cur=>withSection(cur,slot,up.url)));
      }
      setPhoto(null);
      created();set({...blank,kind:d.kind});
      notify('✓ Αποθηκεύτηκε το «'+row.title+'». Θα το βρεις στον Σχεδιασμό → '+(team?'Ομαδικά παιχνίδια':'Ατομικές δοκιμασίες')+'.');
    }catch(error){notify(error.message);}finally{wait(false);}
  };
  return <div className="ns-split"><form className="ns-stack" onSubmit={save}>
    <label>Τύπος παιχνιδιού<select {...field('kind')}><option value="custom_trials">Ατομική δοκιμασία</option><option value="custom_team">Ομαδικό παιχνίδι</option></select></label>
    <label>Τίτλος<input required maxLength={100} {...field('title')} placeholder="π.χ. Βρες το τραγούδι"/></label>
    <label>Οδηγίες για την TV<textarea required rows={3} maxLength={600} {...field('text')}/></label>
    {team && <label>Οδηγίες για κινητά<textarea placeholder="Ίδιες με την TV" maxLength={600} {...field('play')}/></label>}
    <div className="ns-line"><label>Δευτερόλεπτα<input required type="number" min={10} max={3600} {...field('secs')}/></label>
    {team?<><label>Μέγιστο μπόνους<input type="number" required min={0} max={20} {...field('bonus')}/></label><label>Τροχός<select {...field('wheel')}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label></>:<>
    <label>Κέρδος πόντων<input type="number" required min={0} max={100} {...field('win')}/></label><label>Απώλεια πόντων<input required type="number" min={0} max={100} {...field('lose')}/></label></>}</div>
    <label>🃏 Φωτογραφία κάρτας (TV & κινητό)<input type="file" accept={IMAGE_ACCEPT} onChange={e=>setPhoto(e.target.files?.[0]||null)}/></label>
    {team && <label><input type="checkbox" checked={d.vote} onChange={e=>set({...d,vote:e.target.checked})}/> Ψηφοφορία για το μπόνους</label>}
    <button className="ns-main" disabled={busy}>{busy?'Αποθήκευση…':'Αποθήκευση παιχνιδιού'}</button>
    {message && <div className="ns-hint" role="status">{message}</div>}
  </form><aside>{photo && <img className="ns-photo" src={URL.createObjectURL(photo)} alt=""/>}<span className="ns-code">ΠΡΟΕΠΙΣΚΟΠΗΣΗ · {d.secs}″</span><h2>{d.title||'Το παιχνίδι σου'}</h2><p>{d.text||'Εδώ θα εμφανιστούν οι οδηγίες.'}</p>
  {team && <p>Κινητά · {d.play||d.text}</p>}<b>{team?'Επιτυχία +3 · Μπόνους έως +'+d.bonus:'Επιτυχία +'+d.win+' · Αποτυχία −'+d.lose}</b></aside></div>;
}

function Planner({plan,setPlan,onCheck}) {
  const [index,select]=useState(0),[name,title]=useState(''),[templates,list]=useState([]),[message,notify]=useState(''),[busy,wait]=useState(false);
  useEffect(()=>{loadTemplates().then(list);},[]);
  const act=plan.acts[index] || plan.acts[0];
  const patch=change=>{setPlan({...plan,acts:plan.acts.map((a,i)=>i===index?{...a,...change}:a)});notify('');};
  const move=(from,to)=>{if(!plan.acts[to])return;setPlan(moveAct(plan,from,to));select(to);notify('');};
  const toggle=(kind,id)=>{
    const ids=act[kind] || [];
    const next=ids.includes(id)?ids.filter(k=>k!==id):[...ids,id];
    patch({[kind]:next,...(kind==='events'?{speed:next.includes('speed')}:{} )});
  };
  const save=async()=>{
    wait(true);
    try {
      if(!name.trim())throw new Error('Δώσε όνομα στη βραδιά.');
      const errors=planIssues(plan);
      if(errors.length)throw new Error(errors.join(' · '));
      if(templates.some(t=>t.name===name.trim()) && !window.confirm('Να ενημερωθεί το υπάρχον πρότυπο;'))return;
      list(await saveTemplate(templateFromPlan(plan,name)));
      notify('✓ Αποθηκεύτηκε. Στο Tablet διάλεξε «'+name.trim()+'» στην έναρξη.');
    }catch(e){notify(e.message);}finally{wait(false);}
  };
  return <div className="ns-stack">
    <div className="ns-line"><label>Όνομα βραδιάς<input placeholder="π.χ. Παρασκευή" value={name} onChange={e=>{title(e.target.value);notify('');}} maxLength={60}/></label>
    <label>Φόρτωση προτύπου<select value="" onChange={e=>{const t=templates.find(x=>x.id===e.target.value);if(t){setPlan(t.plan);title(t.name);select(0);notify('');}}}><option value="">Επίλεξε βραδιά</option>{templates.filter(t=>t.plan?.studio).map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select></label></div>
    <div className="ns-line"><div className="ns-tags">{Object.values(FORMATS).map(f=><button key={f.id} aria-pressed={plan.format===f.id} onClick={()=>{if(plan.format!==f.id && window.confirm('Να αντικατασταθούν οι πράξεις με το νέο πρόγραμμα;')){select(0);setPlan(studioPlan(f.id));notify('');}}}>{f.label}</button>)}</div><b>{minutesOf(plan)}′ παιχνιδιού</b></div>
    <div className="ns-split"><div><h3>Σειρά πράξεων</h3><small>Σύρε από το ⠿ ή πάτησε τα βέλη.</small>
    <DragDropContext onDragEnd={({source,destination})=>{if(destination)move(source.index,destination.index);}}>
    <Droppable droppableId="acts">{p=><ol className="ns-acts" ref={p.innerRef} {...p.droppableProps}>
      {plan.acts.map((a,i)=><Draggable key={a.actKey} draggableId={a.actKey} index={i}>{d=><li ref={d.innerRef} {...d.draggableProps} className={'ns-act'+(i===index?' on':'')}>
        <span className="ns-drag" {...d.dragHandleProps} aria-label={'Μετακίνηση πράξης '+(i+1)}>⠿</span>
        <button className="ns-choose" onClick={()=>select(i)}>{i+1}. {continentOf(a.continent).name}<small>{a.minutes}′ · {selections(a).length} επιλογές</small></button>
        <button disabled={!i} aria-label={'Πάνω '+(i+1)} onClick={()=>move(i,i-1)}>↑</button><button disabled={i===plan.acts.length-1} aria-label={'Κάτω '+(i+1)} onClick={()=>move(i,i+1)}>↓</button>
      </li>}</Draggable>)}{p.placeholder}</ol>}</Droppable></DragDropContext>
      <label>Φινάλε<select value={plan.miniFinale?'mini':'full'} onChange={e=>{setPlan({...plan,miniFinale:e.target.value==='mini'});notify('');}}><option value="mini">Μονομαχία 1v1</option><option value="full">Μεγάλο φινάλε</option></select></label></div>
      <article className="ns-stack"><h3>Πράξη {index+1}</h3>
        <label>Ήπειρος<select value={act.continent} onChange={e=>patch({continent:e.target.value})}>{CONTINENTS.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Διάρκεια σε λεπτά<input type="number" min="1" max="600" value={act.minutes} onChange={e=>patch({minutes:e.target.value===''?'':Number(e.target.value)})}/></label>
        {Object.entries(groups()).map(([kind,[label,items]])=><details key={kind}><summary>{label} · {(act[kind]||[]).length}</summary><div className="ns-tags ns-scroll">{items.map(x=><button key={x.id} aria-pressed={(act[kind]||[]).includes(x.id)} onClick={()=>toggle(kind,x.id)}>{gameTitle(x)}</button>)}</div></details>)}
      </article>
    </div>
    <div className="ns-line"><button onClick={onCheck}>Έλεγχος προγράμματος</button><button disabled={busy} className="ns-main" onClick={save}>Αποθήκευση βραδιάς</button></div>
    {message && <div className="ns-hint" role="status">{message}</div>}
  </div>;
}

export default function AdminStudio({activeSession,onNavigate}) {
  const [tab,go]=useState(0),[rev,refresh]=useState(0);
  const [plan,setPlan]=useState(()=>studioPlan('quick'));
  const version=useModesContentRev();
  const assets=useAssets();
  const rows=useMemo(()=>catalogue(assets.files||[]),[assets.files,rev,version]);
  const Icon=tabs[tab][1];
  return <div className="ns">
    <header><div><span className="ns-code">DEAL OF TEMPATIONS　 /　 ADMIN</span><h2>Στούντιο βραδιάς</h2></div><div className="ns-stat"><Icon/>{activeSession?.sessionCode || 'Σχεδιασμός'}</div></header>
    <nav>{tabs.map(([label],i)=><button key={i} aria-pressed={tab===i} onClick={()=>go(i)}>{label}</button>)}</nav>
    <div hidden={tab!==0}><LibraryPane rows={rows} assets={assets} navigate={onNavigate}/></div>
    <div hidden={tab!==1}><Creator created={()=>refresh(x=>x+1)}/></div>
    <div hidden={tab!==2}><Planner plan={plan} setPlan={setPlan} onCheck={()=>go(3)}/></div>
    {tab===5 && <ScenePicker/>}
    {tab===4 && <AdminRehearsal privatePreview/>}
    {tab===3 && <StudioChecks code={activeSession?.sessionCode} players={activeSession?.state?.players} format={activeSession?.state?.eventFormat} plan={plan} assets={assets} issues={rows.filter(r=>r.issues.length)}/>}
  </div>;
}
