import {titles,minimum,ready25,begin25,apply25,surface,robot25} from '../v25/games.js'
export const kinds={...titles,game:'Παιχνίδι',act:'Πράξη',card:'Κάρτα',trial:'Δοκιμασία',challenge:'Photo Challenge',duel:'Photo Duel',choose:'Choose Your Challenge',match:'Αναμέτρηση',bank:'Προσφορά Τραπεζίτη',vote:'Ψηφοφορία',show:'Παρουσίαση',news:'Ανακοίνωση',break:'Διάλειμμα',room:'Δραστηριότητα χώρου',award:'Απονομή',fork:'Multiverse',day:'Ολοκλήρωση ημέρας',box:'The Unknown Case'}
export const selectors={host:'Διοργανώτρια',player:'Παίκτρια',rival:'Αντίπαλος',group:'Παρέα',random:'Κλήρωση',banker:'Τραπεζίτης'}
export const variants={original:'Original',summer:'Summer',dual:'Dual'}
export const environments={plain:'Υπάρχον',resort:'Luxury Resort',yacht:'Private Yacht',island:'Private Island'}
export const blank=()=>({title:'',days:1,place:'plain',items:[],box:{},indoor:false})
export const photo=x=>['challenge','choose','duel'].includes(x.kind)
export const options=x=>x.kind==='choose'?x.choices||[]:x.version==='dual'?[x.original,x.summer]:[x[x.version||'original']]
export const edges=(p,x)=>x.kind==='fork'?x.routes.map(r=>r.to):[x.next||p.items[p.items.indexOf(x)+1]?.id||'end']
export function analyze(p){
 let min=0;const errors=new Set(), missing=[], map=new Map(p.items.map(x=>[x.id,x])),seen=new Set(),memo=new Map(),busy=new Set()
 if(map.size!==p.items.length||map.has('end')||p.items.some(x=>!x.id))errors.add('Μη έγκυρο ή διπλό ID σκηνής')
 if(p.box.enabled&&p.box.autoOpen&&!p.box.reveal)errors.add('Επίλεξε σκηνή αυτόματης αποκάλυψης')
 if(p.box.enabled&&p.box.initial&&(!Number.isInteger(+p.box.initial)||+p.box.initial<1))errors.add('Άκυρη αρχική θέση')
 if(p.box.enabled&&p.box.initial)min=Number(p.box.initial)||0
 if(p.box.enabled&&p.box.changes&&(!Number.isSafeInteger(+p.box.changes)||+p.box.changes<0))errors.add('Άκυρος αριθμός μεταβιβάσεων')
 if(!p.items.length)errors.add('Κενό πρόγραμμα')
 const need={roles:new Set(),props:new Set(),devices:new Set(),rooms:new Set(),images:new Set()}

 for(const [i,x] of p.items.entries()){
  const warn=t=>errors.add((i+1)+' · '+t)
  if(titles[x.kind]){
   min=Math.max(min,minimum(x))
   ready25(x).forEach(warn)
   for(const c of x.cards25||[])for(const field of ['m','t'])if(c[field])need.images.add(c[field])
  }
  if(x.caseRule&&!p.box.enabled)warn('Απαιτείται βαλίτσα')
  if(x.caseRule==='winner'&&!['duel','match'].includes(x.kind))warn('Η νικήτρια απαιτεί μονομαχία')
  if(x.caseRule==='rival')min=Math.max(min,2)
  if(x.native&&['fork','vote','choose','duel','match'].includes(x.kind))warn('Απενεργοποίησε την εκκίνηση παιχνιδιού για αυτή τη σκηνή')
  if(x.kind==='box'&&!p.box.enabled)warn('Ενεργοποίησε τη βαλίτσα')
  if(!x.title.trim())warn('Χωρίς τίτλο')
  if(p.indoor&&!x.inside)warn('Δεν έχει εγκριθεί για εσωτερικό χώρο')
  if(+x.day>p.days)warn('Ημέρα εκτός προγράμματος')
  if(x.seconds!==''&&x.seconds!=null&&(!Number.isFinite(+x.seconds)||+x.seconds<0))warn('Μη έγκυρη διάρκεια')
  if(x.kind==='fork'||x.kind==='vote'){
   if(x.routes.length<2||x.routes.some(r=>!r.label.trim()))warn('Χρειάζονται δύο ή περισσότερες επιλογές')
   if(new Set(x.routes.map(r=>r.label.trim())).size!==x.routes.length)warn('Ίδιες επιλογές')
  }
  if(x.min!==''&&x.min!=null&&(!Number.isInteger(+x.min)||+x.min<0))warn('Μη έγκυρος αριθμός παικτριών')
  if(x.kind==='choose'&&options(x).length<2)warn('Χρειάζονται δύο φωτογραφίες')
  if(x.kind==='choose'||x.version==='dual'){
   const keys=options(x).map(v=>v?.m||v?.t)
   if(new Set(keys).size!==keys.length||options(x).every(v=>v?.t)&&new Set(options(x).map(v=>v.t)).size!==keys.length)warn('Χρειάζονται διαφορετικές φωτογραφίες')
  }
  for(const v of options(x)){
   for(const k of ['points','tokens','loot'])if(v?.[k]&&!Number.isSafeInteger(+v[k]))warn('Μη έγκυρη ανταμοιβή')
   for(const k of ['m','t']){
    if(v?.[k])need.images.add(v[k])
    else if(photo(x)||x.version==='dual'||x.version==='summer'||v?.m||v?.t){
     const msg=(i+1)+' · '+(v?.label||'')+' · '+(k==='m'?'κινητό':'TV')
     missing.push(msg)
     if(!v?.m&&!v?.t)warn('Λείπει φωτογραφία '+(v?.label||''))
    }
   }
  }
  min=Math.max(min,+x.min||0,x.kind==='duel'?3:x.by==='rival'||x.kind==='match'?2:1)
  for(const k of ['roles','props','devices','rooms'])for(const val of (x[k]||'').split(','))if(val.trim())need[k].add(val.trim())
  if(x.time&&x.seconds)for(const y of p.items.slice(0,i)){
   const sec=a=>a.time.split(':').reduce((n,k)=>60*n+Number(k),0)*60
   if(y.time&&y.seconds&&+x.day===+y.day&&sec(x)<sec(y)+Number(y.seconds)&&sec(y)<sec(x)+Number(x.seconds))missing.push('Πιθανή επικάλυψη · '+y.title+' / '+x.title)
  }
  for(const id of edges(p,x))if(id!=='end'&&!map.has(id))warn('Διαδρομή χωρίς προορισμό')
 }
 function visit(id){
  if(id==='end')return [0,0,1]
  if(!map.has(id))return [null,null,0]
  if(busy.has(id)){errors.add('Κύκλος στη διαδρομή · '+map.get(id).title);return [null,null,0]}
  if(memo.has(id))return memo.get(id)
  busy.add(id);seen.add(id)
  const x=map.get(id),branches=edges(p,x).map(visit),s=x.seconds
  const times=[0,1].map(k=>s===''||s==null||!branches.length||branches.some(b=>b[k]==null)?null:+s+(k?Math.max:Math.min)(...branches.map(b=>b[k])))
  const result=[...times,branches.reduce((n,b)=>n+b[2],0)]
  busy.delete(id);memo.set(id,result);return result
 }
 const duration=visit(p.items[0]?.id)
 for(const x of p.items)if(!seen.has(x.id))errors.add('Μη προσβάσιμο · '+x.title)
 if(p.box.enabled&&p.box.reveal&&map.has(p.box.reveal)){
  const without=new Set()
  const bypass=id=>{
   if(id===p.box.reveal||without.has(id))return false
   if(id==='end')return true
   without.add(id);return map.has(id)&&edges(p,map.get(id)).some(bypass)
  }
  if(bypass(p.items[0]?.id))errors.add('Υπάρχει διαδρομή που παρακάμπτει την αποκάλυψη της βαλίτσας')
 }
 if(p.box.enabled&&p.box.reveal&&!map.has(p.box.reveal))errors.add('Λείπει η σκηνή αποκάλυψης')
 if(p.box.enabled&&!p.box.content?.trim())errors.add('Δεν ορίστηκε περιεχόμενο βαλίτσας')
 return {errors:[...errors],missing,min,need,duration}
}
export const current=s=>s.plan.items.find(x=>x.id===s.id)
const require365=(ok,t='Η ενέργεια δεν είναι διαθέσιμη')=>{if(!ok)throw Error(t)}
export function start(plan,people,now=Date.now()){
 const report=analyze(plan)
 require365(!report.errors.length,report.errors.join(' · '))
 require365(people.length>=report.min,'Απαιτούνται τουλάχιστον '+report.min+' παίκτριες')
 if(plan.box.enabled&&plan.box.initial)require365(people[Number(plan.box.initial)-1],'Δεν υπάρχει αυτή η θέση')
 const holder=people[Number(plan.box.initial)-1]?.id||''
 return {plan,people,id:plan.items[0].id,phase:'ready',turn:0,log:[],events:[],boxOn:!!plan.box.enabled,box:{holder,status:'locked',history:[]},created:now}
}
export const benefit=v=>Object.fromEntries(['points','loot','tokens'].filter(k=>+v?.[k]).map(k=>[k,+v[k]]))
export const needsOutcome=x=>x.native&&x.ref?.startsWith('trial:')||x.kind==='match'||x.caseRule==='success'||options(x).some(v=>v?.reward||Object.keys(benefit(v)).length)&&x.kind!=='duel'
export function step(prev,a,pid=null,now=Date.now(),random=Math.random){
 const s={...prev},x=current(s),host=pid===null
 const log=text=>{s.log=[{text,at:now,turn:s.turn},...s.log]}
 const person=id=>s.people.find(p=>p.id===id)
 const event=text=>{s.events=[{text,at:now},...s.events];log(text)}
 function poll(phase,choices,voters){
  require365(choices.length&&voters.length,'Δεν υπάρχουν διαθέσιμες επιλογές ή ψηφοφόροι')
  s.hidden=false;s.phase=phase;s.choices=choices;s.voters=voters;s.votes={};s.tie=null;s.turn++
 }
 function transfer(to,reason){
  const b=s.box
  require365(person(to)&&b.status!=='open','Δεν υπάρχει διαθέσιμη κάτοχος')
  if(to===b.holder)return
  s.box={...b,status:'locked',holder:to,history:[{from:b.holder,to,at:now,reason,scene:x.title},...b.history]}
  s.boxOn=true;event('The Unknown Case · Νέα κάτοχος '+person(to).name+' · '+reason)
 }
 function automatic(moment){
  const c=s.plan.box
  if(!c.enabled||s.box.status==='open')return
  const to=({player:s.player,rival:s.rival,winner:s.win,success:s.win})[x.caseRule]
  if(moment==='start'&&x.caseRule==='claim')s.box={...s.box,status:'claim'}
  if(to&&((moment==='start')===['player','rival'].includes(x.caseRule)))transfer(to,x.title+' · '+(moment==='start'?'έναρξη':'επιτυχία'))
  if(c.autoOpen&&c.reveal===s.id&&s.box.holder&&s.box.history.length>=(+c.changes||0)&&!(moment==='start'&&['winner','success'].includes(x.caseRule))){
    s.box={...s.box,status:'open'};s.boxOn=true;event('The Unknown Case · Αποκάλυψη · '+person(s.box.holder).name)
  }
 }
 function settle(id,prize){
  require365(!s.finished&&(!id||person(id)))
  s.finished=true;s.win=id||null;s.hidden=false
  const v=prize||options(x)[s.selected],delta=benefit(v)
  automatic('finish')
  if(!id){if(!titles[x.kind])event(x.title+' · Χωρίς νίκη');return}
  if(v?.reward||Object.keys(delta).length){
   const award={id,delta,text:v.reward||'',scene:x.id,key:(s.run||'sim')+':'+x.id,at:now}
   s.awards=[...(s.awards||[]),award]
   event(person(id).name+' · '+[v.reward,...Object.entries(delta).map(([k,n])=>n+' '+({points:'πόντοι',tokens:'tokens',loot:'λεία'})[k])].filter(Boolean).join(' · '))
  }
  const streak=(s.streak?.[id]||0)+1
  s.streak={...s.streak,[id]:streak}
  if(streak>1)event(person(id).name+' · '+streak+' συνεχόμενες επιτυχίες')
 }
 const ids=s.people.map(p=>p.id)
 function reveal(i){
  require365(Number.isInteger(i));const title=s.choices[i]
  require365(title!=null)
  s.result=title;s.winner=i;s.phase='result';s.voters=[];s.tie=null
  if(x.kind==='fork'&&!s.picking)s.target=x.routes[i].to
  if(s.picking)s.selected=i
  else if(x.kind==='duel'){settle(i===0?s.player:s.rival);s.streak={...s.streak,[i===0?s.rival:s.player]:0}}
  event(x.title+' · '+title)
  if(s.picking){s.phase='show';s.picking=false;s.started=now
   if(['fork','vote'].includes(x.kind))poll('vote',x.routes.map(r=>r.label),ids)
  }
 }
 if(a.op==='studio'){
  require365(x&&titles[x.kind]&&s.stage)
  apply25(s,x,a,pid,now,random)
  if(s.stage.done){
   const reward=x.cards25?.[s.stage.index]
   if(s.stage.win&&reward&&['banker','cases'].includes(x.kind))settle(s.stage.win,reward)
   else settle(s.stage.win)
  }
  return s
 }
 if(!host){
  require365(a.op==='vote'&&person(pid)&&s.turn===a.turn&&s.voters?.includes(pid)&&!Object.hasOwn(s.votes,pid)&&Number.isInteger(a.i)&&s.choices[a.i]!=null)
  s.votes={...s.votes,[pid]:a.i}
  if(Object.keys(s.votes).length===s.voters.length){
   const counts=s.choices.map((_,i)=>Object.values(s.votes).filter(v=>v===i).length)
   const top=counts.flatMap((c,i)=>c===Math.max(...counts)?[i]:[])
   if(top.length===1)reveal(top[0])
   else if(x.tie==='random')reveal(top[Math.floor(random()*top.length)])
   else {s.tie=top;s.voters=[]}
  }
  return s
 }
 switch(a.op){
 case 'go':{
  require365(x&&s.phase==='ready'&&person(a.player))
  if(['duel','match'].includes(x.kind)||(a.by||x.by)==='rival'||x.caseRule==='rival')require365(a.rival!==a.player&&person(a.rival),'Επίλεξε δύο διαφορετικές παίκτριες')
  Object.assign(s,{player:a.player,rival:a.rival,selected:0,started:now,phase:'show',picking:false,hidden:false})
  s.finished=false;s.nativeId=null;s.trialAt=null;s.win=null;s.winner=null;s.turn++
  automatic('start')
  log('Έναρξη · '+x.title)
  if(['duel','match'].includes(x.kind)){
   const pair=[a.player,a.rival].sort().join('|')
   s.matches={...s.matches,[pair]:(s.matches?.[pair]||0)+1}
   event(person(a.player).name+' / '+person(a.rival).name+' · Αναμέτρηση #'+s.matches[pair])
  }
  if(titles[x.kind]){begin25(s,x,now);break}
  if(x.kind==='box'&&s.plan.box.enabled)s.boxOn=true
  if(x.kind==='choose'||x.version==='dual'){
   s.picking=true
   const by=x.kind==='choose'?'player':a.by||x.by||'player'
   require365(Object.hasOwn(selectors,by));s.by=by
   poll('pick',options(x).map((v,i)=>v.label||String(i+1)),by==='group'?ids:by==='rival'?[a.rival]:[a.player])
   if(by==='random')reveal(Math.floor(random()*s.choices.length))
   if(['host','banker'].includes(by))s.voters=[]
  }else if(['fork','vote'].includes(x.kind))poll('vote',x.routes.map(r=>r.label),ids)
  break
 }
 case 'decide':require365(['pick','vote'].includes(s.phase)&&!s.voters.length&&(!s.tie||s.tie.includes(a.i)));reveal(a.i);break
 case 'again':require365(s.tie);poll(s.phase,s.choices,x.kind==='duel'&&!s.picking?ids.filter(id=>![s.player,s.rival].includes(id)):ids);break
 case 'outcome':{
  require365(['show','result'].includes(s.phase)&&needsOutcome(x)&&!s.finished)
  require365([s.player,null,...(x.kind==='match'?[s.rival]:[])].includes(a.winner))
  settle(a.winner)
  for(const id of [s.player,...(x.kind==='match'?[s.rival]:[])])if(id!==s.win)s.streak={...s.streak,[id]:0}
  s.result=s.win?person(s.win).name:'Χωρίς νίκη';s.phase='result';break
 }
 case 'duel':s.hidden=false;require365(x.kind==='duel'&&s.phase==='show');poll('vote',[person(s.player).name,person(s.rival).name],ids.filter(id=>![s.player,s.rival].includes(id)));break
 case 'next':{
  require365(!titles[x?.kind]||s.stage?.done,'Εκκρεμεί γύρος')
  require365(x&&(!needsOutcome(x)||s.finished),'Εκκρεμεί αποτέλεσμα')
  if(!s.target&&x?.kind==='fork')throw Error('Εκκρεμεί απόφαση')
  require365(!s.plan.box.enabled||s.plan.box.reveal!==s.id||s.box.status==='open','Η βαλίτσα εκκρεμεί')
  require365(s.phase==='result'||(s.phase==='show'&&x.kind!=='duel'))
  const id=s.target||edges(s.plan,x)[0]
  log('Ολοκλήρωση · '+x.title)
  if(id==='end'){s.boxOn=false;s.cast=null}
  Object.assign(s,{id,stage:null,by:null,trialAt:null,nativeId:null,phase:id==='end'?'end':'ready',turn:s.turn+1,player:null,rival:null,target:null,choices:[],selected:0,votes:{},voters:[],result:null,started:null,hidden:false})
  break
 }
 case 'hide':s.hidden=!s.hidden;break
 case 'box':{
  const b=s.box,c=s.plan.box
  require365(c.enabled&&b.status!=='open')
  require365(({locked:['claim','transfer','ready'],claim:['transfer','locked'],transfer:['assign','locked'],ready:['open','locked']})[b.status]?.includes(a.value))
  if(c.autoOpen&&['ready','open'].includes(a.value))require365(s.phase!=='ready'&&(!['success','winner'].includes(x.caseRule)||s.finished),'Εκκρεμεί η προγραμματισμένη αποκάλυψη')
  if(a.value==='assign')require365(person(a.to)&&a.to!==b.holder&&a.reason?.trim(),'Χρειάζεται νέα κάτοχος και αιτιολογία')
  if(['open','ready'].includes(a.value))require365(b.holder&&b.history.length>=(+c.changes||0)&&(!c.reveal||c.reveal===s.id)&&a.confirm,'Επιβεβαίωσε τους όρους αποκάλυψης στη σωστή σκηνή')
  const change=a.value==='assign'
  s.box={...b,status:change?'locked':a.value,holder:change?a.to:b.holder,history:change?[{from:b.holder,to:a.to,at:now,reason:a.reason,scene:x?.title},...b.history]:b.history}
  if(change){event('The Unknown Case · Νέα κάτοχος '+person(a.to).name);if(c.autoOpen&&s.phase!=='ready'&&c.reveal===s.id&&s.box.history.length>=(+c.changes||0)&&(!['winner','success'].includes(x.caseRule)||s.finished)){s.box={...s.box,status:'open'};event('The Unknown Case · Αποκάλυψη')}}
  s.boxOn=true;break
 }
 case 'boxDisplay':require365(s.plan.box.enabled);s.boxOn=!s.boxOn;break
 case 'history':require365(a.entries?.length);for(const e of a.entries)if(!s.seen?.[e.key]){s.seen={...s.seen,[e.key]:true};event(e.text)}break
 case 'capture':require365(a.entries?.length);for(const line of a.entries)if(!s.events.some(e=>e.text===line))event(line);break
 case 'cast':require365(s.events[a.index]&&a.text?.trim());s.cast={text:a.text,screen:a.screen,format:a.format};log('Μετάδοση · '+a.text);break
 case 'clear':s.cast=null;break
 case 'dismiss':s.events=s.events.filter((_,i)=>i!==a.index);break
 case 'stop':s.stage=null;s.phase='end';s.id='end';s.picking=false;s.cast=null;s.boxOn=false;s.voters=[];break
 default:throw Error('Άγνωστη ενέργεια')
 }
 return s
}
export function view(s,pid){
 const x=current(s),b=s.box,c=s.plan.box
 const name=id=>s.people.find(p=>p.id===id)?.name
 return {studio:x&&titles[x.kind]&&s.stage?surface(s,x,pid):null,edition:s.nativeId===x?.id&&x?(x.version==='summer'||x.version==='dual'&&s.selected===1?'summer':'winter'):null,phase:s.phase,turn:s.turn,hidden:s.hidden,started:s.started,cast:s.cast,place:s.plan.place,
 box:s.boxOn?{status:b.status,holder:name(b.holder),count:b.history.length,content:b.status==='open'?c.content:null,sound:b.status==='open'?c.sound:null,art:c.art}:null,
 title:x?.title,kind:x?.kind,day:x?.day,seconds:x?.seconds,scene:x?.scene||'e365_'+s.plan.place+'_01',player:name(s.player),rival:['duel','match'].includes(x?.kind)?name(s.rival):null,
 choices:s.choices,canVote:!!s.voters?.includes(pid)&&!Object.hasOwn(s.votes,pid),voted:Object.hasOwn(s.votes||{},pid),
 route:x?.kind==='fork'&&s.phase==='vote'?x.routes.map(r=>({label:r.label,to:x.showRoute?(s.plan.items.find(y=>y.id===r.to)?.title||'Τέλος'):null})):null,
 result:s.result,photos:x&&s.phase!=='ready'?(s.picking?options(x):[options(x)[s.selected]]).filter(Boolean):[],picking:s.picking}
}


// Keep the full history through joins. Yield one transition at a time for the UI.
export function* traverse(plan,people,commit){
 const root=start(plan,people),player=people[0].id,rival=people[1]?.id
 function choose(s,index){
  if(!s.voters.length)return step(s,{op:'decide',i:index})
  return s.voters.reduce((t,pid)=>step(t,{op:'vote',turn:s.turn,i:index},pid),s)
 }
 const stack=[{state:root,path:[],elapsed:0}]
 while(stack.length){
  const {state:ready,path,elapsed,session:previous}=stack.pop(),x=current(ready),pick=x.kind==='choose'||x.version==='dual'
  const seconds=elapsed==null||x.seconds==null||x.seconds===''?null:elapsed+(+x.seconds)
  const children=[]
  for(let i=0;i<(pick?options(x).length:1);i++){
   const open=step(ready,{op:'go',player,rival},null,Date.now(),()=>i/options(x).length)
   let shown=open.picking?choose(open,i):open
   if(titles[x.kind]){
    while(!shown.stage.done)shown=step(shown,...robot25(shown,x))
   }
   const ballot=x.kind==='duel'?step(shown,{op:'duel'}):shown
   for(let j=0;j<(ballot.phase==='vote'?ballot.choices.length:1);j++){
    const decided=ballot.phase==='vote'?choose(ballot,j):ballot
    for(const winner of needsOutcome(x)&&!decided.finished?[player,...(x.kind==='match'?[rival]:[]),null]:[undefined]){
     let t=winner===undefined?decided:step(decided,{op:'outcome',winner})
     const choice=[pick?options(x)[i]?.label:'',ballot.phase==='vote'?ballot.choices[j]:'',winner===undefined?'':t.result].filter(Boolean).join(' / ')
     const route=[...path,x.title+(choice?' ('+choice+')':'')]
     try{
      if(t.plan.box.enabled&&t.plan.box.reveal===t.id&&t.box.status!=='open'&&!t.plan.box.autoOpen){
       if(!t.box.holder){
        t=step(t,{op:'box',value:'transfer'})
        t=step(t,{op:'box',value:'assign',to:player,reason:'Simulator'})
       }
       t=step(t,{op:'box',value:'ready',confirm:true})
       t=step(t,{op:'box',value:'open',confirm:true})
      }
      let session
      if(commit){
       const result=commit(ready,t,previous)
       t=result.s;session=result.session
      }
      const next=step(t,{op:'next'})
      yield {title:x.title,choice,to:current(next)?.title||'Τέλος',state:t,session,route,seconds,done:next.phase==='end'}
      if(next.phase!=='end')children.push({state:next,session,path:route,elapsed:seconds})
     }catch(e){yield {title:x.title,choice,to:e.message,state:t,route,seconds,error:true}}
    }
   }
  }
  stack.push(...children.reverse())
 }
}
export const exercise=(plan,people)=>[...traverse(plan,people)]
