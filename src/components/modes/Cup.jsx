// 34.8.0 · Tablet: κλήρωση & νικήτριες. TV: πίνακας και κύπελλο.
import { useState } from 'react';
import { createCup, setWinner, roundName } from '@/lib/cup';

export function CupTablet({ cg, up, players, stopped }) {
  const [undo, setUndo] = useState([]);
  const cup = cg.champ;
  const set = (next) => { setUndo((u) => [...u, cup || null]); up((c) => ({ ...c, champ: next })); };
  const start = (size) => { const next = createCup(players, { size }); if (next) set({ ...next, onTV: true }); };
  const btn = 'rounded-xl bg-white/10 px-3 py-3 font-bold disabled:opacity-40';
  return (
    <details className="rounded-2xl bg-white/10 p-3 text-white">
      <summary className="font-bold">⚔️ Πρωτάθλημα{cup?.champion ? ` · 🏆 ${cup.champion}` : ''}</summary>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={stopped || players.length < 2} onClick={() => start(1)}>Νέα κλήρωση · ατομικό</button>
        <button type="button" className={btn} disabled={stopped || players.length < 4} onClick={() => start(2)}>Νέα κλήρωση · ζευγάρια</button>
        <button type="button" className={btn} disabled={stopped || players.length < 6} onClick={() => start(3)}>Νέα κλήρωση · τριάδες</button>
        {cup && <button type="button" className={btn} onClick={() => up((c) => ({ ...c, champ: { ...c.champ, onTV: !c.champ.onTV } }))}>{cup.onTV ? 'Κρύψε από TV' : 'Δείξε στην TV'}</button>}
        <button type="button" className={btn} disabled={!undo.length} onClick={() => { const prev = undo.at(-1); setUndo(undo.slice(0, -1)); up((c) => ({ ...c, champ: prev })); }}>↶ Αναίρεση</button>
      </div>
      {cup && !cup.champion && cup.rounds.at(-1).map((m, i) => (
        <div key={i} className="mt-2 flex items-center gap-2">
          {[m.a, m.b].map((n) => n && (
            <button key={n} type="button" className={`${btn} flex-1 ${m.winner === n ? 'bg-emerald-700' : ''}`} disabled={stopped || !!m.winner} onClick={() => set(setWinner(cup, i, n))}>{n}{m.b === null ? ' (περνά)' : ''}</button>
          ))}
        </div>
      ))}
    </details>
  );
}

export function CupTV({ cup, stopped }) {
  if (!cup?.onTV || stopped) return null;
  return (
    <div role="status" className="fixed inset-0 z-[270] flex flex-col items-center justify-center gap-6 bg-neutral-950 p-8 text-white">
      <h2 className="text-5xl font-black">{cup.champion ? `🏆 ${cup.champion}` : '⚔️ Πρωτάθλημα'}</h2>
      {cup.champion && <p className="text-3xl text-amber-300">Κατακτά το κύπελλο!</p>}
      <div className="flex w-full justify-center gap-6">
        {cup.rounds.map((r, i) => (
          <div key={i} className="flex min-w-56 flex-col justify-around gap-4">
            <p className="text-center tracking-widest text-amber-300">{roundName(r.length)}</p>
            {r.map((m, j) => (
              <div key={j} className="rounded-2xl bg-white/10 p-3 text-2xl">
                {[m.a, m.b || '—'].map((n, k) => <p key={k} className={m.winner === n ? 'font-black text-emerald-400' : m.winner ? 'opacity-40' : ''}>{n}</p>)}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
