// 24.0.0 · Admin → Παιχνίδι → 🆕 24.0.0: Δικαστής, Τροχός ομάδων, Εθελόντρια, Θέσεις στη βίλα, Παύση, 🎙️ Σχολιαστής.
import React, { useEffect, useState } from 'react';
import { fetchOverrides, patchOverrides } from '@/lib/media';
import { applyMediaOverrides } from '@/data/brandArt';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { COMMENT_RULES } from '@/lib/commentator';
import { world, activePlan } from '@/world/config';
import { V24_DEFAULTS, WHEEL_SECTORS, setV24 } from './engine';
import '@/cinema/cinema-admin.css';

const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
const merge = (v = {}) => ({
  judge: { ...V24_DEFAULTS.judge, ...(v.judge || {}) },
  wheel: { ...V24_DEFAULTS.wheel, ...(v.wheel || {}), weights: { ...V24_DEFAULTS.wheel.weights, ...(v.wheel?.weights || {}) } },
  vol: { ...V24_DEFAULTS.vol, ...(v.vol || {}) },
  seats: { ...V24_DEFAULTS.seats, ...(v.seats || {}), plan: { ...(v.seats?.plan || {}) } },
  pause: { ...V24_DEFAULTS.pause, ...(v.pause || {}) },
});

export default function V24Admin() {
  const [c, setC] = useState(merge()), [com, setCom] = useState({ lines: {}, off: [] }), [tab, setTab] = useState('judge'), [act, setAct] = useState('*'), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { fetchOverrides().then((a) => { const v = a?.value || a?.[0]?.value || {}; setC(merge(v.v24)); setCom({ lines: v.comments?.lines || {}, off: v.comments?.off || [] }); }).catch(() => {}); }, []);
  const part = (k, o) => setC((x) => ({ ...x, [k]: { ...x[k], ...o } }));
  const save = async () => { setBusy(true); setNote(''); try { const all = await patchOverrides((cur) => ({ ...cur, v24: c, comments: com })); applyMediaOverrides(all); setV24(c); setNote('Αποθηκεύτηκε.'); } catch (e) { setNote(e.message || 'Δεν αποθηκεύτηκε'); } finally { setBusy(false); } };
  const plan = activePlan(world());
  const seatRow = c.seats.plan[act] || {};
  return <section className="ca20"><div className="ca-pane">
    <div className="ca-row">{[['judge', '⚖️ Δικαστής'], ['wheel', '🎡 Τροχός ομάδων'], ['vol', '🙋 Εθελόντρια'], ['seats', '🪑 Θέσεις'], ['pause', '⏸ Παύση'], ['com', '🎙️ Σχολιαστής']].map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}<button type="button" disabled={busy} onClick={save}>💾 Αποθήκευση</button>{note && <span className="ca-note">{note}</span>}</div>

    {tab === 'judge' && <div className="ca-grid">
      <label><input type="checkbox" checked={c.judge.enabled} onChange={(e) => part('judge', { enabled: e.target.checked })} /> Ενεργός</label>
      <label>Ενστάσεις ανά παίκτρια <input type="number" min={0} max={10} value={c.judge.objections} onChange={(e) => part('judge', { objections: Math.max(0, Math.min(10, +e.target.value || 0)) })} style={{ width: 70 }} /></label>
      <label>Δευτερόλεπτα για ετυμηγορία <input type="number" min={10} max={300} value={c.judge.secs} onChange={(e) => part('judge', { secs: Math.max(10, Math.min(300, +e.target.value || 45)) })} style={{ width: 80 }} /></label>
      <div><b>Σε ποιες πράξεις</b> (κανένα = σε όλες)<div className="ca-row">{CONTINENTS.map((k) => <label key={k.id}><input type="checkbox" checked={c.judge.acts.includes(k.id)} onChange={(e) => part('judge', { acts: e.target.checked ? [...c.judge.acts, k.id] : c.judge.acts.filter((x) => x !== k.id) })} /> {k.no}. {k.short}</label>)}</div></div>
    </div>}

    {tab === 'wheel' && <div className="ca-grid">
      <label><input type="checkbox" checked={c.wheel.enabled} onChange={(e) => part('wheel', { enabled: e.target.checked })} /> Ενεργός</label>
      <label>Περιστροφές ανά πράξη <input type="number" min={1} max={5} value={c.wheel.perAct} onChange={(e) => part('wheel', { perAct: Math.max(1, Math.min(5, +e.target.value || 1)) })} style={{ width: 60 }} /></label>
      {WHEEL_SECTORS.map(([id, label]) => <label key={id}>{label} · πιθανότητα <input type="number" min={0} max={10} value={c.wheel.weights[id] ?? 0} onChange={(e) => part('wheel', { weights: { ...c.wheel.weights, [id]: Math.max(0, Math.min(10, +e.target.value || 0)) } })} style={{ width: 60 }} /></label>)}
      <small>0 = ο τομέας δεν βγαίνει. Μεγαλύτερος αριθμός = πιο συχνά.</small>
    </div>}

    {tab === 'vol' && <div className="ca-grid">
      <label><input type="checkbox" checked={c.vol.enabled} onChange={(e) => part('vol', { enabled: e.target.checked })} /> Ενεργό</label>
      <label>Μπόνους πόντοι <input type="number" min={0} max={20} value={c.vol.points} onChange={(e) => part('vol', { points: Math.max(0, Math.min(20, +e.target.value || 0)) })} style={{ width: 60 }} /></label>
      <label>Μπόνους Tokens <input type="number" min={0} max={3} value={c.vol.tokens} onChange={(e) => part('vol', { tokens: Math.max(0, Math.min(3, +e.target.value || 0)) })} style={{ width: 60 }} /></label>
    </div>}

    {tab === 'seats' && <>
      <div className="ca-row"><label><input type="checkbox" checked={c.seats.enabled} onChange={(e) => part('seats', { enabled: e.target.checked })} /> Ενεργό</label>
        <label>Πράξη <select value={act} onChange={(e) => setAct(e.target.value)}><option value="*">Όλες (όπου δεν ορίζεις)</option>{CONTINENTS.map((k) => <option key={k.id} value={k.id}>{k.no}. {k.short}</option>)}</select></label></div>
      {!plan ? <p>Δεν υπάρχει ενεργή κάτοψη βίλας. Φτιάξ' την στο Admin → Περιεχόμενο → 🏠 Κάτοψη βίλας.</p> : <div className="ca-grid">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <label key={n}>Παίκτρια {n} <select value={seatRow[n] || ''} onChange={(e) => part('seats', { plan: { ...c.seats.plan, [act]: { ...seatRow, [n]: e.target.value } } })}><option value="">—</option>{plan.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>)}
        <small>Παίκτρια 1, 2, 3… = η σειρά των παικτριών στο Tablet. Στη βραδιά αλλάζεις όποια θέλεις από το Tablet.</small>
      </div>}
    </>}

    {tab === 'pause' && <div className="ca-grid">
      <label><input type="checkbox" checked={c.pause.enabled} onChange={(e) => part('pause', { enabled: e.target.checked })} /> Κουμπί «⏸ Παύση για μένα» στο κινητό κάθε παίκτριας</label>
      <small>Το Tablet χτυπά και δείχνει το όνομα με «👌 Εντάξει» και «🔓 Λύσιμο τώρα». Το «🛑 ΣΤΟΠ» για όλες μένει όπως ήταν.</small>
    </div>}

    {tab === 'com' && <div className="ca-grid">
      {COMMENT_RULES.map((r) => { const k = r[2]; const off = com.off.includes(k); return <label key={k} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        <span><input type="checkbox" checked={!off} onChange={(e) => setCom((x) => ({ ...x, off: e.target.checked ? x.off.filter((y) => y !== k) : [...x.off, k] }))} /> {r[3]}</span>
        <textarea rows={3} disabled={off} placeholder={r[1].join('\n')} value={(com.lines[k] || []).join('\n')} onChange={(e) => setCom((x) => ({ ...x, lines: { ...x.lines, [k]: lines(e.target.value) } }))} />
      </label>; })}
      <small>Μία ατάκα ανά γραμμή. Κενό = οι προεπιλεγμένες (φαίνονται αχνά). Χωρίς τσεκ = σιωπή για αυτό το γεγονός.</small>
    </div>}
  </div></section>;
}
