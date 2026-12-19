import React, { useCallback, useEffect, useState } from 'react';
import { DockItem } from '@/design/ui';
import { request } from '@/api/apiClient';
import { modeMeta } from '@/data/modes/modeRegistry';

// 14.0.0 · «⏪ Επαναφορά»: ο server κρατά μόνος του ένα στιγμιότυπο της βραδιάς κάθε 5′ (τα τελευταία ~60′).
// Αν κάτι στραβώσει (λάθος πάτημα, κολλημένη φάση), η βραδιά γυρίζει σε εκείνο το σημείο σε όλες τις οθόνες.
// Η ίδια η επαναφορά κρατά πρώτα την τωρινή κατάσταση, άρα αναιρείται.
const KIND = { auto: 'αυτόματο', manual: 'χειροκίνητο', 'before-restore': 'πριν από επαναφορά' };
const ago = (ms) => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  return m < 1 ? 'μόλις τώρα' : m === 1 ? 'πριν 1′' : `πριν ${m}′`;
};

export default function RewindControl({ sessionCode, inline=false }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const code = encodeURIComponent(sessionCode || '');

  const load = useCallback(async () => {
    try { const r = await request('GET', `/api/rewind/${code}`); setItems(r?.items || []); } catch (e) { setMsg({ ok: false, text: e.message }); }
  }, [code]);
  useEffect(() => { if (open) load(); }, [open, load]);

  const saveNow = async () => {
    setBusy('now'); setMsg(null);
    try { await request('POST', `/api/rewind/${code}/now`, {}); setMsg({ ok: true, text: 'Κρατήθηκε στιγμιότυπο τώρα ✓' }); await load(); } catch (e) { setMsg({ ok: false, text: e.message }); }
    setBusy('');
  };
  const restore = async (it) => {
    const when = new Date(it.created).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' });
    if (!window.confirm(`Η βραδιά θα γυρίσει στις ${when} σε όλες τις οθόνες (TV, κινητά, Tablet).\nΗ τωρινή κατάσταση κρατιέται, άρα μπορείς να το αναιρέσεις.\n\nΣυνέχεια;`)) return;
    setBusy(it.id); setMsg(null);
    try { await request('POST', `/api/rewind/${code}/${encodeURIComponent(it.id)}/restore`, {}); setMsg({ ok: true, text: `Η βραδιά γύρισε στις ${when} ✓` }); await load(); } catch (e) { setMsg({ ok: false, text: e.message }); }
    setBusy('');
  };

  if (!sessionCode) return null;
  return (
    <>
      {inline ? <button type="button" onClick={()=>setOpen(true)}>⏪ Recovery</button> : <DockItem order={3} fallbackClassName="fixed bottom-[26rem] left-3 z-[65]">
        <button type="button" className="ui-btn" onClick={() => setOpen(true)} aria-label="Επαναφορά βραδιάς σε προηγούμενο σημείο">⏪ Επαναφορά</button>
      </DockItem>}
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center" onClick={() => setOpen(false)}>
          <div className="glass-panel max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-3xl p-4 text-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <div className="text-xl font-bold">⏪ Επαναφορά βραδιάς</div>
              <button type="button" className="ui-btn ui-btn--sm" onClick={() => setOpen(false)}>Κλείσιμο</button>
            </div>
            <p className="mt-2 text-sm text-white/65">Ένα στιγμιότυπο κάθε 5′ μόνο του. Πάτα σε ένα σημείο για να γυρίσει εκεί όλη η βραδιά.</p>
            <button type="button" disabled={!!busy} onClick={saveNow} className="ui-btn ui-btn--sm ui-btn--block mt-3 disabled:opacity-50">📌 Κράτα στιγμιότυπο τώρα</button>
            {msg && <p className={`mt-3 rounded-xl p-2 text-sm ${msg.ok ? 'bg-emerald-500/20' : 'bg-[#ff2d55]/20'}`}>{msg.text}</p>}
            <div className="mt-3 space-y-2">
              {!items.length && <p className="rounded-2xl bg-black/30 p-3 text-sm text-white/60">Δεν υπάρχει ακόμη στιγμιότυπο. Το πρώτο κρατιέται με την πρώτη αλλαγή της βραδιάς.</p>}
              {items.map((it) => (
                <button key={it.id} type="button" disabled={!!busy} onClick={() => restore(it)} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-black/30 px-4 py-3 text-left transition hover:bg-white/10 disabled:opacity-50">
                  <span className="min-w-0">
                    <span className="block font-semibold">{new Date(it.created).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' })} · {ago(it.created)}</span>
                    <span className="block truncate text-xs text-white/55">{[modeMeta(it.summary?.mode)?.name || it.summary?.mode, it.summary?.phase, it.summary?.players ? `${it.summary.players} παίκτριες` : '', it.summary?.leader ? `πρώτη: ${it.summary.leader}` : ''].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-white/45">{busy === it.id ? '…' : KIND[it.kind] || ''}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
