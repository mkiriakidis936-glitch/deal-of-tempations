import React, { useState } from 'react';
import { request } from '@/api/apiClient';
import { trialOf } from '@/data/modes/campaignContent';

// 17.1.0 · «🔮 Θα τα καταφέρει;» — όσο τρέχει η δοκιμασία μιας άλλης, οι υπόλοιπες μαντεύουν. Μόνο για τη δόξα
// (δεν αλλάζει πόντους). Η TV δείχνει ζωντανά πόσες είπαν ναι/όχι και στο τέλος ποιες το βρήκαν.
export default function BetCard({ state, me, sessionCode }) {
  const cg = state?.mg?.cg;
  const tr = cg?.trial;
  const [sent, setSent] = useState({});
  const [err, setErr] = useState('');
  if (!tr || tr.done || !me?.id || tr.pid === me.id) return null;
  const t = trialOf(tr.id);
  const name = (state.players || []).find((p) => p.id === tr.pid)?.name || '—';
  const mine = (state.bets && Number(state.bets.at) === Number(tr.at) ? state.bets.votes?.[me.id] : null) || sent[tr.at];
  const bet = async (choice) => {
    setErr(''); setSent((s) => ({ ...s, [tr.at]: choice }));
    try { navigator.vibrate?.(15); } catch { /* */ }
    try { await request('POST', '/api/entities/bet', { sessionCode, playerId: me.id, at: tr.at, choice }); }
    catch (e) { setErr(e?.message || 'Δεν στάλθηκε.'); setSent((s) => ({ ...s, [tr.at]: undefined })); }
  };
  return (
    <section className="rounded-3xl p-4 text-white" style={{ background: 'linear-gradient(135deg,#241A14,#120F16)', boxShadow: 'inset 0 0 0 1px rgba(232, 194, 107,.45)' }}>
      <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-f7e3a8,#F7E3A8)]">🔮 Μάντεψε</div>
      <div className="mt-1 text-[17px] font-bold leading-tight">Θα τα καταφέρει η {name};</div>
      {t && <div className="text-[13px] text-white/60">{t.icon} {t.title}</div>}
      {mine ? (
        <div className="mt-3 rounded-2xl bg-white/10 px-3 py-2 text-[15px] font-bold">Είπες: {mine === 'win' ? '✅ Ναι, θα τα καταφέρει' : '❌ Όχι, δεν θα τα καταφέρει'}</div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => bet('win')} className="h-12 rounded-full bg-[#30D158] text-[15px] font-black text-black">✅ Ναι</button>
          <button type="button" onClick={() => bet('lose')} className="h-12 rounded-full bg-[#FF453A] text-[15px] font-black text-white">❌ Όχι</button>
        </div>
      )}
      {err && <div role="alert" className="mt-2 text-[13px] text-[#FF6961]">{err}</div>}
    </section>
  );
}
