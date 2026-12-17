import React, { useEffect, useState } from 'react';
import { reloadToLatest, useUpdateAvailable, consumeJustUpdated } from '@/lib/appVersion';

export default function UpdateBanner() {
  const update = useUpdateAvailable();
  const [hidden, setHidden] = useState('');
  const [justUpdated, setJustUpdated] = useState(null);
  useEffect(() => {
    const done = consumeJustUpdated();
    if (!done) return undefined;
    setJustUpdated(done);
    const t = setTimeout(() => setJustUpdated(null), 6000);
    return () => clearTimeout(t);
  }, []);
  if (justUpdated) {
    return (
      <div role="status" className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] z-[200] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-[#30D158]/40 bg-[color:var(--pg-141117,#141117)] px-4 py-3 text-sm text-white shadow-2xl">
        <span className="text-xl">✓</span>
        <div className="min-w-0 flex-1"><div className="font-semibold">Ενημερώθηκε στην {justUpdated.to}</div><div className="text-xs text-white/60">Από την {justUpdated.from}. Δες τι νέο στο Admin → Ρυθμίσεις.</div></div>
        <button type="button" onClick={() => setJustUpdated(null)} className="rounded-full px-3 py-2 text-xs text-white/70">OK</button>
      </div>
    );
  }
  // Στην οθόνη «Ενημέρωση λογισμικού» η μπάρα περιττεύει.
  // 15.15.0 · Η TV δεν δείχνει ποτέ μπάρα ενημέρωσης πάνω στη βραδιά (παίρνει τη νέα έκδοση στο επόμενο άνοιγμα).
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/tv')) return null;
  const onUpdateScreen = typeof window !== 'undefined' && window.location.pathname === '/admin' && new URLSearchParams(window.location.search).get('tab') === 'settings';
  if (!update || hidden === update.build || onUpdateScreen) return null;
  return (
    <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] z-[200] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] bg-[color:var(--pg-141117,#141117)] px-4 py-3 text-sm text-white" role="status">
      <div className="min-w-0 flex-1">
        <div className="font-semibold">Νέα έκδοση {update.version}</div>
        <div className="text-xs text-white/60">Ανανέωσε για να πάρεις τις τελευταίες αλλαγές.</div>
      </div>
      <button type="button" onClick={() => setHidden(update.build)} className="rounded-full px-3 py-2 text-xs text-white/70">Αργότερα</button>
      <button type="button" onClick={reloadToLatest} className="rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-4 py-2 text-xs font-bold text-black">Ανανέωση</button>
    </div>
  );
}
