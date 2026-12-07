// Ένα μόνο Tablet οδηγεί τα αυτόματα (Αυτόματος πιλότος, αυτόματη πρόβα, σκηνοθέτες) σε κάθε βραδιά.
// Αν ανοίξει δεύτερο Tablet στην ίδια βραδιά, δείχνει τα ίδια αλλά δεν στέλνει αυτόματα βήματα,
// ώστε να μη γίνονται διπλές αλλαγές (που κολλούσαν την πρόβα και έφερναν 429/403).
// Όταν κλείσει το πρώτο, το δεύτερο αναλαμβάνει μόνο του.
import { useEffect, useState } from 'react';

export function useTabLeader(key) {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : null;
  const [leader, setLeader] = useState(!locks);
  useEffect(() => {
    if (!locks || !key) { setLeader(true); return undefined; }
    let release;
    const held = new Promise((r) => { release = r; });
    const ctrl = new AbortController();
    setLeader(false);
    locks.request(`dot-drive-${key}`, { signal: ctrl.signal }, () => { setLeader(true); return held; }).catch(() => { /* ακυρώθηκε */ });
    return () => { ctrl.abort(); release(); setLeader(false); };
  }, [key]);
  return leader;
}
