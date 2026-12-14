// 33.3.0 · Πίνακας «τι ισχύει τώρα» για κάθε παίκτρια (μόνο στο Tablet).
import { useCallback, useEffect, useState } from 'react';
import { TRIALS } from '@/data/modes/campaignContent';
import { wheelItem } from '@/data/modes/movieGames';
import { ITEMS, CHECK_MINUTES, itemsFromTitle, add, toggle, releaseAll, overdue } from '@/lib/wardrobe';

export default function WardrobeTracker({ sessionCode, players = [], wheel, trial }) {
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
      <button type="button" onClick={() => setOpen(true)} className={`rounded-full px-4 py-3 font-bold text-white ${late.length ? 'bg-red-600' : 'bg-black/70'}`}>
        👠 Κατάσταση{late.length ? ` · έλεγξε ${late.map((p) => p.name).join(', ')}` : ''}
      </button>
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
