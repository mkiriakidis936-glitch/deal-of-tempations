import React, { useEffect, useState } from 'react';
import { FORMATS, CONTINENTS, continentOf } from '@/data/modes/campaignContent';
import { MINI_GAMES } from '@/lib/miniGames';
import { autoPlan } from '@/lib/nightFlow'; // 32.1.0
import { teamTrialOf, teamBoxOf, bankerOfferOf } from '@/data/modes/teamTrials';
import { loadTemplates, saveTemplate, deleteTemplate, templateFromPlan } from '@/lib/nightTemplates'; // 32.5.0
import { NIGHT_PACKS, packPlan } from '@/lib/release4'; // 4.0.0 · 📦 Πακέτα βραδιάς

// 31.1.0 · 📅 Πρόγραμμα βραδιάς: ορίζεις από πριν σετ, ηπείρους ανά πράξη, λεπτά και mini-games — και ξεκινά με ένα κουμπί.
// Μένει αποθηκευμένο σε αυτό το Tablet μέχρι να το αλλάξεις.
const KEY = 'dot_night_plan_v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const fresh = (format) => autoPlan(format); // 32.1.0 · ⚙️ αυτόματο πρόγραμμα για τη διάρκεια

export default function NightPlanner({ disabled, onStart }) {
  const [plan, setPlan] = useState(() => load() || fresh('quick'));
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(plan)); } catch { /* */ } }, [plan]);
  const setAct = (i, patch) => setPlan((p) => ({ ...p, acts: p.acts.map((a, k) => (k === i ? { ...a, ...patch } : a)) }));
  // 32.5.0 · 💾 Πρότυπα βραδιάς
  const [tpls, setTpls] = useState([]);
  const [tplName, setTplName] = useState('');
  const [tplMsg, setTplMsg] = useState('');
  useEffect(() => { loadTemplates().then(setTpls); }, []);
  const doSave = async () => { try { setTpls(await saveTemplate(templateFromPlan(plan, tplName))); setTplMsg('✓ Αποθηκεύτηκε'); setTplName(''); } catch { setTplMsg('Δεν αποθηκεύτηκε'); } };
  const doLoad = (t) => { setPlan({ ...JSON.parse(JSON.stringify(t.plan)), teamsByName: t.teamsByName || [] }); setTplMsg(`📂 ${t.name}`); };
  const doDel = async (t) => { if (window.confirm(`Διαγραφή προτύπου «${t.name}»;`)) setTpls(await deleteTemplate(t.id)); };
  return (
    <div className="mvg-glass space-y-3 p-4">
      <div className="text-lg font-bold">📅 Πρόγραμμα βραδιάς</div>
      {/* 4.0.0 · 📦 Πακέτα βραδιάς: με ένα κουμπί μορφή, λεπτά, ρυθμός, ένταση και VIP */}
      <div className="space-y-2 rounded-xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] p-3">
        <b>📦 Πακέτα βραδιάς</b>
        <div className="grid gap-2 sm:grid-cols-2">
          {NIGHT_PACKS.map((p) => (
            <div key={p.id} className={`space-y-1 rounded-xl p-2 ${plan.pack === p.id ? 'bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_20%,transparent)] ring-1 ring-[color:var(--pg-e8c26b,#E8C26B)]' : 'bg-white/5'}`}>
              <div className="font-bold">{p.icon} {p.name}</div>
              <div className="text-xs opacity-80">{p.desc}</div>
              <div className="flex gap-2">
                <button type="button" className="ui-btn" onClick={() => { setPlan(packPlan(p.id)); setTplMsg(`📦 ${p.name}`); }}>📂 Φόρτωση</button>
                <button type="button" className="ui-btn ui-btn--primary" disabled={disabled} onClick={() => onStart(packPlan(p.id))}>▶ Ξεκίνα</button>
              </div>
            </div>
          ))}
        </div>
      </div>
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
            {/* 32.1.0 · ό,τι μοίρασε το αυτόματο πρόγραμμα σε αυτή την πράξη */}
            {[...(a.teams || []).map((id) => `👥 Κάρτα ${teamTrialOf(id)?.no}`), ...(a.boxes || []).map((id) => `🎁 Κουτί ${teamBoxOf(id)?.no}`), ...(a.offers || []).map((id) => `📞 Banker ${bankerOfferOf(id)?.no}`), ...(a.speed ? ['⚡ Speed round'] : [])].length > 0 && (
              <span className="w-full text-xs opacity-75">{[...(a.teams || []).map((id) => `👥 Κάρτα ${teamTrialOf(id)?.no}`), ...(a.boxes || []).map((id) => `🎁 Κουτί ${teamBoxOf(id)?.no}`), ...(a.offers || []).map((id) => `📞 Banker ${bankerOfferOf(id)?.no}`), ...(a.speed ? ['⚡ Speed round'] : [])].join(' · ')}</span>
            )}
          </li>
        ))}
      </ol>
      {/* 32.1.0 · ⚙️ Αυτόματη προσαρμογή: μοιράζει ομαδικές, κουτιά, Banker και Speed round στις πράξεις */}
      <button type="button" className="ui-btn w-full" onClick={() => setPlan(fresh(plan.format))}>⚙️ Αυτόματο πρόγραμμα για {FORMATS[plan.format]?.label}</button>
      {plan.format === 'quick' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={plan.miniFinale !== false} onChange={(e) => setPlan((p) => ({ ...p, miniFinale: e.target.checked }))} /> 🏁 Mini φινάλε (μόνο Τελικός 1v1)</label>}
      <div className="space-y-2 rounded-xl border border-white/15 p-3">
        <b>💾 Πρότυπα βραδιάς</b>
        <div className="flex gap-2">
          <input className="ui-input flex-1" value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="Όνομα προτύπου (π.χ. Γενέθλια Μαρίας)" aria-label="Όνομα προτύπου" />
          <button type="button" className="ui-btn" onClick={doSave}>💾 Αποθήκευση</button>
        </div>
        {tplMsg && <div className="text-sm">{tplMsg}</div>}
        {tpls.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="flex-1">{t.name} · {FORMATS[t.plan?.format]?.label || t.plan?.format}{t.teamsByName?.length ? ` · 👥 ${t.teamsByName.length} ομάδες` : ''}</span>
            <button type="button" className="ui-btn ui-btn--primary" onClick={() => doLoad(t)}>📂 Φόρτωση</button>
            <button type="button" className="ui-btn ui-btn--danger" onClick={() => doDel(t)}>🗑️</button>
          </div>
        ))}
      </div>
      <button type="button" className="ui-btn ui-btn--primary w-full" disabled={disabled} onClick={() => onStart(plan)}>▶ Ξεκίνα με το πρόγραμμα</button>
    </div>
  );
}
