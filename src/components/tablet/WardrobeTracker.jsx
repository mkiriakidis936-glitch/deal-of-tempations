// 33.3.0 · Πίνακας «τι ισχύει τώρα» για κάθε παίκτρια (μόνο στο Tablet).
import { useCallback, useEffect, useState } from 'react';
import { TRIALS } from '@/data/modes/campaignContent';
import { wheelItem } from '@/data/modes/movieGames';
import { ITEMS, CHECK_MINUTES, itemsFromTitle, add, toggle, releaseAll, overdue } from '@/lib/wardrobe';

export default function WardrobeTracker({ sessionCode, players = [], wheel, trial, colorOf = () => '#E8C26B', stopped = false, onStop }) {
  const key = `dot_wardrobe_${sessionCode}`;
  const [data, setData] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) || { flags: {}, seen: 0 }; } catch { return { flags: {}, seen: 0 }; }
  });
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* μόνο μνήμη */ } }, [key, data]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(t); }, []);

  // Αυτόματα από Τροχό, όταν ολοκληρωθεί η ποινή (μία φορά ανά γύρισμα).
  useEffect(() => {
    if (!wheel?.done || wheel.passed || !wheel.itemId || !wheel.pid || !(wheel.at > data.seen)) return;
    const ids = itemsFromTitle(wheelItem(wheel.id, wheel.itemId)?.title);
    setData((d) => ({ ...d, seen: wheel.at, flags: add(d.flags, wheel.pid, ids, Date.now()) }));
  }, [wheel, data.seen]);

  // Και από κάρτα δοκιμασίας, μόνο όταν έγινε (Επιτυχία).
  useEffect(() => {
    if (!trial?.done || trial.outcome !== 'win' || !(trial.at > (data.seenTrial || 0))) return;
    const ids = itemsFromTitle(TRIALS.find((t) => t.id === trial.id)?.title);
    setData((d) => ({ ...d, seenTrial: trial.at, flags: add(d.flags, trial.pid, ids, Date.now()) }));
  }, [trial, data.seenTrial]);

  const change = useCallback((fn) => setData((d) => ({ ...d, flags: fn(d.flags) })), []);
  const late = players.filter((p) => overdue(data.flags[p.id], now));
  const anyTied = Object.values(data.flags).some((m) => ITEMS.some((i) => i.tied && i.id in m));

  return (
    <>
      {/* 36.0.0 · Στήλη «ΚΑΤΑΣΤΑΣΗ ΠΑΙΚΤΡΙΩΝ»: χρωματιστή κάρτα ανά παίκτρια με ό,τι ισχύει τώρα· πάτημα = λεπτομέρειες */}
      <section className="cx-status" aria-label="Κατάσταση παικτριών">
        <div className="cx-status__h">👠 ΚΑΤΑΣΤΑΣΗ ΠΑΙΚΤΡΙΩΝ</div>
        <div className="cx-status__list">
          {players.map((p) => {
            const mine = data.flags[p.id] || {};
            const on = ITEMS.filter((i) => i.id in mine);
            const bad = overdue(mine, now);
            return (
              <button key={p.id} type="button" onClick={() => setOpen(true)} className={`cx-status__card ${bad ? 'is-late' : ''}`} style={{ '--pc': colorOf(p.id) }}>
                <b>{p.name}{bad ? ` · έλεγξέ την (${CHECK_MINUTES}′+)` : ''}</b>
                <span>{on.length ? on.map((i) => `${i.tied ? '🔗' : '•'} ${i.label}${i.tied ? ` ${Math.max(0, Math.floor((now - mine[i.id]) / 60000))}′` : ''}`).join(' · ') : 'Ελεύθερη'}</span>
              </button>
            );
          })}
          {!players.length && <p className="px-2 text-white/60">Δεν υπάρχουν παίκτριες ακόμα.</p>}
        </div>
        <button type="button" className="cx-status__stop" onClick={() => { change(releaseAll); if (!stopped) onStop?.(); }}>
          🔓 ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ
        </button>
      </section>
      {open && (
        <div role="dialog" aria-label="Κατάσταση παικτριών" className="fixed inset-0 z-[200] overflow-y-auto bg-neutral-950 p-4 text-white">
          <div className="mb-4 flex flex-wrap gap-2">
            <button type="button" className="rounded-xl bg-white/10 px-4 py-3" onClick={() => setOpen(false)}>Κλείσιμο</button>
            <button type="button" disabled={!anyTied} className="rounded-xl bg-red-600 px-4 py-3 font-bold disabled:opacity-40" onClick={() => change(releaseAll)}>Λύθηκαν όλες</button>
          </div>
          {!players.length && <p>Δεν υπάρχουν παίκτριες ακόμα.</p>}
          {players.map((p) => {
            const mine = data.flags[p.id] || {};
            return (
              <section key={p.id} className={`mb-3 rounded-2xl p-3 ${overdue(mine, now) ? 'bg-red-950' : 'bg-white/5'}`}>
                <h3 className="mb-2 font-bold">{p.name}{overdue(mine, now) ? ` · πάνω από ${CHECK_MINUTES}′, έλεγξέ την` : ''}</h3>
                <div className="flex flex-wrap gap-2">
                  {ITEMS.map((i) => (
                    <button key={i.id} type="button" aria-pressed={i.id in mine} onClick={() => change((f) => toggle(f, p.id, i.id, Date.now()))}
                      className={`rounded-full px-3 py-2 text-sm ${i.id in mine ? (i.tied ? 'bg-red-600' : 'bg-pink-600') : 'bg-white/10'}`}>
                      {i.label}{i.id in mine && i.tied ? ` ${Math.max(0, Math.floor((now - mine[i.id]) / 60000))}′` : ''}
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
