// 23.1.0 · Admin → Παιχνίδι → 🕒 Βραδιά: χρόνοι πράξεων, λίστες προετοιμασίας, Wild events, ψηφοφορία κοινού.
import React, { useEffect, useState } from 'react';
import { fetchOverrides, patchOverrides } from '@/lib/media';
import { applyMediaOverrides } from '@/data/brandArt';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { BOMB_TYPING_TYPES } from '@/data/gameConfig';
import { NIGHT_DEFAULTS, PREP_DEFAULT, PREP_KINDS, WILD_EFFECTS, setNight } from './night';

const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
const uid = () => 'w' + Date.now().toString(36) + Math.floor(Math.random() * 99);

export default function NightAdmin() {
  const [c, setC] = useState(NIGHT_DEFAULTS), [tab, setTab] = useState('time'), [kind, setKind] = useState('classic'), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { fetchOverrides().then((a) => { const v = a?.value?.night || {}; setC({ ...NIGHT_DEFAULTS, ...v, wild: { ...NIGHT_DEFAULTS.wild, ...(v.wild || {}) }, live: { ...NIGHT_DEFAULTS.live, ...(v.live || {}) } }); }).catch((e) => setNote(e.message)); }, []);
  const patch = (o) => setC((x) => ({ ...x, ...o }));
  const wild = (o) => setC((x) => ({ ...x, wild: { ...x.wild, ...o } }));
  const save = async () => { setBusy(true); setNote(''); try { const all = await patchOverrides((cur) => ({ ...cur, night: c })); applyMediaOverrides(all); setNight(c); setNote('Αποθηκεύτηκε.'); } catch (e) { setNote(e.message || 'Δεν αποθηκεύτηκε'); } finally { setBusy(false); } };
  const items = Array.isArray(c.prep?.[kind]) ? c.prep[kind] : PREP_DEFAULT;
  return <div className="ca-pane">
    <div className="ca-row">{[['time', '🕒 Σενάριο & χρόνοι'], ['prep', '✅ Λίστα προετοιμασίας'], ['wild', '⚡ Wild events'], ['live', '🗳️ Ψηφοφορία κοινού']].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}<button disabled={busy} onClick={save}>💾 Αποθήκευση</button>{note && <span className="ca-note">{note}</span>}</div>
    {tab === 'time' && <div className="ca-grid">
      <label>Λεπτά ανά πράξη (όπου δεν ορίζεις) <input type="number" min={5} max={600} value={c.defaultMinutes} onChange={(e) => patch({ defaultMinutes: +e.target.value || 30 })} /></label>
      {CONTINENTS.map((k) => <label key={k.id}>{k.no}. {k.short} · λεπτά <input type="number" min={0} max={600} value={c.actMinutes?.[k.id] || ''} placeholder={String(c.defaultMinutes)} onChange={(e) => patch({ actMinutes: { ...c.actMinutes, [k.id]: +e.target.value || 0 } })} /></label>)}
    </div>}
    {tab === 'prep' && <div className="ca-grid">
      <label>Εμπειρία <select value={kind} onChange={(e) => setKind(e.target.value)}>{PREP_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label>Τι χρειάζεται (ένα ανά γραμμή)<textarea rows={10} value={items.join('\n')} onChange={(e) => patch({ prep: { ...c.prep, [kind]: lines(e.target.value) } })} /></label>
    </div>}
    {tab === 'wild' && <>
      <div className="ca-row">
        <label><input type="checkbox" checked={c.wild.enabled} onChange={(e) => wild({ enabled: e.target.checked })} /> Ενεργά</label>
        <label><input type="checkbox" checked={c.wild.auto} onChange={(e) => wild({ auto: e.target.checked })} /> Αυτόματα, σε τυχαία ώρα μέσα στην πράξη</label>
        <label>Το πολύ ανά πράξη <input type="number" min={1} max={5} value={c.wild.perAct} onChange={(e) => wild({ perAct: Math.max(1, Math.min(5, +e.target.value || 1)) })} style={{ width: 60 }} /></label>
      </div>
      {c.wild.events.map((ev, i) => { const up = (o) => wild({ events: c.wild.events.map((x, j) => (j === i ? { ...x, ...o } : x)) }); return <div key={ev.id} className="ca-row">
        <input aria-label="Όνομα" placeholder="Όνομα" value={ev.name} onChange={(e) => up({ name: e.target.value })} />
        <input aria-label="Κείμενο" placeholder="Κείμενο στην TV και στα κινητά" value={ev.text} onChange={(e) => up({ text: e.target.value })} style={{ minWidth: 260 }} />
        <label>Λεπτά <input type="number" min={1} max={30} value={ev.minutes} onChange={(e) => up({ minutes: +e.target.value || 5 })} style={{ width: 60 }} /></label>
        <select aria-label="Αποτέλεσμα" value={ev.effect} onChange={(e) => up({ effect: e.target.value })}>{WILD_EFFECTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <button onClick={() => wild({ events: c.wild.events.filter((_, j) => j !== i) })}>🗑</button>
      </div>; })}
      <button onClick={() => wild({ events: [...c.wild.events, { id: uid(), name: '', text: '', minutes: 5, effect: 'double' }] })}>＋ Wild event</button>
    </>}
    {tab === 'live' && <div className="ca-grid">
      <label><input type="checkbox" checked={c.live.auto} onChange={(e) => patch({ live: { ...c.live, auto: e.target.checked } })} /> Το αποτέλεσμα περνά αυτόματα στο παιχνίδι (αλλιώς «✔ Εφαρμογή» στο Tablet)</label>
      <label>Επιλογές «Ποιο δέσιμο» (μία ανά γραμμή · κενό = {BOMB_TYPING_TYPES.map((t) => t.name).join(', ')})<textarea rows={6} value={(c.live.tieOptions || []).join('\n')} onChange={(e) => patch({ live: { ...c.live, tieOptions: lines(e.target.value) } })} /></label>
    </div>}
  </div>;
}
