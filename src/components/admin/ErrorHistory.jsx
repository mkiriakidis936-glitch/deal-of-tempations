// 25.0.0 · Admin → Υγεία: σφάλματα συσκευών αποθηκευμένα στη βάση (μένουν και μετά από επανεκκίνηση),
// ίδια ομαδοποιημένα, με συσκευή (TV1, Κινητό · Λένα, Tablet) και πράξη της βραδιάς.
import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';

const TONIGHT_MS = 12 * 3600 * 1000;
const when = (t) => new Date(t).toLocaleString('el-GR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function ErrorHistory() {
  const [rows, setRows] = useState(null), [err, setErr] = useState(''), [tonight, setTonight] = useState(true), [dev, setDev] = useState('all'), [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    const since = tonight ? Date.now() - TONIGHT_MS : 0;
    request('GET', `/api/admin/client-errors?since=${since}`).then((r) => { if (alive) { setRows(r.rows || []); setErr(''); } }).catch((e) => { if (alive) setErr(e.message || 'Δεν φόρτωσε'); });
    const t = setInterval(() => setTick((x) => x + 1), 30000);
    return () => { alive = false; clearInterval(t); };
  }, [tonight, tick]);
  const devices = [...new Set((rows || []).map((r) => r.device || '—'))];
  const list = (rows || []).filter((r) => dev === 'all' || (r.device || '—') === dev);
  const clear = async () => { if (!window.confirm('Να σβηστεί όλο το ιστορικό σφαλμάτων;')) return; try { await request('DELETE', '/api/admin/client-errors'); setRows([]); } catch (e) { setErr(e.message); } };
  return (
    <section className="adm-card space-y-2" style={{ borderLeft: `4px solid ${list.length ? '#FF9F0A' : '#30D158'}` }}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="adm-card-title">📒 Ιστορικό σφαλμάτων συσκευών</div>
        <label className="flex items-center gap-1 text-[13px]"><input type="checkbox" checked={tonight} onChange={(e) => setTonight(e.target.checked)} /> Μόνο απόψε (τελευταίες 12 ώρες)</label>
        <select value={dev} onChange={(e) => setDev(e.target.value)} aria-label="Συσκευή" className="h-8 rounded-lg border border-white/10 bg-black/30 px-2 text-[13px]"><option value="all">Όλες οι συσκευές</option>{devices.map((d) => <option key={d} value={d}>{d}</option>)}</select>
        {rows?.length > 0 && <button type="button" onClick={clear} className="h-8 rounded-full bg-black/30 px-3 text-[12px]">🗑 Καθαρισμός</button>}
      </div>
      {err && <p className="text-[#FF9F0A]">{err}</p>}
      {rows && !list.length && <p className="text-[14px]">Κανένα σφάλμα {tonight ? 'απόψε' : 'αποθηκευμένο'}.</p>}
      {list.slice(0, 60).map((r) => (
        <details key={r.id} className="rounded-lg bg-black/20 px-2 py-1 text-[13px]">
          <summary className="cursor-pointer"><b>{when(r.last)}</b>{r.count > 1 && <b className="ml-1 rounded-full bg-[#FF453A]/30 px-1.5">×{r.count}</b>} · <b>{r.device || '—'}</b>{r.act ? ` · ${r.act}` : ''} · {r.message}</summary>
          <pre className="mt-1 whitespace-pre-wrap break-words text-[11px] opacity-60">{[r.source, r.kind, r.path, r.session && `Παρτίδα ${r.session}`, r.count > 1 && `Πρώτη φορά: ${when(r.first)}`, r.stack, r.ua].filter(Boolean).join('\n')}</pre>
        </details>
      ))}
    </section>
  );
}
