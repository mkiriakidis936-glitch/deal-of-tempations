import React, { lazy, Suspense } from 'react';
import { DJ_EVENTS } from '@/lib/release4';

// 4.0.0 · 🎧 DJ & Φώτα: το DJ Tablet (/dj) με τα σήματα MIDI για το Traktor Pro και τα φώτα SmartThings.
const AdminLights = lazy(() => import('@/components/admin/AdminLights'));

export default function AdminDJ() {
  const link = `${window.location.origin}/dj`;
  return (
    <div className="space-y-4">
      <section className="space-y-2 rounded-3xl border border-[#E8C26B]/40 bg-[#17140C] p-4 text-white">
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E8C26B]">🎧 DJ Tablet · Traktor Pro</div>
        <p className="text-sm text-white/75">Άνοιξε το <b>/dj</b> στο MacBook δίπλα στην κονσόλα (Chrome). Έχει 6 μεγάλα κουμπιά (Τροχός, Παύση, Επόμενο, Ποινή, Πόντοι, Ήχος) και στέλνει μία νότα MIDI στο Traktor σε κάθε γεγονός της βραδιάς.</p>
        <a href={link} target="_blank" rel="noreferrer" className="inline-block rounded-full bg-[#E8C26B] px-4 py-2 text-sm font-black text-black">🎧 Άνοιγμα DJ Tablet ↗</a>
        <div className="grid gap-1 text-sm md:grid-cols-2">
          {DJ_EVENTS.map((e) => <div key={e.id} className="flex justify-between rounded-xl bg-black/30 px-3 py-1.5"><span>{e.label}</span><b className="tabular-nums text-[#E8C26B]">νότα {e.note}</b></div>)}
        </div>
      </section>
      <Suspense fallback={<div className="p-4 text-sm opacity-70">Φόρτωση φώτων…</div>}><AdminLights /></Suspense>
    </div>
  );
}
