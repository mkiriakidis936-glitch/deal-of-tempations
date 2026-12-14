import React, { useState } from 'react';
import { request } from '@/api/apiClient';

// 17.1.0 · Live αντιδράσεις: πάτημα → το emoji «ανεβαίνει» στην TV με το πρόσωπο/όνομά της.
export const REACTIONS = ['😂', '🔥', '😱', '👏', '😈', '❤️'];

export default function ReactionBar({ sessionCode, me, set = REACTIONS, compact = false }) {
  const [pop, setPop] = useState(null);
  const [cool, setCool] = useState(false);
  if (!sessionCode || !me?.id) return null;
  const send = async (e) => {
    if (cool) return;
    setCool(true); setPop({ e, k: Date.now() });
    try { navigator.vibrate?.(12); } catch { /* */ }
    setTimeout(() => setCool(false), 650);
    try { await request('POST', '/api/entities/react', { sessionCode, playerId: me.id, e }); } catch { /* χωρίς δίκτυο: αγνοείται */ }
  };
  return (
    <div className={compact ? 'relative flex flex-1 items-center justify-around gap-1' : 'one-reactions relative mb-2 flex items-center justify-between gap-1.5 rounded-full px-2 py-1.5'} aria-label="Αντιδράσεις στην TV">
      <style>{'@keyframes rb-pop{0%{transform:translateY(0) scale(.8);opacity:1}100%{transform:translateY(-70px) scale(1.6);opacity:0}}'}</style>
      {set.map((e) => (
        <button key={e} type="button" onClick={() => send(e)} aria-label={`Αντίδραση ${e}`}
          className={compact ? 'grid h-11 w-11 place-items-center text-[30px] transition active:scale-90' : 'grid h-11 flex-1 place-items-center rounded-full text-[24px] transition active:scale-90'} style={compact ? undefined : { background: 'rgba(255,240,210,.07)' }}>
          {e}
        </button>
      ))}
      {pop && <span key={pop.k} className="rb-pop pointer-events-none absolute left-1/2 top-0 text-4xl">{pop.e}</span>}
    </div>
  );
}
