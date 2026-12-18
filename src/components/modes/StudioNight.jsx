import React, { useEffect, useState } from 'react';
import { appApi } from '@/api/apiClient';
import { loadTemplates, TEMPLATES_KEY } from '@/lib/nightTemplates';
import { minutesOf, selections, gameTitle, planIssues, runSelection } from '@/lib/studioPlan';
import { teamsOf, teamName } from '@/lib/teamGames';
import { continentOf } from '@/data/modes/campaignContent';
import StudioChecks, { useAssets } from '@/components/admin2/StudioChecks';
import '@/components/admin2/studio.css';

export function StudioStart({players,code,format,disabled,onStart}) {
  const [list,set]=useState([]),[id,choose]=useState(''),[error,fail]=useState(false);
  const assets=useAssets();
  useEffect(()=>{
    let live=true;
    const load=()=>loadTemplates(true).then(rows=>{if(live){set(rows.filter(t=>t.plan?.studio));fail(false);}}).catch(()=>live && fail(true));
    load();
    const off=appApi.entities.AppSetting.subscribe(event=>{if(event.type==='resync'||event.data?.key===TEMPLATES_KEY)load();});
    return ()=>{live=false;off();};
  },[]);
  const plan=list.find(t=>t.id===id)?.plan;
  return <section className="ns ns-stack">
    <h3>Στούντιο βραδιάς</h3>
    {error && <p>Δεν φορτώθηκαν τα πρότυπα.</p>}
    {!!list.length && <label>Πρόγραμμα από το Admin<select value={plan?id:''} onChange={e=>choose(e.target.value)}>
      <option value="">Επίλεξε βραδιά</option>
      {list.map(t=><option key={t.id} value={t.id}>{t.name} · {minutesOf(t.plan)}′</option>)}
    </select></label>}
    {plan && <div>{plan.acts.map(a=>continentOf(a.continent).short).join(' → ')} · {plan.miniFinale?'1v1':'Μεγάλο φινάλε'}</div>}
    <StudioChecks compact code={code} players={players} assets={assets} plan={plan} format={format}/>
    {plan && <button className="ns-main" type="button" disabled={disabled || !!planIssues(plan,players.length).length || !!(format && plan.format!==format)} onClick={()=>onStart(plan)}>Έναρξη με το πρόγραμμα</button>}
  </section>;
}

export function StudioAct({cg,players,up,stopped,setScreen}) {
  const [pid,player]=useState(''),[team,group]=useState(''),[msg,notify]=useState('');
  const act=cg.plan?.acts?.[cg.act || 0];
  if (!cg.plan?.studio || !act || cg.status!=='active') return null;
  const items=selections(act);
  const teams=teamsOf(cg);
  const target=players.some(p=>p.id===pid)?pid:players[0]?.id;
  const selected=teams.some(t=>t.id===team)?team:teams[0]?.id;
  function launch(kind,id){
    const next=runSelection(cg,kind,id,players,target,selected);
    if(next===cg){notify('Έλεγξε αν υπάρχει ανοιχτό παιχνίδι, διαθέσιμη ομάδα ή γεγονός που έχει ήδη παιχτεί.');return;}
    up(c=>c===cg ? next : runSelection(c,kind,id,players,target,selected));
    notify('');
    if(['teams','minis','boxes','offers'].includes(kind))setScreen(7);
    if(kind==='trials')setScreen(3);
  }
  return <div className="ns ns-stack">
    <h3>Πράξη {cg.act+1} · {act.minutes}′</h3>
    <div className="ns-line"><label>Πρώτη παίκτρια<select value={target||''} onChange={e=>player(e.target.value)}>{players.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    {!!teams.length && <label>Ομάδα<select value={selected} onChange={e=>group(e.target.value)}>{teams.map(t=><option key={t.id} value={t.id}>{teamName(t.id)}</option>)}</select></label>}</div>
    {items.some(x=>x.kind==='games') && <small>Οι υπόλοιποι ρόλοι μοιράζονται με τη σειρά της λίστας.</small>}
    {items.some(x=>['offers','boxes'].includes(x.kind)||x.item?.byTeam) && !teams.length && <button type="button" onClick={()=>setScreen(7)}>Δημιούργησε ομάδες →</button>}
    <div className="ns-tags">{items.map(({kind,id,item})=><button type="button" key={kind+id} disabled={stopped||!item} onClick={()=>launch(kind,id)}>▶ {gameTitle(item)}</button>)}</div>
    {msg && <p role="status">{msg}</p>}
  </div>;
}
