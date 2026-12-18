import React, { useState } from 'react';
import { appApi } from '@/api/apiClient';
import { SCAN_CATALOG, SCAN_TONES, SCAN_STYLES } from '@/data/scanCatalog';
import { scanList } from '@/lib/scan';

// 5.0 · Admin → Παιχνίδι → 👣 Scanner: ποια παπούτσια/δώρα είναι ενεργά απόψε, τα ποσά, και ποιες έκαναν scan.
// Γράφεται στην ενεργή βραδιά (state.scanCfg): { on, off: [ids], gifts: { id: { points, tokens, loot, wanted } } }.
const NUM = [['points', 'Πόντοι'], ['tokens', 'Tokens'], ['loot', 'Λεία'], ['wanted', 'Wanted']];
const label = (list, id) => list.find((x) => x.id === id)?.label || id;
export default function AdminScanner({ activeSession }) {
  const saved = activeSession?.state?.scanCfg || {};
  const [cfg, setCfg] = useState({ on: saved.on !== false, off: saved.off || [], gifts: saved.gifts || {} });
  const [msg, setMsg] = useState('');
  const players = activeSession?.state?.players || [];
  const scans = scanList(activeSession?.state?.mg?.cg);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const save = async () => {
    if (!activeSession?.id) { setMsg('⚠️ Δεν υπάρχει ενεργή βραδιά. Άνοιξε πρώτα το Tablet.'); return; }
    try { await appApi.entities.GameSession.update(activeSession.id, { statePatch: { scanCfg: cfg } }); setMsg('✅ Αποθηκεύτηκε για τη βραδιά ' + activeSession.sessionCode); } catch (e) { setMsg(`⚠️ ${e.message || 'Δεν αποθηκεύτηκε'}`); }
  };
  const toggle = (id) => setCfg((c) => ({ ...c, off: c.off.includes(id) ? c.off.filter((x) => x !== id) : [...c.off, id] }));
  const setNum = (id, k, v) => setCfg((c) => ({ ...c, gifts: { ...c.gifts, [id]: { ...(c.gifts[id] || {}), [k]: Number(v) || 0 } } }));
  return (
    <div className="a2-page">
      <section className="a2-card">
        <h3 className="a2-card__t">👣 Barefoot &amp; Pedicure Scanner {activeSession ? `· βραδιά ${activeSession.sessionCode}` : ''}</h3>
        <p className="a2-muted">Σύνδεσμος για πριν τη βραδιά (στείλ' τον με την πρόσκληση): <b>{window.location.origin}/scan</b>. Στη βραδιά το κάνουν από το κινητό → 👣 Scanner.</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cfg.on} onChange={(e) => setCfg((c) => ({ ...c, on: e.target.checked }))} /> Ενεργό στα κινητά απόψε</label>
        <div className="mt-3 space-y-2">
          {SCAN_CATALOG.map((x) => {
            const g = { ...x.gift, ...(cfg.gifts[x.id] || {}) };
            return (
              <div key={x.id} className={`rounded-2xl border p-3 ${cfg.off.includes(x.id) ? 'border-white/10 opacity-50' : 'border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)]'}`}>
                <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={!cfg.off.includes(x.id)} onChange={() => toggle(x.id)} /> {x.name}</label>
                <div className="text-sm text-white/70">{x.shoe} · {x.dress}</div>
                <div className="text-sm text-[color:var(--pg-ffd58a,#FFD58A)]">🎁 {x.giftText}{x.gift.flag ? ` · ειδικό δώρο: ${({ mbox: 'Μυστικό Κουτί', freePass: 'ΠΑΣΟ χωρίς κόστος', immune: 'Ασυλία από Τροχό', double: 'Διπλοί πόντοι' })[x.gift.flag]}` : ''}</div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {NUM.map(([k, l]) => <label key={k} className="a2-field"><span>{l}</span><input type="number" value={g[k] || 0} onChange={(e) => setNum(x.id, k, e.target.value)} /></label>)}
                </div>
              </div>
            );
          })}
        </div>
        <div className="a2-hero__btns"><button type="button" className="a2-btn a2-btn--gold" onClick={save}>💾 Αποθήκευση για απόψε</button></div>
        {msg && <p className="a2-muted">{msg}</p>}
      </section>
      <section className="a2-card">
        <h3 className="a2-card__t">Ποιες έκαναν scan ({scans.length}/{players.length})</h3>
        {scans.length === 0 ? <p className="a2-muted">Καμία ακόμα.</p> : (
          <ul className="space-y-1 text-sm">
            {scans.map((s) => <li key={s.pid}>{s.claimed ? '✅' : '⏳'} <b>{nameOf(s.pid)}</b> · {SCAN_CATALOG.find((x) => x.id === s.pick)?.name} · {label(SCAN_TONES, s.tone)} · {label(SCAN_STYLES, s.style)}{s.claimed ? ' · δώρο δόθηκε' : ' · περιμένει επιβεβαίωση στο Tablet'}</li>)}
          </ul>
        )}
      </section>
    </div>
  );
}
