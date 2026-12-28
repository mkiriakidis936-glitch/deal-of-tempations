export const titles={heist:'The Heist',court:'The Courtroom',board:'The Human Board',files:'The Detective Files',shot:'The Perfect Shot',cases:'Photo Suitcases',banker:'Photo Banker',cinema:'The Cinematic Photo Show',pano:'Panoramic Experience',compare:'The Real vs Original'}
export const styles=['Opening Credits','Chapter Intro','Dramatic Reveal','Split Screen','Photo Wall','Camera Movement','Before & After','Coming Up','Previously','End Credits']
export const layouts=['Μία TV','Δύο TV','Τρεις TV','Panorama','Comparison','Synchronized']
export const tiles=['Κάρτα','Φωτογραφία','Αναμέτρηση','DEAL','Τραπεζίτης','Τροχός','Ομάδα','Διασταύρωση','Ανταμοιβή','Τερματισμός']
const file=(key,name,question,clues,choices,answer,why)=>({key,name,question,clues,choices,answer,why})
export const cases=[
 file('diamond','The Missing Diamond','Πού έκρυψαν το διαμάντι;',['Η προθήκη είναι άδεια.','Στο κούμπωμα βρέθηκε μπλε μεταξωτή ίνα.','Η επιμελήτρια είχε αφήσει το φουλάρι της στην καρέκλα.','Η φύλακας φορούσε πράσινο βαμβακερό γάντι.','Η πλαϊνή έξοδος παρέμεινε σφραγισμένη.','Ο καθρέφτης δείχνει την καρέκλα.','Η τσάντα είναι δερμάτινη και άθικτη.'],['Στο γάντι','Στο φουλάρι','Στην τσάντα'],1,'Η ίνα ταιριάζει με τη σκισμένη μεταξωτή ραφή. Μέσα της βρέθηκε το διαμάντι.'),
 file('room','Room 307','Με τι μεταφέρθηκε το χαμένο κλειδί;',['Το δωμάτιο βρέθηκε τακτοποιημένο.','Ο πηλός στο κατώφλι σχηματίζει τόξο.','Ο αχθοφόρος πέρασε με λασπωμένες μπότες.','Η επισκέπτρια είχε καθαρά παπούτσια.','Το κλειδί έχει ένα μεταλλικό φεγγάρι.','Στον τροχό του καροτσιού βρέθηκε ο ίδιος πηλός.','Ακούστηκε μεταλλικός ήχος όταν κουνήθηκε ο σάκος.'],['Στις μπότες','Στο παπούτσι','Στον σάκο του καροτσιού'],2,'Το τόξο ήταν ίχνος του τροχού. Το κλειδί βρέθηκε στα λινά.'),
 file('invite','The Last Invitation','Ποιο εργαλείο χρησιμοποιήθηκε για το δεύτερο αντίτυπο;',['Η οικοδέσποινα έστειλε μόνο μία πρόσκληση.','Το αποτύπωμα έχει πέντε ακτίνες.','Στο γραφείο υπάρχει ορειχάλκινη σφραγίδα.','Η σφραγίδα με το φεγγάρι είναι καθαρή.','Στο μανίκι βρέθηκε μοβ κερί.','Το κερί βρισκόταν δίπλα στο μελανοδοχείο.','Πίσω του υπάρχει κρυφό συρτάρι.'],['Η σφραγίδα με αστέρι','Η ημισέληνος','Το μελανοδοχείο'],0,'Το δεύτερο αντίτυπο στο συρτάρι είχε το ίδιο αστέρι.'),
 file('train','Midnight Express','Από πού προήλθε το κόκκινο πιόνι;',['Το κουπέ βρέθηκε άδειο.','Στο κάθισμα έμεινε ένας κόκκινος ίππος.','Στην τραπεζαρία λείπει ένας ίππος.','Το ιβουάρ σετ είναι πλήρες.','Ο επιβάτης είχε παραγγείλει καφέ.','Το πουγκί μεταφοράς έχει κόκκινη τσόχα.','Ο συνοδός το βρήκε δίπλα στο κουδούνι του.'],['Από το ιβουάρ σετ','Από το σετ της τραπεζαρίας','Από τις αποσκευές του συνοδού'],1,'Η μορφή και η βάση ταιριάζουν με το σετ της τραπεζαρίας.'),
 file('case','The Stolen Suitcase','Ποια διαδρομή ακολούθησε η βαλίτσα;',['Η βάση στο πλατό έμεινε κενή.','Βρέθηκε λουρί με τριγωνική αγκράφα.','Το καρότσι φέρει αντίστοιχο εξάρτημα.','Η βαλίτσα της εισόδου έχει στρογγυλά κουμπώματα.','Οι χαρακιές σταματούν στην κουρτίνα.','Το πέρασμα οδηγεί στα κοστούμια.','Κάτι φαίνεται πίσω από το παλτό.'],['Έξοδος κοινού','Γραφείο παραγωγής','Καρότσι και βεστιάριο'],2,'Οι χαρακιές και οι τριγωνικοί σύνδεσμοι οδηγούν στην κρυμμένη βαλίτσα.'),
 file('villa','The Secret of the Villa','Ποιο έπιπλο κρύβει το κειμήλιο;',['Η τελευταία επιστολή αναφέρει τη βιβλιοθήκη.','Μέσα σε βιβλίο βρέθηκε μικρό φύλλο ελιάς.','Στο ξύλινο ερμάριο υπάρχει αντίστοιχη εσοχή.','Το άλλο συρτάρι φέρει τριαντάφυλλο.','Μια παλιά εικόνα δείχνει το ερμάριο.','Το φως δείχνει την εσοχή.','Το κρυφό συρτάρι άνοιξε.'],['Το ερμάριο με την ελιά','Η συρταριέρα με το ρόδο','Το αναλόγιο'],0,'Το μενταγιόν φέρει το ίδιο έμβλημα με το ερμάριο.')]
export const roles={heist:['Συντονισμός','Πλοήγηση','Εξοπλισμός','Παρατήρηση'],court:['Δικαστής','Κατηγορούμενη','Υπεράσπιση','Κατηγορούσα αρχή','Μάρτυρας','Ένορκος']}
export const stages={
 heist:['Επιλογή στόχου','Κατανομή ρόλων','Συγκέντρωση εξοπλισμού','Ψηφιακός συναγερμός','Χρηματοκιβώτιο','Διανομή λείας','Απόδραση'],
 court:['Υπόθεση','Κατηγορητήριο','Ρόλοι','Τεκμήρια','Καταθέσεις','Αντεξέταση','Αγορεύσεις','Μυστική ψηφοφορία','Ετυμηγορία','Εφαρμογή'],
 board:['Μετακίνηση','Εκτέλεση θέσης'],files:['Έρευνα','Εξιχνίαση','Λύση'],shot:['Φωτογραφία αναφοράς','Αναπαράσταση','Ψηφοφορία','Αποτέλεσμα'],cases:['Βαλίτσες','Αποκάλυψη'],banker:['Προσφορές','Απόφαση'],compare:['Original × Our Version'],cinema:styles,pano:layouts}
export const pad=n=>String(n).padStart(2,'0')
export const task=x=>x.story||cases[0]
export const minimum=x=>x.kind==='board'?Math.max(1,...(x.cards25||[]).filter(v=>v.ref&&!v.closed&&v.auto!==false).map(v=>Number(v.min)||1)):x.kind==='court'?6:x.kind==='heist'?2:x.kind==='shot'?2:1
export const base25=kind=>({cards25:kind==='cases'?Array.from({length:16},(_,i)=>({label:'Βαλίτσα '+(i+1)})):kind==='board'?tiles.map((label,i)=>({label,tile:i,to:i===7?10:undefined})):kind==='banker'?[{label:'Α'},{label:'Β'}]:[],style:0,order:'1,2,3',track:1,...(kind==='files'?{story:cases[0]}:{})})
export const ready25=x=>{
 const a=x.cards25||[],errors=[]
 if(x.kind==='files'){
  const d=task(x)
  if(!d.question||!d.clues.length||d.clues.some(c=>!c)||!d.choices[d.answer]||d.choices.length<2||new Set(d.choices).size!==d.choices.length)errors.push('Συμπλήρωσε υπόθεση, στοιχεία και λύση')
 }
 if(x.kind==='court'&&!x.brief?.trim()&&!x.fromLog)errors.push('Επίλεξε υπόθεση ή γεγονός παρτίδας')
 if(x.kind==='board'){
  if(a.length<2||a.at(-1)?.tile!==9||a.at(-1)?.closed)errors.push('Χρειάζεται τελική θέση τερματισμού')
  if(a.some((v,i)=>v.tile===7&&(!Number.isInteger(+v.to)||+v.to<=i+1||+v.to>a.length||a[+v.to-1]?.closed)))errors.push('Διασταύρωση χωρίς επόμενη θέση')
 }
 if(['banker','cases'].includes(x.kind)&&!a.some(v=>v.m||v.t))errors.push('Σύνδεσε τουλάχιστον μία φωτογραφία')
 if(['shot','compare','cinema'].includes(x.kind)&&!a.some(v=>v.m||v.t))errors.push('Λείπει η φωτογραφία αναφοράς')
 if(x.kind==='compare'&&!a[1]?.m&&!a[1]?.t&&!x.useShot)errors.push('Χρειάζεται δεύτερη φωτογραφία ή προηγούμενη λήψη')
 if(x.kind==='pano'&&x.gap&&(!Number.isFinite(+x.gap)||+x.gap<0))errors.push('Μη έγκυρο κενό TV')
 if(x.kind==='pano'&&(!/^[123],[123],[123]$/.test(x.order)||new Set(x.order.split(',')).size!==3))errors.push('Σειρά TV π.χ. 1,2,3')
 return errors
}
const guard=(ok,msg='Η ενέργεια δεν είναι διαθέσιμη')=>{if(!ok)throw Error(msg)}
const images=x=>x.cards25||[]
export function begin25(s,x,now){
 const ids=s.people.map(p=>p.id),first=ids.indexOf(s.player),queue=ids.slice(first).concat(ids.slice(0,first))
 const brief=x.fromLog?s.log.find(e=>e.at<=now&&!e.text.startsWith('Έναρξη ·'))?.text||x.brief:x.brief
 guard(x.kind!=='court'||brief,'Δεν υπάρχει διαθέσιμη υπόθεση')
 if(x.kind==='compare'&&x.useShot)guard(s.shot,'Δεν υπάρχει αποθηκευμένη λήψη στην παρτίδα')
 const role=roles[x.kind]||[]
 s.stage={n:['cinema','pano'].includes(x.kind)?+x.style||0:0,at:now,queue,i:0,index:0,positions:{},answers:{},notes:[],brief,roles:Object.fromEntries(queue.map((k,i)=>[k,role[i%role.length]])),photo:x.useShot?s.shot:null}
 if(x.kind==='court')queue.slice(5).forEach(k=>s.stage.roles[k]='Ένορκος')
 s.turn++
}
export function question(x,g){
 const k=x.kind,n=g.n
 if(k==='files'&&n===1)return task(x).choices
 if(k==='court'&&n===7)return ['Αθώα','Ένοχη']
 if(k==='shot'&&n===2)return ['Πολύ κοντά','Μερική ομοιότητα','Διαφορετική']
 if(k==='banker'&&n===0)return [...images(x).map(v=>v.label), 'Απόρριψη']
 if(k==='cases'&&n===0)return images(x).map((v,i)=>v.t||v.m?String(i+1):null)
 if(k==='heist')return [ ['Τράπεζα','Πινακοθήκη','Δημοπρασία'],null,['Φακός','Πυξίδα','Ασύρματος'],['Κόκκινο','Μπλε','Πράσινο'],['▲','●','◆'],null,['Αποβάθρα','Στοά','Πλατεία'] ][n]
 return null
}
export function voters(x,g){
 if(!question(x,g))return []
 if(x.kind==='court')return g.queue.slice(5)
 if(x.kind==='shot')return g.queue.slice(1)
 if(['cases','banker'].includes(x.kind))return g.queue.slice(0,1)
 return g.queue
}
export function hint(x,g,id){
 if(x.kind!=='heist'||!id)return ''
 const n=g.n,j=g.queue.indexOf(id)
 if(n===2)return 'Πάρε '+question(x,g)[j%3]
 if(n===3)return 'Το κοινό χρώμα είναι '+question(x,g)[g.target]
 if(n===4)return 'Ανακοίνωσε στην επόμενη το σύμβολο '+question(x,g)[(j+g.target)%3]+' και επίλεξε εκείνο της προηγούμενης.'
 if(n===6)return 'Συμφωνήστε όλες την ίδια έξοδο'
 return ''
}
export function apply25(s,x,a,pid,now,rng){
 const host=pid===null,k=x.kind,g=structuredClone(s.stage),n=g.n,q=question(x,g),v=voters(x,g),cards=images(x)
 guard(s.phase==='show'&&a.turn===s.turn&&!g.done)
 const log=text=>{s.log=[{text,at:now,turn:s.turn},...s.log];s.events=[{text,at:now},...s.events]}
 function change(j){g.n=j;g.answers={};g.at=now;s.turn++}
 function done(t,win=null){
  g.done=true;g.win=win;s.result=t;s.turn++;s.phase='result';log(x.title+' · '+t)
 }
 if(!host){
  guard(a.cmd==='answer'&&v.includes(pid)&&!Object.hasOwn(g.answers,pid)&&Number.isInteger(a.index)&&q[a.index]!=null)
  g.answers[pid]=a.index
 }else if(a.cmd==='capture'){
  guard(k==='shot'&&n===1&&/^\/media\//.test(a.url));g.photo=a.url;s.shot=a.url
 }else if(a.cmd==='role'){
  guard(roles[k]&&n===(k==='court'?2:1)&&g.queue.includes(a.one)&&g.queue.includes(a.two))
  const i=g.queue.indexOf(a.one),j=g.queue.indexOf(a.two)
  ;[g.queue[i],g.queue[j]]=[g.queue[j],g.queue[i]]
  ;[g.roles[a.one],g.roles[a.two]]=[g.roles[a.two],g.roles[a.one]]
 }else if(a.cmd==='note'){
  guard(k==='court'&&a.text?.trim());g.notes.push({n,text:a.text.trim()})
 }else if(a.cmd==='replay'){
  guard(q);change(n)
 }else if(a.cmd==='photo'){
  guard(cards[a.index]&&['cinema','pano','shot','court'].includes(k));g.index=a.index;g.at=now;s.turn++
 }else if(a.cmd==='next'){
  if(q){
   guard(v.every(id=>Object.hasOwn(g.answers,id)),'Εκκρεμούν απαντήσεις')
   const counts=q.map((_,i)=>v.filter(id=>g.answers[id]===i).length),max=Math.max(...counts)
   const top=counts.flatMap((f,i)=>f===max?[i]:[])
   if(top.length>1&&!(k==='heist'&&n>0)){
    if(x.tie==='random')g.choice=top[Math.floor(rng()*top.length)]
    else{guard(top.includes(a.tie),'Ισοψηφία · επίλεξε αποτέλεσμα ή επανάληψη');g.choice=a.tie}
   }else g.choice=top[0]
   g.tally=counts
  }
  switch(k){
  case 'heist':
   // 25.1.0 · πρώτα φαίνεται η φωτογραφία του στόχου που επιλέχθηκε· το επόμενο «Επόμενο» από το Tablet πάει στους ρόλους
   if(!n&&!g.reveal){g.target=g.choice;g.reveal=true;g.at=now;s.turn++;log('Στόχος · '+q[g.choice]);break}
   if(!n)g.reveal=false
   if([2,3,4,6].includes(n)){
    const correct=v.every((id,j)=>g.answers[id]===({2:j%3,3:g.target,4:(j+v.length-1+g.target)%3,6:g.choice})[n])
    if(!correct){g.misses=(g.misses||0)+1;change(n);log('Αποστολή · Νέα προσπάθεια');break}
   }
   if(n===5){const total=+x.loot25||0;g.shares=Object.fromEntries(g.queue.map((id,i)=>[id,Math.floor(total/g.queue.length)+(i<total%g.queue.length?1:0)]))}
   if(n===6)done('Απόδραση · '+q[g.choice]);else change(n+1);break
  case 'court':
   if(n===7)g.verdict=q[g.choice]
   if(n===9)done(g.verdict,g.verdict==='Αθώα'?g.queue[1]:g.queue[3]);else change(n+1);break
  case 'files':
   if(n===0&&g.i+1<task(x).clues.length){g.i++;change(0)}
   else if(n===2)done(g.choice===task(x).answer?'Εξιχνίαση':'Λανθασμένη εκτίμηση')
   else change(n+1)
   break
  case 'board':{
   const id=g.queue[g.i]
   if(!n){
    const from=g.positions[id]||0
    let to=a.to||Math.min(cards.length,from+Math.floor(rng()*6)+1)
    if(!a.to)while(to<cards.length&&cards[to-1].closed)to++
    guard(Number.isInteger(to)&&to>from&&cards[to-1]&&!cards[to-1].closed,'Μη διαθέσιμη θέση')
    g.positions[id]=to;g.index=to-1;change(1)
   }else{
    const card=cards[g.index]
    if(card.tile===9)done('Τερματισμός · '+s.people.find(p=>p.id===id).name,id)
    else if(card.tile===7&&a.branch){guard(!cards[+card.to-1].closed);g.positions[id]=+card.to;g.index=+card.to-1;change(1)}
    else{g.i=(g.i+1)%g.queue.length;change(0)}
   }
   break
  }
  case 'shot':if(n===2)g.verdict=q[g.choice];if(n===3)done(g.verdict,g.choice===0?g.queue[0]:null);else change(n+1);break
  case 'banker':case 'cases':
   if(!n){if(!cards[g.choice])done('Απόρριψη');else{g.index=g.choice;change(1)}}
   else done(cards[g.index].label+(a.ok?' · Επιτυχία':' · Αποτυχία'),a.ok?g.queue[0]:null)
   break
  default:done('Ολοκληρώθηκε')
  }
 }else throw Error('Άκυρη ενέργεια')
 s.stage=g
}
export function surface(s,x,id){
 const g=s.stage,k=x.kind,n=g.n,cards=images(x),q=question(x,g),v=voters(x,g)
 const d=task(x),ready=v.every(p=>Object.hasOwn(g.answers,p))
 let list=cards.slice(g.index,g.index+1),text=g.brief,art='',answer=''
 if(k==='heist'){art='heist_'+pad([1+(g.target||0),5,8,10,12,15,16][n]);text=[g.brief,'Οργάνωση ομάδας','Κάθε παίκτρια επιλέγει το αντικείμενό της','Συντονίστε το χρώμα','Ανταλλάξτε σύμβολα','Η λεία μοιράζεται στην ομάδα','Επιλέξτε κοινή έξοδο'][n];if(!n&&g.reveal)text='Στόχος: '+q[g.target]}
 if(k==='court'){art='court_'+pad([1,8,2,9,6,10,4,11,12,12][n]);if(n<3)list=[];text=[g.brief,...g.notes.map(o=>o.text),g.verdict].filter(Boolean).join(' · ')}
 if(k==='files'){art=d.key+'_'+pad(n===2?8:g.i+1);text=n===2?d.why:d.question;answer=n===2?d.choices[d.answer]:'';list=[cards[n===2?7:g.i]].filter(Boolean)}
 if(k==='banker'&&!n)list=cards
 if(k==='cases'&&!n)list=[]
 if(k==='shot'||k==='compare')list=[cards[g.index],...(g.photo?[{label:'Our Version',m:g.photo}]:k==='compare'?[cards[1]]:[])].filter(Boolean)
 if(['cinema','pano'].includes(k))list=cards
 if(k==='pano'&&!list.length)art='pano_'+pad(+x.panImage||1)
 const names=Object.fromEntries(s.people.map(p=>[p.id,p.name]))
 const counts=ready&&q?q.map((_,i)=>v.filter(p=>g.answers[p]===i).length):[]
 return {n,index:g.index,at:g.at,label:stages[k][n],text,answer,art:art?'v25_'+art:'',list,role:g.roles[id],hint:hint(x,g,id),q:k==='heist'&&!n&&g.reveal?null:q,can:v.includes(id)&&!Object.hasOwn(g.answers,id),progress:Object.keys(g.answers).length+' / '+v.length,ready,counts,roles:Object.entries(g.roles).map(([p,r])=>names[p]+' · '+r),clues:k==='files'?d.clues.slice(0,g.i+1):[],actor:names[g.queue[g.i]],positions:k==='board'?g.queue.map(p=>names[p]+' · '+(g.positions[p]||0)):[],tiles:k==='board'?cards.map(c=>c.label):[],score:g.tally,verdict:g.verdict,detect:!!x.detect,order:x.order,track:x.track,gap:x.gap,interval:x.interval,seconds:x.seconds,music:x.music,caption:x.caption,screen:x.screen,style:x.style,misses:g.misses,shares:g.shares&&Object.entries(g.shares).map(([p,n])=>names[p]+' · '+n)}
}
export function robot25(s,x,result='win'){
 const g=s.stage,v=voters(x,g),q=question(x,g),id=v.find(p=>!Object.hasOwn(g.answers,p))
 const a={op:'studio',turn:s.turn}
 if(id){
  const j=v.indexOf(id)
  let index=q.findIndex(Boolean)
  if(x.kind==='heist')index=({2:j%3,3:g.target,4:(j+v.length-1+g.target)%3,6:0})[g.n]??0
  else if(x.kind==='files')index=(task(x).answer+(result==='loss'?1:0))%q.length
  else if(result==='loss')index=q.length-1
  else if(result==='tie'&&v.length%2===0&&q[1])index=j%2
  return [{...a,cmd:'answer',index},id]
 }
 const counts=q?.map((_,i)=>v.filter(p=>g.answers[p]===i).length)||[]
 const to=x.kind==='board'&&!g.n?images(x).findIndex((v,i)=>!v.closed&&i>=(g.positions[g.queue[g.i]]||0))+1:undefined
 return [{...a,cmd:'next',tie:counts.indexOf(Math.max(...counts)),to,ok:result!=='loss'},null]
}
