import React, { useEffect, useState } from 'react';
import Scene3D, { use3D } from '@/components/three/Scene3D';
import { buildVault } from '@/components/three/scenes/vault';

// 13.2.0 · VIP πρόσκληση: η πόρτα του θησαυροφυλακίου ανοίγει (~3″) και από πίσω εμφανίζεται η πρόσκληση.
// Μία φορά ανά άνοιγμα της καρτέλας · κουμπί «Παράλειψη» · χωρίς 3D δεν εμφανίζεται.
const MS = 3000;
export default function VaultIntro3D({ storageKey = 'vip' }) {
  const on = use3D();
  const key = `dt.intro.${storageKey}`;
  const [at] = useState(() => Date.now());
  const [phase, setPhase] = useState(() => { try { return sessionStorage.getItem(key) ? 'done' : 'play'; } catch { return 'play'; } });
  useEffect(() => {
    if (!on || phase !== 'play') return undefined;
    const t1 = setTimeout(() => setPhase('fade'), MS + 300);
    const t2 = setTimeout(() => setPhase('done'), MS + 1100);
    try { sessionStorage.setItem(key, '1'); } catch { /* τίποτα */ }
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [on, phase]);
  if (!on || phase === 'done') return null;
  return (
    <div className="fixed inset-0 z-[200] bg-[#07060a]" style={{ opacity: phase === 'fade' ? 0 : 1, transition: 'opacity .8s ease' }} role="presentation">
      <Scene3D build={buildVault} at={at} ms={MS} idle sized className="h-full w-full" />
      <div className="pointer-events-none absolute inset-x-0 bottom-[12vh] text-center font-display text-2xl tracking-[0.3em] text-[#F7E3A8]">VIP · DEAL OF TEMPATIONS</div>
      <button type="button" onClick={() => setPhase('done')} className="absolute right-4 top-4 rounded-full border border-white/25 bg-black/40 px-4 py-2 text-sm font-semibold text-white">Παράλειψη</button>
    </div>
  );
}
