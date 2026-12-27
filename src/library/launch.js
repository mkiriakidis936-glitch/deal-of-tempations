import {monoStart,snakeStart} from '../lib/boardGames.js';
import {open as openLock} from '../lib/lockdown.js';
import {startSpeed} from '../lib/speedRound.js';
import {startGolden,startTwist} from '../lib/showExtras11.js';
import {openMysteryBox} from '../lib/mysteryBox.js';
import {openAudPoll} from '../lib/release4.js';
import {begin} from '../simulator/engine.js';
import {startAct} from '../lib/campaignEngine.js';
import * as M from '../lib/movieGamesEngine.js';
import {GUESS_ITEMS} from '../data/modes/movieGames.js';
import {ggStart} from '../lib/girlsGamesEngine.js';
import {ngOpen} from '../lib/newGames.js';
import * as T from '../lib/teamGames.js';
import {battleStart,bossStart,dealMissions} from '../lib/partyExtras.js';
import {startMini,startParty,startSudden} from '../lib/miniGames.js';
import {startDuel,startGold} from '../lib/showExtras.js';
import {arenaStart} from '../lib/slotArena.js';
import {boardStart} from '../lib/movieBoardEngine.js';
import {tourStart} from '../lib/tournament.js';
import {courtOpen,startCup,startEndurance} from '../lib/marathonPlus.js';
import {startRadar,startHeistPanel,startRoulette} from '../lib/digitalGames.js';
import * as B from '../lib/bacheloretteEngine.js';
import * as Glam from '../lib/bachGlam.js';
import {startCard} from '../lib/v21Cards.js';

export function sample(row,format,act,n){
 const s=begin(format,n,Date.now()),ps=s.players,next=launchLibrary(row,startAct({...s.cg,act},ps),ps);
 return {...s,kind:'scene',cg:next,now:Date.now()};
}

// Production and Simulator share the same actions, with their own roster and score.
export function launchLibrary(row,cg,ps){
 const {kind,d}=row,id=d.id,ids=ps.map(p=>p.id),[a,b]=ids;
 const teams=()=>cg.teams?.length?cg:T.autoTeams(cg,ids);
 const run={
  act:()=>cg,mini:()=>startMini(cg,id,a),party:()=>startParty(cg,id,ids),
  girls:()=>ggStart(cg,id,{players:ps}),new:()=>ngOpen(cg,id),
  team:()=>T.startTeamTrial(teams(),id,ids),box:()=>T.openTeamBox(teams(),'A',id),
  bank:()=>T.bankerOffer(teams(),'A',id),battle:()=>battleStart(cg,id,ps),
  bachdeck:()=>startCard(cg,id,Object.fromEntries(Object.keys(d.roles).map((key,i)=>[key,ids[i]])),ps),
  dilemma:()=>B.startDilemma(cg,id,a),night:()=>B.startScene(cg,id,a),
  btrial:()=>B.startTrialB(cg,id,a,{exec:b}),karaoke:()=>B.startKaraoke(cg,id,a,Date.now(),b),
  bride:()=>B.playBrideCard(cg,id,{target:b,players:ps}),bvote:()=>B.startPartyVote(cg,id),
  main:{tod:()=>M.todStart(cg,a),beerpong:()=>M.bpStart(cg,ids.filter((_,i)=>!(i%2)),ids.filter((_,i)=>i%2)),guess:()=>M.guessStart(cg,a,row.choice||GUESS_ITEMS[0]),dond:()=>M.dondStart(cg,a,a)},
  bach:{who_said:()=>B.startWhoSaid(cg),groom_or_ex:()=>B.startGroomEx(cg),veil:()=>B.startVeil(cg),oath:()=>B.startOath(cg,a),bouquet:()=>B.spinBouquet(cg,ps)},
  bevent:{hunt:()=>B.huntOpen(cg),cops:()=>B.copsOpen(cg,ps),glam:()=>Glam.boardOpen(cg,ps),pong:()=>Glam.pongOpen(cg),panties:()=>Glam.pantiesOpen(cg),penalty:()=>B.spinPenaltyWheel(cg,a,{players:ps,exec:b})},
  event:{
   mono:()=>monoStart(cg,ps),snake:()=>snakeStart(cg,ps),lock:()=>openLock(cg,ps),
   speed:()=>startSpeed(cg,ids),golden:()=>startGolden(cg,Math.random,Date.now()),
   twist:()=>startTwist(cg,ps,Math.random,Date.now()),mbox:()=>openMysteryBox(cg,a,ps),
   audPoll:()=>openAudPoll(cg,{kind:'winner',players:ps,pids:ids}),
   missions:()=>dealMissions(cg,ps),tour:()=>tourStart(cg,ps),board:()=>boardStart(cg,ps),arena:()=>arenaStart(cg,ps),duel:()=>startDuel(cg,ps),sudden:()=>startSudden(cg,ids),gold:()=>startGold(cg),boss:()=>bossStart(cg,ps),chair:()=>M.chairIn(cg,a),roulette:()=>startRoulette(cg,ps),panel:()=>startHeistPanel(cg,a,b),radar:()=>startRadar(cg,ps),cup:()=>startCup(cg,ps),endur:()=>startEndurance(cg,ids),court:()=>courtOpen(cg)}
 }[kind];
 const next=typeof run==='function'?run():run?.[id]?.();
 if(!next||(next===cg&&kind!=='act'))throw Error('Η σκηνή δεν άνοιξε με αυτές τις συμμετοχές.');
 return next;
}
