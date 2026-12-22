import {begin,plan,locate,command,final,before} from './engine.js';
import {createInitialState} from '@/lib/gameLogic';
import {networkDrill} from '@/lib/rehearsalNetwork';
import {coverageReport} from '@/lib/rehearsalCoverage';
import {byId} from '@/tower/core';

export const labels={tablet:'Tablet',tv:'TV 1',tv2:'TV 2',tv3:'TV 3',live:'Θεατές',site:'Site',forms:'Φόρμες',vip:'VIP'};
export const board=['tablet','tv','tv2','tv3',...Array.from({length:10},(_,i)=>'p'+i),'live','site'];
const code='SIM17';
export const defaults={kind:'quick',count:4,rides:6,mode:'mixed',speed:1,result:'win',base:0};
const key='dot.simulator.17';
const copy=x=>structuredClone(x);
export function hasSave(){try{return !!localStorage.getItem(key)}catch{return false}}
// Keep the full graph, including reused references and randomized turns, in a single transaction.
async function checkpoint(value){
 const db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open(key,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('session');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('session',value?'readwrite':'readonly');
   const table=tx.objectStore('session');
   const req=value?table.put(value,'last'):table.get('last');
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=()=>reject(tx.error||Error('Αποτυχία αποθήκευσης'));
  });
 }finally{db.close()}
}
export function createStudio(refresh){
 const decks=new Set();
 const studio={
  config:{...defaults},rows:[],index:0,time:0,playing:false,issues:[],seen:new Set(),visited:new Set(),messages:[],forms:[],settings:[],sources:[],screens:{},drill:[],fans:{},polls:{},paused:new Set(),
  get row(){return this.rows[this.index]},
  get duration(){return this.rows.at(-1)?.at||0},
  get now(){
   const row=this.row,after=this.rows[this.index+1];
   if(!row)return Date.now();
   if(this.config.libraryClock)return row.s.now+Math.round(this.elapsed||0);
   return row.s.now+(after?Math.round((after.s.now-row.s.now)*(this.time-row.at)/(after.at-row.at)):0);
  },
  log(text){this.messages=[{text,index:this.index},...this.messages].slice(0,100);refresh()},
  error(text){if(!this.issues.some(e=>e.text===text&&e.index===this.index)){this.issues=[{text,index:this.index},...this.issues].slice(0,200);refresh()}},
  reset(s,rows,opts){
   this.elapsed=0;this.config=opts;this.rows=rows;this.index=0;this.time=0;this.playing=false;this.branch=false;
   this.arrivals={};this.messages=[];this.issues=[];this.forms=[];this.fans={};this.polls={};this.drill=[];this.seen.clear();this.visited.clear();this.paused.clear();this.screens={};
   this.initial=createInitialState('deal_movie','medium',s.players.map(p=>({...p,footwearLevel:1})));
   this.generation=(this.generation||0)+1;
   this.publish();
  },
  start(opts,game){
   const config={...opts,base:opts.base||Date.now(),game};
   const s=begin(config.kind,config.count,config.base,game,config.rides);
   if(config.libraryVip&&s.kind==="vip")s.cg={...s.cg,vip:true};
   const rows=plan(s,opts.result);
   if(s.cg){
    const pre=before.map((label,i)=>({label,at:i*10000,s:{...s,now:s.now-(before.length-i)*10000,prep:label}}));
    const total=rows.at(-1).at;
    for(const row of rows)row.at=60000+Math.round(row.at*(total-60000)/total);
    rows.unshift(...pre);
   }
   this.reset(s,rows,config);
  },
  publish(){
   const {s,label}=this.row;
   this.visited.add(this.index);
   for(const id of s.tower?.cards||[])if(byId[id])this.seen.add(id);
   const players=s.players.map((p,i)=>({...p,name:this.forms.find(f=>f.seat===i)?.name||p.name,bot:false,footwearLevel:1}));
   const consent={done:true,players:Object.fromEntries(players.map(p=>[p.id,{confirmed:true,optOuts:[],at:this.config.base}]))};
   const state={...this.initial,...s.side,mode:'deal_movie',sessionCode:code,players,rehearsal:true,muteAll:true,stage:s.prep?0:1,
    gameStartedAt:this.config.base,live:{on:true,token:code},tower:s.tower||null,
    mg:{...this.initial.mg,briefingDone:true,briefingRequired:false,consentRequired:false,consent,rehearsal:true,modeId:'deal_movie',...s.side?.mg,cg:s.cg||null,tvSfxOff:true}};
   this.snapshot={arrivals:{...this.arrivals},scene:s,session:{id:'local17',sessionCode:code,mode:'deal_movie',state}};
   for(const d of decks)d.sync();
   refresh();
  },
  seek(ms){
   this.time=Math.min(this.duration,Math.max(0,ms));
   const i=locate(this.rows,this.time);
   if(this.time>=this.duration)this.playing=false;
   if(i!==this.index){this.index=i;this.branch=!!this.row.manual;this.publish()}else refresh();
  },
  go(i){this.playing=false;this.seek(this.rows[Math.max(0,Math.min(i,this.rows.length-1))].at)},
  advance(){
   if(!this.branch||this.row.s.prep||this.config.kind==='scene'||this.row.s.kind==='cards')return;
   const s=this.row.s;
   if(final(s)){this.rows=this.rows.slice(0,this.index+1);this.branch=false;return}
   const rest=plan(s,this.config.result).slice(1),span=Math.max(1000*rest.length,this.duration-this.time);
   const end=rest.at(-1)?.at||1;
   this.visited=new Set([...this.visited].filter(i=>i<=this.index));
   this.rows=this.rows.slice(0,this.index+1).concat(rest.map(r=>({...r,at:this.time+Math.round(r.at*span/end)})));
   this.branch=false;
  },
  play(){
   if(this.config.mode==='manual')return;
   this.advance();
   if(this.time>=this.duration)this.go(0);
   this.playing=true;this.last=performance.now();refresh();
  },
  next(){this.advance();this.go(this.index+1)},
  change(patch,id){
   if(this.config.mode==='auto')return false;
   try{
    if(patch.startLocal){this.go(before.length);return true}
    const s=command(this.row.s,copy(patch),id,this.now);this.elapsed=0;
    this.playing=false;
    const label=patch.towerCmd?.type||patch.action?.type||patch.mg?.playerAction?.type||'Tablet';
    const at=this.time;
    const row={s,at,label:'Χειρισμός · '+label,manual:true};
    this.rows=this.rows.slice();this.rows[this.index]=row;this.branch=true;
    this.publish();return true;
   }catch(e){this.error(e.message);return false}
  },
  approve(i,status){
   const f=this.forms[i];
   if(!this.row.s.prep)throw Error('Επίλεξε το βήμα «Αιτήσεις» πριν την έγκριση.');
   const seat=status==='Έγκριση'?(f.seat??this.row.s.players.findIndex((p,n)=>!this.forms.some(a=>a.seat===n))):undefined;
   if(seat===-1)throw Error('Όλες οι εικονικές θέσεις είναι γεμάτες.');
   this.forms[i]={...f,status,seat};this.publish();this.log(this.forms[i].name+' · '+status);
  },
  async save(){
   this.playing=false;
   await checkpoint({elapsed:this.elapsed,config:this.config,time:this.time,index:this.index,rows:this.rows,branch:this.branch,
    arrivals:this.arrivals,forms:this.forms,issues:this.issues,messages:this.messages,seen:[...this.seen],visited:[...this.visited],fans:this.fans,polls:this.polls});
   localStorage.setItem(key,'1');
   this.log('Αποθηκεύτηκε σε αυτόν τον browser');
  },
  async resume(){
   const a=await checkpoint();if(!a?.rows?.length)throw Error('Δεν υπάρχει τοπική αποθήκευση.');
   this.reset(a.rows[0].s,a.rows,a.config);
   Object.assign(this,{elapsed:a.elapsed||0,index:a.index,time:a.time,branch:a.branch,arrivals:a.arrivals,forms:a.forms,issues:a.issues,messages:a.messages,seen:new Set(a.seen),visited:new Set(a.visited),fans:a.fans,polls:a.polls});
   this.publish();
  },
  report(){
   const s=this.row.s;
   return {version:'18.0.0',kind:this.config.kind,event:this.row.label,elapsed:this.time,events:this.rows.length,
    displayed:this.visited.size,finished:!!final(s),cards:[...this.seen],unseenTower:s.tower?Object.keys(byId).filter(id=>!this.seen.has(id)):undefined,
    campaign:s.cg?coverageReport(s.cg):null,devices:this.screens,checks:this.drill,issues:this.issues,log:this.messages};
  },
  test(){
   this.drill=networkDrill();
   for(const device of decks){
    const name=device.slot+' '+device.source;
    const info=device.inspect?.();
    this.drill.push([name+' · φόρτωση και συγχρονισμός',!!info?.rendered&&!this.paused.has(device.slot)&&this.screens[name]===this.index&&device.read()===this.snapshot]);
    if(info?.failedImages)this.drill.push([name+' · εικόνες εκτός σύνδεσης '+info.failedImages,false]);
   }
   const t=this.row.s.tower;
   if(t)this.drill.push(['Αριθμητικές μάρκες',Object.values(t.chips).every(Number.isFinite)]);
   this.log('Ολοκληρώθηκε ο έλεγχος');
  },
  attach(source,slot){
   const role=/^p\d+$/.test(source)?'phone':source;
   const id=role==='phone'?this.row.s.players[Number(source.slice(1))]?.id:undefined;
   const listeners=new Set();
   let data=this.snapshot,ready=false,frozen=this.now,interaction=null;
   const device={
    role,id,source,slot,
    interact:()=>{interaction=data},
    arrive:pid=>{
     if(this.paused.has(slot)||role!=='tablet'||!this.row.s.prep||this.config.mode==='auto')return;
     this.arrivals[pid]=!this.arrivals[pid];this.publish();
     this.log('Check-in · '+data.session.state.players.find(p=>p.id===pid).name);
    },
    now:()=>this.paused.has(slot)?frozen:this.now,
    read:()=>data,subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn)},
    note:msg=>this.error((labels[source]||source)+' · '+msg),
    sync:()=>{if(this.paused.has(slot))return;data=this.snapshot;frozen=this.now;listeners.forEach(fn=>fn())},
    ready:()=>{ready=true;this.screens[slot+' '+source]=this.index},
    painted:()=>{if(ready&&!this.paused.has(slot))this.screens[slot+' '+source]=this.index},
    update:async patch=>!this.paused.has(slot)&&interaction===data&&this.change(patch,id),
    request:async(method,path,body)=>{
     if(this.paused.has(slot))throw Error('Αποσυνδεδεμένη συσκευή');
     if(path.endsWith('/GameContent/filter'))return {items:copy(this.content||[])};
     if(path.endsWith('/AppSetting/filter'))return {items:this.settings.filter(x=>x.key===body.query?.key)};
     if(path.endsWith('/PajamaIntake/filter'))return {items:this.forms.map((f,i)=>({...f,id:'local'+i}))};
     if(path.endsWith('/filter'))return {items:[]};
     if(path.endsWith('/suite/live'))return {code,rehearsal:true};
     if(path.includes('/vip-invitations/')&&method==='GET')return {guestName:data.scene.players[0].name};
     if(method==='POST'&&(/PajamaIntake$|vip-invitations.*submit/.test(path))){
      this.forms.push({name:String(body.name||'VIP'),status:'Εκκρεμεί',formType:body.formType||'VIP'});
      this.log('Τοπική αίτηση · '+this.forms.at(-1).name);return {id:'local'+(this.forms.length-1),ok:true};
     }
     if(path.includes('/camera/live/')){
      const st=data.session.state,poll=st.mg.cg?.audPoll;
      if(path.endsWith('/fan')&&body.pid){this.fans={[body.pid]:1};this.log('Ψήφος θεατή')}
      if(path.endsWith('/poll')&&poll?.open&&poll.id===body.pollId){this.polls[poll.id]={[body.opt]:1};this.change({audVotes:copy(this.polls)});this.log('Ψηφοφορία κοινού')}
      return {on:true,sessionCode:code,cams:[],players:st.privacy?[]:st.players.map(({id,name})=>({id,name})),fans:this.fans,poll:st.privacy?null:poll,pollVotes:this.polls[poll?.id]||{}};
     }
     if(path.includes('/GameSession/')&&body.statePatch){await device.update(body.statePatch);return data.session}
     if(/tablet-beat|presence|hall-of-fame|push\/session|test-ack/.test(path))return [];
     if(method!=='GET')device.note('Τοπικά ανενεργό · '+path);
     return {};
    },
    close:()=>{decks.delete(device);listeners.clear();delete this.screens[slot+' '+source]}
   };
   decks.add(device);return device;
  }
 };
 return studio;
}
