import React, { useEffect, useState } from 'react';
import { loadPresence } from '@/lib/screens';

// 26.1.0 · 📥 «Ετοίμασε συσκευές»: ένα πάτημα στο Tablet → TV, Tablet και κινητά κατεβάζουν από πριν
// φωτογραφίες και ήχους της βραδιάς. Εδώ φαίνεται η πρόοδος (%) κάθε συσκευής.
const NAME = { tv: '📺 TV', tv2: '📺 TV 2', tv3: '📺 TV 3', tablet: '📱 Tablet', host: '📱 Tablet', control: '🎛️ Control', play: '📱 Κινητό' };
export default function PrefetchPanel({ prefetch, updateState, disabled = false }) {
  const at = Number(prefetch?.at) || 0;
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open || !at) return undefined;
    let alive = true;
    const tick = () => loadPresence().then((r) => alive && setList((r?.screens || []).filter((s) => Number(s.preAt) === at))).catch(() => {});
    tick();
    const t = setInterval(tick, 3000);
    return () => { alive = false; clearInterval(t); };
  }, [open, at]);
  const start = () => { updateState?.({ prefetch: { at: Date.now() } }); setOpen(true); };
  const ready = list.filter((s) => s.pre >= 100).length;
  return (
    <div className="rounded-[22px] border border-white/15 bg-black/40 px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={disabled} onClick={start} className="rounded-full bg-[color:var(--ui-gold,#E8C26B)] px-4 py-2 text-sm font-black text-black">📥 Ετοίμασε συσκευές</button>
        {at > 0 && <button type="button" onClick={() => setOpen(!open)} className="rounded-full bg-white/10 px-3 py-2 text-xs font-semibold">{open ? 'Κρύψε' : 'Πρόοδος'} · {ready}/{list.length || '–'} έτοιμες</button>}
        <span className="text-xs text-white/60">Κατεβάζουν από πριν φωτογραφίες & ήχους της βραδιάς.</span>
      </div>
      {open && at > 0 && (
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {list.length === 0 && <p className="text-sm text-white/60">Περιμένω τις συσκευές… (ανοιχτές TV και κινητά συνδεδεμένα στη βραδιά)</p>}
          {list.map((s) => (
            <div key={`${s.screen}:${s.device}`} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-1.5 text-sm">
              <b className="min-w-[6rem]">{NAME[s.screen] || s.screen}</b>
              <span className="flex-1 truncate text-xs text-white/55">{s.kind || ''}</span>
              <span className="h-2 w-24 overflow-hidden rounded-full bg-white/10"><span className="block h-full bg-[#30D158]" style={{ width: `${s.pre || 0}%` }} /></span>
              <b className={s.pre >= 100 ? 'text-[#7BE495]' : ''}>{s.pre >= 100 ? '✓' : `${s.pre || 0}%`}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
