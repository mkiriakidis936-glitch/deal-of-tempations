import React from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import { VILLA_THEMES, VILLA_ROOMS, VILLA_LIGHTS, EMBLEMS, villaOf, villaPatch } from '@/lib/villa';
import { teamsOf, teamName } from '@/lib/teamGames';

// 34.0.0 · PDF #6 «Προσωποποίηση Βίλας» στο Tablet: θέμα, χώροι της βίλας και πού γίνεται η δράση τώρα,
// φωτισμός της TV, σύμβολα ομάδων, σκηνικό που ανάβει με την πρόοδο και ξεχωριστή σκηνή φινάλε.
export default function VillaControl({ state, updateState, cg }) {
  const v = villaOf(state);
  const set = (patch) => updateState?.(villaPatch(state, patch));
  const teams = teamsOf(cg);
  const toggleRoom = (r) => {
    const rooms = v.rooms.includes(r) ? v.rooms.filter((x) => x !== r) : [...v.rooms, r];
    set({ rooms, room: rooms.includes(v.room) ? v.room : '' });
  };
  return (
    <Panel title="🏡 Βίλα · Προσωποποίηση">
      <div className="space-y-3 text-sm">
        <div>
          <div className="mb-1 font-semibold">Θέμα / αισθητική</div>
          <div className="flex flex-wrap gap-2">{VILLA_THEMES.map((t) => <Btn key={t.id} color={v.theme === t.id ? 'bg-amber-500' : 'bg-secondary'} onClick={() => set({ theme: t.id })}>{t.icon} {t.label}</Btn>)}</div>
        </div>
        <div>
          <div className="mb-1 font-semibold">Χώροι της βίλας</div>
          <div className="flex flex-wrap gap-2">{VILLA_ROOMS.map((r) => <Btn key={r} color={v.rooms.includes(r) ? 'bg-emerald-500' : 'bg-secondary'} onClick={() => toggleRoom(r)}>{v.rooms.includes(r) ? '✓ ' : ''}{r}</Btn>)}</div>
        </div>
        <div>
          <div className="mb-1 font-semibold">📍 Πού γίνεται η δράση τώρα (φαίνεται στην TV)</div>
          <div className="flex flex-wrap gap-2">
            <Btn color={!v.room ? 'bg-amber-500' : 'bg-secondary'} onClick={() => set({ room: '' })}>— Κανένας</Btn>
            {v.rooms.map((r) => <Btn key={r} color={v.room === r ? 'bg-amber-500' : 'bg-secondary'} onClick={() => set({ room: r })}>{r}</Btn>)}
          </div>
        </div>
        <div>
          <div className="mb-1 font-semibold">💡 Φωτισμός TV</div>
          <div className="flex flex-wrap gap-2">{VILLA_LIGHTS.map((l) => <Btn key={l.id} color={v.light === l.id ? 'bg-amber-500' : 'bg-secondary'} onClick={() => set({ light: l.id })}>{l.icon} {l.label}</Btn>)}</div>
        </div>
        {teams.length >= 2 && (
          <div>
            <div className="mb-1 font-semibold">🛡️ Σύμβολα ομάδων</div>
            {teams.map((t) => (
              <div key={t.id} className="mb-1 flex flex-wrap items-center gap-1">
                <span className="mr-1">{teamName(t.id)}:</span>
                {EMBLEMS.map((e) => <button key={e} type="button" onClick={() => set({ emblems: { ...v.emblems, [t.id]: e } })} className={`h-10 w-10 rounded-full text-xl ${v.emblems[t.id] === e ? 'bg-amber-500' : 'bg-white/10'}`}>{e}</button>)}
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Btn color={v.decor ? 'bg-emerald-500' : 'bg-secondary'} onClick={() => set({ decor: !v.decor })}>{v.decor ? '✓ ' : ''}Σκηνικό που ανάβει με την πρόοδο</Btn>
          <Btn color={v.finaleScene ? 'bg-emerald-500' : 'bg-secondary'} onClick={() => set({ finaleScene: !v.finaleScene })}>{v.finaleScene ? '✓ ' : ''}Ξεχωριστή σκηνή φινάλε</Btn>
        </div>
      </div>
    </Panel>
  );
}
