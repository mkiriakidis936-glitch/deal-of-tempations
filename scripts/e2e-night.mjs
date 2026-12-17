#!/usr/bin/env node
// Τεστ ολόκληρης βραδιάς πάνω σε πραγματικό server:
// Μόνο σε δοκιμαστική εγκατάσταση με ξεχωριστή βάση και απενεργοποιημένες εξωτερικές υπηρεσίες. Δες SUITE-9.md.

const BASE = (process.env.E2E_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const EMAIL = process.env.E2E_ADMIN_EMAIL;
const PASSWORD = process.env.E2E_ADMIN_PASSWORD;
if (!EMAIL || !PASSWORD) {
  console.error('Λείπουν E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD.');
  process.exit(2);
}

let token = '';
const results = [];
const cleanup = [];

async function api(method, path, body, { auth = true, expect } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* κενό */ }
  if (expect !== undefined && res.status !== expect) throw new Error(`${method} ${path} → ${res.status} (αναμενόταν ${expect}) ${JSON.stringify(data)?.slice(0, 200)}`);
  if (expect === undefined && !res.ok) throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(data)?.slice(0, 200)}`);
  return data;
}

async function step(name, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - started });
    console.log(`✔ ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error: error.message });
    console.log(`✖ ${name}\n    ${error.message}`);
    throw error;
  }
}

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const code='E2E'+crypto.randomUUID().slice(0,7).toUpperCase();
const room=()=>crypto.randomUUID().slice(0,4).toUpperCase();
const players=['Άννα','Βίκυ','Γιώτα','Ρία'].map((name,i)=>({name:code+' '+name,id:'p'+i}));
const profiles=[], forms=[];
const base='/api/entities/';
const post=(path,data,options)=>api('POST',base+path,data,options);
const get=path=>api('GET',base+path);
const filter=async(entity,query)=> (await post(entity+'/filter',{query})).items;
const del=(entity,id)=>api('DELETE',base+entity+'/'+id);
const keep=(entity,row)=>{cleanup.push(()=>del(entity,row.id));return row;};
const makeEvent=async (type,published)=> keep('DotEvent',await post('DotEvent',{title:code+' '+type,room_code:room(),type,status:'prep',seats:3,published,date:'2032-12-10T18:00'}));
const apply=(i,details={},expect)=>post('PajamaIntake',{formType:'modes',name:players[i].name,email:code+i+'@example.invalid',adultConfirmed:true,safeWordConfirmed:true,preferredModes:['deal_movie'],customAnswers:{},...details},{auth:false,expect});
const approve=row=>post('intake-approvals/PajamaIntake/'+row.id,{});
let a,b,session;
const state=()=>({mode:'deal_movie',players:players.slice(0,3),mg:{consentRequired:true,consent:{players:{}}},stage:1,gameStartedAt:Date.now(),safetyProfile:{safeWord:'stop',confirmedAt:Date.now()}});
const start=(event,refs,userCode=code,expect)=>post('GameSession',{mode:'deal_movie',sessionCode:userCode,state:state(),dotEventId:event.id,publishLive:true,participantRefs:refs},{expect});
const view=async()=> (await post('GameSession/filter',{query:{sessionCode:code}},{auth:false})).items[0];
const read=async()=> (await filter('GameSession',{sessionCode:code}))[0];
const patch=(statePatch,player,expect)=>api('PATCH',base+'GameSession/'+session.id,{sessionCode:code,statePatch,playerId:player},{auth:!player,expect});
const act=(player,type='cg_roll',expect)=>patch({mg:{playerAction:{type,at:Date.now(),playerId:player}}},player,expect);
const archive= (sessionCode=code)=>api('POST','/api/functions/archiveSession',{sessionCode,mode:'deal_movie',winner:players[1].name,playerNames:players.slice(0,3).map(p=>p.name),stats:{}});
const live=async()=> (await get('suite/live')).code;
const calendar=async()=> (await get('suite/calendar')).items;
const refs={};
async function main(){
  await step('Απομονωμένη βάση ελέγχου και σύνδεση διαχειριστή',async()=>{
    assert(['localhost','127.0.0.1','[::1]'].includes(new URL(BASE).hostname) || process.env.E2E_TEST_INSTANCE==='yes','Χρησιμοποίησε τοπική εγκατάσταση ή όρισε E2E_TEST_INSTANCE=yes μόνο σε ξεχωριστό δοκιμαστικό server.');
    assert((await api('GET','/api/health')).ok,'health');
    token=(await api('POST','/api/auth/login',{email:EMAIL,password:PASSWORD})).access_token;
    assert(token && !await live(),'Απαιτείται δοκιμαστικός server χωρίς ενεργή μετάδοση.');
  });
  await step('Δύο βραδιές, μόνο η δημοσιευμένη εμφανίζεται στο ημερολόγιο',async()=>{
    a=await makeEvent('villa_72h',true);b=await makeEvent('one_night',false);
    const list=await calendar();
    assert(list.some(e=>e.roomCode===a.room_code)&&!list.some(e=>e.roomCode===b.room_code),'ημερολόγιο');
  });
  await step('Απόρριψη ασύμβατου κωδικού και απαγόρευση δημόσιας ανάγνωσης',async()=>{
    await apply(0,{dotEventId:b.id,roomCode:a.room_code},409);
    const r=await fetch(BASE+base+'PajamaIntake/filter',{method:'POST'});
    assert([401,403].includes(r.status),'δημόσια ανάγνωση');
  });
  await step('Δημόσιες αιτήσεις από QR και ανάθεση αδέσμευτης αίτησης',async()=>{
    for(let i=0;i<4;i++)forms.push(keep('PajamaIntake',await apply(i,i===1?{}:{roomCode:a.room_code})));
    assert(forms[0].dotEventId===a.id&&!forms[0].sessionCode,'ταυτότητα διοργάνωσης');
    await post('suite/assign',{intakeId:forms[1].id,dotEventId:a.id});
    await post('suite/assign',{intakeId:forms[1].id,dotEventId:b.id},{expect:409});
  });
  await step('Η ειδοποίηση φτάνει για τη συγκεκριμένη αίτηση',async()=>{
    for(let i=0;i<15;i++){
      if((await api('GET','/api/push/status')).history?.some(e=>String(e.body).includes(code)))return;
      await new Promise(resolve=>setTimeout(resolve,200));
    }
    throw Error('Δεν βρέθηκε ειδοποίηση.');
  });
  await step('Επανάληψη έγκρισης και δύο ταυτόχρονες εγκρίσεις για μία θέση',async()=>{
    const register=r=>profiles.push(keep('PlayerIntake',r.profile));
    register(await approve(forms[0]));register(await approve(forms[1]));
    assert((await approve(forms[0])).profile.id===profiles[0].id,'διπλό προφίλ');
    const attempts=await Promise.allSettled(forms.slice(2).map(approve));
    for(const result of attempts) if(result.status==='fulfilled') register(result.value);
    assert(profiles.length===3&&attempts.some(r=>r.status==='rejected'&&r.reason.message.includes('409')),'χωρητικότητα');
    assert((await calendar()).find(e=>e.roomCode===a.room_code)?.booked===3,'μέτρηση θέσεων');
    profiles.forEach((p,i)=>{refs[players[i].id]=p.id;players[i].name=p.name;});
  });
  await step('VIP υποβολή, έγκριση και διατήρηση θέσης μετά την ανάκληση του συνδέσμου',async()=>{
    const inv=await post('vip-invitations',{dotEventId:b.id,guestName:code+' VIP'});
    let active=true;
    cleanup.push(async()=>{if(active)await del('vip-invitations',inv.id);});
    const payload={name:code+' VIP',email:code+'vip@example.invalid',safeWord:'stop',adultConfirmed:true,stopConfirmed:true};
    const send=expect=>post('vip-invitations/'+inv.token+'/submit',payload,{auth:false,expect});
    await send();await send();
    const applications=await filter('PajamaIntake',{vipInvitationId:inv.id});
    assert(applications.length===1 && applications[0].dotEventId===b.id,'λάθος πρόσκληση');
    const form=keep('PajamaIntake',applications[0]);
    const profile=keep('PlayerIntake',(await approve(form)).profile);
    await send(409);
    await del('vip-invitations',inv.id);active=false;
    assert((await get('PlayerIntake/'+profile.id)).approved,'χάθηκε η συμμετοχή VIP');
  });
  await step('Η αποτυχημένη έναρξη δεν αλλάζει παίκτριες ή μετάδοση',async()=>{
    await start(b,refs,code,409);
    await start(a,{...refs,p2:refs.p1},code,409);
    assert(!await live() && !(await filter('PlayerIntake',{dotEventId:a.id})).some(p=>p.sessionCode),'η συναλλαγή άφησε αλλαγές');
  });
  await step('Έναρξη 72h και προστασία από δεύτερη έναρξη ή παρωχημένη αλλαγή',async()=>{
    session=await start(a,refs);
    cleanup.push(async()=>{if(session)await del('GameSession',session.id);});
    assert(session.state.eventFormat==='h72' && await live()===code,'παρτίδα');
    assert(!(await calendar()).some(e=>e.roomCode===a.room_code),'ανοιχτές κρατήσεις');
    await start(b,{},code+'B',409);
    await post('suite/live',{code:'',expected:code+'B'},{expect:409});
    await apply(0,{roomCode:a.room_code},409);
  });
  await step('Η πρόβα δεν μεταδίδεται και δεν δημιουργεί αρχείο',async()=>{
    const r=keep('GameSession',await post('GameSession',{sessionCode:code+'R',mode:'deal_movie',state:{...state(),rehearsal:true}}));
    await post('suite/live',{code:r.sessionCode},{expect:409});
    assert((await archive(r.sessionCode)).rehearsal && await live()===code,'επηρεάστηκε η μετάδοση');
  });
  await step('Δημόσια προβολή χωρίς στοιχεία προέλευσης και προσωπικά όρια',async()=>{
    for(const p of players.slice(0,3))await patch({mg:{consent:{players:{[p.id]:{confirmed:true,at:Date.now(),optOuts:['camera']}}}}},p.id);
    await patch({mg:{consent:{players:{p1:{confirmed:true,at:Date.now(),optOuts:['camera']}}}}},'p0',403);
    const v=await view();
    assert(v.state.players.length===3 && !v.dotEventId && !v.participantRefs && !v.created_by && v.state.mg.consent.players.p0.optOuts.length===0,'στοιχεία διαχειριστή');
  });
  await step('Ζάρι κινητού, ουρά και απόρριψη άκυρης κίνησης',async()=>{
    await act('p0');await act('p1','cg_roll',503);
    await patch({mg:{playerAction:null}});
    await act('p1','bad_action',403);
  });
  await step('Κεντρικό ΣΤΟΠ, σίγαση, επαναφορά και προστασία του χρονόμετρου',async()=>{
    await post('suite/stop',{code});
    const {state:s}=await read();
    assert(s.stopActive&&s.muteAll&&s.gamePausedAt,'δεν πάγωσε');
    await patch({stopActive:false,muteAll:false,gamePausedAt:null});
    await act('p0','cg_roll',409);
    await post('suite/stop',{code,resume:true,at:1},{expect:409});
    await post('suite/stop',{code,resume:true,at:s.suiteStop.at});
    const {state:r}=await read();
    assert(!r.stopActive&&!r.muteAll&&!r.gamePausedAt&&r.gamePausedMs>0,'επαναφορά');
  });
  await step('Το ΣΤΟΠ κινητού παραμένει μετά την άρση κεντρικής παύσης',async()=>{
    await patch({mg:{stop:true,stopBy:'p2',stopAt:Date.now()}},'p2');
    assert((await read()).state.gamePausedAt,'Το ρολόι συνέχισε μετά το ΣΤΟΠ κινητού');
    await post('suite/stop',{code});
    await post('suite/stop',{code,resume:true,at:(await read()).state.suiteStop.at});
    assert((await read()).state.mg.stop,'αγνοήθηκε το κινητό');
  });
  await step('Ένα αρχείο ανά παρτίδα, συνδεδεμένο με τη σωστή διοργάνωση',async()=>{
    const {archiveId}=await archive();
    for(const entity of ['Chronicle','SessionArchive','PlayerProfile']){
      for(const row of await filter(entity,entity==='PlayerProfile'?{lastSessionCode:code}:{sessionCode:code}))keep(entity,row);
    }
    assert((await archive()).archiveId===archiveId,'διπλό αρχείο');
    const [item]=await filter('SessionArchive',{sessionCode:code});
    assert(item.dotEventId===a.id&&item.participants[0].participantId===refs.p0,'λάθος συμμετοχή');
    await del('GameSession',session.id);session=null;
    const event=await get('DotEvent/'+a.id);
    assert(!await live() && event.status==='completed' && event.archiveId===archiveId,'κλείσιμο');
  });
}
let failed=false;
try { await main(); }
catch(err){failed=true;console.error(err.message);}
finally{
  for(const fn of cleanup.reverse())try{await fn();}catch(err){console.error('Καθαρισμός',err.message);failed=true;}
  console.log(`${results.filter(r=>r.ok).length}/${results.length} βήματα πέρασαν.`);
  process.exitCode=failed?1:0;
}
