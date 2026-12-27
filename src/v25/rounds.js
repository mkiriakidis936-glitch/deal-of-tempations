import {kickActive} from '../lib/kickoff.js'
import {filmGo,filmStop,filmThemes} from '../lib/nightFilm.js'
import {fullAutoStep} from '../lib/movieFullAuto.js'
import {botAction} from '../lib/rehearsalBots.js'
import {applyMovieAction} from '../lib/movieActions.js'
import {miniOf,applyMini,applyParty} from '../lib/miniGames.js'
import * as team from '../lib/teamGames.js'
import {nextSim,completed} from '../experience/practice.js'
import {simulate} from '../escape/engine.js'
import {advanceDuel,resolveGold} from '../lib/showExtras.js'
import {revealMissions,setMissionDone} from '../lib/partyExtras.js'
import {cupNext,cupResult,finishEndurance,giveUp} from '../lib/marathonPlus.js'
import {r5Finale,r7Lockdown,r9NewGames} from '../lib/rehearsalR2.js'

// Only called on private rehearsal state. Keep every intermediate move available to the 4x4 grid.
export function* playRounds(session,x,result='win'){
 if(!session.rehearsal)throw Error('Εκτός Simulator')
 const [kind,id]=x.ref.split(':')
 const players=session.players.map(p=>({...p,bot:true}))
 let cg=session.mg.cg,now=Date.now(),seed=result==='loss'?71:result==='tie'?13:5
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const frame=()=>({...session,mg:{...session.mg,cg}})
 if(kind==='factory'||kind==='tower'){
  let data=kind==='tower'?{tower:session.tower}:{f:session.factory}
  for(let i=0;i<1500&&!completed(data);i++){
   const next=nextSim(data,players,result)
   if(next===data||next.tower&&next.tower===data.tower)break
   data=next
   yield data.tower?{...session,tower:data.tower}:{...session,factory:data.f}
  }
  if(!completed(data))throw Error('Εκκρεμεί γύρος '+x.ref)
  return
 }
 if(kind==='escape'){
  for(const t of cg.escRoom.teams){
   const report=simulate(x.definition,t.pids)
   if(!report.restoreOk||!report.outcome)throw Error('Escape · '+report.solved+'/'+report.total)
   yield {...session,escapeReport:report}
  }
  return
 }
 if(kind==='mini'||kind==='party'){
  const m=cg[kind],def=miniOf(id)
  for(let i=0;i<def.tries;i++)for(const [j,pid] of (m.pids||[m.pid]).entries()){
   const pts=result==='tie'?Math.floor(def.max/2):result==='win'?!j?def.max:0:j?def.max:0
   cg=(kind==='mini'?applyMini:applyParty)(cg,pid,{pts},++now).cg
   yield frame()
  }
  if(!cg[kind].done)throw Error('Εκκρεμούν ρίψεις')
  return
 }
 if(kind==='team'){
  for(const pid of cg.tt.pids){
   for(let i=0;i<100&&!cg.tt.res[pid];i++){
    cg=team.applyTT(cg,pid,result==='loss'?'skip':'done',++now).cg
    yield frame()
   }
   if(!cg.tt.res[pid])throw Error('Εκκρεμεί στάδιο ομάδας')
  }
  cg=team.finishTeamTrial(cg,now);yield frame();return
 }
 if(kind==='bank'||kind==='box'){
  if(kind==='bank'){
   cg=team.bankDecide(cg,result==='win'?'deal':'nodeal');yield frame()
   if(!cg.tbox)return
  }
  const who=team.teamsOf(cg).find(t=>t.id===cg.tbox.team)
  cg=team.pickSacrifice(cg,who.pids[0]);yield frame()
  const next=team.resolveBox(cg,result==='win'?'done':'skip')
  if(next===cg)throw Error('Δεν άνοιξε το κουτί')
  cg=next;yield frame();return
 }
 if(kind==='new'&&['spin','mole','chain'].includes(id)){
  const [a,b]={spin:[1,3],mole:[5,9],chain:[10,11]}[id]
  for(let i=a;i<=b;i++){
   const move=r9NewGames({cg:{...cg,r9:{i}},players,now,step:(key,ms,label,run)=>run})
   if(!move)throw Error('Απαιτούνται τρεις παίκτριες')
   cg=move(cg);yield frame()
  }
  return
 }
 if(kind==='event'){
  if(id==='duel'){
   cg=advanceDuel(cg,{},players,{now:cg.duel.betUntil+1,rng:rnd});yield frame()
   const {at,gold}=cg.duel
   cg=advanceDuel(cg,{duelpick:{at,choice:result==='win'?gold:gold==='A'?'B':'A'}},players,{now:cg.duel.pickUntil,rng:rnd})
   if(!cg.duel.winner)throw Error('Εκκρεμεί μονομαχία')
   yield frame();return
  }
  if(id==='gold'){
   cg=resolveGold(cg,result==='win'?{gold:{at:cg.gold.at,winner:players[0].id}}:{},players,cg.gold.until+4000)
   yield frame();return
  }
  if(id==='twist'&&cg.twist?.pids.length){yield frame();return}
  if(id==='missions'){
   for(const pid of Object.keys(cg.missions)){cg=setMissionDone(cg,pid,result==='win');yield frame()}
   cg=revealMissions(cg,players);yield frame();return
  }
  if(id==='cup'){
   for(let j=0;j<3;j++){
    cg=cupNext(cg,++now);yield frame()
    const {pid,pid2,id:mini}=cg.mini,def=miniOf(mini)
    for(let i=0;i<def.tries;i++)for(const p of [pid,pid2]){
     cg=applyMini(cg,p,{pts:result==='tie'?0:(result==='win')===(pid===p)?def.max:0},++now).cg
     yield frame()
    }
    cg=cupResult(cg,++now);yield frame()
   }
   if(!cg.cup.winner)throw Error('Εκκρεμεί τελικός')
   return
  }
  if(id==='endur'){
   for(const pid of cg.endur.pids)if(result==='loss'){cg=giveUp(cg,pid,++now);yield frame()}
   cg=finishEndurance(cg,players,cg.endur.until+1);yield frame();return
  }
  if(id==='lock'||id==='arena'){
   const fn=id==='lock'?r7Lockdown:r5Finale
   for(let i=0;i<800;i++){
    now+=10000
    const action=fn({cg,players,now,rnd,step:(key,ms,label,run)=>run})
    if(action){cg=action(cg);yield frame()}
    if(id==='lock'?cg.r7?.done:cg.r5?.done)return
   }
   throw Error('Εκκρεμεί '+id)
  }
 }
 if(kind==='special'&&id==='slots'&&cg.xgame?.doneAt&&cg.xgame.data?.reels?.length===3){yield frame();return}
 if(kind==='bride'&&['immunity','veto_swap'].includes(id)&&cg.bach?.used?.card?.includes(id)){yield frame();return}
 if(kind==='film'){
  for(const [index] of filmThemes().entries()){cg=filmGo(cg,index);yield frame()}
  cg=filmStop(cg);yield frame();return
 }
 const active=()=>{
  switch(kind){
   case 'game':return cg.cgame&&!cg.cgame.outcome
   case 'deck':case 'bachdeck':return cg.vcard&&!cg.vcard.outcome
   case 'main':case 'girls':return cg.game
   case 'special':return cg.xgame&&!cg.xgame.doneAt
   case 'battle':return cg.battle&&!cg.battle.doneAt
   case 'wheel':return cg.wheel&&!cg.wheel.done
   case 'kick':return kickActive(cg)
   case 'bach':return id==='bouquet'?cg.bach?.bouquet&&!cg.bach.bouquet.applied:cg.bach?.live&&!cg.bach.live.outcome
   case 'bevent':return id==='penalty'?cg.bach?.live&&!cg.bach.live.outcome:cg.bach?.[id==='glam'?'glamBoard':id]
   case 'event':{
    if(id==='board')return cg.board?.on&&cg.status==='active'&&!cg.board.allDone
    if(id==='audPoll'||id==='court')return (id==='court'?cg.votes:cg.audPoll)?.open
    if(id==='chair')return cg.chair?.active
    const stage=cg[['roulette','panel','radar'].includes(id)?'dgame':id]
    return stage&&!stage.done&&!stage.doneAt&&!stage.endedAt&&!stage.closedAt&&!stage.outcome
   }
   case 'card':return cg.card&&!cg.card.autoDone||cg.votes?.open
   case 'act':return cg.act===+id.split('_').at(-1)&&cg.status==='active'
   default:return cg.bach?.live&&!cg.bach.live.outcome
  }
 }
 if(!active())throw Error('Δεν επιβεβαιώθηκε εσωτερικός γύρος · '+x.ref)
 for(let i=0;i<3000&&active();i++){
  now+=1000
  const a=botAction({cg,players,now,rnd})
  if(a){cg=applyMovieAction(cg,a,{players,now,rnd}).cg;yield frame()}
  if(!active())break
  const step=fullAutoStep({cg,players,now,rnd,speed:'fast'})
  if(step){now+=step.wait||0;cg=step.run(cg);yield frame()}
 }
 if(active())throw Error('Εκκρεμεί εσωτερικός γύρος · '+x.ref)
}

import {current,needsOutcome} from '../experience365/engine.js'
import {robot25} from './games.js'
import {nativeRef} from '../experience365/runtime.js'
import {resolveTrial} from '../lib/campaignEngine.js'

export function* inner(s,session,result){
 const x=current(s)
 if(s.nativeId!==x.id||s.phase!=='show')return
 const item=x.kind==='board'?x.cards25[s.stage.index]:x
 if(!nativeRef(item.ref))return
 if(item.ref.startsWith('trial:')){
  if(x.kind==='board')yield {...session,mg:{...session.mg,cg:resolveTrial(session.mg.cg,result==='win'?'win':'lose')}}
  return
 }
 yield* playRounds(session,item,result)
}
export function automatic(s,result='win'){
 const x=current(s),host=a=>[a,null],player=s.people[0].id
 if(s.phase==='ready')return host({op:'go',player,rival:s.people[1]?.id})
 if(s.stage&&!s.stage.done)return robot25(s,x,result)
 if(s.phase==='pick'||s.phase==='vote'){
  const pid=s.voters.find(id=>!Object.hasOwn(s.votes,id))
  let i=result==='loss'?s.choices.length-1:0
  if(result==='tie'&&s.voters.length%2===0&&s.choices.length>1)i=s.voters.indexOf(pid)%2
  return pid?[{op:'vote',turn:s.turn,i},pid]:host({op:'decide',i:s.tie?.[0]??i})
 }
 if(x.kind==='duel'&&s.phase==='show')return host({op:'duel'})
 if(!s.finished&&needsOutcome(x))return host({op:'outcome',winner:result==='win'?s.player:null})
 if(s.plan.box.enabled&&s.plan.box.reveal===s.id&&s.box.status!=='open'){
  const {status,holder}=s.box
  if(status==='ready')return host({op:'box',value:'open',confirm:true})
  if(status==='transfer'){
   const to=s.people.find(p=>p.id!==holder)?.id
   if(!to)throw Error('Λείπει δεύτερη κάτοχος')
   return host({op:'box',value:'assign',to,reason:'Simulator'})
  }
  return host({op:'box',value:!holder||status==='claim'||s.box.history.length<+s.plan.box.changes?'transfer':'ready',confirm:true})
 }
 return host({op:'next'})
}
