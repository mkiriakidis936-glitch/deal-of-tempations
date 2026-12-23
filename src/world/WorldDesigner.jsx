// 21.0.0 · WORLD DESIGNER (Admin → Παιχνίδι → 🌍 World): κόσμος, διαδρομή, κάμερα, τοποθεσίες, παιχνίδια και κατόψεις βίλας.
import React, { useEffect, useRef, useState } from 'react';
import { fetchOverrides, patchOverrides } from '@/lib/media';
import { applyMediaOverrides } from '@/data/brandArt';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { ALL_GAMES, VILLA_ZONES } from '@/data/modes/continentGames';
import * as E from '@/lib/campaignEngine';
import { WORLD_DEFAULTS, ROUTE_STYLES, SHAPES, POINT_KINDS, setWorld, regionOf, newPlan, newRoom } from './config';
import WorldView from './World';
import VillaPlan, { Plan2D, VILLA_PHOTO_SLOTS } from './Villa';
import './world.css';

const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);

function RegionsMap({ cfg, sel, setSel, move }) {
  const ref = useRef(null);
  const down = (id, e) => {
    setSel(id);
    const svg = ref.current; const pt = svg.createSVGPoint();
    const at = (ev) => { pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
    const mv = (ev) => { const p = at(ev); move(id, Math.round(Math.max(40, Math.min(960, p.x))), Math.round(Math.max(40, Math.min(440, p.y)))); };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    e.preventDefault();
  };
  return (
    <svg ref={ref} viewBox="0 0 1000 480" className="wd-flat wd-edit" aria-label="Μετακίνηση περιοχών">
      {CONTINENTS.map((c) => { const r = regionOf(cfg, c.id); return (
        <g key={c.id} className={`wd-reg is-available${sel === c.id ? ' is-focus' : ''}`} onPointerDown={(e) => down(c.id, e)} style={{ cursor: 'grab' }}>
          <circle cx={r.x} cy={r.y} r="40" /><text x={r.x} y={r.y + 60} textAnchor="middle">{c.no}. {c.short}</text>
        </g>); })}
    </svg>
  );
}

export default function WorldDesigner() {
  const [cfg, setCfg] = useState(WORLD_DEFAULTS);
  const [tab, setTab] = useState('world');
  const [sel, setSel] = useState(CONTINENTS[0].id);
  const [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const [test, setTest] = useState(null);
  const [floor, setFloor] = useState('f0');
  const [room, setRoom] = useState('');
  const [planId, setPlanId] = useState('');
  useEffect(() => {
    let alive = true;
    fetchOverrides().then((a) => { if (alive) { const v = { ...WORLD_DEFAULTS, ...(a?.value?.world || {}) }; setCfg(v); setPlanId(v.plan || v.plans?.[0]?.id || ''); } }).catch((e) => setNote(e.message));
    return () => { alive = false; };
  }, []);
  const patch = (o) => setCfg((x) => ({ ...x, ...o }));
  const reg = (id, o) => setCfg((x) => ({ ...x, regions: { ...x.regions, [id]: { ...regionOf(x, id), ...o } } }));
  const R = regionOf(cfg, sel);
  const plan = cfg.plans.find((p) => p.id === planId) || null;
  const setPlan = (fn) => setCfg((x) => ({ ...x, plans: x.plans.map((p) => (p.id === planId ? fn(p) : p)) }));
  const rm = plan?.rooms.find((r) => r.id === room) || null;
  const setRm = (o) => setPlan((p) => ({ ...p, rooms: p.rooms.map((r) => (r.id === room ? { ...r, ...o } : r)) }));
  async function save() {
    setBusy(true); setNote('');
    try { const all = await patchOverrides((cur) => ({ ...cur, world: cfg })); applyMediaOverrides(all); setWorld(cfg); setNote('Αποθηκεύτηκε · οι οθόνες το παίρνουν στην επόμενη φόρτωση.'); }
    catch (e) { setNote(e.message || 'Δεν αποθηκεύτηκε'); } finally { setBusy(false); }
  }
  // Δοκιμή ολόκληρης της διαδρομής: κάθε μετάβαση πράξης με τη σειρά, όπως θα φανεί στην TV.
  const acts = E.actsOf({});
  useEffect(() => {
    if (!test) return undefined;
    const t = setTimeout(() => setTest((s) => (s && s.act + 1 < acts.length ? { act: s.act + 1, at: Date.now() } : null)), cfg.travelMs + 800);
    return () => clearTimeout(t);
  }, [test, cfg.travelMs, acts.length]);
  const previewCg = test ? { act: test.act, actStartedAt: test.at, conquered: Object.fromEntries(acts.slice(0, test.act).map((a, i) => [i, { continent: a.continent }])) } : { act: 0 };
  const previewCfg = { ...cfg, enabled: true, travel: true };

  return <div className="ca-pane wdz">
    <nav className="ca-row">{[['world', '🌍 Κόσμος'], ['villa', '🏰 Villa Map 3D']].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}<button disabled={busy} onClick={save}>💾 Αποθήκευση</button>{note && <span className="ca-note">{note}</span>}</nav>
    {tab === 'world' && <>
      <div className="ca-row">
        <label><input type="checkbox" checked={cfg.enabled} onChange={(e) => patch({ enabled: e.target.checked })} /> Ενεργός κόσμος</label>
        <label><input type="checkbox" checked={cfg.travel} onChange={(e) => patch({ travel: e.target.checked })} /> Μετακίνηση στην TV σε κάθε αλλαγή ηπείρου</label>
        <label>Παρουσίαση διαδρομής <select value={cfg.style} onChange={(e) => patch({ style: e.target.value })}>{ROUTE_STYLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Διάρκεια <input type="number" min={3} max={20} value={Math.round(cfg.travelMs / 1000)} onChange={(e) => patch({ travelMs: Math.max(3, Math.min(20, +e.target.value || 9)) * 1000 })} style={{ width: 60 }} />″</label>
      </div>
      <div className="ca-row">
        <label>Κλίση κάμερας <input type="range" min={20} max={85} value={cfg.camera.tilt} onChange={(e) => patch({ camera: { ...cfg.camera, tilt: +e.target.value } })} /> {cfg.camera.tilt}°</label>
        <label>Απόσταση <input type="range" min={0.5} max={1.8} step={0.05} value={cfg.camera.height} onChange={(e) => patch({ camera: { ...cfg.camera, height: +e.target.value } })} /> ×{cfg.camera.height}</label>
        <label>Περιστροφή <input type="range" min={-90} max={90} value={cfg.camera.spin} onChange={(e) => patch({ camera: { ...cfg.camera, spin: +e.target.value } })} /> {cfg.camera.spin}°</label>
      </div>
      <p className="ca-note">Σύρε τις περιοχές για να τις μετακινήσεις.</p>
      <RegionsMap cfg={cfg} sel={sel} setSel={setSel} move={(id, x, y) => reg(id, { x, y })} />
      <h3>{CONTINENTS.find((c) => c.id === sel)?.no}. {CONTINENTS.find((c) => c.id === sel)?.short}</h3>
      <div className="ca-grid">
        <label>Φωτογραφία / γραφικό (URL ή κωδικός θέσης) <input value={R.photo} onChange={(e) => reg(sel, { photo: e.target.value })} /></label>
        <label>Κτίρια (ένα ανά γραμμή · κενό = ένα ανά παιχνίδι)<textarea rows={4} value={(R.buildings || []).map((b) => b.name).join('\n')} onChange={(e) => reg(sel, { buildings: lines(e.target.value).map((name) => ({ name })) })} /></label>
        <label>Σημεία ενδιαφέροντος · «όνομα = παιχνίδι» (το παιχνίδι προαιρετικό)<textarea rows={4} value={(R.points || []).map((p) => (p.game ? `${p.name} = ${p.game}` : p.name)).join('\n')} onChange={(e) => reg(sel, { points: lines(e.target.value).map((l) => { const [name, game] = l.split('=').map((s) => s.trim()); return { name, game: game || '' }; }) })} /></label>
        <label>Συνδεδεμένα παιχνίδια (κενό = της πράξης)<select multiple size={6} value={R.games || []} onChange={(e) => reg(sel, { games: [...e.target.selectedOptions].map((o) => o.value) })}>{ALL_GAMES.map((g) => <option key={g.id} value={g.id}>{g.id} · {g.title}</option>)}</select></label>
      </div>
      <h3>Προεπισκόπηση</h3>
      <div className="ca-row"><button onClick={() => setTest(test ? null : { act: 1, at: Date.now() })}>{test ? '■ Διακοπή' : '▶ Δοκιμή όλης της διαδρομής'}</button>{test && <span>Πράξη {test.act + 1}/{acts.length}</span>}</div>
      <div className="wd-prev"><WorldView key={test ? 'test' : 'free'} cg={previewCg} cfg={previewCfg} controls={!test} /></div>
    </>}
    {tab === 'villa' && <>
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
