import {ROULETTE_TESTS,RADAR_MISSIONS} from '../lib/digitalGames.js';
import {MONO_BOARD,MONO_CHANCE,MONO_CHEST,MONO_CONT,MONO_ROUNDS,SNAKE_CONT,SNAKE_WIN_POINTS,LADDERS,SNAKES} from '../lib/boardGames.js';
import {LK_DECK} from '../data/modes/lockdown.js';
import {SPEED_CMDS} from '../lib/speedRound.js';
import {GOLDEN_QS,GOLDEN_SECS,GOLDEN_POINTS,TWISTS} from '../data/modes/showExtras11.js';
import {MBOX_KINDS,MBOX_MISSIONS} from '../lib/mysteryBox.js';
import {CONTINENTS,FORMATS,FINAL_BOXES,MOVIE_MISSIONS} from '../data/modes/campaignContent.js';
import {gamesForAct,GAME_GROUPS} from '../data/modes/continentGames.js';
import {CARD_KINDS} from '../data/modes/v21Cards.js';
import {DOND_BOXES,DOND_ROUNDS,GAMES,GUESS_ITEMS} from '../data/modes/movieGames.js';
import {GIRLS_GAMES} from '../data/modes/girlsGames.js';
import {TEAM_TRIALS,TEAM_BOXES,BANKER_OFFERS} from '../data/modes/teamTrials.js';
import {NEW_GAMES,SPIN_CARDS,MOLE_TRAPS,CHAIN_RINGS} from '../data/modes/newGames.js';
import {ARENA_CARDS,ARENA_ORDERS} from '../data/modes/slotArena.js';
import {BOARD_SQUARES} from '../data/modes/movieBoard.js';
import {VILLA_QUESTIONS,VILLA_DARES} from '../data/modes/villaContent.js';
import {MINI_GAMES} from '../lib/miniGames.js';
import {BATTLES,BATTLE_PRIZE,BOSS_SECS,MISSIONS} from '../lib/partyExtras.js';
import {PROP_LABEL,propForTrial,propForWheelItem} from '../data/modes/penaltyProps.js';
import * as B from '../data/bachelorette.js';
import {presets} from '../experience/practice.js';
import {floors,byId} from '../tower/core.js';

export const fold=x=>String(x??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ς/g,'σ');
export const formats={quick:'Μία βραδιά',h48:'48 ώρες',h72:'72 ώρες',vip:'VIP',bach:'Bachelorette'};
export const continents=CONTINENTS;
const kinds={game:'Παιχνίδια',trial:'Δοκιμασίες',card:'Κάρτες Ταινίας',deck:'Τράπουλα',wheel:'Τροχοί',special:'Ειδικά παιχνίδια'};
const groups=Object.fromEntries(GAME_GROUPS);
const std=['quick','h48','h72'];
export function catalog(scenes,factory=[],overrides={}){
 const out=[];
 function add(kind,d,category,extra={}){
  const roles=d.roles&&typeof d.roles==='object'?Object.values(d.roles):[];
  const required=roles.filter(r=>!r.optional).length;
  const min=extra.min??d.min??(required||((d.vs||d.pair)?2:null));
  const links=extra.conts||d.conts||[d.cont].filter(Boolean);
  const acts=[];
  if(!extra.route&&!['tower','factory'].includes(kind)){
   for(const format of extra.formats||std){
    const base=FORMATS[format==='bach'||format==='vip'?'quick':format];
    base.acts.forEach((act,i)=>{
     if(extra.indexAct!=null&&i!==extra.indexAct)return;
     if(kind==='game'&&!gamesForAct(act.continent,base.id,i).some(g=>g.id===d.id))return;
     if(kind!=='game'&&links.length&&!links.includes(act.continent))return;
     acts.push({format,i,cont:act.continent,title:act.title});
    });
   }
  }
  const title=extra.title||d.title||d.name||d.label||d.id;
  const conts=[...new Set([...links,...(kind==='game'||extra.indexAct!=null?acts.map(a=>a.cont):[])])];
  const prop=kind==='trial'?propForTrial(d.id):kind==='wheel'?propForWheelItem(d.id,extra.wheel):null;
  const needs=[...new Set([...(Array.isArray(d.needs)?d.needs:[]),prop?.kind,...(extra.needs||[])].filter(Boolean).map(k=>PROP_LABEL[k]||B.LIMITS.find(l=>l.id===k)?.label||k))];
  const row={key:kind+':'+d.id,kind,d,title,category,conts,acts,roles,needs,min,seconds:d.secs||null,cards:d.card?[d.card]:[],...extra};
  row.search=fold([title,category,d.id,d.name,d.desc,d.text,d.description,...row.cards.flatMap(c=>[c.id,c.title,c.t,c.label,c.text,c.cmd,typeof c==='string'?c:'']),...roles.map(r=>r.label||r)].join(' '));
  out.push(row);
 }
 for(const [id,title] of Object.entries(formats)){
  const f=FORMATS[id]||FORMATS.quick;
  add('route',{id,title,text:f.text},'Πλήρεις διαδρομές',{route:id,min:2,seconds:f.minutes*60,cards:f.acts});
  if(FORMATS[id])f.acts.forEach((a,i)=>add('act',{...a,id:id+'_'+i},'Πράξεις',{title:(i+1)+'. '+a.title,indexAct:i,formats:[id],cards:[...gamesForAct(a.continent,id,i),...MOVIE_MISSIONS.filter((_,idx)=>idx%f.acts.length===i)]}));
 }
 scenes.forEach(({kind,d,w,title},index)=>{
  const item=d||{id:kind,title};
  const category=kind==='game'?groups[d.group]:kind==='wheel'?w.name:kinds[kind];
  add(kind,item,category||'Σκηνές Ταινίας',{index,wheel:w?.id,title:item.title||title,
   ...(kind==='deck'?{deckKind:CARD_KINDS[d.kind]}:{}),
   ...(kind==='finale'?{cards:FINAL_BOXES.map(n=>({title:'Κουτί',points:n}))}:{}),
   ...(kind==='active'?{cards:BOARD_SQUARES}:{})});
 });
 for(const d of GAMES.filter(g=>g.id!=='gg'))add('main',d,'Κεντρικά παιχνίδια',{
  min:d.id==='beerpong'?2:1,cards:({tod:[...VILLA_QUESTIONS,...VILLA_DARES],guess:GUESS_ITEMS,dond:DOND_BOXES})[d.id]||[],
  ...(d.id==='dond'?{detail:'Άνοιγμα κουτιών ανά γύρο · '+DOND_ROUNDS.join(' / ')+' · 30″ ανά προσφορά'}:{})});
 for(const d of GIRLS_GAMES)add('girls',d,'Παιχνίδια παρέας',{min:2,maxPlayers:8,cards:d.rounds.flatMap(r=>r.cards||[])});
 for(const d of NEW_GAMES)add('new',d,'Κεντρικά παιχνίδια',{min:d.id==='mole'?3:2,cards:({spin:SPIN_CARDS,mole:MOLE_TRAPS,chain:CHAIN_RINGS})[d.id]});
 for(const d of MINI_GAMES)add('mini',d,'Παιχνίδια κινητού',{min:1});
 for(const d of MINI_GAMES)add('party',d,'Κινητά · Όλες μαζί',{min:2,detail:'Μπόνους νίκης +1'});
 for(const d of Object.values(BATTLES))add('battle',d,'Αναμετρήσεις',{min:2,detail:'Βαθμοί βάθρου · '+BATTLE_PRIZE.join(' / ')});
 for(const [kind,items,category] of [['team',TEAM_TRIALS,'Ομαδικές δοκιμασίες'],['box',TEAM_BOXES,'Μυστικό κουτί'],['bank',BANKER_OFFERS,'Ομαδικός Τραπεζίτης']])
  for(const d of items)add(kind,d,category,{min:2});
 for(const [id,title,cards=[],min,extra={}] of [
  ['mono','Μονόπολη',[...MONO_BOARD,...MONO_CHANCE,...MONO_CHEST],2,{conts:[MONO_CONT],detail:MONO_ROUNDS+' γύροι ζαριών ανά παίκτρια · αγορά ηπείρων, τύχη και ταμείο.'}],
  ['snake','Φιδάκι',Object.entries({...LADDERS,...SNAKES}).map(([x,y])=>x+' → '+y),2,{conts:[SNAKE_CONT],detail:'Σκάλες και φίδια · τερματισμός +'+SNAKE_WIN_POINTS}],
  ['lock','Lockdown & Heels',LK_DECK,3,{maxPlayers:12,conts:['lockdown']}],
  ['speed','Γύρος ταχύτητας',SPEED_CMDS,1,{seconds:60,detail:'10 εντολές × 6″ · +1 για κάθε έγκαιρη ολοκλήρωση.'}],
  ['golden','Χρυσή ερώτηση',GOLDEN_QS,1,{seconds:GOLDEN_SECS,detail:'Σωστή απάντηση · +'+GOLDEN_POINTS}],
  ['mbox','Mystery Box',[...MBOX_KINDS,...MBOX_MISSIONS]],['audPoll','Ψηφοφορία θεατών',[],2],
  ['twist','Ανατροπές ηπείρων',Object.values(TWISTS).flat(),null,{conts:Object.keys(TWISTS)}],
  ['missions','Προσωπικές αποστολές',MISSIONS,2],['tour','Τουρνουά',[],2],['board','Ταμπλό Ταινίας',BOARD_SQUARES],['arena','Slot Arena',[...ARENA_CARDS,...ARENA_ORDERS],2,{maxPlayers:8}],
  ['duel','Μονομαχία φιναλίστ',[],2],['sudden','Sudden Death',[],2],['gold','Χρυσή Βαλίτσα'],['boss','Ομαδικό Boss',[],2,{seconds:BOSS_SECS}],
  ['chair','Καρέκλα',[],1,{seconds:60}],['roulette','Ρουλέτα εντολών',ROULETTE_TESTS,2],['panel','Πάνελ ληστείας',[],2],['radar','Νυχτερινό ραντάρ',RADAR_MISSIONS],
  ['cup','Τελικό τουρνουά',[],4,{formats:['h48','h72']}],['endur','Δοκιμασία αντοχής',[],1,{formats:['h48','h72'],detail:'60″ × ημέρα'}],
  ['court','Δικαστήριο ημέρας',[],null,{formats:['h48','h72']}]
 ])add('event',{id,title},extra.formats?'Μαραθώνιοι':'Γεγονότα Ταινίας',{cards,min,...extra});
 for(const [kind,items,label,score] of [
  ['bach',B.GAMES,'Παιχνίδια'],['bachdeck',B.BACH_DECK,'Τράπουλα'],['dilemma',B.DILEMMAS,'Διλήμματα',B.DILEMMA_SCORE],
  ['night',B.NIGHT_SCENES,'Νυχτερινές σκηνές',B.NIGHT_SCORE],['btrial',B.ALL_TRIALS,'Δοκιμασίες',B.TRIAL_SCORE],
  ['karaoke',B.KARAOKE,'Καραόκε',B.KARAOKE_SCORE],['bride',B.BRIDE_CARDS,'Κάρτες νύφης'],['bvote',B.PARTY_VOTES,'Ψηφοφορίες']
 ])for(const d of items)add(kind,d,'Bachelorette · '+label,{formats:['bach'],score,...(d.id==='who_said'?{min:2}:{}),
   cards:({bouquet:B.BOUQUET_PRIZES,oath:B.OATHS,groom_or_ex:B.GROOM_OR_EX})[d.id]||[]});
 for(const [id,title,cards] of [['hunt','Κυνήγι',B.HUNT.rounds],['cops','Κλέφτρες & Αστυνόμοι',B.COPS.rounds],['glam','Glam Party · Ταμπλό'],['pong','Glam Party · Pong'],['panties','Glam Party · Μαντεψιά'],['penalty','Τροχός Bachelorette',B.PENALTY_WHEEL]])
  add('bevent',{id,title},'Bachelorette · Παιχνίδια',{formats:['bach'],cards:Array.isArray(cards)?cards:[]});
 for(const [id,title] of Object.entries({tower:'The Black Tower',cards:'Black Tower · 120 κάρτες',...presets,villa:'Living Villa'}))
  add('route',{id,title},['tower','cards','parallel','roulette','collapse'].includes(id)?'Black Tower':'Εμπειρίες',{route:id,...(['parallel','casting'].includes(id)?{min:2}:{})});
 for(const d of Object.values(byId))add('tower',{...d,...overrides.towerText?.[d.id],id:d.id},'Black Tower · '+floors[d.floor].name,{route:'cards',detail:floors[d.floor].unit});
 for(const g of factory)if(g&&g.id&&Array.isArray(g.cards))add('factory',g,'Game Factory',{route:g.kind,seconds:g.seconds,maxPlayers:g.max,cards:g.cards});
 return out;
}
