import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CalendarDays, Clapperboard, Monitor, ShieldAlert, Users } from 'lucide-react';
import { appApi, request } from '@/api/apiClient';
import { FORMATS } from '@/data/modes/campaignContent';
import QRScanner from '@/components/play/QRScanner'; // 11.0.0
import './event-studio.css';

const fmt = e => ({villa_72h:'h72',villa_48h:'h48'}[e?.type]||'quick');
const available = e => ['prep','arrival'].includes(e?.status);
const initial = () => new URLSearchParams(location.search).get('eventId')||sessionStorage.getItem('dot_selected_event')||'';
const when = e => e.date ? new Date(e.date).toLocaleString('el-GR',{dateStyle:'medium',timeStyle:'short'}) : 'Χωρίς ημερομηνία';
const duration = e => FORMATS[fmt(e)].label;
const linkTo = (tab,id) => '/admin?tab='+tab+(id?'&eventId='+encodeURIComponent(id):'');

export default function EventStudio({activeSession:live,onNavigate}) {
  const [picked,pick]=useState(initial);
  const [events,setEvents]=useState(null);
  const [roster,setRoster]=useState(null);
  const [share,setShare]=useState(null); // 11.2.0 · αποστολή συνδέσμου επιβεβαίωσης
  const [message,tell]=useState('');
  const [busy,setBusy]=useState(false);
  const [qr,showQR]=useState(false);
  const [scan,setScan]=useState(false); // 11.0.0 · 📷 check-in με QR
  const [rev,reload]=useState(0);
  const gen=useRef(0);
  const ev=events?.find(e=>e.id===picked)||events?.find(available)||events?.[0];
  const id=ev?.id;
  const code=live?.sessionCode;
  const game=live?.state;
  const cg=game?.mg?.cg;
  const stage=cg&&FORMATS[cg.format]?.acts?.[cg.act||0];
  const stop=game?.suiteStop;
  const rows=roster?.eventId===id ? roster?.items : null;
  const booked=rows?.filter(r=>r.approved).length;
  useEffect(()=>{
    let active=true, requestId=0;
    async function load(){
      const n=++requestId;
      try{
        const result=await appApi.entities.DotEvent.filter({},{sort:'-created_date',limit:1000});
        if(active && n===requestId)setEvents(result.items);
      }catch(e){if(active)tell(e.message);}
    }
    load();
    const off=appApi.entities.DotEvent.subscribe(load);
    return ()=>{active=false;off();};
  },[rev]);
  useEffect(()=>{
    showQR(false);
    if(!id)return;
    sessionStorage.setItem('dot_selected_event',id);
    const load=async()=>{
      const n=++gen.current;
      try{
        const [forms,profiles,vips]=await Promise.all(['PajamaIntake','PlayerIntake','VIPInvitationSubmission'].map(k=>appApi.entities[k].filter({dotEventId:id},{sort:'-created_date',limit:1000}).catch(()=>({items:[]}))));
        if(n!==gen.current)return;
        // 11.2.0 · και οι VIP αιτήσεις (εκκρεμείς / σε αναμονή) μπαίνουν στη λίστα και στην αυτόματη άνοδο
        const items=[...profiles.items.filter(p=>p.approved||!p.sourceIntakeId).map(p=>({...p,source:'PlayerIntake'})),
          ...forms.items.filter(f=>!f.approved).map(f=>({...f,source:'PajamaIntake'})),
          ...(vips.items||[]).filter(v=>!v.approved).map(v=>({...v,name:v.answers?.displayName||v.name||'VIP',vip:true,source:'VIPInvitationSubmission'}))]
          .filter(p=>!p.rehearsal&&!p.rejected&&p.approvalStatus!=='rejected'&&p.approvalStatus!=='declined')
          .sort((a,b)=>Number(!!a.approved)-Number(!!b.approved));
        setRoster({eventId:id,items});
      }catch(e){if(n===gen.current)tell(e.message);}
    };
    load();
    const offs=['PajamaIntake','PlayerIntake','VIPInvitationSubmission'].map(k=>appApi.entities[k].subscribe(load));
    return ()=>{gen.current++;offs.forEach(off=>off());};
  },[id,rev]);
  async function action(fn,ok) {
    if(busy)return;
    setBusy(true);tell('');
    try{const m=await fn();tell(typeof m==='string'?m:ok);reload(n=>n+1);}
    catch(e){tell(e.message||'Η ενέργεια δεν ολοκληρώθηκε.');}
    finally{setBusy(false);}
  }
  const link=ev?location.origin+'/deal/'+ev.room_code:'';
  const address=path=>path+'?code='+encodeURIComponent(code);
  const approved=(booked||0)>0;
  return <section className="evs" aria-label="Κέντρο βραδιάς">
    <article>
      <header><h2><CalendarDays size={19}/> Διοργάνωση</h2><button className="ev-link" onClick={()=>onNavigate('events')}>+ Νέα / Διαχείριση</button></header>
      {ev ? <>
        <select aria-label="Επιλογή διοργάνωσης" value={id} onChange={e=>{pick(e.target.value);tell('');}}>
          {events.map(e=><option key={e.id} value={e.id}>{e.title} · {e.room_code} {e.status==='completed'?'· Αρχείο':''}</option>)}
        </select>
        <div className="ev-row"><b>{duration(ev)}</b><span>{when(ev)}</span></div>
        {available(ev) && <>
          <div className="ev-row"><code>/deal/{ev.room_code}</code><button className="ev-link" onClick={()=>showQR(!qr)}>{qr?'Κλείσιμο QR':'QR φόρμας'}</button>
            <button className="ev-link" onClick={()=>action(()=>navigator.clipboard.writeText(link),'Αντιγράφηκε η φόρμα της '+ev.room_code+'.')}>Αντιγραφή</button></div>
          {qr&&<a href={link} target="_blank" rel="noreferrer" className="ev-qr"><QRCodeSVG size={136} marginSize={3} value={link}/>Άνοιγμα φόρμας</a>}
        </>}
        <div className="ev-row"><strong><Users size={15}/> Παίκτριες</strong><span>{rows?booked+' / '+(ev.seats||10)+' εγκεκριμένες':'Ενημέρωση…'}</span></div>
        {/* 10.0.0 · Εγκεκριμένες με 🚪 check-in, ⏳ λίστα αναμονής όταν γεμίσουν οι θέσεις, εκκρεμείς */}
        {rows && (()=>{
          const full=!!ev.seats && (booked||0)>=ev.seats;
          const ok=rows.filter(r=>r.approved), wait=rows.filter(r=>!r.approved&&r.waitlistAt), pend=rows.filter(r=>!r.approved&&!r.waitlistAt);
          const arrived=ok.filter(r=>r.checkedInAt).length;
          const rsvp=r=>r.rsvpStatus==='confirmed'?<small className="ev-ok"> · ✓ Έρχεται</small>:r.rsvpToken?<small> · ⏳ Δεν απάντησε</small>:null;
          const linkBtn=r=>r.source==='PlayerIntake'&&available(ev)&&<button className="ev-link" disabled={busy} title="Σύνδεσμος «Έρχομαι / Δεν έρχομαι» και QR για την πόρτα" onClick={()=>action(async()=>{
            const {token}=await request('POST','/api/entities/suite/rsvp-link',{id:r.id});
            const url=location.origin+'/rsvp/'+token;
            try{await navigator.clipboard.writeText(url);}catch{/* χωρίς πρόχειρο: φαίνεται παρακάτω */}
            setShare({id:r.id,name:r.name,url,phone:r.phone||'',email:r.email||''});
          },'Ο σύνδεσμος της '+r.name+' είναι έτοιμος: στείλ\'τον από κάτω.')}>🔗</button>;
          // 11.2.0 · Αποστολή του συνδέσμου στην παίκτρια: WhatsApp / SMS / Email ανοίγουν έτοιμο μήνυμα στη συσκευή σου.
          const shareBox=r=>share?.id===r.id&&(()=>{
            const text='Γεια σου '+share.name+'! Επιβεβαίωσε αν έρχεσαι στο '+(ev.title||'DEAL OF TEMPATIONS')+' ('+when(ev)+'): '+share.url;
            const tel=String(share.phone||'').replace(/[^\d+]/g,'');
            const wa=tel.replace(/^\+/,'').replace(/^(69\d{8})$/,'30$1');
            return <div className="ev-share">
              <code>{share.url}</code>
              <div className="ev-two">
                {navigator.share&&<button onClick={()=>navigator.share({title:'Επιβεβαίωση συμμετοχής',text}).catch(()=>{})}>📤 Αποστολή</button>}
                <a className="ev-link" href={'https://wa.me/'+(wa||'')+'?text='+encodeURIComponent(text)} target="_blank" rel="noreferrer">WhatsApp</a>
                {tel&&<a className="ev-link" href={'sms:'+tel+'?&body='+encodeURIComponent(text)}>SMS</a>}
                {share.email&&<a className="ev-link" href={'mailto:'+share.email+'?subject='+encodeURIComponent('Επιβεβαίωση συμμετοχής')+'&body='+encodeURIComponent(text)}>Email</a>}
                <button className="ev-link" onClick={()=>setShare(null)}>✕</button>
              </div>
              {!tel&&!share.email&&<small>Δεν έχει δώσει κινητό ή email: στείλε τον σύνδεσμο με WhatsApp ή 📤.</small>}
            </div>;
          })();
          const approve=r=><button disabled={busy||full} title={full?'Δεν υπάρχουν θέσεις':''} onClick={()=>action(()=>request('POST','/api/entities/intake-approvals/'+r.source+'/'+r.id,{}),'Η λίστα και οι διαθέσιμες θέσεις ενημερώθηκαν.')}>Έγκριση</button>;
          const waitBtn=(r,on)=><button className="ev-link" disabled={busy} onClick={()=>action(()=>request('POST','/api/entities/suite/waitlist',{id:r.id,on}),on?'Μπήκε στη λίστα αναμονής.':'Βγήκε από τη λίστα αναμονής.')}>{on?'⏳ Αναμονή':'Αφαίρεση'}</button>;
          return <>
            {ok.length>0&&<div className="ev-row"><strong>🚪 Check-in</strong><span>{arrived} / {ok.length} ήρθαν</span></div>}
            {ok.length>0&&available(ev)&&<div className="ev-controls"><button disabled={busy} onClick={()=>setScan(v=>!v)}>{scan?'Κλείσιμο κάμερας':'📷 Check-in με QR'}</button></div>}
            {scan&&<div className="ev-scan"><QRScanner label="Σκάναρε το QR της παίκτριας" onScan={t=>{
              const m=/\/rsvp\/([A-Za-z0-9_-]{16,64})/.exec(String(t||''));
              if(!m){tell('Αυτό δεν είναι QR επιβεβαίωσης.');return;}
              action(async()=>{const d=await request('POST','/api/entities/suite/checkin-token',{token:m[1]});return d.already?'Έχει ήδη κάνει check-in: '+d.name+'.':'✓ Καλώς ήρθες '+d.name+'!';},'');
            }} /></div>}
            {ok.map(r=><div key={r.id} className="ev-person"><span>{r.name} <small>{r.vip?'VIP · ':''}#{r.id.slice(0,5)}</small>{rsvp(r)}{linkBtn(r)}</span>
              {r.source==='PlayerIntake'&&available(ev)
                ? <button className={r.checkedInAt?'ev-in':''} disabled={busy} onClick={()=>action(()=>request('POST','/api/entities/suite/checkin',{id:r.id,on:!r.checkedInAt}),r.checkedInAt?'Αναιρέθηκε το check-in.':'✓ Ήρθε: '+r.name+'.')}>{r.checkedInAt?'✓ Ήρθε '+new Date(r.checkedInAt).toLocaleTimeString('el-GR',{hour:'2-digit',minute:'2-digit'}):'🚪 Check-in'}</button>
                : <span className="ev-ok">✓ Εγκρίθηκε</span>}
              {shareBox(r)}
            </div>)}
            {wait.length>0&&<div className="ev-row"><strong>⏳ Λίστα αναμονής</strong><span>{wait.length}</span></div>}
            {wait.map(r=><div key={r.id} className="ev-person is-wait"><span>{r.name} <small>από {new Date(r.waitlistAt).toLocaleDateString('el-GR')}</small></span>
              {available(ev)&&<span className="ev-two">{approve(r)}{waitBtn(r,false)}</span>}</div>)}
            {pend.length>0&&<div className="ev-row"><strong>Εκκρεμείς</strong><span>{pend.length}{full?' · οι θέσεις γέμισαν':''}</span></div>}
            {pend.map(r=><div key={r.id} className="ev-person"><span>{r.name} <small>{r.vip?'VIP · ':''}#{r.id.slice(0,5)}</small></span>
              {available(ev)&&<span className="ev-two">{full?waitBtn(r,true):approve(r)}</span>}</div>)}
          </>;
        })()}
        {rows?.length===0&&<p>Δεν υπάρχουν αιτήσεις για αυτή τη διοργάνωση.</p>}
        <div className="ev-controls">
          <a href={linkTo('inbox',id)}>Αιτήσεις {rows?.length ? '· '+rows.length : ''}</a>
          {available(ev)&&<a href={linkTo('invitations',id)}>Πρόσκληση VIP</a>}
          {ev.status==='completed'&&<a href={linkTo('sessions',id)}>Αρχείο {ev.gameSessionCode}</a>}
        </div>
        {available(ev)&&<div className="ev-controls">
          <a href={linkTo('rehearsal',id)+'&format='+fmt(ev)} target="_blank" rel="noreferrer">Ιδιωτική πρόβα</a>
          <a className="ev-main" href={'/?setupEvent='+encodeURIComponent(id)} target="_blank" rel="noreferrer">{approved?'Λίστα στο Tablet':'Προετοιμασία Tablet'}</a>
        </div>}
      </> : <p>{events?'Δημιούργησε διοργάνωση για συνδεδεμένες αιτήσεις, VIP και ημερολόγιο.':'Φόρτωση διοργανώσεων…'}</p>}
    </article>
    <article>
      <header><h2><Monitor size={20}/> Στον χώρο</h2><strong className={code?'ev-live':''}>{code ? '● LIVE · '+code : 'Αναμονή'}</strong></header>
      <div className="ev-stage"><Clapperboard size={23}/><small>{code?live?.event?.title||code:'DEAL OF TEMPATIONS'}</small>
        <b>{stop||game?.stopActive||game?.mg?.stop?'ΣΤΟΠ':cg?.status==='finale'?'Φινάλε':stage?.title||(code?'Ετοιμασία παιχνιδιού':'Χωρίς ενεργή παρτίδα')}</b>
        <span>{cg?'Πράξη '+((cg.act||0)+1)+' / '+FORMATS[cg.format]?.acts?.length:code?(game?.players?.length||0)+' παίκτριες':'Η επιλογή διοργάνωσης δεν ξεκινά μετάδοση.'}</span>
      </div>
      {code ? <>
        <div className="ev-controls">{[['/','Tablet'],['/host','Host'],['/control','Control'],['/tv','TV'],['/tv2','TV 2'],['/play','Κινητά']].map(([path,label])=><a target="_blank" rel="noreferrer" key={path} href={address(path)}>{label}</a>)}</div>
        <div className="ev-row"><span>Παίκτριες στη μετάδοση</span><b>{game?.players?.map(p=>p.name).join(' · ')}</b></div>
        <button className="ev-stop" disabled={busy} onClick={()=>{
          if(stop&&!window.confirm('Επιβεβαιώνεις ότι είναι ασφαλές να συνεχιστεί η παρτίδα '+code+';'))return;
          action(()=>request('POST','/api/entities/suite/stop',{code,resume:!!stop,at:stop?.at}),stop?'Άρση κεντρικής παύσης.':'Η παρτίδα τέθηκε σε παύση.');
        }}><ShieldAlert size={18}/>{stop?'Άρση κεντρικής παύσης':'Κεντρικό ΣΤΟΠ'}</button>
        <p>Η λήξη και η αρχειοθέτηση γίνονται στο <a className="ev-link" href={address('/')} target="_blank" rel="noreferrer">Tablet της {code}</a>.</p>
      </> : <div className="ev-controls"><button onClick={()=>onNavigate('screens')}>Έλεγχος οθονών</button><button onClick={()=>onNavigate('sessions')}>Υπάρχουσες παρτίδες</button></div>}
    </article>
    {message && <div role="status" className="ev-status">{message}</div>}
  </section>;
}
