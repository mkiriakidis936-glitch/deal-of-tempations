import { initCampaign } from '../lib/campaignEngine.js';
import { fullAutoStep } from '../lib/movieFullAuto.js';
import { botAction,makeBots } from '../lib/rehearsalBots.js';
import { applyMovieAction } from '../lib/movieActions.js';
import { initBach } from '../lib/bacheloretteEngine.js';
import { rehearsalBachCfg } from '../lib/bachAuto.js';
import { initTower,byId,step,floors } from '../tower/core.js';
import { startSim,nextSim,completed,example,stays,visit } from '../experience/practice.js';
import { factoryAction } from '../factory/engine.js';
import { goldenOf } from '../data/modes/showExtras11.js';

// 19.0.0 · Simulator Pro · συμπεριφορές εικονικών παικτριών (ισχύουν στις διαδρομές Ταινίας: Απόγευμα, 48/72, VIP, Bachelorette).
export const BEHAVIORS={auto:'Αυτόματη',competitive:'Ανταγωνιστική',cooperative:'Συνεργατική',random:'Τυχαία',slow:'Αργή',indecisive:'Αναποφάσιστη',idle:'Ανενεργή',manual:'Χειροκίνητη'};
export const SLOW_MS=8000;
// Προσαρμογή της ενέργειας μιας εικονικής παίκτριας. Επιστρέφει [ενέργειες προς εφαρμογή] (0, 1 ή 2).
export function behave(a,mode,{cg,since,now,alt}){
 if(!a||!mode||mode==='auto')return a?[a]:[];
 if(mode==='idle'||mode==='manual')return [];
 if(mode==='slow')return now-(since??now)>=SLOW_MS?[a]:[];
 if(mode==='random')return [alt||a];
 if(mode==='competitive'){
  if(a.type==='cg_golden'){const q=goldenOf(cg?.golden?.id);return [q?{...a,value:q.a}:a]}
  if(a.type==='cg_dond')return [{...a,value:'nodeal'}];
  return [a];
 }
 if(mode==='cooperative'){
  if(a.type==='cg_dond')return [{...a,value:'deal'}];
  return [a];
 }
 if(mode==='indecisive'){
  // πρώτα μια διαφορετική επιλογή και αμέσως μετά η τελική (ελέγχει αν η αλλαγή επιτρέπεται/αγνοείται σωστά)
  if(typeof a.value==='number')return [{...a,value:a.value+1},a];
  if(a.value==='deal'||a.value==='nodeal')return [{...a,value:a.value==='deal'?'nodeal':'deal'},a];
  return [a];
 }
 return [a];
}

export const speeds=[0.5,1,2,5,10,30,60,120,240,360,480]; // 19.0.0 · ×0.5 έως ×360 (+×480)
export const campaigns=['quick','h48','h72','vip','bach'];
export const before=['Site','Φόρμες','Αιτήσεις','VIP','Άφιξη','Check-in'];
export const clock=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
export function locate(rows,time) {
 let lo=0, hi=rows.length;
 while(lo+1<hi){const m=(lo+hi)>>1;if(rows[m].at<=time)lo=m;else hi=m}
 return lo;
}
export function begin(kind,n,base,game,rides=6) {
 const players=makeBots([],n,base);
 const root={players,kind,now:base};
 if(campaigns.includes(kind)){
  let cg=initCampaign(players,{format:['h48','h72'].includes(kind)?kind:'quick',now:base,vip:kind==='vip'});
  if(kind==='bach')cg=initBach(cg,players,rehearsalBachCfg(players,base));
  return {...root,cg};
 }
 if(kind==='tower'||kind==='cards')return {...root,tower:initTower(players,rides,true)};
 return {...root,...startSim(kind,players,game||example(kind),0,48)};
}
export function cardView(seed,c) {
 const t=initTower(seed.players,6,false);
 return {...seed,now:seed.now,tower:{...t,phase:'card',floor:c.floor,ride:1,index:c.no,count:30,cards:[c.id],route:[c.floor],at:seed.now}};
}
export function final(s) {
 return s.cg ? s.cg.status==='finale' && s.players.every(p=>s.cg.boxDone?.[p.id]) && (!s.cg.bach||!!s.cg.bach.finale?.savedAt) : completed(s);
}
export function describe(s) {
 if(s.tower){
  const t=s.tower;
  return [t.lanes?'Parallel Floors':floors[t.floor]?.name||'Black Tower',t.cards?.map(id=>byId[id]?.title).filter(Boolean).join(' + ')||({lobby:'Κλήρωση',opening:'Άφιξη',closing:'Κλείσιμο',done:'Τέλος',reception:'Reception',final:'Φινάλε',blackout:'Ασανσέρ',fall:'Πτώση'})[t.phase]||t.phase].join(' · ');
 }
 if(s.type==='hotel')return stays[s.stage];
 if(s.f)return s.f.game.name+' · '+(s.f.status==='final'?'Τελικό αποτέλεσμα':s.f.cards?.[s.f.index]?.title||s.f.game.cards[s.f.index]?.title||s.f.index+1);
 return 'Έναρξη';
}
// Keep the engine's own timestamps. The presentation timeline maps the full itinerary to the selected duration.
export function plan(start,result='win',seed=7,opts={}) {
 const given=opts.behaviors||{},waiting={};
 // συμπεριφορές ανά θέση (0,1,2…) ή ανά id παίκτριας
 const behaviors=Object.fromEntries((start.players||[]).map((p,i)=>[p.id,given[p.id]||given[i]]).filter(([,v])=>v&&v!=='auto'));
 let alt=seed*7+3;const rnd2=()=>{alt=(alt*1103515245+12345)%2147483648;return alt/2147483648};
 const rows=[];
 const push=(s,label)=>rows.push({s,label,at:0});
 const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
 let s=start;
 if(s.kind==='cards'){
  for(const c of Object.values(byId))push(cardView(start,c),floors[c.floor].label+' · '+c.no+' · '+c.title);
 }else if(s.cg){
  let shown='',since=0,{now,cg,players}=s;
  push(s,'Έναρξη');
  for(let i=0;i<400000&&!final(s);i++){
   now+=500;
   const a=botAction({cg,players,now,rnd});
   const mode=a&&behaviors[a.playerId];
   if(a&&mode&&mode!=='auto'){
    const key=a.playerId+'|'+a.type;waiting[key]??=now;
    const list=behave(a,mode,{cg,since:waiting[key],now,alt:mode==='random'?botAction({cg,players,now,rnd:rnd2}):null});
    for(const x of list)cg=applyMovieAction(cg,x,{players,rnd,now}).cg;
    if(list.length)delete waiting[key];
   }else if(a)cg=applyMovieAction(cg,a,{players,rnd,now}).cg;
   const x=fullAutoStep({cg,players,now,speed:'fast',rnd});
   let label=a?.type,side;
   if(x&&x.key!==shown){shown=x.key;since=now}
   else if(x&&now-since>=x.wait){cg=x.run(cg);side=x.side?.(now);label=x.label||x.key;shown=''}
   if(cg!==s.cg||side){
    s={...s,cg,now,side:{...s.side,...side}};
    push(s,'Πράξη '+((cg.act||0)+1)+' · '+(label||'Κίνηση'));
   }
  }
 }else{
  push(s,describe(s));
  for(let i=0;i<1500&&!final(s);i++){
   const next=nextSim(s,s.players,result);
   if(next===s||next.tower&&next.tower===s.tower)break;
   s={...s,...next,now:s.now+5000};
   push(s,describe(s));
  }
 }
 if(start.kind!=='cards'&&!final(s)){
  if(opts.partial){rows.stopped=rows.at(-1)?.label||'Έναρξη'}
  else throw Error('Η αυτόματη διαδρομή σταμάτησε στο '+rows.at(-1)?.label);
 }
 const duration=({quick:4,h48:48,h72:72,vip:4,bach:4,hotel:48})[start.kind]*3600000||Math.max(1,rows.length-1)*10000;
 const span=Math.max(1,rows.at(-1).s.now-start.now);
 rows.forEach((r,i)=>{r.at=Math.round(duration*(start.cg?(r.s.now-start.now)/span:i/Math.max(1,rows.length-1)))});
 return rows;
}
export function command(s,patch,id,now) {
 if(s.tower&&patch.towerCmd){
  const tower=step(s.tower,patch.towerCmd,now,Math.random,id);
  if(tower===s.tower)throw Error('Η ενέργεια δεν ισχύει σε αυτό το βήμα.');
  return {...s,now,tower};
 }
 if(s.f&&patch.action)return {...s,now,f:factoryAction(s.f,{...patch.action,seq:s.f.seq},s.players,id)};
 if(s.type==='hotel'&&patch.action)return {...s,...visit(s,patch.action,id),now};
 let cg=patch.mg?.cg||s.cg;
 if(patch.mg?.playerAction&&cg)cg=applyMovieAction(cg,patch.mg.playerAction,{players:s.players,now,rnd:Math.random}).cg;
 const side={...s.side,...patch};
 if(side.mg){side.mg={...s.side?.mg,...patch.mg};delete side.mg.cg;delete side.mg.playerAction}
 return {...s,now,cg,side};
}
