import Lab from '@/experience/Lab';
import React,{useEffect,useRef,useState} from 'react';
import {useAssets} from './StudioChecks';
import ScenePicker,{scenes} from './ScenePicker';
import ScaledFrame from '@/components/shared/ScaledFrame';
import PreviewDeck from './PreviewDeck';
import {auditLibrary} from '@/lib/auditLibrary';
import {libraryIndex,normalized} from '@/lib/auditContent';

function Library(){
 const [query,search]=useState('');
 const rows=React.useMemo(()=>libraryIndex(auditLibrary()),[]);
 const filtered=rows.filter(r=>r.search.includes(normalized(query)));
 const [id,pick]=useState('');
 return <div className="ns ns-stack"><input type="search" placeholder="Κάρτα, κείμενο ή κωδικός" value={query} onChange={e=>{search(e.target.value);pick('');}}/>
 <select aria-label="Εγγραφή βιβλιοθήκης" value={id} onChange={e=>pick(e.target.value)}><option value="">{filtered.length} εγγραφές</option>{filtered.slice(0,250).map(r=><option key={r.uid} value={r.uid}>{r.label} · {r.title}</option>)}</select>
 <PreviewDeck key={query+id} rows={filtered} start={filtered.find(r=>r.uid===id)}/></div>;
}
function Gallery(){
 const {entries,error}=useAssets();
 const [q,set]=useState(''),[max,more]=useState(24);
 const rows=(entries||[]).filter(e=>e.need!=='inactive'&&!['video','audio'].includes(e.kind)&&normalized([e.label,e.filename,e.id].join(' ')).includes(normalized(q)));
 return <><input className="w-full bg-white/10 p-3 rounded-xl" value={q} placeholder="Αναζήτηση φωτογραφίας" onChange={e=>{set(e.target.value);more(24);}}/><p>{error?'Δεν φορτώθηκε το υλικό':entries?rows.length+' θέσεις':'Φόρτωση…'}</p><div className="grid gap-4 grid-cols-2 lg:grid-cols-4">{rows.slice(0,max).map(e=><figure key={e.id} className="rounded-xl bg-white/5 p-2">{e.url?<a href={e.url} target="_blank" rel="noreferrer"><img loading="lazy" className="aspect-video w-full object-contain" src={e.url} alt={e.label}/></a>:<div className="p-6 text-amber-200">Λείπει</div>}<figcaption>{e.label} · {e.surfaces?.join(' / ')}</figcaption></figure>)}</div>{rows.length>max&&<button className="a2-btn" onClick={()=>more(max+24)}>Περισσότερες</button>}</>;
}
const pages={site:'/site',forms:'/forms',bach:'/bachelorette',vip:'/vip/preview'};
const labels={experience:'16.0.1 · Βίλα & παιχνίδια',site:'Site',forms:'Φόρμες',bach:'Bachelorette',vip:'VIP',library:'Κάρτες',photos:'Φωτογραφίες',show:'Σκηνές & ανακοινώσεις',results:'Αποτελέσματα',mobile:'Κινητό',live:'Οθόνες παρτίδας'};
export default function UniversalPreview({initial,close,session}){
 const ref=useRef(null);
 const [tab,go]=useState(initial.tab||'site'),[phone,size]=useState(false);
 const code=encodeURIComponent(session?.sessionCode||'');
 useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>dialog.close();},[]);
 const url=tab==='vip'&&initial.url?initial.url:pages[tab];
 return <dialog ref={ref} onCancel={close} className="m-auto rounded-2xl text-white backdrop:bg-black/80" style={{width:'96vw',height:'94dvh',background:'#161219',border:'1px solid #765930',overflowY:'auto'}}>
 <div className="sticky top-0 z-10 p-3 bg-[#161219] border-b border-white/10">
 <div className="flex items-center justify-between"><b className="text-amber-200">Προεπισκόπηση</b><button type="button" className="a2-btn" onClick={close}>Κλείσιμο ×</button></div>
 <div className="flex gap-2 overflow-auto py-2">{Object.entries(labels).map(([k,v])=><button type="button" className="a2-btn shrink-0" style={k===tab?{background:'#e7c16a',color:'#161219'}:{}} key={k} onClick={()=>go(k)}>{v}</button>)}</div></div>
 <div className="p-4 space-y-3">
 {url&&<><button className="a2-btn" onClick={()=>size(!phone)}>{phone?'Προβολή υπολογιστή':'Προβολή κινητού'}</button> <small>Η υποβολή είναι απενεργοποιημένη.</small>
 <iframe title={labels[tab]} key={url} data-dot-preview="1" src={url} sandbox="allow-scripts allow-same-origin" className="block mx-auto rounded-xl border border-white/15" style={{width:phone?'390px':'100%',maxWidth:'100%',height:'72dvh'}}/></>}
 {tab==='experience'&&<Lab initial={initial}/>}
 {tab==='library'&&<Library/>}{tab==='photos'&&<Gallery/>}
 {['show','results','mobile'].includes(tab)&&<div className="ns"><ScenePicker key={tab} initial={tab==='results'?scenes.findIndex(s=>s.kind==='finale'):tab==='mobile'?scenes.findIndex(s=>s.kind==='active'):0} phone={tab==='mobile'}/></div>}
 {tab==='live'&&(code?<div className="grid gap-4 lg:grid-cols-2">{['tv','tv2','tv3'].map((route,i)=><div key={route}>TV {i+1}<ScaledFrame title={'TV '+(i+1)} w={1920} h={1080} src={'/'+route+'?preview=1&embed=1&code='+code}/></div>)}{session.state?.players?.map(p=><div key={p.id}>{p.name}<ScaledFrame title={p.name} w={390} h={844} max={0.65} src={'/play/preview?code='+code+'&player='+encodeURIComponent(p.id)}/></div>)}</div>:<p>Δεν τρέχει παρτίδα. Για δοκιμή χωρίς μετάδοση επίλεξε «Σκηνές & ανακοινώσεις» ή «Κινητό».</p>)}
 </div></dialog>;
}
