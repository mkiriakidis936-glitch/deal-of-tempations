import React,{useState} from 'react';
import {request} from '@/api/apiClient';
import ScaledFrame from '@/components/shared/ScaledFrame';
import RewindControl from '@/components/tablet/RewindControl';

export default function OperatorPanel({code,players,online,view,setView}){
 const [pid,pick]=useState(''),[body,write]=useState(''),[status,note]=useState(''),[sending,busy]=useState(false);
 const url=encodeURIComponent(code);
 async function send(e){
  e.preventDefault();
  if(sending||!body.trim()||!pid)return;
  busy(true);
  try{
   const r=await request('POST','/api/push/personal',{code,playerId:pid,text:body.trim()});
   note(r.accepted?'Η υπηρεσία push δέχτηκε το μήνυμα για '+r.accepted+' συσκευές.':r.total?'Η αποστολή απέτυχε.':'Δεν υπάρχει συνδεδεμένη συσκευή με ενεργές ειδοποιήσεις.');
   if(r.accepted)write('');
  }catch(err){note(err.message);}finally{busy(false);}
 }
 return <section className="cr__card">
  <h3>Control Room 2.0 · {code}</h3>
  <div className="cr__btns">{['Κονσόλα','Multi-View','Χειρισμός','Προσωπικό μήνυμα'].map((title,i)=><button type="button" key={title} aria-pressed={i===view} onClick={()=>setView(i)}>{title}</button>)}<RewindControl sessionCode={code} inline/></div>
  {view===1&&<div className="mt-4 space-y-3">
    <div className="grid gap-3 md:grid-cols-3">{['tv','tv2','tv3'].map((route,i)=><div key={route} className="min-w-0"><strong>TV {i+1}</strong><ScaledFrame title={'Multi-View TV '+(i+1)} src={'/'+route+'?code='+url+'&embed=1&preview=1'} w={1920} h={1080}/></div>)}</div>
    <div style={{display:'grid',gap:12,gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))'}}>
    {players.map(p=><div key={p.id} style={{minWidth:0}}><div className="truncate"><span style={{color:online(p.id)?'#7be495':'#dbb886'}}>●</span> {p.name} · {online(p.id)?'online':'εκτός'}</div><ScaledFrame title={'Προβολή '+p.name} src={'/play/preview?code='+url+'&player='+encodeURIComponent(p.id)} w={390} h={844} max={0.65}/></div>)}
    </div><small>Προβολές του παιχνιδιού · Η ένδειξη σύνδεσης αφορά την πραγματική συσκευή.</small>
  </div>}
  {view===2&&<iframe className="w-full rounded-xl mt-3" style={{height:'72vh'}} title="Χειρισμός βραδιάς" src={'/control?code='+url}/>}
  {view===3&&<form onSubmit={send} className="mt-4 grid gap-3">
    <select aria-label="Παίκτρια" className="bg-zinc-900 p-3 rounded-xl" disabled={sending} value={pid} onChange={e=>{pick(e.target.value);note('');write('');}}><option value="">Επιλογή παίκτριας</option>{players.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
    <textarea aria-label="Μήνυμα" className="bg-zinc-900 p-3 rounded-xl" disabled={sending} placeholder="Μήνυμα στο κινητό της παίκτριας" value={body} maxLength={160} onChange={e=>write(e.target.value)}/>
    <div className="cr__btns"><button disabled={sending||!body.trim()||!pid}>{sending?'Αποστολή…':'Αποστολή push'}</button><span role="status">{status}</span></div>
  </form>}
 </section>;
}
