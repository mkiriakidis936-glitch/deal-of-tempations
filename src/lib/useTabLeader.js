// Ένα μόνο Tablet οδηγεί τα αυτόματα (Αυτόματος πιλότος, αυτόματη πρόβα, σκηνοθέτες) σε κάθε βραδιά.
// Αν ανοίξει δεύτερο Tablet στην ίδια βραδιά, δείχνει τα ίδια αλλά δεν στέλνει αυτόματα βήματα,
// ώστε να μη γίνονται διπλές αλλαγές (που κολλούσαν την πρόβα και έφερναν 429/403).
// Όταν κλείσει το πρώτο, το δεύτερο αναλαμβάνει μόνο του.
// 25.0.0 · Και ανάμεσα σε ΔΙΑΦΟΡΕΤΙΚΕΣ συσκευές: «άδεια» στον server (ανανέωση κάθε 5″, λήγει σε 15″).
// Αν ο server δεν απαντά, ισχύει ό,τι πριν (οδηγεί το Tablet), ώστε να μη σταματήσει ποτέ η βραδιά.
import { useEffect, useState } from 'react';
import { getToken, request } from '@/api/apiClient';

const TAB_ID = (() => { try { const k = 'dot_tab_id'; let v = sessionStorage.getItem(k); if (!v) { v = `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`; sessionStorage.setItem(k, v); } return v; } catch { return `t${Math.random().toString(36).slice(2, 9)}`; } })();
export const LEASE_EVERY_MS = 5000;

export function useTabLeader(key) {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : null;
  const [local, setLocal] = useState(!locks);
  const [remote, setRemote] = useState(true);
  useEffect(() => {
    if (!locks || !key) { setLocal(true); return undefined; }
    let release;
    const held = new Promise((r) => { release = r; });
    const ctrl = new AbortController();
    setLocal(false);
    locks.request(`dot-drive-${key}`, { signal: ctrl.signal }, () => { setLocal(true); return held; }).catch(() => { /* ακυρώθηκε */ });
    return () => { ctrl.abort(); release(); setLocal(false); };
  }, [key]);
  useEffect(() => {
    if (!key || !local) { setRemote(true); return undefined; }
    let alive = true;
    const beat = () => request('POST', '/api/drive-lease', { session: key, tab: TAB_ID })
      .then((r) => { if (alive) setRemote(r?.leader !== false); })
      .catch(() => { if (alive) setRemote(true); }); // χωρίς server → όπως πριν
    beat();
    const t = setInterval(beat, LEASE_EVERY_MS);
    // Κλείνει το Tablet → αφήνει αμέσως την άδεια (με τη σύνδεση Admin· το sendBeacon δεν μπορούσε να τη στείλει και ο server το αρνιόταν).
    const bye = () => { try { fetch('/api/drive-lease', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` }, body: JSON.stringify({ session: key, tab: TAB_ID, release: true }) }).catch(() => {}); } catch { /* τίποτα */ } };
    window.addEventListener('pagehide', bye);
    return () => { alive = false; clearInterval(t); window.removeEventListener('pagehide', bye); };
  }, [key, local]);
  return local && remote;
}
