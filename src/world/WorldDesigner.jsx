// 🏠 Κάτοψη βίλας (28.0.0 · ό,τι έμεινε από το World Designer): κατόψεις, όροφοι, χώροι. Τη χρησιμοποιούν οι Θέσεις στη βίλα και το Site.
import React, { useEffect, useState } from 'react';
import { fetchOverrides, patchOverrides } from '@/lib/media';
import { applyMediaOverrides } from '@/data/brandArt';
import { ALL_GAMES, VILLA_ZONES } from '@/data/modes/continentGames';
import { WORLD_DEFAULTS, SHAPES, POINT_KINDS, setWorld, newPlan, newRoom } from './config';
import VillaPlan, { Plan2D, VILLA_PHOTO_SLOTS } from './Villa';
import './world.css';

const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);

export default function WorldDesigner() {
  const [cfg, setCfg] = useState(WORLD_DEFAULTS);
  const [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const [floor, setFloor] = useState('f0');
  const [room, setRoom] = useState('');
  const [planId, setPlanId] = useState('');
  useEffect(() => {
    let alive = true;
    fetchOverrides().then((a) => { if (alive) { const v = { ...WORLD_DEFAULTS, ...(a?.value?.world || {}) }; setCfg(v); setPlanId(v.plan || v.plans?.[0]?.id || ''); } }).catch((e) => setNote(e.message));
    return () => { alive = false; };
  }, []);
  const patch = (o) => setCfg((x) => ({ ...x, ...o }));
  const plan = cfg.plans.find((p) => p.id === planId) || null;
  const setPlan = (fn) => setCfg((x) => ({ ...x, plans: x.plans.map((p) => (p.id === planId ? fn(p) : p)) }));
  const rm = plan?.rooms.find((r) => r.id === room) || null;
  const setRm = (o) => setPlan((p) => ({ ...p, rooms: p.rooms.map((r) => (r.id === room ? { ...r, ...o } : r)) }));
  async function save() {
    setBusy(true); setNote('');
    try { const all = await patchOverrides((cur) => ({ ...cur, world: cfg })); applyMediaOverrides(all); setWorld(cfg); setNote('Αποθηκεύτηκε · οι οθόνες το παίρνουν στην επόμενη φόρτωση.'); }
    catch (e) { setNote(e.message || 'Δεν αποθηκεύτηκε'); } finally { setBusy(false); }
  }

  return <div className="ca-pane wdz">
    {<>
      <div className="ca-row">
        <label>Κάτοψη <select value={planId} onChange={(e) => { setPlanId(e.target.value); setRoom(''); }}><option value="">—</option>{cfg.plans.map((p) => <option key={p.id} value={p.id}>{p.name}{cfg.plan === p.id ? ' (ενεργή)' : ''}</option>)}</select></label>
        <button onClick={() => { const p = newPlan(); setCfg((x) => ({ ...x, plans: [...x.plans, p] })); setPlanId(p.id); setFloor('f0'); }}>＋ Νέα κάτοψη</button>
        {plan && <><input aria-label="Όνομα κάτοψης" value={plan.name} onChange={(e) => setPlan((p) => ({ ...p, name: e.target.value }))} />
          <button onClick={() => patch({ plan: plan.id })} aria-pressed={cfg.plan === plan.id}>✔ Ενεργή στο παιχνίδι</button>
          <button onClick={() => { setCfg((x) => ({ ...x, plans: x.plans.filter((p) => p.id !== plan.id), plan: x.plan === plan.id ? '' : x.plan })); setPlanId(''); }}>🗑 Διαγραφή</button></>}
      </div>
      {plan && <>
        <div className="ca-row">
          <b>Όροφοι:</b>{plan.floors.map((f) => <span key={f.id} className="wdz-chip"><button aria-pressed={floor === f.id} onClick={() => setFloor(f.id)}>{f.name}</button><input aria-label="Όνομα ορόφου" value={f.name} onChange={(e) => setPlan((p) => ({ ...p, floors: p.floors.map((x) => (x.id === f.id ? { ...x, name: e.target.value } : x)) }))} style={{ width: 110 }} />{plan.floors.length > 1 && <button aria-label="Αφαίρεση ορόφου" onClick={() => setPlan((p) => ({ ...p, floors: p.floors.filter((x) => x.id !== f.id), rooms: p.rooms.filter((r) => r.floor !== f.id) }))}>✕</button>}</span>)}
          <button onClick={() => setPlan((p) => ({ ...p, floors: [...p.floors, { id: 'f' + Date.now().toString(36), name: `Όροφος ${p.floors.length}` }] }))}>＋ Όροφος</button>
          <button onClick={() => { const r = newRoom(floor, plan.rooms.filter((x) => x.floor === floor).length); setPlan((p) => ({ ...p, rooms: [...p.rooms, r] })); setRoom(r.id); }}>＋ Χώρος</button>
        </div>
        <p className="ca-note">Σύρε τους χώρους στην κάτοψη. Εμφανίζονται μόνο οι χώροι που δημιουργείς.</p>
        <Plan2D plan={plan} floor={floor} focus="" onPick={setRoom} editing onDrag={(id, x, y) => setPlan((p) => ({ ...p, rooms: p.rooms.map((r) => (r.id === id ? { ...r, x, y } : r)) }))} />
        {rm && <div className="ca-grid">
          <label>Όνομα <input value={rm.name} onChange={(e) => setRm({ name: e.target.value })} /></label>
          <label>Όροφος <select value={rm.floor} onChange={(e) => setRm({ floor: e.target.value })}>{plan.floors.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
          <label>Σχήμα <select value={rm.shape} onChange={(e) => setRm({ shape: e.target.value })}>{SHAPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label>Πλάτος <input type="number" min={60} max={960} value={rm.w} onChange={(e) => setRm({ w: +e.target.value || 60 })} /></label>
          <label>Βάθος <input type="number" min={60} max={660} value={rm.h} onChange={(e) => setRm({ h: +e.target.value || 60 })} /></label>
          <label>Ζώνη «Κατάληψη της Βίλας» <select value={rm.zone} onChange={(e) => setRm({ zone: e.target.value })}><option value="">—</option>{VILLA_ZONES.map((z) => <option key={z}>{z}</option>)}</select></label>
          <label>Φωτογραφία πραγματικού χώρου <select value={VILLA_PHOTO_SLOTS.some((s) => s.id === rm.photo) ? rm.photo : ''} onChange={(e) => setRm({ photo: e.target.value })}><option value="">— θέση Villa Map 3D —</option>{VILLA_PHOTO_SLOTS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
          <label>ή URL φωτογραφίας <input value={VILLA_PHOTO_SLOTS.some((s) => s.id === rm.photo) ? '' : rm.photo} onChange={(e) => setRm({ photo: e.target.value })} /></label>
          <label>Σημεία · «τύπος: όνομα = παιχνίδι» (τύποι: {POINT_KINDS.map(([k]) => k).join(', ')})<textarea rows={4} value={(rm.points || []).map((p) => `${p.kind}: ${p.name}${p.game ? ' = ' + p.game : ''}`).join('\n')} onChange={(e) => setRm({ points: lines(e.target.value).map((l) => { const m = l.match(/^(\w+)\s*:\s*([^=]+?)\s*(?:=\s*(.+))?$/); return m && POINT_KINDS.some(([k]) => k === m[1]) ? { kind: m[1], name: m[2], game: m[3] || '' } : null; }).filter(Boolean) })} /></label>
          <label>Συνδέσεις με άλλους χώρους<select multiple size={5} value={plan.links.filter((l) => l.a === rm.id).map((l) => l.b)} onChange={(e) => { const bs = [...e.target.selectedOptions].map((o) => o.value); setPlan((p) => ({ ...p, links: [...p.links.filter((l) => l.a !== rm.id), ...bs.map((b) => ({ a: rm.id, b }))] })); }}>{plan.rooms.filter((r) => r.id !== rm.id).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
          <div className="ca-row"><button onClick={() => { setPlan((p) => ({ ...p, rooms: p.rooms.filter((r) => r.id !== rm.id), links: p.links.filter((l) => l.a !== rm.id && l.b !== rm.id) })); setRoom(''); }}>🗑 Διαγραφή χώρου</button></div>
        </div>}
        <h3>Προεπισκόπηση</h3>
        <VillaPlan key={plan.id} plan={plan} />
      </>}
    </>}
  </div>;
}
