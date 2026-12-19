import { cardArt, trialArt, wheelPhoto } from '@/lib/movieArt';
import React,{useEffect,useState} from 'react';

function Media({url}) {
  if(typeof url!=='string'||!/^\/(?!\/)/.test(url))return null;
  const props={src:url,style:{maxHeight:300,width:'100%',objectFit:'contain'}};
  if(/\.(mp3|wav|m4a|ogg|aac)(\?|$)/i.test(url))return <audio controls {...props}/>;
  if(/\.(mp4|mov|webm|m4v)(\?|$)/i.test(url))return <video controls {...props}/>;
  return <img alt="Προεπισκόπηση υλικού" {...props}/>;
}
const format=v=>v==null?'':typeof v==='object'?Object.values(v).map(format).filter(Boolean).join(' · '):String(v);
export default function PreviewDeck({rows,start}) {
  const [index,set]=useState(Math.max(0,rows.indexOf(start)));
  const [result,reveal]=useState(false),[playing,play]=useState(false),[speed,rate]=useState(1);
  const [seen,mark]=useState(()=>new Set());
  const row=rows[index];
  useEffect(()=>{
    if(row)mark(prev=>new Set([...prev,row.uid]));
    if(!playing||!row)return;
    const t=setTimeout(()=>{
      if(!result)reveal(true);
      else if(index===rows.length-1)play(false);
      else {set(index+1);reveal(false);}
    },3000/speed);
    return ()=>clearTimeout(t);
  },[row,index,result,playing,speed,rows.length]);
  if(!row)return null;
  const data=row.data||{};
  const art=data.id && (cardArt(data.id,true)||trialArt(data.id,true)||wheelPhoto(data.id));
  const go=i=>{set(i);reveal(false);play(false);};
  const text=result?[data.o?.[data.a]??data.answer,data.win,data.lose,data.reward,data.end,data.points!=null?data.points+' πόντοι':'']:
    [typeof data==='string'?data:null,data.q,data.text,data.how,data.setup,data.o,data.tv,data.play,data.description,data.secs!=null?data.secs+'″':''];
  return <section className="ns-stack" aria-label="Προεπισκόπηση βιβλιοθήκης">
    <article key={row.uid} style={{padding:24,textAlign:'center',borderRadius:18,background:'linear-gradient(135deg,#251820,#471325)',border:'1px solid #bf9855'}}>
      <small>{row.label} · {result?'Αποτέλεσμα':'Παρουσίαση'}</small>
      <h3 style={{color:'#ffdf9a'}}>{row.title}</h3>
      <Media url={art||data.url||data.image||data.photo||data.src||data.audio}/>
      {[...new Set(text.map(format).filter(v=>v&&v!==row.title))].map(v=><p key={v}>{v}</p>)}
      {result&&!text.some(v=>format(v))&&<p>Δεν υπάρχει ξεχωριστό αποτέλεσμα στην εγγραφή.</p>}
    </article>
    <div className="ns-tags">
      <button disabled={!index} onClick={()=>go(index-1)}>← Προηγούμενο</button>
      <button onClick={()=>reveal(!result)}>{result?'Παρουσίαση':'Αποτέλεσμα'}</button>
      <button disabled={index>=rows.length-1} onClick={()=>go(index+1)}>Επόμενο →</button>
      <button onClick={()=>go(0)}>Από την αρχή</button>
      <button onClick={()=>play(!playing)}>{playing?'Παύση':'Αυτόματη προβολή'}</button>
      {[1,2,4].map(n=><button key={n} aria-pressed={speed===n} onClick={()=>rate(n)}>×{n}</button>)}
    </div>
    <small>Θέση {index+1}/{rows.length} · Προβλήθηκαν {seen.size} · Με ενδείξεις ελέγχου {rows.filter(r=>r.issues.length).length}</small>
  </section>;
}
