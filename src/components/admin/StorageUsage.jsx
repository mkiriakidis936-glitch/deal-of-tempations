import React, { useEffect, useMemo, useState } from 'react';
import { appApi } from '@/api/apiClient';
import { getMediaStorage } from '@/lib/media';
import { mediaUsage, mb } from '@/lib/mediaUsage';

// 13.0.0 · Admin → Φωτογραφίες & βίντεο → Αρχεία: «Τι πιάνει χώρο».
// Δείχνει χώρο δίσκου, τα 20 μεγαλύτερα αρχεία και όσα δεν χρησιμοποιούνται πουθενά (με διαγραφή).
const KIND = { image: '🖼️ Φωτογραφίες', video: '🎬 Βίντεο', audio: '🎵 Ήχοι' };

export default function StorageUsage({ library, isUsed, onRemove, onRemoveUnused, busy }) {
  const [extra, setExtra] = useState('');
  const [open, setOpen] = useState(true);
  useEffect(() => {
    // Και οι άλλες ρυθμίσεις (Site, ήχος & εικόνα, περιεχόμενο), για να μη θεωρηθεί «αχρησιμοποίητο» κάτι που χρησιμοποιείται εκεί.
    Promise.all([
      appApi.entities.AppSetting.filter({}, { limit: 500 }).then((r) => r.items || []).catch(() => []),
      appApi.entities.GameContent?.filter?.({}, { limit: 1000 }).then((r) => r.items || []).catch(() => []) || [],
    ]).then(([settings, content]) => setExtra(JSON.stringify([settings.filter((s) => s.key !== 'media_overrides'), content]))).catch(() => {});
  }, [library.length]);
  const u = useMemo(() => mediaUsage(library, isUsed, extra), [library, isUsed, extra]);
  const st = getMediaStorage();
  const pct = st?.total ? Math.min(100, Math.round(((st.total - st.free) / st.total) * 100)) : null;
  return (
    <div className="mt-3 rounded-2xl bg-black/30 p-3">
      <button type="button" className="flex w-full items-center justify-between text-left" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="font-heading text-lg">📊 Τι πιάνει χώρο</span>
        <span className="text-sm opacity-70">{st ? `${mb(st.free)} ελεύθερα από ${mb(st.total)}` : mb(u.total)}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-3 text-sm">
          {pct !== null && (
            <div>
              <div className="h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full" style={{ width: `${pct}%`, background: pct > 90 ? '#ff2d55' : pct > 70 ? 'var(--pg-e8c26b,#E8C26B)' : '#2cff8f' }} /></div>
              <div className="mt-1 text-xs opacity-70">{pct}% γεμάτος{pct > 90 ? ' — τα μεγάλα βίντεο μπορεί να μην ανέβουν' : ''}</div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {Object.entries(u.byKind).map(([k, v]) => <span key={k} className="rounded-full bg-white/10 px-3 py-1">{KIND[k] || k}: {v.count} · {mb(v.size)}</span>)}
          </div>
          <div className="rounded-xl bg-white/5 p-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b>🧹 Δεν χρησιμοποιούνται πουθενά: {u.unused.length} {u.unused.length === 1 ? 'αρχείο' : 'αρχεία'} · {mb(u.unusedSize)}</b>
              {u.unused.length > 0 && <button type="button" disabled={busy} className="rounded-full bg-[#FF453A] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40" onClick={() => onRemoveUnused(u.unused)}>Σβήσε τα αχρησιμοποίητα</button>}
            </div>
            <p className="mt-1 text-xs opacity-60">Δεν είναι σε καμία θέση, γκαλερί, Site ή λίστα βίντεο. Αν τα ανέβασες για μελλοντική χρήση, κράτα τα.</p>
          </div>
          <div>
            <b>Τα 20 μεγαλύτερα</b>
            <ul className="mt-1 divide-y divide-white/10">
              {u.largest.map((f) => (
                <li key={f.url} className="flex items-center gap-2 py-1.5">
                  <span className="w-16 shrink-0 tabular-nums font-bold">{mb(f.size)}</span>
                  <span className="min-w-0 flex-1 truncate" title={f.name}>{f.kind === 'video' ? '🎬' : f.kind === 'audio' ? '🎵' : '🖼️'} {f.name}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${f.used ? 'bg-[#2cff8f]/20 text-[#7BE495]' : 'bg-white/10 opacity-70'}`}>{f.used ? 'σε χρήση' : 'αχρησιμοποίητο'}</span>
                  <button type="button" disabled={busy} className="shrink-0 rounded-full bg-[#FF453A]/20 px-2 py-0.5 text-[11px] font-bold text-[#FF8A80] disabled:opacity-40" onClick={() => onRemove(f)}>🗑</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
