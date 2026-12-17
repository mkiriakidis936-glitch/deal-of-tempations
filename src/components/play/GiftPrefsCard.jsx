import React, { useState } from 'react';
import { request } from '@/api/apiClient';
import { SHOE_STYLES } from '@/data/modes/movieMedia';
import { GIFT_COLORS, HEELS } from '@/lib/gifts';
import { movieArt } from '@/lib/movieArt';

// 20.0.0 · «🎁 Για το δώρο σου» — μικρό ερωτηματολόγιο στο κινητό: νούμερο, στυλ (με φωτογραφίες), χρώματα,
// τακούνι, «τι δεν θα φορούσα ποτέ». Οι απαντήσεις φαίνονται ΜΟΝΟ στη διοργανώτρια (Ντουλάπα Δώρων) και στα παιχνίδια
// «Γυάλινο γοβάκι» / «Ποια από εμάς;» (χωρίς να φαίνεται ποια απάντησε τι).
const SIZES = [35, 35.5, 36, 36.5, 37, 37.5, 38, 38.5, 39, 39.5, 40, 40.5, 41, 42];
const chip = (on) => `rounded-full px-3 py-2 text-[14px] font-bold ${on ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10 text-white'}`;

export default function GiftPrefsCard({ state, me, sessionCode }) {
  const mine = state?.giftPrefs?.[me?.id];
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(() => ({ size: mine?.size || '', styles: mine?.styles || [], colors: mine?.colors || [], heel: mine?.heel || '', never: mine?.never || '' }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!me?.id) return null;
  const toggle = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const send = async () => {
    setBusy(true); setErr('');
    try { await request('POST', '/api/entities/gift-prefs', { sessionCode, playerId: me.id, prefs: { ...f, size: Number(f.size) } }); setOpen(false); }
    catch (e) { setErr(e?.message || 'Δεν στάλθηκε — δοκίμασε ξανά.'); }
    setBusy(false);
  };
  // Μέσα στο παιχνίδι μένει μικρό (για να μην κρύβει τις κινήσεις)· πριν την έναρξη ανοίγει ολόκληρο.
  const inGame = !!state?.mg?.cg && state.mg.cg.status !== 'transition';
  if ((mine || inGame) && !open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-3xl px-4 py-3 text-left text-white" style={mine ? { background: 'rgba(255,255,255,.05)' } : { background: 'linear-gradient(135deg,#3a1d38,#141018)', boxShadow: 'inset 0 0 0 1px rgba(224, 87, 127,.45)' }}>
        <span className="text-2xl">🎁</span>
        <span className="min-w-0 flex-1">{mine
          ? <><b className="block text-[15px]">Για το δώρο σου ✓</b><span className="text-[13px] text-white/60">Νο {mine.size}{mine.styles?.length ? ` · ${mine.styles.length} στυλ` : ''} — πάτα για αλλαγή</span></>
          : <><b className="block text-[15px]">Για το δώρο σου — 1 λεπτό</b><span className="text-[13px] text-white/60">Νούμερο, στυλ, χρώμα · πάτα να απαντήσεις</span></>}</span>
      </button>
    );
  }
  return (
    <section className="space-y-3 rounded-3xl p-4 text-white" style={{ background: 'linear-gradient(160deg,#3a1d38,#141018)', boxShadow: 'inset 0 0 0 1px rgba(224, 87, 127,.45)' }}>
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e0577f,#E0577F)]">🎁 Για το δώρο σου</div>
        <div className="text-[18px] font-black leading-tight">Πες μας τι σου αρέσει — τα δώρα της βραδιάς διαλέγονται για σένα</div>
        <div className="text-[13px] text-white/60">Τις απαντήσεις τις βλέπει μόνο η διοργανώτρια.</div>
      </div>
      <div>
        <div className="mb-1 text-[14px] font-bold">👣 Νούμερο παπουτσιού</div>
        <div className="flex flex-wrap gap-1.5">{SIZES.map((n) => <button key={n} type="button" onClick={() => setF((x) => ({ ...x, size: n }))} className={chip(Number(f.size) === n)}>{n}</button>)}</div>
      </div>
      <div>
        <div className="mb-1 text-[14px] font-bold">👠 Ποια στυλ σου αρέσουν; (όσα θες)</div>
        <div className="grid grid-cols-2 gap-2">
          {SHOE_STYLES.map((st) => {
            const on = f.styles.includes(st.id);
            const img = movieArt(st.slot);
            return (
              <button key={st.id} type="button" onClick={() => toggle('styles', st.id)} className={`overflow-hidden rounded-2xl text-left ${on ? 'ring-2 ring-[color:var(--pg-e8c26b,#E8C26B)]' : 'ring-1 ring-white/15'}`}>
                {img ? <img src={img} alt="" className="aspect-[4/5] w-full object-cover" /> : <div className="grid aspect-[4/5] w-full place-items-center bg-white/5 text-4xl">{st.icon}</div>}
                <div className={`px-2 py-1.5 text-[13px] font-bold ${on ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-black/40'}`}>{on ? '✓ ' : ''}{st.label}</div>
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <div className="mb-1 text-[14px] font-bold">🎨 Χρώματα</div>
        <div className="flex flex-wrap gap-1.5">{GIFT_COLORS.map((c) => <button key={c} type="button" onClick={() => toggle('colors', c)} className={chip(f.colors.includes(c))}>{c}</button>)}</div>
      </div>
      <div>
        <div className="mb-1 text-[14px] font-bold">📏 Τακούνι</div>
        <div className="flex flex-wrap gap-1.5">{Object.entries(HEELS).map(([k, l]) => <button key={k} type="button" onClick={() => setF((x) => ({ ...x, heel: k }))} className={chip(f.heel === k)}>{l}</button>)}</div>
      </div>
      <label className="block">
        <span className="mb-1 block text-[14px] font-bold">🙅‍♀️ Τι δεν θα φορούσες ποτέ;</span>
        <input value={f.never} maxLength={80} onChange={(e) => setF((x) => ({ ...x, never: e.target.value }))} placeholder="π.χ. πολύ ψηλά τακούνια" className="ui-input w-full" />
      </label>
      <button type="button" disabled={busy || !f.size} onClick={send} className="h-12 w-full rounded-full text-[16px] font-black text-black disabled:opacity-50" style={{ background: 'linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 55%,var(--pg-b8892b,#B8892B))' }}>{busy ? 'Αποστολή…' : f.size ? '💝 Αποθήκευση' : 'Διάλεξε νούμερο'}</button>
      {(mine || inGame) && <button type="button" onClick={() => setOpen(false)} className="w-full text-center text-[13px] text-white/60 underline">Κλείσιμο</button>}
      {err && <div role="alert" className="text-[13px] text-[#FF6961]">{err}</div>}
    </section>
  );
}
