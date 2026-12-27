import React,{useState,useMemo} from 'react';
import {FORMATS,TRIALS,MOVIE_CARDS} from '@/data/modes/campaignContent';
import {ALL_GAMES} from '@/data/modes/continentGames';
import {WHEELS} from '@/data/modes/movieGames';
import {actsOf,initCampaign,startAct,startTrial} from '@/lib/campaignEngine';
import {startContGame} from '@/lib/continentGames';
import {spinWheel} from '@/lib/movieGamesEngine';
import {createInitialState} from '@/lib/gameLogic';
import CampaignTV from '@/components/modes/CampaignTV';
import ScaledFrame from '@/components/shared/ScaledFrame';

import {photoAlias} from '@/data/modes/v21Media';
import {V21_CARDS,CARD_KINDS} from '@/data/modes/v21Cards';
import {X_GAMES} from '@/data/modes/xGames';
import {startCard} from '@/lib/v21Cards';
import {startKick} from '@/lib/kickoff';
import {filmStart} from '@/lib/nightFilm';
import * as X from '@/lib/xGames';
import {endContGame} from '@/lib/continentGames';
import {endCard} from '@/lib/v21Cards';
import {liveScore,applyCardOpt,resolveTrial,applyDelta} from '@/lib/campaignEngine';
import {cardPhotoSlot} from '@/data/modes/cardPhotos';
import {CARD_ART,TRIAL_MECH,WHEEL_PHOTO, NEW_W4} from '@/data/modes/movieMedia';
import {useAssets} from './StudioChecks';
import ModeMobile from '@/components/modes/ModeMobile';
export const availableScenes=()=>[
 {kind:'trailer',title:'Trailer'},{kind:'kick',title:'Το ξεκίνημα'},{kind:'film',title:'Ταινία της βραδιάς'},
 ...X_GAMES.map(d=>({kind:'special',d,title:'Ειδικό · '+d.title})),
 ...V21_CARDS.map(d=>({kind:'deck',d,title:'Τράπουλα · '+(d.title||d.name||d.id)})),
 ...['Μετάβαση','Χάρτης','Διάλειμμα','Φινάλε'].map((title,i)=>({kind:['transition','active','standby','finale'][i],title})),
 ...ALL_GAMES.map(d=>({kind:'game',d,title:'Παιχνίδι · '+d.title})),
 ...TRIALS.map(d=>({kind:'trial',d,title:'Δοκιμασία · '+(d.title||d.name||d.id)})),
 ...MOVIE_CARDS.map(d=>({kind:'card',d,title:'Κάρτα · '+(d.title||d.name||d.id)})),
 ...WHEELS.flatMap(w=>w.items.map(d=>({kind:'wheel',d,w,title:w.name+' · '+(d.title||d.label||d.name||d.id)})))
];
export const scenes=availableScenes();
export const sceneCount=scenes.length;
export function buildScene(index,format='quick',act=0,selection,count=4){
 const {kind,d,w}=selection||scenes[index]||scenes[0];
 const size=Math.max(count,Object.keys(d?.roles||{}).length);
 const state=createInitialState('deal_movie','standard',Array.from({length:size},(_,i)=>({name:'Δοκιμή '+(i+1),footwearLevel:1})));
 const ps=state.players,pid=ps[0].id;
 let cg=initCampaign(ps,{format});
 cg.act=actsOf(cg)[act]?act:0;
 if(kind!=='transition')cg=startAct(cg,ps);
 if(kind==='kick')cg=startKick(cg,ps);
 if(kind==='film')cg=filmStart(cg);
 if(kind==='deck')cg=startCard(cg,d.id,Object.fromEntries(Object.keys(d.roles).map((k,i)=>[k,ps[i].id])),ps);
 if(kind==='special'){
  const ids=ps.map(p=>p.id);
  cg=({
   poker:()=>X.pokerStart(cg,ids),roulette:()=>X.rouletteSpin(cg,ps),
   trial:()=>X.trialStart(cg,pid,d.charges[0]),oracle:()=>X.oracleStart(cg,pid,ps),
   slots:()=>X.slotsSpin(cg,pid,'points'),vault:()=>X.vaultStart(cg,pid),
   raid:()=>X.raidStart(cg,ids.slice(0,3))
  })[d.id]();
 }
 if(kind==='game')cg=startContGame(cg,d.id,Object.fromEntries(Object.keys(d.roles).map((k,i)=>[k,ps[i].id])),ps);
 if(kind==='trial')cg=startTrial(cg,d.id,pid,{executors:ps[1]?[ps[1].id]:[]});
 if(kind==='card')cg.card={id:d.id,pid,pid2:ps[1]?.id,prompt:'',at:Date.now()};
 if(kind==='wheel')cg=spinWheel(cg,w.id,pid,{allowedIds:[d.id]}).cg;
 if(['standby','finale'].includes(kind))cg.status=kind;
 return {...state,rehearsal:true,muteAll:true,mg:{...state.mg,cg:kind==='trailer'?null:cg,tvSfxOff:true}};
}
export function branches(index){
 const {d,kind}=scenes[index]||{};
 if(kind==='trial')return ['Επιτυχία','Αποτυχία','Πάσο'];
 if(kind==='finale')return ['Νικήτρια','Ισοπαλία'];
 if(!['game','card','deck'].includes(kind))return [];
 return (d.opts||d.outcomes||[]).map(o=>o.label||o.title||o.id);
}
export function runBranch(index,format,act,result){
 const state=buildScene(index,format,act),{kind,d}=scenes[index]||{};
 const ps=state.players,cg=state.mg.cg;
 if(cg&&result>=0&&(kind==='deck'||kind==='card')){
  const option=d.outcomes?.[result]||d.opts?.[result];
  const payer=option?.needTokens?cg.vcard?.roles?.[option.needTokens]:option?.transfer==='tokens'?cg.card?.pid:null;
  if(payer&&cg.players[payer])cg.players[payer]={...cg.players[payer],tokens:Math.max(cg.players[payer].tokens,3)};
 }
 const scores=c=>ps.map(p=>liveScore(c,p.id));
 const label=branches(index)[result];
 state.mg.briefingDone=true;
 state.mg.modeId='deal_movie';
 if(!label||!cg)return {state};
 let next=cg;
 if(kind==='trial')next=resolveTrial(cg,['win','lose','pass'][result]);
 if(kind==='card')next=applyCardOpt(cg,d.opts[result]);
 if(kind==='game')next=endContGame(cg,d.outcomes[result].id,{cutter:ps.at(-1).id},ps);
 if(kind==='deck')next=endCard(cg,d.outcomes[result].id,ps);
 if(kind==='finale'){
  next=applyDelta(cg,ps[0].id,{points:1});
  if(result===1)next=applyDelta(next,ps[1].id,{points:1});
 }
 const before=scores(cg),after=scores(next);
 state.mg.cg=next;
 return {state,applied:next!==cg,label,before,after};
}
function Inspector({index}){
 const {entries,error}=useAssets();
 const {d={},kind,title}=scenes[index];
 const id=d.id;
 const ids=new Set([d.photo,d.image,...(kind==='trial'?[TRIAL_MECH[id]&&'mech_'+id,TRIAL_MECH[id]&&'mech_'+id+'_tv',cardPhotoSlot('TRIALS',id)]:kind==='card'?[CARD_ART[id]&&'cardart_'+id,CARD_ART[id]&&'cardart_'+id+'_tv',cardPhotoSlot('MOVIE_CARDS',id)]:kind==='wheel'?[WHEEL_PHOTO[id]?.[0],NEW_W4.has(id)&&WHEEL_PHOTO[id][0]+'_tv',cardPhotoSlot('WHEELS',id)]:[])].filter(Boolean));
 if(kind==='deck'){
  ids.add(CARD_KINDS[d.kind]?.photo);
  ids.add(cardPhotoSlot('DYN_EVENT_CARDS',id));
  ids.add(cardPhotoSlot('DYN_COMBO_CARDS',id));
 }
 for(const slot of [...ids]){
  if(typeof slot!=='string'||!slot)continue;
  ids.add(slot+'_tv');
  const alias=photoAlias(slot);
  if(alias){ids.add(alias);ids.add(alias+'_tv');}
 }
 ids.delete('');ids.delete(undefined);
 const files=(entries||[]).filter(e=>ids.has(e.id)||ids.has(e.field)||ids.has(e.id.split(':').pop()));
 return <details className="rounded-xl border border-white/20 p-3"><summary>Game Inspector · {title}</summary>
 <p>Προβολές · TV και κινητό παίκτριας</p>
 <p>{id} {d.secs?' · '+d.secs+'″':''} {d.cont?' · '+d.cont:''}</p>
 {d.roles&&<p>Ρόλοι · {Object.values(d.roles).map(r=>r.label).join(' / ')}</p>}
 {d.card&&<article><b>{d.card.title}</b><p>{d.card.text}</p></article>}
 <p>{[d.how,d.text,d.description].find(x=>typeof x==='string')}</p>
 <p>{branches(index).join(' · ')}</p>
 {!entries?<p>{error?'Δεν φορτώθηκε το υλικό':'Έλεγχος υλικού…'}</p>:!files.length?<p>Δεν εντοπίστηκε άμεση σύνδεση με θέση αρχείου.</p>:files.map(f=><p key={f.id}>{['broken','missing'].includes(f.status)?'⚠ Λείπει':f.status==='default'?'Προεπιλογή':'✓'} · {f.filename} · {f.surfaces?.join(' / ')} {f.url&&<a href={f.url} target="_blank" rel="noreferrer">Προβολή</a>}</p>)}
 </details>;
}
export function SceneScreen(){
 const p=new URLSearchParams(location.search);
 const {state,label,applied,before,after}=useMemo(()=>runBranch(Number(p.get('scene')),p.get('format'),Number(p.get('act')),Number(p.get('result')??-1)),[]);
 const news=p.get('news');
 if(news)state.breaking={text:news,at:Date.now()};
 if(p.get('screen')==='phone')return <div inert=""><ModeMobile state={state} me={state.players[Number(p.get('who'))]||state.players[0]} updateState={async()=>false} sessionCode="" onChangePlayer={()=>{}}/></div>;
 return <div style={{position:'fixed',inset:0,overflow:'hidden',background:'#120d15',color:'white'}}><CampaignTV state={state}/>{label&&<div className="absolute inset-x-0 bottom-0 z-[999] bg-black/90 p-7 text-center text-3xl"><strong>{label}</strong> · {applied?state.players.map((p,i)=>p.name+' '+before[i]+' → '+after[i]).join('　'):'Δεν πληρούνται οι προϋποθέσεις αυτού του αποτελέσματος'}</div>}</div>;
}
export default function ScenePicker({initial=0,phone=false}){
 const [outcome,setOutcome]=useState(scenes[initial]?.kind==='finale'?0:-1),[screen,setScreen]=useState(phone?'phone':'tv'),[who,setWho]=useState(0),[news,setNews]=useState(''),[report,setReport]=useState(null);

 const [format,change]=useState('quick'),[act,select]=useState(0),[index,pick]=useState(initial),[q,search]=useState(''),[rev,replay]=useState(0);
 const list=scenes.map((s,i)=>({...s,i})).filter(s=>(s.title+' '+(s.d?.id||'')).toLowerCase().includes(q.trim().toLowerCase()));
 const pos=list.findIndex(s=>s.i===index);
 const show=i=>{setOutcome(-1);pick(i);};
 const src='/admin/scene?scene='+index+'&format='+format+'&act='+act+'&result='+outcome+'&screen='+screen+'&who='+who+'&news='+encodeURIComponent(news);
 function check(){
  let passed=0,total=0;const issues=[];
  list.forEach(({i,title})=>{
   for(let j=-1;j<branches(i).length;j++){
    total++;
    try{const r=runBranch(i,format,act,j);if(r.applied===false)issues.push(title+' · '+r.label);else passed++;}
    catch(e){issues.push(title+' · '+e.message);}
   }
  });
  setReport({passed,total,issues,format,act,q});
 }
 return <div className="ns-stack">
  <h3>Πρόβα 3.0 · {sceneCount} σκηνές</h3>
  <div className="ns-tags"><button aria-pressed={screen==='tv'} onClick={()=>setScreen('tv')}>TV</button><button aria-pressed={screen==='phone'} onClick={()=>setScreen('phone')}>Κινητό</button>
  {screen==='phone'&&<select aria-label="Δοκιμαστική παίκτρια" value={who} onChange={e=>setWho(+e.target.value)}>{[0,1,2,3].map(i=><option key={i} value={i}>Δοκιμή {i+1}</option>)}</select>}
  <button disabled={!list.length} onClick={check}>Έλεγχος επιλογών ({list.length})</button></div>
  {report&&report.act===act&&report.q===q&&report.format===format&&<details><summary>Προσομοίωση · {report.passed}/{report.total} αρχικές σκηνές και αποτελέσματα εφαρμόστηκαν</summary>{report.issues.map((s,i)=><p key={i}>{s}</p>)}</details>}
  <div className="ns-line"><select aria-label="Διάρκεια" value={format} onChange={e=>{change(e.target.value);select(0);}}>{Object.values(FORMATS).map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select>
   <select aria-label="Πράξη" value={act} onChange={e=>select(+e.target.value)}>{actsOf({format}).map((a,i)=><option key={i} value={i}>{i+1} · {a.title}</option>)}</select>
   <input type="search" placeholder="Αναζήτηση σκηνής" value={q} onChange={e=>search(e.target.value)}/>
  </div>
  <select value={pos<0?'':index} aria-label="Σκηνή" onChange={e=>show(+e.target.value)}>
   {pos<0&&<option disabled value="">{list.length?'Επίλεξε σκηνή':'Κανένα αποτέλεσμα'}</option>}
   {list.map(s=><option key={s.i} value={s.i}>{s.title}</option>)}
  </select>
  <div className="ns-tags"><button disabled={pos<=0} onClick={()=>show(list[pos-1].i)}>← Πίσω</button><button onClick={()=>replay(rev+1)}>Επανάληψη</button><button disabled={pos+1>=list.length} onClick={()=>show(list[pos+1].i)}>Επόμενη →</button><a href={src} target="_blank" rel="noreferrer">Πλήρης οθόνη ↗</a></div>
  <Inspector index={index}/>
  {branches(index).length>0&&<div className="ns-tags"><button aria-pressed={outcome<0} onClick={()=>setOutcome(-1)}>Πριν</button>{branches(index).map((label,i)=><button key={i} aria-pressed={outcome===i} onClick={()=>setOutcome(i)}>{label}</button>)}</div>}
  {screen==='tv'&&<form className="ns-line" onSubmit={e=>{e.preventDefault();setNews(e.target.elements.news.value.trim());replay(rev+1);}}><input name="news" maxLength={160} placeholder="Κείμενο ανακοίνωσης TV"/><button>Δοκιμή ανακοίνωσης</button></form>}
  <small>{scenes[index].title} · Δοκιμαστικές παίκτριες · Χωρίς μετάδοση · Οι δοκιμές πληρωμής χρησιμοποιούν δοκιμαστικά tokens</small>
  <ScaledFrame frameKey={src+':'+rev} title="Σκηνή Studio" src={src} w={screen==='tv'?1920:390} h={screen==='tv'?1080:844} max={screen==='tv'?1:0.68}/>
 </div>;
}
