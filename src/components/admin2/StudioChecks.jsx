import React, { useEffect, useState } from 'react';
import { request, realtimeHealth } from '@/api/apiClient';
import { sessionNow } from '@/lib/sessionClock';
import { planIssues } from '@/lib/studioPlan';
import { buildMediaManifest, isSoundEntry } from '@/lib/mediaManifest';
import { fetchOverrides, listMedia } from '@/lib/media';

export function useAssets() {
  const [assets,set]=useState({});
  const [rev,update]=useState(0);
  useEffect(()=>{
    let live=true;
    Promise.all([fetchOverrides(),listMedia({force:true})]).then(([o,files])=>{
      const entries=buildMediaManifest(o?.value||{},files);
      const urls=new Set(files.map(x=>x.url));
      const broken=entries.filter(e=>!isSoundEntry(e) && e.url?.startsWith('/media/') && !urls.has(e.url.split('?')[0]));
      const missing=entries.filter(e=>!isSoundEntry(e) && e.need==='required' && e.status==='missing');
      if(live)set({files,entries,broken,missing});
    }).catch(()=>{if(live)set({error:true});});
    return ()=>{live=false;};
  },[rev]);
  return {...assets,reload:()=>{set({});update(n=>n+1);}};
}

export default function StudioChecks({code,players=[],plan,assets,issues=[],compact=false,format}) {
  const [data,set]=useState({});
  const [rev,refresh]=useState(0);
  useEffect(()=>{
    let live=true,t;
    set({});
    const load=async()=>{
      const base='/api/entities/',id=encodeURIComponent(code||'');
      const read=path=>request('GET',path).catch(()=>null);
      const [health,screens,tv,tablet,people]=await Promise.all([
        read('/api/admin/health'),read(base+'screen-presence'),
        ...(code?[read(base+'tv-presence/'+id),read(base+'tablet-beat/'+id),read(base+'player-presence/'+id)]:[])
      ]);
      if(!live)return;
      set({health,screens,tv,tablet,people,time:new Date().toLocaleTimeString('el-GR'),stream:realtimeHealth().state});
      t=setTimeout(load,10000);
    };
    load();
    return ()=>{live=false;clearTimeout(t);};
  },[code,rev]);
  const {health,screens,tv,tablet,people,time,stream}=data;
  const real=players.filter(p=>!p.bot);
  const online=p=>people?.players?.some(x=>x.playerId===p.id && sessionNow()-Number(x.lastSeenAt)<=45000);
  const problems=plan ? planIssues(plan,players.length):[];
  if(plan && format && format!==plan.format) problems.push('Η διάρκεια διαφέρει από το πρόγραμμα.');
  const photos=(assets.entries||[]).filter(e=>e.kind?.startsWith('image') && e.need!=='inactive');
  const gaps=photos.filter(e=>['missing','broken','default'].includes(e.status));
  const files=[...(assets.broken||[]),...(assets.missing||[])];
  const rows=[
    ['Server και βάση',!!health?.db?.ok,health?.db?.ok ? health.db.latencyMs+' ms':'Αποτυχία επικοινωνίας'],
    ['Ζωντανές ενημερώσεις',stream==='open',stream==='open'?'Σύνδεση ενεργή':'Αναμονή σύνδεσης'],
    ['Βραδιά',!!code && !!players.length,code ? code+' · '+players.length+' παίκτριες':'Δεν έχει επιλεγεί βραδιά'],
    ['Tablet',tablet?.on,tablet?.on?'Συνδεδεμένο':tablet?'Εκτός σύνδεσης':'Χωρίς σήμα'],
    ['TV',tv?.online,tv?.online?'Συνδεδεμένη':tv?'Εκτός σύνδεσης':'Χωρίς σήμα'],
    ['Κινητά',!!people && !!real.length && real.every(online),people ? real.filter(online).length+' / '+real.length+' συνδεδεμένα':'Χωρίς δεδομένα'],
    ['Αρχεία',!!assets.files && !files.length,assets.error?'Αποτυχία φόρτωσης':!assets.files?'Έλεγχος…':files.length?assets.broken.length+' μη διαθέσιμα · '+assets.missing.length+' λείπουν':'Όλα τα απαιτούμενα είναι διαθέσιμα'],
    ...(plan?[['Πρόγραμμα',!problems.length,problems.length?problems.join(' · '):plan.acts.length+' πράξεις']]:[]),
    ...(!compact?[['Περιεχόμενο',!issues.length,issues.length?issues.length+' ευρήματα':'Χωρίς ευρήματα']]:[])
  ];
  const bad=rows.filter(([,ok])=>!ok).length;
  return <section className="ns-check">
    <div className="ns-line"><b role="status">{!time?'Έλεγχος πριν την έναρξη…':bad?bad+' σημεία για έλεγχο':'Έτοιμη η βραδιά'}</b>
      <button type="button" onClick={()=>{refresh(n=>n+1);assets.reload();}}>↻ {time || 'Ανανέωση'}</button></div>
    {time && <><div className="ns-stats">{rows.map(([name,ok,detail])=><div key={name}><b style={{color:ok?'#76e2c6':'#ffce87'}}>{ok?'✓':'!'} {name}</b><small>{detail}</small></div>)}</div>
    {!!real.length && <div className="ns-line">{real.map(p=><span key={p.id}>{online(p)?'✓':'○'} {p.name}</span>)}</div>}
    {!compact && <p>Όλες οι οθόνες της εγκατάστασης · {screens?.screens?.map(s=>s.screen.toUpperCase()+' '+s.w+'×'+s.h).join(' · ') || (screens?'Καμία πρόσφατη σύνδεση':'Δεν υπήρξε απόκριση')}</p>}
    {photos.length>0 && <details><summary>Φωτογραφίες · {photos.length-gaps.length}/{photos.length} θέσεις με υλικό · {gaps.length} για έλεγχο</summary>
      <div className="ns-scroll">{gaps.map(e=><p key={e.id}>{e.status==='default'?'Προεπιλογή':e.status==='broken'?'Σπασμένος σύνδεσμος':'Κενή θέση'} · {e.label} · {e.filename}</p>)}</div>
    </details>}
    {!!files.length && <details><summary>Δες τα αρχεία που χρειάζονται έλεγχο</summary>{files.map(e=><p key={e.id}>{e.label} · {e.filename}</p>)}</details>}
    {!!issues.length && <details><summary>Ευρήματα περιεχομένου</summary>{issues.map((x,i)=><p key={i}>{x.label} · {x.title} · {x.issues.join(', ')}</p>)}</details>}</>}
  </section>;
}
