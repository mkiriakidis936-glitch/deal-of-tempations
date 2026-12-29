import React, { useEffect, useState } from 'react';
import { movieArt } from '@/lib/movieArt';
import { ART } from '@/data/brandArt';
import { showsOpenPhoto } from '@/lib/publicPaths';

// 27.1.0 · Φωτογραφία στο άνοιγμα της εφαρμογής (Admin → Φωτογραφίες → 🖼️ Φόντα οθονών → «Άνοιγμα εφαρμογής 1–20»).
// Κάθε άνοιγμα δείχνει την ΕΠΟΜΕΝΗ ανεβασμένη φωτογραφία (δεν ξαναβγαίνει η ίδια πριν περάσουν όλες).
// Χωρίς ανεβασμένη φωτογραφία δεν δείχνεται τίποτα (όπως πριν).
export const OPEN_IDS = Array.from({ length: 20 }, (_, i) => `open_${String(i + 1).padStart(2, '0')}`);
const IDX_KEY = 'dot.openIdx';
const NEXT_KEY = 'dot.openNext'; // η φωτογραφία του επόμενου ανοίγματος, για να φανεί αμέσως από το index.html

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* χωρίς storage */ } };

function pick() {
  const list = OPEN_IDS.map((id) => movieArt(id)).filter(Boolean);
  if (!list.length) { write(NEXT_KEY, null); return ''; }
  const shown = read(NEXT_KEY);
  let i = shown ? list.indexOf(shown) : -1;
  if (i < 0) i = ((Number(read(IDX_KEY)) || 0) + 1) % list.length;
  write(IDX_KEY, String(i));
  write(NEXT_KEY, list[(i + 1) % list.length]);
  return list[i];
}

export default function OpenPhoto() {
  const [src] = useState(() => (showsOpenPhoto() ? pick() : ''));
  const [phase, setPhase] = useState(src ? 'on' : 'off');
  useEffect(() => {
    document.getElementById('dot-open')?.remove(); // η προσωρινή εικόνα του index.html
    if (!src) return undefined;
    const t1 = setTimeout(() => setPhase('fade'), 2600);
    const t2 = setTimeout(() => setPhase('off'), 3300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [src]);
  if (phase === 'off') return null;
  return (
    <div role="presentation" onClick={() => setPhase('off')}
      className={`fixed inset-0 z-[200] bg-black transition-opacity duration-700 ${phase === 'fade' ? 'opacity-0' : 'opacity-100'}`}>
      <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 50% at 50% 50%, rgba(0,0,0,0.05), rgba(0,0,0,0.55))' }} />
      <div className="absolute inset-0 flex items-center justify-center">
        <img src={ART.emblem || '/icons/icon-192.png'} alt="DEAL OF TEMPATIONS" onError={(e) => { e.currentTarget.src = '/icons/icon-192.png'; }}
          className="h-24 w-24 rounded-full shadow-[0_20px_60px_-10px_rgba(0,0,0,0.8)]" />
      </div>
    </div>
  );
}
