import React, { useCallback, useEffect, useState } from 'react';
import { DockItem } from '@/design/ui';
import { request } from '@/api/apiClient';

// 14.0.0 · «🛡️ Ασφάλεια»: κάθε ΣΤΟΠ και PASS της βραδιάς (όλα τα modes), ποια και πότε. Μόνο ανάγνωση.
const LABEL = { stop: '⏸ ΣΤΟΠ', resume: '▶ Συνέχεια', pass: '⏭ PASS' };
const BY = { mobile: 'από κινητό', tablet: 'από Tablet', admin: 'από Admin' };

export default function SafetyLogControl({ sessionCode }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ items: [], summary: null });
  const [err, setErr] = useState('');
  const code = encodeURIComponent(sessionCode || '');
  const load = useCallback(async () => {
    try { setData(await request('GET', `/api/safety/${code}`)); setErr(''); } catch (e) { setErr(e.message); }
  }, [code]);
  useEffect(() => {
    if (!open) return undefined;
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [open, load]);

  if (!sessionCode) return null;
  const s = data.summary;
  return (
    <>
      <DockItem order={3} fallbackClassName="fixed bottom-[30rem] left-3 z-[65]">
        <button type="button" className="ui-btn" onClick={() => setOpen(true)} aria-label="Καταγραφή ΣΤΟΠ και PASS">🛡️ Ασφάλεια</button>
      </DockItem>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center" onClick={() => setOpen(false)}>
          <div className="glass-panel max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-3xl p-4 text-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <div className="text-xl font-bold">🛡️ ΣΤΟΠ & PASS της βραδιάς</div>
              <button type="button" className="ui-btn ui-btn--sm" onClick={() => setOpen(false)}>Κλείσιμο</button>
            </div>
            {err && <p className="mt-3 rounded-xl bg-[#ff2d55]/20 p-2 text-sm">{err}</p>}
            {s && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-black/30 px-3 py-2"><div className="text-[11px] text-white/55">ΣΤΟΠ</div><div className="text-2xl font-bold">{s.stops}</div></div>
                <div className="rounded-2xl bg-black/30 px-3 py-2"><div className="text-[11px] text-white/55">PASS</div><div className="text-2xl font-bold">{s.passes}</div></div>
              </div>
            )}
            {s && Object.keys(s.byPlayer).length > 0 && (
              <div className="mt-3 rounded-2xl bg-black/30 p-3 text-sm">
                {Object.entries(s.byPlayer).map(([id, r]) => <div key={id} className="flex justify-between"><span>{r.name}</span><span className="text-white/65">ΣΤΟΠ {r.stop} · PASS {r.pass}</span></div>)}
              </div>
            )}
            <p className="mt-3 text-xs text-white/50">Ένα ΣΤΟΠ ή PASS δεν χρειάζεται εξήγηση. Αν μια παίκτρια κάνει συχνά PASS σε κάτι, μην της το ξαναδώσεις.</p>
            <div className="mt-2 space-y-1.5">
              {!data.items.length && <p className="rounded-2xl bg-black/30 p-3 text-sm text-white/60">Κανένα ΣΤΟΠ ή PASS ακόμη.</p>}
              {data.items.map((x) => (
                <div key={x.id} className="flex items-center justify-between gap-3 rounded-2xl bg-black/30 px-3 py-2 text-sm">
                  <span>{LABEL[x.k] || x.k}{x.name ? ` · ${x.name}` : ''} <span className="text-white/45">{BY[x.by] || ''}</span></span>
                  <span className="shrink-0 text-xs text-white/55">{new Date(x.at).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
