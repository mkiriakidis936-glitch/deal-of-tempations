import React from 'react';
import { Scaled } from '@/components/admin/AdminTriplePreview';

// 17.2.0 · «Βραδιά σε 3 βήματα» + ζωντανή TV μέσα στο Admin.
// Τα βήματα διαβάζουν την ίδια ετοιμότητα (lib/readiness) — δεν υπάρχει δεύτερος έλεγχος που να διαφωνεί.
const STEPS = [
  { n: 1, title: 'Παρτίδα', hint: 'Κωδικός, κοπέλες, όρια & συναίνεση', ids: ['session', 'players', 'consent'] },
  { n: 2, title: 'Κοπέλες & κινητά', hint: 'Μπήκαν από το QR, ειδοποιήσεις', ids: ['phones', 'push'] },
  { n: 3, title: 'Φωτογραφίες', hint: 'Υποχρεωτικές θέσεις & σβησμένα αρχεία', ids: ['media', 'broken'] },
];

export default function NightWizard({ readiness, onNavigate = () => {}, code = '' }) {
  const items = readiness?.items || [];
  const step = (s) => {
    const list = items.filter((it) => s.ids.includes(it.id));
    const todo = list.filter((it) => it.status !== 'ok');
    return { list, todo, ok: list.length > 0 && todo.length === 0 };
  };
  const states = STEPS.map(step);
  const allOk = states.every((s) => s.ok);
  const open = (path) => window.open(path, '_blank', 'noopener');
  return (
    <section className="adm-card space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="adm-label adm-label--caps">Απόψε</div>
          <h2 className="text-2xl font-bold text-[#F7E3A8]">Βραδιά σε 3 βήματα</h2>
          <p className="text-sm text-[#e5c76b]/70">{allOk ? 'Όλα έτοιμα — άνοιξε TV και Tablet και ξεκίνα.' : 'Πάτα σε ό,τι λείπει και σε πηγαίνει κατευθείαν εκεί.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => open('/tv')} className={`adm-btn ${allOk ? 'adm-btn--primary' : ''}`}>📺 Άνοιξε TV</button>
          <button type="button" onClick={() => open('/')} className={`adm-btn ${allOk ? 'adm-btn--primary' : ''}`}>📱 Άνοιξε Tablet & ξεκίνα</button>
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {STEPS.map((s, i) => {
          const st = states[i];
          return (
            <div key={s.n} className="rounded-2xl p-4" style={{ background: st.ok ? 'rgba(48,209,88,.10)' : 'rgba(255,159,10,.08)', boxShadow: `inset 0 0 0 1px ${st.ok ? 'rgba(48,209,88,.45)' : 'rgba(255,159,10,.45)'}` }}>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg font-black" style={{ background: st.ok ? '#30D158' : '#FF9F0A', color: '#000' }}>{st.ok ? '✓' : s.n}</span>
                <div className="min-w-0">
                  <div className="text-lg font-bold">{s.title}</div>
                  <div className="truncate text-xs text-[#e5c76b]/70">{s.hint}</div>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {st.list.map((it) => (
                  <div key={it.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate">{it.status === 'ok' ? '✅' : it.status === 'warn' ? '⚠️' : '⭕'} {it.label}{it.detail ? <span className="text-[#e5c76b]/60"> · {it.detail}</span> : null}</span>
                    {it.status !== 'ok' && it.tab && <button type="button" onClick={() => onNavigate(it.tab)} className="shrink-0 rounded-full bg-[#E8C26B] px-3 py-1 text-xs font-bold text-black">{it.fix || 'Φτιάξ’ το'} →</button>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {code && (
        <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs"><span className="adm-label adm-label--caps">🔴 Ζωντανά στην TV · {code}</span><button type="button" onClick={() => open('/tv')} className="adm-link">Πλήρης οθόνη →</button></div>
            <div className="overflow-hidden rounded-2xl" style={{ boxShadow: 'inset 0 0 0 1px rgba(232,194,107,.35)' }}>
              <Scaled width={1280} height={720}>
                <iframe title="Ζωντανή TV" tabIndex={-1} src={`/tv?code=${encodeURIComponent(code)}&preview=1`} style={{ width: 1280, height: 720, border: 0, pointerEvents: 'none' }} />
              </Scaled>
            </div>
          </div>
          <div className="space-y-2">
            <div className="adm-label adm-label--caps">Γρήγορα</div>
            <button type="button" onClick={() => onNavigate('show')} className="adm-btn w-full justify-start">🎬 Ζωντανό Σόου — έλεγχος βραδιάς</button>
            <button type="button" onClick={() => onNavigate('players')} className="adm-btn w-full justify-start">👥 Κοπέλες, PIN & ρόλοι</button>
            <button type="button" onClick={() => onNavigate('links')} className="adm-btn w-full justify-start">🔗 QR για τα κινητά</button>
            <button type="button" onClick={() => onNavigate('media')} className="adm-btn w-full justify-start">🖼️ Φωτογραφίες ποινών</button>
            <button type="button" onClick={() => onNavigate('rehearsal')} className="adm-btn w-full justify-start">🧪 Πρόβα με bots</button>
          </div>
        </div>
      )}
    </section>
  );
}
