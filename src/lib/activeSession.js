import { appApi, request } from '@/api/apiClient';
import { keepTrying } from './recovery';

let activeSessionWriteQueue = Promise.resolve();
const norm = code => String(code || '').trim().toUpperCase();
export const pinnedCode = () => norm(new URLSearchParams(window.location.search).get('code'));

// 10.0.1 · real:true = μόνο η αληθινή βραδιά (Admin)· αλλιώς και η πρόβα που στάλθηκε στην τηλεόραση (οθόνες).
export async function getActiveSessionCode({ strict = false, real = false } = {}) {
  try { const r = await request('GET','/api/entities/suite/live'); return real && r.rehearsal ? '' : norm(r.code); }
  catch(err) { if(strict) throw err; return ''; }
}
export function setActiveSessionCode(code, expected) {
  activeSessionWriteQueue = activeSessionWriteQueue.catch(()=>{}).then(() =>
    request('POST','/api/entities/suite/live',{code:norm(code),expected}));
  return activeSessionWriteQueue;
}
export function clearActiveSessionCode(onlyIf) { return setActiveSessionCode('',onlyIf); }

export function subscribeActiveSession(onCode, { real = false } = {}) {
  let alive=true, revision=0;
  const refresh=async()=>{
    const r=++revision;
    const code=await getActiveSessionCode({strict:true, real}).catch(()=>null);
    if(alive && r===revision && code!==null) onCode(code);
  };
  const off=appApi.entities.AppSetting.subscribe((event) => {
    if(event.type==='resync') { refresh(); return; }
    // 10.0.1 · ζωντανή βραδιά ή πρόβα στην τηλεόραση: ρωτάμε τον server τι δείχνουν τώρα οι οθόνες
    if(!['active_session','rehearsal_screen'].includes(event.data?.key)) return;
    if (event.type === 'delete' && event.data?.key === 'active_session') onCode(''); // σβήστηκε: αμέσως αναμονή
    refresh();
  });
  const timer=setInterval(refresh,20000);
  window.addEventListener('online',refresh);
  return ()=>{alive=false;off();clearInterval(timer);window.removeEventListener('online',refresh);};
}

// Ένα URL με κωδικό είναι δεσμευμένο στην παρτίδα του. Οι κοινόχρηστες οθόνες
// ακολουθούν τον server και σταματούν όταν η έξοδος αδειάζει.
export function followSession(joinByCode,lastJoinOffline,explicit=pinnedCode()){
  let current=null, changed=false, alive=true, cancel=()=>{};
  function select(code){
    if(!alive || current===code) return;
    current=code;
    cancel();
    cancel=keepTrying(async()=>{
      if(!alive || current!==code) return true;
      const ok=await joinByCode(code);
      return ok || !code || !lastJoinOffline();
    });
  }
  if(explicit){select(explicit);return ()=>{alive=false;cancel();};}
  const off=subscribeActiveSession(code=>{changed=true;select(code);});
  const stop=keepTrying(async()=>{
    if(changed) return true;
    const code=await getActiveSessionCode({strict:true});
    if(!changed) select(code);
    return true;
  });
  return ()=>{alive=false;off();stop();cancel();};
}
