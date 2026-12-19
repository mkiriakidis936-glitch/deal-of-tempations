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
const apply=(i,details={},expect)=>post('PajamaIntake',{formType:'modes',name:players[i].name,email:code+i+'@example.invalid',adultConfirmed:true,safeWordConfirmed:true,preferredModes:['deal_movie'],customAnswers:{},...details},{auth:false,expect});
const approve=row=>post('intake-approvals/PajamaIntake/'+row.id,{});
let session;
const state=()=>({mode:'deal_movie',players:players.slice(0,3),mg:{consentRequired:true,consent:{players:{}}},stage:1,gameStartedAt:Date.now(),safetyProfile:{safeWord:'stop',confirmedAt:Date.now()}});
const start=(refs,userCode=code,expect)=>post('GameSession',{mode:'deal_movie',sessionCode:userCode,state:state(),publishLive:true,participantRefs:refs},{expect});
const view=async()=> (await post('GameSession/filter',{query:{sessionCode:code}},{auth:false})).items[0];
const read=async()=> (await filter('GameSession',{sessionCode:code}))[0];
const patch=(statePatch,player,expect)=>api('PATCH',base+'GameSession/'+session.id,{sessionCode:code,statePatch,playerId:player},{auth:!player,expect});
const act=(player,type='cg_roll',expect)=>patch({mg:{playerAction:{type,at:Date.now(),playerId:player}}},player,expect);
const archive= (sessionCode=code)=>api('POST','/api/functions/archiveSession',{sessionCode,mode:'deal_movie',winner:players[1].name,playerNames:players.slice(0,3).map(p=>p.name),stats:{}});
const live=async()=> (await get('suite/live')).code;
const refs={};
async function main(){
  await step('Απομονωμένη βάση ελέγχου και σύνδεση διαχειριστή',async()=>{
    assert(['localhost','127.0.0.1','[::1]'].includes(new URL(BASE).hostname) || process.env.E2E_TEST_INSTANCE==='yes','Χρησιμοποίησε τοπική εγκατάσταση ή όρισε E2E_TEST_INSTANCE=yes μόνο σε ξεχωριστό δοκιμαστικό server.');
    assert((await api('GET','/api/health')).ok,'health');
    token=(await api('POST','/api/auth/login',{email:EMAIL,password:PASSWORD})).access_token;
    assert(token && !await live(),'Απαιτείται δοκιμαστικός server χωρίς ενεργή μετάδοση.');
  });
  await step('Αφαίρεση Διοργανώσεων και δοκιμή χωρίς συσκευή',async()=>{
    await post('DotEvent',{}, {expect:410});
    assert(!(await api('POST','/api/push/test',{})).success,'ψευδής επιτυχία');
  });
  await step('Ιδιωτική ανάγνωση αιτήσεων',async()=>{
    const r=await fetch(BASE+base+'PajamaIntake/filter',{method:'POST'});
    assert([401,403].includes(r.status),'δημόσια ανάγνωση');
  });
  await step('Αιτήσεις Site χωρίς διοργάνωση',async()=>{
    for(let i=0;i<4;i++)forms.push(keep('PajamaIntake',await apply(i,i?{}:{roomCode:'OLD1'})));
    assert(!forms[0].roomCode&&!forms[0].dotEventId,'παλιά σύνδεση');
  });
  await step('Η ειδοποίηση φτάνει για τη συγκεκριμένη αίτηση',async()=>{
    for(let i=0;i<15;i++){
      if((await api('GET','/api/push/status')).history?.some(e=>String(e.body).includes(code)))return;
      await new Promise(resolve=>setTimeout(resolve,200));
    }
    throw Error('Δεν βρέθηκε ειδοποίηση.');
  });
  await step('Ταυτόχρονες εγκρίσεις από το Site',async()=>{
    const register=r=>profiles.push(keep('PlayerIntake',r.profile));
    register(await approve(forms[0]));register(await approve(forms[1]));
    assert((await approve(forms[0])).profile.id===profiles[0].id,'διπλό προφίλ');
    const attempts=await Promise.allSettled(forms.slice(2).map(approve));
    for(const result of attempts) if(result.status==='fulfilled') register(result.value);
    assert(profiles.length===4,'χάθηκε συμμετοχή');
    const checkId=profiles[0].id;
    const {token:link}=await post('suite/rsvp-link',{id:checkId});
    assert((await post('suite/rsvp/'+link,{answer:'yes'},{auth:false})).status==='confirmed','RSVP');
    assert((await post('suite/checkin-token',{token:link})).checkedInAt,'QR');
    await post('suite/checkin',{id:checkId,on:false});
    profiles.slice(0,3).forEach((p,i)=>{refs[players[i].id]=p.id;players[i].name=p.name;});
  });
  await step('VIP υποβολή, έγκριση και διατήρηση θέσης μετά την ανάκληση του συνδέσμου',async()=>{
    const inv=await post('vip-invitations',{guestName:code+' VIP'});
    let active=true;
    cleanup.push(async()=>{if(active)await del('vip-invitations',inv.id);});
    const payload={name:code+' VIP',email:code+'vip@example.invalid',safeWord:'stop',adultConfirmed:true,stopConfirmed:true};
    const send=expect=>post('vip-invitations/'+inv.token+'/submit',payload,{auth:false,expect});
    await send();await send();
    const applications=await filter('PajamaIntake',{vipInvitationId:inv.id});
    assert(applications.length===1 && !applications[0].dotEventId,'λάθος πρόσκληση');
    const form=keep('PajamaIntake',applications[0]);
    const profile=keep('PlayerIntake',(await approve(form)).profile);
    await send(409);
    await del('vip-invitations',inv.id);active=false;
    assert((await get('PlayerIntake/'+profile.id)).approved,'χάθηκε η συμμετοχή VIP');
  });
  await step('Η αποτυχημένη έναρξη δεν αλλάζει παίκτριες ή μετάδοση',async()=>{
    await start({...refs,p2:refs.p1},code,409);
    assert(!await live() && !(await filter('PlayerIntake',{})).some(p=>p.sessionCode),'η συναλλαγή άφησε αλλαγές');
  });
  await step('Άμεση έναρξη και προστασία από διπλή εκκίνηση',async()=>{
    session=await start(refs);
    cleanup.push(async()=>{if(session)await del('GameSession',session.id);});
    assert(!session.dotEventId && await live()===code,'παρτίδα');
    await start({},code+'B',409);
    await post('suite/live',{code:'',expected:code+'B'},{expect:409});
  });
  await step('Recovery · αποθήκευση, επαναφορά και αναίρεση',async()=>{
    const url='/api/rewind/'+code;
    await patch({musicOff:false});
    await api('POST',url+'/now',{});
    const snap=(await api('GET',url)).items.find(x=>x.kind==='manual');
    await patch({musicOff:true});
    assert((await read()).state.musicOff===true,'αλλαγή');
    await api('POST',url+'/'+snap.id+'/restore',{});
    assert((await read()).state.musicOff===false,'επαναφορά');
    const before=(await api('GET',url)).items.find(x=>x.kind==='before-restore');
    await api('POST',url+'/'+before.id+'/restore',{});
    assert((await read()).state.musicOff===true,'αναίρεση');
  });
  await step('Προσωπικές ειδοποιήσεις · έλεγχος παραλήπτη και απουσία συσκευής',async()=>{
    const data={code,playerId:'p0',text:'Δοκιμή'};
    await api('POST','/api/push/personal',{...data,playerId:'absent'},{expect:404});
    const result=await api('POST','/api/push/personal',data);
    assert(result.total===0&&result.accepted===0,'ψευδής παραλαβή');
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
  await step('Ένα αρχείο ανά παρτίδα, με τις σωστές παίκτριες',async()=>{
    const {archiveId}=await archive();
    for(const entity of ['Chronicle','SessionArchive','PlayerProfile']){
      for(const row of await filter(entity,entity==='PlayerProfile'?{lastSessionCode:code}:{sessionCode:code}))keep(entity,row);
    }
    assert((await archive()).archiveId===archiveId,'διπλό αρχείο');
    const [item]=await filter('SessionArchive',{sessionCode:code});
    assert(!item.dotEventId&&item.participants[0].participantId===refs.p0,'λάθος συμμετοχή');
    await del('GameSession',session.id);session=null;
    assert(!await live(),'κλείσιμο');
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
