// 23.3.0 · ☀️ Summer Edition: εποχή της εφαρμογής και ποιες φωτογραφίες ανεβάζεις στον Χάρτη (χειμερινές ή καλοκαιρινές).
import React from 'react';
import { SEASON_DEFAULT, seasonOf } from '@/lib/season';

const MONTHS = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μάι', 'Ιούν', 'Ιούλ', 'Αύγ', 'Σεπ', 'Οκτ', 'Νοέ', 'Δεκ'];
const countUrls = (v) => (typeof v === 'string' ? (/^(https?:|\/)/.test(v) ? 1 : 0) : Array.isArray(v) ? v.reduce((n, x) => n + countUrls(x), 0) : v && typeof v === 'object' ? Object.entries(v).reduce((n, [k, x]) => n + (k === 'photoHistory' ? 0 : countUrls(x)), 0) : 0);

export default function SeasonCard({ ov = {}, onSave, busy = false, layer, setLayer, total = 0 }) {
  const s = { ...SEASON_DEFAULT, ...(ov.season || {}) };
  const now = seasonOf(ov);
  const save = (patch) => onSave?.({ ...ov, season: { ...s, ...patch } });
  const summerCount = countUrls(ov.summer || {});
  return (
    <section className="space-y-3 rounded-3xl border border-white/10 bg-[color:var(--pg-141117,#141117)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <b className="text-base">☀️ Εποχή</b>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${now === 'summer' ? 'bg-[#FFB340]/20 text-[#FFD08A]' : 'bg-[#64D2FF]/15 text-[#9BE3FF]'}`}>Τώρα: {now === 'summer' ? '☀️ Καλοκαίρι' : '❄️ Χειμώνας'}</span>
        <div className="flex flex-wrap gap-1">{[['winter', '❄️ Χειμώνας'], ['summer', '☀️ Καλοκαίρι'], ['auto', '🗓️ Αυτόματα ανά μήνα']].map(([k, l]) => <button key={k} type="button" disabled={busy} aria-pressed={s.mode === k} onClick={() => save({ mode: k })} className={`h-9 rounded-full px-3 text-xs font-semibold ${s.mode === k ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>{l}</button>)}</div>
      </div>
      {s.mode === 'auto' && <div className="flex flex-wrap items-center gap-1.5 text-xs"><span className="text-white/60">Καλοκαίρι τους μήνες:</span>{MONTHS.map((m, i) => { const on = (s.months || []).includes(i + 1); return <button key={m} type="button" disabled={busy} aria-pressed={on} onClick={() => save({ months: on ? s.months.filter((x) => x !== i + 1) : [...(s.months || []), i + 1].sort((a, b) => a - b) })} className={`h-8 rounded-full px-2.5 ${on ? 'bg-[#FFB340] text-black font-bold' : 'bg-white/10'}`}>{m}</button>; })}</div>}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-white/60">Στον Χάρτη ανεβάζεις:</span>
        <button type="button" aria-pressed={layer === 'winter'} onClick={() => setLayer('winter')} className={`h-9 rounded-full px-3 text-xs font-semibold ${layer === 'winter' ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>❄️ Τις κανονικές</button>
        <button type="button" aria-pressed={layer === 'summer'} onClick={() => setLayer('summer')} className={`h-9 rounded-full px-3 text-xs font-semibold ${layer === 'summer' ? 'bg-[#FFB340] text-black' : 'bg-white/10'}`}>☀️ Τις καλοκαιρινές ({summerCount}{total ? ` από ${total}` : ''})</button>
      </div>
      {layer === 'summer' && <p className="text-[12px] text-white/55">Ίδιες θέσεις με ονόματα «…_summer.jpg» και «…_summer_16x9.jpg» (όπως στα .txt). Το καλοκαίρι κάθε θέση δείχνει την καλοκαιρινή της· όπου δεν υπάρχει, μένει η κανονική.</p>}
    </section>
  );
}
