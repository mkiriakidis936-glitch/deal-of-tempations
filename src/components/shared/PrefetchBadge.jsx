import React from 'react';
import { usePrefetch } from '@/lib/prefetch';

// 26.1.0 · Μικρή ένδειξη στη συσκευή όσο κατεβάζει τα αρχεία της βραδιάς («Ετοίμασε συσκευές»).
export default function PrefetchBadge({ prefetch, screen }) {
  const view = usePrefetch(prefetch, screen);
  if (!view) return null;
  const { pct, missing } = view;
  return (
    <div aria-live="polite" style={{ position: 'fixed', left: 12, bottom: 12, zIndex: 95, pointerEvents: 'none', padding: '6px 12px', borderRadius: 999, background: 'rgba(0,0,0,.72)', color: '#F7E3A8', fontSize: 13, fontWeight: 700 }}>
      {missing ? `⚠️ Δεν κατέβηκαν ${missing} αρχεία · πάτα ξανά «Ετοίμασε συσκευές»` : pct < 100 ? `📥 Ετοιμασία βραδιάς · ${pct}%` : '✅ Η συσκευή είναι έτοιμη'}
    </div>
  );
}
