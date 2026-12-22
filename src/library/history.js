// Only timestamps on a matching game event are evidence of play.
export function collectHistory(last,records){
 function mark(key,at){
  const t=typeof at==='number'?at:Date.parse(at);
  if(Number.isFinite(t)&&t>0&&t<=Date.now()+60000&&t>(last.get(key)||0))last.set(key,t);
 }
 for(const rec of records){
  const s=rec.state,c=s?.mg?.cg||{};
  if(!s||s.rehearsal||s.mg?.rehearsal||rec.rehearsal||rec.sessionCode==='SIM17')continue;
  const format=c.bach?'bach':c.vip?'vip':c.format;
  mark('route:'+format,c.startedAt);
  mark('act:'+c.format+'_'+c.act,c.actStartedAt);
  const event=(kind,v,id=v?.id)=>{if(id)mark(kind+':'+id,v?.at)};
  for(const g of c.cgamesPlayed||[])event('game',g);
  for(const g of c.vcardsPlayed||[])event(g.id?.startsWith('bd_')?'bachdeck':'deck',g);
  for(const [kind,k] of Object.entries({game:'cgame',trial:'trial',card:'card',special:'xgame',girls:'gg',team:'tt',mini:'mini',party:'party',new:'ng'}))event(kind,c[k]);
  event('wheel',c.wheel,c.wheel?.itemId);event('box',c.tbox,c.tbox?.box);event('bank',c.tbank,c.tbank?.offer);
  event('event',c.dgame,c.dgame?.kind==='hpanel'?'panel':c.dgame?.kind);
  event('event',c.lock,'lock');
  event('battle',c.battle,c.battle?.kind);
  for(const id of ['dond','tod','beerpong','guess'])event('main',c[id==='beerpong'?'bp':id],id);
  for(const id of ['mono','snake','speed','golden','twist','mbox','audPoll','board','arena','sudden','cup','tour','duel','boss','chair','court','gold','endur'])event('event',c[id],id);
  const b=c.bach,l=b?.live;
  if(l?.ref)event(({trial:'btrial',scene:'night',dilemma:'dilemma',karaoke:'karaoke'})[l.kind]||'bach',l,l.ref);
  if(c.finaleAt)mark('finale:finale',c.finaleAt);
  for(const t of [s.tower,...(s.tower?.lanes||[])]){
   if(!t)continue;
   mark('route:tower',t.at);
   for(const id of t.cards||[])mark('tower:'+id,t.at);
  }
  const f=s.factory;
  if(f?.game?.id)mark('factory:'+f.game.id,f.started||f.at||f.startedAt);
 }
 return last;
}
