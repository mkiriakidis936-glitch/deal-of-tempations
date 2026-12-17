import React, { useState } from 'react';
import { DJ_PADS, djPress, sayPatch } from '@/lib/djDeck';

// 28.0.0 · 🎧 DJ Κονσόλα & 🎙️ Φωνή παρουσιαστή (Tablet). Ό,τι πατάς παίζει αμέσως στην TV.
const QUICK = ['Χειροκρότημα για την παίκτρια!', 'Μένουν δύο λεπτά!', 'Διάλειμμα! Γεμίστε τα ποτήρια!', 'Πάμε στο Φινάλε!'];
export default function SoundDeck({ state, updateState, openSignal = 0 }) {
  const [open, setOpen] = useState(false);
  // 34.0.0 · ανοίγει από την κάτω μπάρα του Tablet (SOUNDDECK / LIVE COMMENTS)
  React.useEffect(() => { if (openSignal) setOpen(true); }, [openSignal]);
  const [text, setText] = useState('');
  const [last, setLast] = useState('');
  const on = !!state?.announcer;
  const press = (id) => { updateState(djPress(id)); setLast(id); setTimeout(() => setLast(''), 700); };
  const say = (t) => { const p = sayPatch(t); if (p.say) updateState(p); };
  return (
    <div className="mvg-glass rounded-[22px] p-3">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-2 text-left">
        <span className="font-black">🎧 DJ Κονσόλα & 🎙️ Φωνή</span>
        <span className="text-xs opacity-70">{on ? '🎙️ Φωνή ON' : '🎙️ Φωνή OFF'} · {open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {DJ_PADS.map((p) => (
              <button key={p.id} type="button" onClick={() => press(p.id)}
                className={`gx-press flex h-20 flex-col items-center justify-center rounded-2xl text-sm font-bold transition ${last === p.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>
                <span className="text-3xl leading-none">{p.icon}</span>{p.label}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-black/30 px-4 py-3">
            <span className="min-w-0">
              <span className="block font-semibold">🎙️ Φωνή παρουσιαστή στην TV</span>
              <span className="block text-xs opacity-60">Λέει πράξεις, κάρτες, δοκιμασίες, ανατροπές, Μάχη, Εχθρό και στέψη, με την ελληνική φωνή της TV. Αν η TV δεν έχει, το γράφει στην οθόνη.</span>
            </span>
            <input type="checkbox" role="switch" className="h-6 w-11 shrink-0 accent-[color:var(--pg-e8c26b,#E8C26B)]" checked={on} onChange={(e) => updateState({ announcer: e.target.checked })} />
          </label>
          <div className="space-y-2 rounded-2xl bg-black/30 p-3">
            <div className="text-sm font-semibold">🗣️ Πες στην TV</div>
            <div className="flex gap-2">
              <input className="ui-input min-w-0 flex-1" value={text} maxLength={220} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { say(text); setText(''); } }} placeholder="Γράψε κάτι και η TV το λέει…" />
              <button type="button" disabled={!text.trim()} onClick={() => { say(text); setText(''); }} className="rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-4 font-bold text-black disabled:opacity-40">Πες το</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK.map((q) => <button key={q} type="button" onClick={() => say(q)} className="rounded-full bg-white/10 px-3 py-1.5 text-xs">{q}</button>)}
              <button type="button" onClick={() => say('Δοκιμή φωνής. Με ακούτε;')} className="rounded-full bg-white/10 px-3 py-1.5 text-xs">🔊 Δοκιμή φωνής</button>
            </div>
          </div>
          <p className="text-xs opacity-50">Δικούς σου ήχους ανεβάζεις στο Admin → Περιεχόμενο → 🧭 Όλες οι θέσεις → Ήχοι παιχνιδιού (DJ ·…). Σε ΣΤΟΠ η TV σιωπά.</p>
        </div>
      )}
    </div>
  );
}
