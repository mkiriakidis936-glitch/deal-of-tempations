import {startEscape} from '../escape/engine.js'
import {factoryAction} from '../factory/engine.js'
import {launchLibrary} from '../library/launch.js'
import * as E from '../lib/campaignEngine.js'
import {startContGame,cgameActive} from '../lib/continentGames.js'
import {contGameOf} from '../data/modes/continentGames.js'
import {v21CardOf} from '../data/modes/v21Cards.js'
import {startCard,vcardActive} from '../lib/v21Cards.js'
import {trialOf,cardOf} from '../data/modes/campaignContent.js'
import {dondStart,dondOpen,dondPick,dondOffer,dondDecide,spinWheel,todCard} from '../lib/movieGamesEngine.js'
import {xGameOf} from '../data/modes/xGames.js'
import {startKick} from '../lib/kickoff.js'
import {filmStart} from '../lib/nightFilm.js'
import * as X from '../lib/xGames.js'
import {step as towerStep,byId,initTower} from '../tower/core.js'
import {initBach} from '../lib/bacheloretteEngine.js'
import {current,needsOutcome,options,step} from './engine.js'

const check=(ok,message)=>{if(!ok)throw Error(message)}
export const nativeRef=ref=>/^(escape|factory|game|trial|card|deck|wheel|main|girls|new|mini|party|battle|team|box|bank|event|bach|bachdeck|dilemma|night|btrial|karaoke|bride|bvote|bevent|special|kick|film|act|tower):/.test(ref)
const bach=/^(bach|bachdeck|dilemma|night|btrial|karaoke|bride|bvote|bevent):/
function launch(state,s,x,sim){
 const [kind,...rest]=x.ref.split(':'),id=rest.join(':')
 const ps=[s.player,s.rival,...s.people.map(p=>p.id)].filter((k,i,a)=>k&&a.indexOf(k)===i).map(k=>state.players.find(p=>p.id===k)).filter(Boolean)
 const ids=ps.map(p=>p.id),[a,b]=ids
 check(a===s.player&&ps.length>=Number(x.min||1),'Έλεγξε τις ενεργές συμμετοχές')
 if(kind==='factory'){
  const game=x.definition
  check(game?.id===id&&game.kind!=='floor','Επίλεξε διαθέσιμο παιχνίδι Factory')
  return {...state,factory:factoryAction(state.factory,{type:'start',seq:state.factory?.seq||0,game},ps,null,state.tower?.ride??(Number(state.mg?.cg?.act||0)+1))}
 }
 if(kind==='tower'){
  const card=byId[id]
  let t=state.tower||(sim?initTower(ps):null)
  check(t&&card&&!t.lanes,'Χρειάζεται διαθέσιμο Black Tower')
  const move=action=>{const out=towerStep(t,{...action,seq:t.seq},Date.now(),Math.random,null,undefined,action.selected365);check(out!==t,'Μη διαθέσιμη ενέργεια στον Πύργο');t=out}
  if(card.no===30){
   if(sim&&t.phase==='lobby')t={...t,phase:'reception'}
   check(t.phase==='reception','Η κάρτα 30 ανοίγει μόνο στη Reception')
   move({type:'final',selected365:id})
   check(t.cards.includes(id),'Ο όροφος δεν είναι διαθέσιμος')
   return {...state,tower:t}
  }
  if(t.phase==='lobby')move({type:'draw',dest:card.floor})
  check(t.phase==='opening'&&t.floor===card.floor,'Ο όροφος δεν είναι διαθέσιμος')
  if(t.player!==a)move({type:'player',player:a})
  move({type:'enter',selected365:id})
  check(t.cards.includes(id),'Δεν άνοιξε η κάρτα του Πύργου')
  return {...state,tower:t}
 }
 let cg=state.mg?.cg
 check(cg&&!state.tower&&!cg.finalLock,'Άνοιξε το παιχνίδι με τις ίδιες παίκτριες')
 if(bach.test(x.ref)&&!cg.bach&&sim)cg=initBach(cg,ps,{brideId:a,secrets:x.secret?[{text:x.secret,by:b}]:[]})
 check(!bach.test(x.ref)||cg.bach,'Χρειάζεται ενεργή Bachelorette')
 check(!cgameActive(cg)&&!vcardActive(cg)&&!X.xActive(cg)&&!cg.card&&(!cg.trial||cg.trial.done)&&!cg.game,'Ολοκλήρωσε πρώτα την ενεργή δοκιμασία ή το παιχνίδι')
 if(x.ref==='bach:who_said')check(cg.bach.secrets?.some(k=>!k.used),'Χρειάζεται αχρησιμοποίητη υποβολή φίλης')
 if(kind==='act')check(id===cg.format+'_'+cg.act,'Η επιλεγμένη πράξη δεν είναι η τρέχουσα')
 if(cg.status==='transition')cg=E.startAct(cg,state.players)
 check(cg.status==='active','Δεν υπάρχει ενεργή πράξη')
 const roles=d=>{
  const keys=Object.keys(d.roles||{}).filter(k=>!d.roles[k].optional)
  check(keys.length<=ids.length,'Λείπουν συμμετέχουσες για τους ρόλους')
  return Object.fromEntries(keys.map((k,i)=>[k,ids[i]]))
 }
 let next
 switch(kind){
 case 'escape':{
  const d=x.definition
  check(d?.id===id&&!cg.escRoom,'Έλεγξε το δωμάτιο Escape')
  const count=Math.max(1,Math.min(ids.length,Number(d.teams)||1))
  const teams=Array.from({length:count},(_,i)=>({id:'t'+(i+1),name:'Ομάδα '+(i+1),pids:ids.filter((_,j)=>j%count===i),def:id}))
  next=startEscape(cg,{[id]:d},teams);break
 }
 case 'act':next=cg;break
 case 'kick':next=startKick(cg,ps);break
 case 'film':next=filmStart(cg);break
 case 'trial':{
  const d=trialOf(id)
  check(d&&(!d.pair||b),'Μη διαθέσιμη δοκιμασία')
  next=E.startTrial(cg,id,a,{executors:b?[b]:[]});break
 }
 case 'card':{
  const d=cardOf(id)
  check(d&&(!d.pair||b),'Μη διαθέσιμη κάρτα')
  const pid=d.target==='wanted'?E.wantedOne(cg,ps)||a:a
  next={...cg,trial:null,card:{id,pid,pid2:d.pair?ids.find(k=>k!==pid):'',prompt:options(x)[s.selected]?.text||'',at:Date.now()}}
  if(d.vote)next=E.openVote(next,{kind:d.vote,q:d.title,cardId:id,...(d.vote==='risk'?{roster:ps}:d.vote==='final'?{}:{pid})})
  break
 }
 case 'game':next=startContGame(cg,id,roles(contGameOf(id)),ps);break
 case 'deck':case 'bachdeck':next=startCard(cg,id,roles(v21CardOf(id)),ps);break
 case 'wheel':next=spinWheel(cg,x.wheel,a,{allowedIds:[id]}).cg;check(next?.wheel?.itemId===id,'Μη διαθέσιμος τροχός');break
 case 'special':next=({
  poker:()=>X.pokerStart(cg,ids),roulette:()=>X.rouletteSpin(cg,ps),trial:()=>X.trialStart(cg,a,xGameOf(id).charges[0]),
  oracle:()=>X.oracleStart(cg,a,ps),slots:()=>X.slotsSpin(cg,a,'points'),vault:()=>X.vaultStart(cg,a),raid:()=>X.raidStart(cg,ids.slice(0,3))
 })[id]?.();break
 default:
  next=launchLibrary({kind,d:{id},choice:x.choice},cg,ps)
  if(kind==='main'&&id==='tod'&&x.choice)next=todCard(next,x.choice)
 }
 check(next&&(next!==cg||kind==='act'),'Η σκηνή δεν ξεκίνησε με αυτές τις συμμετοχές')
 return {...state,mg:{...state.mg,cg:next}}
}
export function simulation(plan,people){
 const format=plan.days===3?'h72':plan.days===2?'h48':'quick'
 return {mode:'deal_movie',rehearsal:true,muteAll:true,players:people,mg:{tvSfxOff:true,cg:E.initCampaign(people,{format})}}
}
export function syncStory(s,state){
 const cg=state.mg?.cg
 if(s.phase==='end')return s
 if(state.tower){
  const scores=state.tower.chips,previous=s.scores||{}
  if(!scores||Object.keys(scores).every(id=>scores[id]===previous[id]))return s
  const entries=s.people.filter(p=>previous[p.id]!=null&&scores[p.id]!=null&&previous[p.id]!==scores[p.id]).map(p=>({key:'tower:'+state.tower.seq+':'+p.id,text:p.name+' · '+previous[p.id]+' → '+scores[p.id]+' Black Chips'}))
  return {...(entries.length?step(s,{op:'history',entries}):s),scores}
 }
 if(!cg)return s
 const entries=[],name=id=>s.people.find(p=>p.id===id)?.name
 const scores=Object.fromEntries(s.people.filter(p=>cg.players?.[p.id]).map(p=>[p.id,E.liveScore(cg,p.id)]))
 const leaders=o=>Object.keys(o).filter(k=>o[k]===Math.max(...Object.values(o)))
 const prev=s.scores||{},top=leaders(scores),old=leaders(prev)
 if(top.length===1&&old.length&& !old.includes(top[0]))entries.push({key:'lead:'+cg.ledgerN+':'+top[0]+':'+scores[top[0]],text:name(top[0])+' πέρασε στην πρώτη θέση · '+scores[top[0]]})
 for(const e of [...(cg.ledger||[])].reverse()){
  if(e.t<s.created||!name(e.pid)||!e.d?.p)continue
  entries.push({key:'score:'+e.no+':'+e.t,text:name(e.pid)+' · '+(e.d.p>0?'+':'')+e.d.p+' πόντοι · Πράξη '+(e.act+1)+' · '+(e.why||'')})
 }
 for(const e of [...(cg.log||[])].reverse())if(e.t>=s.created&&/προσφορά|ρεκόρ|προσπάθεια|τελευταία|ανατροπή|μονομαχία|νίκη|STREAK/i.test(e.text))entries.push({key:'log:'+e.t+':'+e.text,text:e.text})
 const offers=(cg.dond?.history||[]).filter(e=>e.t==='offer'&&e.at>=s.created)
 for(const o of offers){
  entries.push({key:'offer:'+o.at,text:'Προσφορά Τραπεζίτη · '+o.text})
 }
 const records={...s.records}
 for(const e of [...(cg.ledger||[])].reverse()){
  if(e.t<s.created||!e.d?.p||e.d.p<=0||!name(e.pid)||s.seen?.['score:'+e.no+':'+e.t])continue
  const best=records[e.pid]
  if(best&&e.d.p>best)entries.push({key:'record:'+e.no+':'+e.t,text:name(e.pid)+' · Νέο προσωπικό ρεκόρ βραδιάς σε μία καταχώριση · +'+e.d.p+' πόντοι (πριν +'+best+')'})
  records[e.pid]=Math.max(best||0,e.d.p)
 }
 const fresh=entries.filter(e=>!Object.hasOwn(s.seen||{},e.key))
 if(!fresh.length&&Object.keys(prev).length===Object.keys(scores).length&&Object.keys(scores).every(k=>prev[k]===scores[k]))return s
 return {...(fresh.length?step(s,{op:'history',entries:fresh}):s),scores,records}
}
export function advance(before,action,pid,state,sim=false){
 const x=current(before)
 const linked=x?.linkDeal&&['cases','banker'].includes(x.kind)
 if(linked&&action.op==='go'){
  if(sim){
   // Generate the same opening sequence as the live game, only in the sandbox.
   let cg=dondPick(dondStart(state.mg.cg,action.player),16)
   const first=x.cards25.findIndex(c=>c.t||c.m)+1
   if(first===16)cg=dondPick(dondStart(state.mg.cg,action.player),1)
   if(x.kind==='cases')cg=dondOpen(cg,first).cg
   else for(let no=1;no<=16&&cg.dond.status==='open';no++)cg=dondOpen(cg,no).cg
   state={...state,mg:{...state.mg,cg}}
  }
  const cg=state.mg?.cg,d=cg?.dond
  check(cg?.game==='dond'&&d&&!d.dp&&d.pid===action.player,'Επίλεξε την παίκτρια του ενεργού κλασικού DEAL')
  let s=step(before,action,pid)
  if(x.kind==='cases'){
   const no=d.lastOpened?.no,card=x.cards25[no-1]
   check(['open','offer_wait','final'].includes(d.status)&&d.boxes.some(b=>b.no===no&&b.open)&&(card?.m||card?.t),'Άνοιξε βαλίτσα με αντιστοιχισμένη φωτογραφία στο DEAL')
   const key=[d.pid,d.at,no,d.lastOpened.at].join('/')
   check(!before.usedCases?.includes(key),'Η βαλίτσα έχει ήδη παρουσιαστεί')
   s=step(s,{op:'studio',cmd:'answer',index:no-1,turn:s.turn},d.pid)
   s=step(s,{op:'studio',cmd:'next',turn:s.turn},null)
   s.usedCases=[...(before.usedCases||[]),key]
  }else{
   check(d.status==='offer_wait','Αναμονή γύρου προσφοράς του Τραπεζίτη')
   s.stage.dealAt=d.at;s.stage.round=d.round
  }
  return commitScene(before,s,state,sim)
 }
 if(linked&&x.kind==='banker'&&action.op==='studio'&&action.cmd==='next'&&before.stage?.n===0){
  const cg=state.mg?.cg,d=cg?.dond
  check(cg?.game==='dond'&&d&&!d.dp&&d.pid===before.player&&d.status==='offer_wait'&&d.at===before.stage.dealAt&&d.round===before.stage.round,'Άλλαξε ο γύρος του DEAL')
  const s=step(before,action,pid),card=x.cards25[s.stage.choice]
  const text=card?[card.label,card.reward].filter(Boolean).join(' · '):x.cards25.map(c=>c.label).join(' / ')
  check(text?.trim(),'Συμπλήρωσε περιγραφή προσφοράς')
  const next=dondDecide(dondOffer(cg,text),card?'deal':'nodeal')
  return commitScene(before,s,{...state,mg:{...state.mg,cg:next}},sim)
 }
 if(sim&&action.op==='go'&&x?.native){
  const fresh=simulation(before.plan,before.people)
  const cg=state.mg.cg
  if(x.ref.startsWith('act:')){
   const [format,index]=x.ref.slice(4).split('_')
   fresh.mg.cg.format=format;fresh.mg.cg.act=Number(index)
  }
  fresh.mg.cg={...fresh.mg.cg,players:cg.players,ledger:cg.ledger,ledgerN:cg.ledgerN}
  if(x.ref.startsWith('tower:')&&state.tower)fresh.tower={...initTower(before.people),chips:state.tower.chips}
  state=fresh
 }
 if(action.op==='outcome'&&before.nativeId===x?.id&&x.ref.startsWith('trial:')){
  const cg=state.mg.cg,tr=cg.trial
  if(tr?.at===before.trialAt&&!tr.done){
   check(sim,'Ολοκλήρωσε τη δοκιμασία στο παιχνίδι')
   state={...state,mg:{...state.mg,cg:E.resolveTrial(cg,action.winner?'win':'lose')}}
  }else if(!sim){
   check(realResult(before,state)?.winner===action.winner,'Αναμονή επιβεβαιωμένου αποτελέσματος')
  }
 }
 const after=step(before,action,pid)
 if(x?.kind==='board'&&action.op==='studio'&&action.cmd==='next'){
  const g=after.stage,c=g.n===1&&!g.done&&x.cards25[g.index]
  after.hidden=false;after.nativeId=null
  if(c?.ref&&nativeRef(c.ref)&&c.auto!==false){
   check(!c.maxPlayers||after.people.length<=c.maxPlayers,'Η θέση υποστηρίζει έως '+c.maxPlayers+' παίκτριες')
   const actor=g.queue[g.i]
   const scene={...c,id:x.id,title:c.label,original:c,kind:'game',version:'original'}
   const input={...after,player:actor,rival:g.queue[(g.i+1)%g.queue.length]}
   if(sim){
    const fresh=simulation(before.plan,before.people)
    const {players,ledger,ledgerN}=state.mg.cg
    Object.assign(fresh.mg.cg,{players,ledger,ledgerN})
    state=fresh
   }
   state=launch(state,input,scene,sim)
   after.hidden=true;after.nativeId=x.id
  }
 }
 return commitScene(before,after,state,sim)
}
export function commitScene(before,after,state,sim=false){
 const x=current(before)
 let s=after,session=state
 if(!after.stage&&x?.native&&nativeRef(x.ref)&&['show','result'].includes(s.phase)&&['ready','pick'].includes(before.phase)){
  session=launch(state,s,x,sim)
  const variant=options(x)[s.selected]
  s={...s,nativeId:x.id,trialAt:x.ref.startsWith('trial:')?session.mg?.cg?.trial?.at:null,hidden:!variant?.m&&!variant?.t&&!variant?.text}
 }
 if(sim&&s.trialAt&&s.finished&&session.mg?.cg?.trial?.at===s.trialAt&&!session.mg.cg.trial.done){
  session={...session,mg:{...session.mg,cg:E.resolveTrial(session.mg.cg,s.win?'win':'lose')}}
 }
 if(s.stage?.done&&!before.stage?.done&&s.stage.shares&&Object.values(s.stage.shares).some(Boolean)){
  let cg=session.mg?.cg
  check(cg&&!cg.finalLock,'Η διανομή λείας απαιτεί ενεργό παιχνίδι')
  for(const [id,loot] of Object.entries(s.stage.shares)){
   check(Number.isSafeInteger(loot)&&loot>=0&&cg.players[id],'Έλεγξε τη διανομή')
   if(loot)cg=E.applyDelta(cg,id,{loot},{eid:(s.run||'sim')+':'+x.id+':'+id,why:x.title})
  }
  session={...session,mg:{...session.mg,cg}}
 }
 const award=s.awards?.at(-1)
 if(award&&award.key!==before.awards?.at(-1)?.key&&Object.keys(award.delta).length){
  if(session.tower){
   check(!award.delta.loot&&!award.delta.tokens,'Black Tower · επίλεξε μόνο Black Chips')
   const t=session.tower
   const tower=towerStep(t,{type:'adjust',unit:'chips',seq:t.seq,player:award.id,delta:award.delta.points})
   check(tower!==t,'Δεν καταχωρίστηκαν Black Chips')
   session={...session,tower}
  }else{
   const cg=session.mg?.cg
   check(cg?.players?.[award.id]&&!cg.finalLock,'Η βαθμολογία απαιτεί ενεργό παιχνίδι')
   const next=E.applyDelta(cg,award.id,award.delta,{eid:award.key,why:'365 · '+x.title,penalty:award.delta.points<0})
   check(next!==cg,'Η βαθμολογία δεν καταχωρίστηκε')
   session={...session,mg:{...session.mg,cg:next}}
  }
 }
 return {s:syncStory(s,session),session}
}

// Automated path checks use an isolated native scene at every step.
// Carry forward points without carrying a still-open native panel.
export function checkScene(before,after,previous){
 const x=current(before)
 const state=simulation(before.plan,before.people)
 const cg=state.mg.cg
 if(previous?.mg?.cg)Object.assign(cg,{players:previous.mg.cg.players,ledger:previous.mg.cg.ledger,ledgerN:previous.mg.cg.ledgerN})
 if(x.ref?.startsWith('act:')){
  const [format,index]=x.ref.slice(4).split('_')
  cg.format=format;cg.act=Number(index)
 }
 if(x.ref?.startsWith('tower:')&&previous?.tower)state.tower={...initTower(before.people),chips:previous.tower.chips}
 return commitScene(before,after,state,true)
}

export function realResult(s,state){
 const x=current(s),tr=state.mg?.cg?.trial
 if(!x||s.phase!=='show'||s.finished||!needsOutcome(x)||!s.trialAt||!tr?.done||tr.at!==s.trialAt||tr.pid!==s.player||x.ref!=='trial:'+tr.id)return null
 return {op:'outcome',winner:tr.outcome==='win'?s.player:null}
}
