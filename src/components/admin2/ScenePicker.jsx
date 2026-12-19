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

import {V21_CARDS} from '@/data/modes/v21Cards';
import {X_GAMES} from '@/data/modes/xGames';
import {startCard} from '@/lib/v21Cards';
import {startKick} from '@/lib/kickoff';
import {filmStart} from '@/lib/nightFilm';
import * as X from '@/lib/xGames';
const scenes=[
 {kind:'trailer',title:'Trailer'},{kind:'kick',title:'Το ξεκίνημα'},{kind:'film',title:'Ταινία της βραδιάς'},
 ...X_GAMES.map(d=>({kind:'special',d,title:'Ειδικό · '+d.title})),
 ...V21_CARDS.map(d=>({kind:'deck',d,title:'Τράπουλα · '+(d.title||d.name||d.id)})),
 ...['Μετάβαση','Χάρτης','Διάλειμμα','Φινάλε'].map((title,i)=>({kind:['transition','active','standby','finale'][i],title})),
 ...ALL_GAMES.map(d=>({kind:'game',d,title:'Παιχνίδι · '+d.title})),
 ...TRIALS.map(d=>({kind:'trial',d,title:'Δοκιμασία · '+(d.title||d.name||d.id)})),
 ...MOVIE_CARDS.map(d=>({kind:'card',d,title:'Κάρτα · '+(d.title||d.name||d.id)})),
 ...WHEELS.flatMap(w=>w.items.map(d=>({kind:'wheel',d,w,title:w.name+' · '+(d.title||d.label||d.name||d.id)})))
];
export const sceneCount=scenes.length;
export function buildScene(index,format='quick',act=0){
 const {kind,d,w}=scenes[index]||scenes[0];
 const size=Math.max(4,Object.keys(d?.roles||{}).length);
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
 if(kind==='trial')cg=startTrial(cg,d.id,pid,{executors:[ps[1].id]});
 if(kind==='card')cg.card={id:d.id,pid,pid2:ps[1].id,prompt:'',at:Date.now()};
 if(kind==='wheel')cg=spinWheel(cg,w.id,pid,{allowedIds:[d.id]});
 if(['standby','finale'].includes(kind))cg.status=kind;
 return {...state,rehearsal:true,muteAll:true,mg:{...state.mg,cg:kind==='trailer'?null:cg,tvSfxOff:true}};
}
export function SceneScreen(){
 const p=new URLSearchParams(location.search);
 const state=useMemo(()=>buildScene(Number(p.get('scene')),p.get('format'),Number(p.get('act'))),[]);
 return <div style={{position:'fixed',inset:0,overflow:'hidden',background:'#120d15',color:'white'}}><CampaignTV state={state}/></div>;
}
export default function ScenePicker(){
 const [format,change]=useState('quick'),[act,select]=useState(0),[index,show]=useState(0),[q,search]=useState(''),[rev,replay]=useState(0);
 const list=scenes.map((s,i)=>({...s,i})).filter(s=>(s.title+' '+(s.d?.id||'')).toLowerCase().includes(q.trim().toLowerCase()));
 const pos=list.findIndex(s=>s.i===index);
 const src='/admin/scene?scene='+index+'&format='+format+'&act='+act;
 return <div className="ns-stack">
  <h3>Άμεση προβολή TV · {sceneCount} επιλογές</h3>
  <div className="ns-line"><select aria-label="Διάρκεια" value={format} onChange={e=>{change(e.target.value);select(0);}}>{Object.values(FORMATS).map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select>
   <select aria-label="Πράξη" value={act} onChange={e=>select(+e.target.value)}>{actsOf({format}).map((a,i)=><option key={i} value={i}>{i+1} · {a.title}</option>)}</select>
   <input type="search" placeholder="Αναζήτηση σκηνής" value={q} onChange={e=>search(e.target.value)}/>
  </div>
  <select value={pos<0?'':index} aria-label="Σκηνή" onChange={e=>show(+e.target.value)}>
   {pos<0&&<option disabled value="">{list.length?'Επίλεξε σκηνή':'Κανένα αποτέλεσμα'}</option>}
   {list.map(s=><option key={s.i} value={s.i}>{s.title}</option>)}
  </select>
  <div className="ns-tags"><button disabled={pos<=0} onClick={()=>show(list[pos-1].i)}>← Πίσω</button><button onClick={()=>replay(rev+1)}>Επανάληψη</button><button disabled={pos+1>=list.length} onClick={()=>show(list[pos+1].i)}>Επόμενη →</button><a href={src} target="_blank" rel="noreferrer">Πλήρης οθόνη ↗</a></div>
  <small>{scenes[index].title} · Δοκιμαστικές παίκτριες · Χωρίς μετάδοση</small>
  <ScaledFrame frameKey={src+':'+rev} title="Σκηνή Studio" src={src} w={1920} h={1080}/>
 </div>;
}
