import { appApi, request } from '@/api/apiClient';
import { keepTrying } from './recovery';

let activeSessionWriteQueue = Promise.resolve();
const norm = code => String(code || '').trim().toUpperCase();
export const pinnedCode = () => norm(new URLSearchParams(window.location.search).get('code'));

export async function getActiveSessionCode({ strict = false } = {}) {
  try { return norm((await request('GET','/api/entities/suite/live')).code); }
  catch(err) { if(strict) throw err; return ''; }
}
export function setActiveSessionCode(code, expected) {
  activeSessionWriteQueue = activeSessionWriteQueue.catch(()=>{}).then(() =>
    request('POST','/api/entities/suite/live',{code:norm(code),expected}));
  return activeSessionWriteQueue;
}
export function clearActiveSessionCode(onlyIf) { return setActiveSessionCode('',onlyIf); }

export function subscribeActiveSession(onCode) {
  let alive=true, revision=0;
  const refresh=async()=>{
    const r=++revision;
    const code=await getActiveSessionCode({strict:true}).catch(()=>null);
    if(alive && r===revision && code!==null) onCode(code);
  };
  const off=appApi.entities.AppSetting.subscribe((event) => {
    if(event.type==='resync') { refresh(); return; }
    if(event.data?.key!=='active_session') return;
    revision++;
    if (event.type === 'delete') { onCode(''); return; }
    onCode(norm(event.data.value));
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
