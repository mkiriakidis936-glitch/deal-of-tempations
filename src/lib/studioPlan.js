import { CONTINENTS, FORMATS, TRIALS } from '../data/modes/campaignContent.js';
import { ALL_GAMES } from '../data/modes/continentGames.js';
import { TEAM_TRIALS, TEAM_BOXES, BANKER_OFFERS } from '../data/modes/teamTrials.js';
import { MINI_GAMES, startMini } from './miniGames.js';
import { startTeamTrial, teamsOf, openTeamBox, bankerOffer } from './teamGames.js';
import { cgameActive, startContGame } from './continentGames.js';
import { startTrial } from './campaignEngine.js';
import { autoPlan } from './nightFlow.js';
import { startSpeed } from './speedRound.js';
import { startGolden, startTwist, goldenOpen } from './showExtras11.js';

export const studioPlan = format => {
  const plan = autoPlan(format);
  return {...plan, studio:true, auto:false, acts:plan.acts.map(a=>({...a, games:[], trials:[], events:[], speed:false, boxes:[], teams:[], offers:[]}))};
};
export function moveAct(plan,from,to) {
  const acts = [...plan.acts];
  if (!acts[from] || !acts[to] || from===to) return plan;
  acts.splice(to,0,acts.splice(from,1)[0]);
  return {...plan,acts};
}
export const minutesOf = plan => plan.acts.reduce((sum,a)=>sum+Number(a.minutes),0);
export const groups = () => ({
  minis:['Παιχνίδια κινητού',MINI_GAMES],
  games:['Παιχνίδια ηπείρων',ALL_GAMES],
  trials:['Ατομικές δοκιμασίες',TRIALS.filter(t=>!t.pair && !t.executors && !t.needsBare)],
  teams:['Ομαδικά παιχνίδια',TEAM_TRIALS],
  events:['Γεγονότα',[{id:'golden',title:'Χρυσή ερώτηση'},{id:'twist',title:'Γεγονός ηπείρου'},{id:'speed',title:'Γύρος ταχύτητας'}]],
  boxes:['Κουτιά ομάδων',TEAM_BOXES], offers:['Προσφορές Banker',BANKER_OFFERS],
});
export const gameTitle = item => item?.title || item?.name || item?.id || 'Άγνωστο';
export function selections(act) {
  return Object.entries(groups()).flatMap(([kind,[label,list]])=>(act[kind] || []).map(id=>({kind,label,id,item:list.find(x=>x.id===id)})));
}
const rolesFor = item => Object.keys(item.roles || {}).filter(k=>!item.roles[k].optional);
export function planIssues(plan, count) {
  if (!FORMATS[plan?.format] || !plan?.acts?.length) return ['Λείπει η ροή της βραδιάς.'];
  const issues=[];
  plan.acts.forEach((act,i)=>{
    const add = text => issues.push('Πράξη '+(i+1)+' · '+text);
    if (!CONTINENTS.some(c=>c.id===act.continent)) add('Άγνωστη ήπειρος');
    if (!Number.isInteger(+act.minutes) || +act.minutes<1 || +act.minutes>600) add('Διάρκεια από 1 έως 600 λεπτά');
    for (const {kind,id,item} of selections(act)) {
      if (!item) add('Λείπει το στοιχείο '+id);
      else if (count && kind==='games' && rolesFor(item).length>count) add(gameTitle(item)+' · χρειάζεται '+rolesFor(item).length+' παίκτριες');
    }
  });
  return issues;
}
export function runSelection(cg, kind, id, players, pid, team) {
  if (!cg || cg.status!=='active' || cg.finalLock || cg.votes?.open || cg.game || cg.pause || cg.mini || cg.tt || cg.speed || cg.tbank || cg.tbox ||
      (cg.trial && !cg.trial.done) || (cg.wheel && !cg.wheel.done) || cgameActive(cg) || goldenOpen(cg)) return cg;
  const act=cg.plan?.acts?.[cg.act || 0];
  const item=act && selections(act).find(x=>x.kind===kind && x.id===id)?.item;
  const ids=players.map(p=>p.id).filter(k=>cg.players?.[k]);
  if (!item || !ids.length) return cg;
  if (kind==='events') return id==='golden' ? startGolden(cg) : id==='twist' ? startTwist(cg,players) : startSpeed(cg,ids);
  if (kind==='teams') return item.byTeam && !teamsOf(cg).length ? cg : startTeamTrial(cg,id,ids);
  if (kind==='offers') return bankerOffer(cg,team,id);
  if (kind==='boxes') return openTeamBox(cg,team,id);
  if (!ids.includes(pid)) return cg;
  if (kind==='trials') return startTrial({...cg,card:null},id,pid);
  if (kind==='minis') return startMini(cg,id,pid);
  const order=[pid,...ids.filter(k=>k!==pid)];
  const roles=Object.fromEntries(rolesFor(item).map((role,i)=>[role,order[i]]));
  return startContGame(cg,id,roles,players);
}
export function buildCustom(draft,id) {
  const title=draft.title.trim(), text=draft.text.trim(), secs=Number(draft.secs);
  const valid=(n,min,max)=>String(n).trim()!=='' && Number.isInteger(+n) && +n>=min && +n<=max;
  if (!title || !text || !valid(draft.secs,10,3600)) throw new Error('Συμπλήρωσε τίτλο, οδηγίες και χρόνο 10–3600 δευτερόλεπτα.');
  if (draft.kind==='custom_team') {
    if (!valid(draft.bonus,0,20)) throw new Error('Μπόνους από 0 έως 20.');
    return {id,title,secs,icon:'🎯',tv:text,play:draft.play.trim() || text,bonus:+draft.bonus,score:'Επιτυχία +3 · Μπόνους έως +'+draft.bonus,wheels:String(draft.wheel),vote:!!draft.vote};
  }
  if (![draft.win,draft.lose].every(n=>valid(n,0,100))) throw new Error('Πόντοι από 0 έως 100.');
  return {id,title,text,secs,icon:'🎯',winPoints:+draft.win,losePoints:+draft.lose};
}
