import { ranking } from './campaignEngine.js';
import { sessionNow } from './sessionClock.js';
import { timerLeft } from './modeTimer.js';

const minute = 60000;
const names = (p) => String(p?.name || 'Παίκτρια').slice(0,30);
const stages = ['card','trial','cgame','mini','ng','dgame','teamTrial','wheel'];
const stageId = item => item?.id || item?.kind || item?.wheelId;
const uniqueLeader = list => list.length > 1 && list[0].score > list[1].score ? list[0].id : null;
const tight = list => list.length >= 3 && list[0].score > 0 && list[0].score-list[2].score <= 2;
const roster = (cg, players) => ranking(cg,players.filter(p=>cg.players?.[p.id]));

// Called by the writer of the session. Replaying a snapshot on a TV never creates an event.
export function trackShow(prev, next, players, now=sessionNow()) {
  if (!next || next === prev) return next;
  if (next.status !== 'active') return next.desk?.news ? {...next,desk:{...next.desk,news:null}} : next;
  const before = prev?.startedAt === next.startedAt ? prev : null;
  const fresh = before?.status !== 'active' || before.act !== next.act;
  const d = before?.desk || {};
  const history = {...d.history}, last = fresh ? {} : {...d.last}, games = {...d.games};
  let progress = fresh ? now : d.progress || now;
  const record = (key, item) => {
    const id = stageId(item);
    const old = before?.[key];
    if (!id || (stageId(old) === id && item.at === old?.at && item.pid === old?.pid)) return;
    progress = now;
    const token = key + '/' + id;
    games[token] = (games[token] || 0)+1;
    const ids = new Set([item.pid,item.pid2,...Object.values(item.roles || {})]);
    for (const pid of ids) {
      if (!pid || !next.players?.[pid]) continue;
      last[pid] = now;
      if (key === 'card' || key === 'trial') {
        const prior = history[pid]?.[token];
        history[pid] = {...history[pid], [token]:{n:(prior?.n||0)+1,at:now,act:next.act||0}};
      }
    }
  };
  stages.forEach(k=>record(k,next[k]));
  if (next.game && next.game !== before?.game && typeof next.game === 'string') {
    const key = 'game/'+next.game;
    games[key]=(games[key]||0)+1;
    progress=now;
  }
  for(const entry of next.ledger||[]) {
    if (entry.no === before?.ledger?.[0]?.no) break;
    if (entry.pid) last[entry.pid] = progress = now;
  }
  for(const pid of Object.keys(next.votes?.ballots||{})) {
    if (next.votes.ballots[pid] != null && before?.votes?.ballots?.[pid] !== next.votes.ballots[pid]) last[pid]=progress=now;
  }
  const rank = roster(next,players);
  const leader = uniqueLeader(rank);
  const changed = leader !== d.leader;
  const close = tight(rank);
  const correction = before?.ledgerN !== next.ledgerN && (next.ledger?.[0]?.rev || next.ledger?.[0]?.why?.includes('Αναίρεση'));
  let news = fresh || correction || changed || (d.news?.kind==='tight' && !close) ? null : d.news;
  let lastNews = d.lastNews || 0;
  if (!fresh && !correction && (!lastNews || now-lastNews>=45000)) {
    const lost = rank.find(p=>p.id===d.leader);
    const mins = Math.floor((now-d.since)/minute);
    if (changed && leader && lost && d.leader) {
      news={kind:'lead',at:now,text:names(lost)+' έχασε την κορυφή'+(mins>0?' μετά από '+mins+(mins===1?' λεπτό':' λεπτά'):'')+'. Πρώτη τώρα η '+names(rank[0])+'!'};
    } else if (close && !d.close) {
      const group = rank.filter(p=>rank[0].score-p.score<=2);
      const gap = rank[0].score-group.at(-1).score;
      news={kind:'tight',at:now,text:group.length+' παίκτριες '+(gap?'στην κορυφή με διαφορά '+gap+(gap===1?' πόντου':' πόντων'):'ισοβαθμούν στην πρώτη θέση')+'!'};
    }
    if (news?.at===now) lastNews=now;
  }
  return {...next,desk:{history,games,last,progress,leader,close,news,lastNews,
    start:fresh?now:d.start||now, since:fresh||changed?now:d.since||now}};
}

export function suggestShow(cg,players,timer,now=sessionNow()) {
  if (cg?.status!=='active' || cg.finalLock) return null;
  const d=cg.desk||{};
  const rank=roster(cg,players);
  const start=d.start||cg.actStartedAt||now;
  const idle=rank.map(p=>({p,mins:Math.floor((now-(d.last?.[p.id]||start))/minute)})).sort((a,b)=>b.mins-a.mins)[0];
  const gap=rank.length>1 ? rank[0].score-rank[1].score : 0;
  const quiet=Math.floor((now-(d.progress||start))/minute);
  const left=timer ? Math.ceil(timerLeft(timer,now)/60) : null;
  const frequent=Object.entries(d.games||{}).filter(([k])=>!/^card|^trial/.test(k)).sort((a,b)=>b[1]-a[1])[0];
  const planned=Number(cg.plan?.acts?.[cg.act||0]?.minutes);
  const overdue=planned>0 && now-start>=planned*minute;
  const hint = left!=null && left<=10 ? 'Κλείσε την τρέχουσα δράση και πέρασε στην τελική ψηφοφορία.'
    : overdue || quiet>=5 ? 'Η πράξη καθυστερεί. Πρότεινε μία Χρυσή Ερώτηση και μετά κλείσιμο πράξης.'
    : idle?.mins>=4 ? 'Δώσε την επόμενη κάρτα στην '+names(idle.p)+' · '+idle.mins+'′ εκτός δράσης.'
    : gap>=8 ? 'Προβάδισμα '+gap+' πόντων. Πρότεινε μονομαχία στις δύο πρώτες.'
    : frequent?.[1]>=3 ? 'Άλλαξε παιχνίδι. Το ίδιο έχει εμφανιστεί '+frequent[1]+' φορές.'
    : null;
  return {hint,left,gap,quiet,idle,frequent};
}

export function resumeDesk(d,elapsed) {
  if (!d) return d;
  const shift = at => at ? at+elapsed : at;
  return {...d,news:null,since:shift(d.since),start:shift(d.start),progress:shift(d.progress),
    last:Object.fromEntries(Object.entries(d.last||{}).map(([k,v])=>[k,shift(v)]))};
}
export function flashFor(state,now=sessionNow()) {
  const cg=state.mg?.cg;
  if (state.stopActive || state.mg?.stop || state.suiteStop) return null;
  const manual=state.breaking;
  if (manual?.text && now>=manual.at && now-manual.at<20000) return manual;
  const flash=cg?.desk?.news;
  return cg?.status==='active' && !state.autoNewsOff && flash && now>=flash.at && now-flash.at<12000 ? flash : null;
}
