import React, { useEffect, useState } from 'react';
import { FORMATS, CONTINENTS, continentOf } from '@/data/modes/campaignContent';
import { MINI_GAMES } from '@/lib/miniGames';

// 31.1.0 · 📅 Πρόγραμμα βραδιάς: ορίζεις από πριν σετ, ηπείρους ανά πράξη, λεπτά και mini-games — και ξεκινά με ένα κουμπί.
// Μένει αποθηκευμένο σε αυτό το Tablet μέχρι να το αλλάξεις.
const KEY = 'dot_night_plan_v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const fresh = (format) => ({ format, acts: FORMATS[format].acts.map((a) => ({ continent: a.continent, minutes: 60, minis: [] })) });

export default function NightPlanner({ disabled, onStart }) {
  const [plan, setPlan] = useState(() => load() || fresh('quick'));
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(plan)); } catch { /* */ } }, [plan]);
  const setAct = (i, patch) => setPlan((p) => ({ ...p, acts: p.acts.map((a, k) => (k === i ? { ...a, ...patch } : a)) }));
  return (
    <div className="mvg-glass space-y-3 p-4">
      <div className="text-lg font-bold">📅 Πρόγραμμα βραδιάς</div>
      <div className="flex flex-wrap gap-2">
        {Object.values(FORMATS).map((f) => <button key={f.id} type="button" aria-pressed={plan.format === f.id} className={`ui-btn ${plan.format === f.id ? 'ui-btn--primary' : ''}`} onClick={() => setPlan(fresh(f.id))}>{f.label}</button>)}
      </div>
      <ol className="space-y-2">
        {plan.acts.map((a, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2">
            <b className="w-20">Πράξη {i + 1}</b>
            <select className="ui-input" value={a.continent} onChange={(e) => setAct(i, { continent: e.target.value })} aria-label={`Ήπειρος πράξης ${i + 1}`}>
              {CONTINENTS.map((c) => <option key={c.id} value={c.id}>{continentOf(c.id).name}</option>)}
            </select>
            <label className="flex items-center gap-1">⏱ <input type="number" min="10" max="600" step="5" className="ui-input w-24" value={a.minutes} onChange={(e) => setAct(i, { minutes: Math.max(10, Number(e.target.value) || 60) })} /> λεπτά</label>
            {MINI_GAMES.map((g) => (
              <label key={g.id} className="flex items-center gap-1"><input type="checkbox" checked={(a.minis || []).includes(g.id)} onChange={(e) => setAct(i, { minis: e.target.checked ? [...(a.minis || []), g.id] : (a.minis || []).filter((x) => x !== g.id) })} />{g.icon}</label>
            ))}
          </li>
        ))}
      </ol>
      <button type="button" className="ui-btn ui-btn--primary w-full" disabled={disabled} onClick={() => onStart(plan)}>▶ Ξεκίνα με το πρόγραμμα</button>
    </div>
  );
}
