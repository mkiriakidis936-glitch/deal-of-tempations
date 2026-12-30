// 22.0.0 · ESCAPE ROOM DESIGNER (Admin → Παιχνίδι → 🔐 Escape Designer): Escape Room χωρίς προγραμματισμό.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { fetchOverrides, patchOverrides } from '@/lib/media';
import { applyMediaOverrides } from '@/data/brandArt';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { MODES, PUZZLES, LOCKS, ITEM_KINDS, SPOTS, SPOT_ACTIONS, DEVICES, BOARD_MODES, emptyRoom, puzzleType } from './types';
import { validate, simulate, stripRoom, setEscapeSecrets } from './engine';
import { loadEscapeFull, saveEscapeFull } from './secret';
import { setEscapeRooms, setEscapeLinks } from './store';
import { LINKS, dealCode } from './links';
import PuzzleWidget from './Puzzles';
import { BOUND_GROUPS, BOUND_DEFAULT, poseTitle } from './bound'; // 27.2.0
import './escape.css';

const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
const uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 99);
const Multi = ({ label, value = [], options, onChange }) => <label>{label}<select multiple size={Math.min(6, Math.max(3, options.length))} value={value} onChange={(e) => onChange([...e.target.selectedOptions].map((o) => o.value))}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;

// Σχεδίαση ορθογωνίων πάνω σε φωτογραφία (σημεία δωματίου / σημεία γρίφου) — τιμές σε %.
function RectEditor({ src, rects, onAdd, selected, onSelect }) {
  const ref = useRef(null); const [draft, setDraft] = useState(null);
  const at = (e) => { const b = ref.current.getBoundingClientRect(); return { x: Math.max(0, Math.min(100, ((e.clientX - b.left) / b.width) * 100)), y: Math.max(0, Math.min(100, ((e.clientY - b.top) / b.height) * 100)) }; };
  const down = (e) => { if (e.target.dataset.rect) return; const a = at(e); setDraft({ a, b: a }); };
  const move = (e) => draft && setDraft({ ...draft, b: at(e) });
  const up = () => { if (!draft) return; const x = Math.min(draft.a.x, draft.b.x), y = Math.min(draft.a.y, draft.b.y), w = Math.abs(draft.a.x - draft.b.x), h = Math.abs(draft.a.y - draft.b.y); setDraft(null); if (w > 2 && h > 2) onAdd({ x: +x.toFixed(1), y: +y.toFixed(1), w: +w.toFixed(1), h: +h.toFixed(1) }); };
  const R = (r) => ({ left: r.x + '%', top: r.y + '%', width: r.w + '%', height: r.h + '%' });
  return <div ref={ref} className="esd-img" onPointerDown={down} onPointerMove={move} onPointerUp={up}>
    {src ? <img src={src} alt="" draggable={false} /> : <p>Βάλε φωτογραφία (URL) για να ορίσεις σημεία.</p>}
    {rects.map((r, i) => <i key={i} data-rect="1" className={`esd-rect${selected === i ? ' is-sel' : ''}`} style={R(r)} onClick={() => onSelect?.(i)}>{r.label || i + 1}</i>)}
    {draft && <i className="esd-rect is-draft" style={R({ x: Math.min(draft.a.x, draft.b.x), y: Math.min(draft.a.y, draft.b.y), w: Math.abs(draft.a.x - draft.b.x), h: Math.abs(draft.a.y - draft.b.y) })} />}
  </div>;
}

// 22.9 · ESCAPE FLOW DESIGNER: γράφος έναρξη → δωμάτια → γρίφοι → κλειδαριές → ολοκλήρωση.
function Flow({ d, sel, onSel, connect }) {
  const [from, setFrom] = useState('');
  const nodes = useMemo(() => {
    const P = d.puzzles; const level = {};
    const lv = (p, seen = new Set()) => { if (level[p.id] != null) return level[p.id]; if (seen.has(p.id)) return 1; seen.add(p.id); const deps = [...(p.needPuzzles || []), ...(p.anyOf || [])].map((id) => P.find((x) => x.id === id)).filter(Boolean); const roomDep = p.room ? P.filter((x) => x.opens === p.room) : []; const v = 1 + Math.max(0, ...deps.concat(roomDep).map((x) => lv(x, seen))); level[p.id] = v; return v; };
    P.forEach((p) => lv(p));
    const cols = {}; P.forEach((p) => { (cols[level[p.id]] ||= []).push(p); });
    const max = Math.max(1, ...Object.keys(cols).map(Number));
    const pos = { start: [80, 60] };
    Object.entries(cols).forEach(([l, list]) => list.forEach((p, i) => { pos[p.id] = [120 + ((i + 0.5) / list.length) * 760 - 60, 60 + Number(l) * 110]; }));
    pos.end = [440, 60 + (max + 1) * 110];
    return { pos, h: 60 + (max + 1) * 110 + 60 };
  }, [d.puzzles]);
  const { pos, h } = nodes;
  const edge = (a, b, dashed, key) => { const A = pos[a], B = pos[b]; return A && B ? <path key={key} d={`M${A[0] + 60},${A[1] + 34}C${A[0] + 60},${A[1] + 80} ${B[0] + 60},${B[1] - 40} ${B[0] + 60},${B[1]}`} className={`esfl-e${dashed ? ' is-alt' : ''}`} /> : null; };
  const click = (id) => { if (connect && from && from !== id) { connect(from, id); setFrom(''); } else if (connect) setFrom(id); else onSel(id); };
  return <svg viewBox={`0 0 1000 ${h}`} className="esfl">
    {d.puzzles.flatMap((p) => [...(p.needPuzzles || []).map((x) => edge(x, p.id, false, x + p.id)), ...(p.anyOf || []).map((x) => edge(x, p.id, true, 'a' + x + p.id)), ...(!(p.needPuzzles || []).length && !(p.anyOf || []).length ? [edge('start', p.id, false, 's' + p.id)] : []), ...(p.final ? [edge(p.id, 'end', false, 'e' + p.id)] : [])])}
    <g className="esfl-n is-start"><rect x={pos.start[0]} y={pos.start[1]} width="120" height="34" rx="17" /><text x={pos.start[0] + 60} y={pos.start[1] + 22}>ΕΝΑΡΞΗ</text></g>
    {d.puzzles.map((p) => { const [x, y] = pos[p.id]; return <g key={p.id} className={`esfl-n${sel === p.id ? ' is-sel' : ''}${from === p.id ? ' is-from' : ''}`} onClick={() => click(p.id)}><rect x={x} y={y} width="120" height="34" rx="8" /><text x={x + 60} y={y + 15}>{(p.title || '').slice(0, 16)}</text><text x={x + 60} y={y + 29} className="esfl-s">{p.room ? '🚪 ' + (d.rooms.find((r) => r.id === p.room)?.name || '').slice(0, 10) : ''}{p.lock ? ' 🔐' : ''}{p.opens ? ' → 🚪' : ''}</text></g>; })}
    <g className="esfl-n is-end"><rect x={pos.end[0]} y={pos.end[1]} width="120" height="34" rx="17" /><text x={pos.end[0] + 60} y={pos.end[1] + 22}>ΟΛΟΚΛΗΡΩΣΗ</text></g>
  </svg>;
}

function PuzzleEditor({ d, p, set, del }) {
  const t = puzzleType(p.type);
  const data = (o) => set({ data: { ...(p.data || {}), ...o } });
  const others = d.puzzles.filter((x) => x.id !== p.id).map((x) => [x.id, x.title]);
  return <div className="ca-grid">
    <label>Τίτλος <input value={p.title} onChange={(e) => set({ title: e.target.value })} /></label>
    <label>Τύπος γρίφου <select value={p.type} onChange={(e) => set({ type: e.target.value })}>{PUZZLES.map(([k, n, m], i) => <option key={k} value={k}>{i + 1}. {n} — {m}</option>)}</select></label>
    {t[3] === 'text' && <label>Κλειδαριά <select value={p.lock || ''} onChange={(e) => set({ lock: e.target.value })}><option value="">Απλό πεδίο απάντησης</option>{LOCKS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>}
    <label>Κείμενο / ερώτηση<textarea rows={3} value={p.prompt || ''} onChange={(e) => set({ prompt: e.target.value })} /></label>
    {t[3] === 'text' && <label>Σωστή απάντηση (εναλλακτικές με |{['symbols', 'colors', 'order'].includes(p.type) || ['symbols', 'colors'].includes(p.lock) ? ' · σειρά με κόμμα, π.χ. R,G,Y' : ''}{p.type === 'wires' ? ' · π.χ. A1,B3,C2' : ''}) <input value={p.answer || ''} onChange={(e) => set({ answer: e.target.value })} /></label>}
    <label>Φωτογραφία (URL) <input value={p.photo || ''} onChange={(e) => set({ photo: e.target.value })} /></label>
    {p.type === 'audio' && <><label>Ήχος (URL) <input value={p.audio || ''} onChange={(e) => set({ audio: e.target.value })} /></label><label>Επιλογές (μία ανά γραμμή · κενό = ελεύθερη απάντηση)<textarea rows={3} value={(p.data?.options || []).join('\n')} onChange={(e) => data({ options: lines(e.target.value) })} /></label></>}
    {p.type === 'order' && <label>Στοιχεία προς ταξινόμηση (ένα ανά γραμμή)<textarea rows={3} value={(p.data?.options || []).join('\n')} onChange={(e) => data({ options: lines(e.target.value) })} /></label>}
    {['jigsaw', 'sliding'].includes(p.type) && <label>Μέγεθος <select value={p.data?.size || 3} onChange={(e) => data({ size: +e.target.value })}>{[2, 3, 4].map((n) => <option key={n} value={n}>{n}×{n}</option>)}</select></label>}
    {p.type === 'memory' && <label>Κάρτες (σύμβολο/λέξη ή URL εικόνας, μία ανά γραμμή)<textarea rows={3} value={(p.data?.cards || []).join('\n')} onChange={(e) => data({ cards: lines(e.target.value) })} /></label>}
    {p.type === 'maze' && <label>Λαβύρινθος (S αρχή, E έξοδος, # τοίχος, . διάδρομος)<textarea rows={5} style={{ fontFamily: 'monospace' }} value={p.data?.grid || ''} onChange={(e) => data({ grid: e.target.value.replace(/[^SE#.\n]/g, '') })} /></label>}
    {p.type === 'discs' && <label>Δίσκοι (ένας ανά γραμμή, τα σύμβολά του)<textarea rows={3} value={(p.data?.rings || []).join('\n')} onChange={(e) => data({ rings: lines(e.target.value) })} /></label>}
    {p.type === 'wires' && <><label>Αριστερά σημεία (ένα ανά γραμμή)<textarea rows={3} value={(p.data?.left || []).join('\n')} onChange={(e) => data({ left: lines(e.target.value) })} /></label><label>Δεξιά σημεία<textarea rows={3} value={(p.data?.right || []).join('\n')} onChange={(e) => data({ right: lines(e.target.value) })} /></label></>}
    {p.type === 'qr' && <label>Κωδικοί QR / αντικειμένων (ένας ανά γραμμή)<textarea rows={3} value={(p.data?.codes || []).join('\n')} onChange={(e) => data({ codes: lines(e.target.value) })} /></label>}
    {p.type === 'message' && <><label>Κρυφό μήνυμα <input value={p.data?.hidden || ''} onChange={(e) => data({ hidden: e.target.value })} /></label><label>Εικόνα (URL) <input value={p.data?.image || ''} onChange={(e) => data({ image: e.target.value })} /></label><label>Εργαλείο αποκάλυψης <select value={p.data?.tool || ''} onChange={(e) => data({ tool: e.target.value })}><option value="">— χωρίς —</option>{d.items.map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}</select></label></>}
    {p.type === 'simul' && <><label>Παράθυρο (″) <input type="number" min={1} max={20} value={p.data?.window || 3} onChange={(e) => data({ window: +e.target.value })} /></label><label>Πόσες συσκευές (0 = όλη η ομάδα) <input type="number" min={0} max={12} value={p.data?.count || 0} onChange={(e) => data({ count: +e.target.value })} /></label></>}
    <label>Δωμάτιο <select value={p.room || ''} onChange={(e) => set({ room: e.target.value })}><option value="">Οπουδήποτε</option>{d.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    <Multi label="Απαιτεί λυμένους γρίφους (όλους)" value={p.needPuzzles} options={others} onChange={(v) => set({ needPuzzles: v })} />
    <Multi label="Εναλλακτική διαδρομή: αρκεί ΕΝΑΣ από" value={p.anyOf} options={others} onChange={(v) => set({ anyOf: v })} />
    <Multi label="Απαιτεί αντικείμενα" value={p.needItems} options={d.items.map((x) => [x.id, x.name])} onChange={(v) => set({ needItems: v })} />
    <Multi label="Δίνει αντικείμενα" value={p.gives} options={d.items.map((x) => [x.id, x.name])} onChange={(v) => set({ gives: v })} />
    <label>Ανοίγει δωμάτιο <select value={p.opens || ''} onChange={(e) => set({ opens: e.target.value })}><option value="">—</option>{d.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    <label>Τελικός γρίφος → έκβαση <select value={p.final || ''} onChange={(e) => set({ final: e.target.value })}><option value="">—</option>{(d.outcomes || []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
    <label>Πόντοι (κενό = βασική βαθμολογία) <input type="number" value={p.points ?? ''} onChange={(e) => set({ points: e.target.value === '' ? undefined : +e.target.value })} /></label>
    <label>Βοήθειες (μία ανά γραμμή, με τη σειρά)<textarea rows={3} value={(p.hints || []).join('\n')} onChange={(e) => set({ hints: lines(e.target.value) })} /></label>
    <label>Προβολή ανά συσκευή · «συσκευή: κείμενο | φωτογραφία | μετά: κωδικός γρίφου | ομάδα: 1» ({DEVICES.map((x) => x[0]).join(', ')}) · 28.0.0: «μετά» = πότε αποκαλύπτεται, «ομάδα» = ποια ομάδα το λαμβάνει · αν λείπουν συσκευές, πάνε κυκλικά<textarea rows={4} value={(p.split || []).map((s) => [`${s.dev}: ${s.text}`, s.photo, s.after && `μετά: ${s.after}`, s.team && `ομάδα: ${String(s.team).slice(1)}`].filter(Boolean).join(' | ')).join('\n')} onChange={(e) => set({ split: lines(e.target.value).map((l) => { const [head, ...rest] = l.split('|').map((x) => x.trim()); const m = head.match(/^(\w+)\s*:\s*(.*)$/); if (!m || !DEVICES.some(([k]) => k === m[1])) return null; const o = { dev: m[1], text: m[2].trim(), photo: '' }; for (const x of rest) { const a = x.match(/^μετά\s*:\s*(.+)$/); const t = x.match(/^ομάδα\s*:\s*(\d+)$/); if (a) o.after = a[1].trim(); else if (t) o.team = 't' + t[1]; else if (x) o.photo = x; } return o; }).filter(Boolean) })} /></label>
    {['hidden', 'diff'].includes(p.type) && <div style={{ gridColumn: '1/-1' }}><p className="ca-note">Σχεδίασε {p.type === 'hidden' ? 'το σημείο του κρυμμένου αντικειμένου' : 'κάθε διαφορά'} πάνω στη φωτογραφία.</p><RectEditor src={p.photo} rects={p.data?.spots || []} onAdd={(r) => data({ spots: [...(p.data?.spots || []), r] })} onSelect={(i) => data({ spots: (p.data?.spots || []).filter((_, j) => j !== i) })} /><small>Πάτα ένα σημείο για να το αφαιρέσεις.</small></div>}
    <div className="ca-row"><button onClick={del}>🗑 Διαγραφή γρίφου</button></div>
  </div>;
}

export default function EscapeDesigner() {
  const [list, setList] = useState([]); const [id, setId] = useState('');
  const [tab, setTab] = useState('basics');
  const [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const [roomSel, setRoomSel] = useState(''), [spotSel, setSpotSel] = useState(-1), [pz, setPz] = useState(''), [connect, setConnect] = useState(false);
  const [check, setCheck] = useState(null);
  const [links, setLinks] = useState({}); const [view, setView] = useState('rooms');
  useEffect(() => { let alive = true; Promise.all([fetchOverrides(), loadEscapeFull()]).then(([a, full]) => { if (!alive) return; const l = full?.length ? full : a?.value?.escapeRooms || []; setList(l); setId(l[0]?.id || ''); setLinks(a?.value?.escapeLinks || {}); }).catch((e) => setNote(e.message)); return () => { alive = false; }; }, []);
  const d = list.find((x) => x.id === id);
  const set = (o) => setList((l) => l.map((x) => (x.id === id ? { ...x, ...o } : x)));
  async function save() {
    setBusy(true); setNote('');
    try { await saveEscapeFull(list); const pub = list.map(stripRoom); const all = await patchOverrides((cur) => ({ ...cur, escapeRooms: pub, escapeLinks: links })); applyMediaOverrides(all); setEscapeRooms(pub); setEscapeSecrets(list); setEscapeLinks(links); setNote('Αποθηκεύτηκε · οι απαντήσεις μένουν μόνο στο Admin.'); }
    catch (e) { setNote(e.message || 'Δεν αποθηκεύτηκε'); } finally { setBusy(false); }
  }
  const room = d?.rooms.find((r) => r.id === roomSel);
  const setRoom = (o) => set({ rooms: d.rooms.map((r) => (r.id === roomSel ? { ...r, ...o } : r)) });
  const spot = room?.spots?.[spotSel];
  const setSpot = (o) => setRoom({ spots: room.spots.map((s, i) => (i === spotSel ? { ...s, ...o } : s)) });
  const P = d?.puzzles.find((x) => x.id === pz);
  const setP = (o) => set({ puzzles: d.puzzles.map((x) => (x.id === pz ? { ...x, ...o } : x)) });
  const link = (k, o) => setLinks((x) => ({ ...x, [k]: { ...(x[k] || {}), ...o } }));
  return <div className="ca-pane esdz">
    <nav className="ca-row">{[['rooms', '🔐 Escape Rooms'], ['links', '🔗 Σύνδεση με το DEAL']].map(([k, l]) => <button key={k} aria-pressed={view === k} onClick={() => setView(k)}>{l}</button>)}{view === 'links' && <button disabled={busy} onClick={save}>💾 Αποθήκευση</button>}{view === 'links' && note && <span className="ca-note">{note}</span>}</nav>
    {view === 'links' && <table className="ca-table esdz-links"><tbody>{LINKS.map(([k, exp, idea, how]) => { const L = links[k] || {}; const def = list.find((r) => r.id === L.room); return <tr key={k}>
      <td><label><input type="checkbox" checked={!!L.enabled} onChange={(e) => link(k, { enabled: e.target.checked })} /> <b>{exp}</b></label><div>{idea}</div><small>{how}</small></td>
      <td><select aria-label={`Escape Room για ${exp}`} value={L.room || ''} onChange={(e) => link(k, { room: e.target.value, puzzle: '' })}><option value="">— Escape Room —</option>{list.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
        {k === 'classic' && def && <><select aria-label="Γρίφος του κωδικού" value={L.puzzle || ''} onChange={(e) => link(k, { puzzle: e.target.value })}><option value="">Πρώτος γρίφος με κωδικό</option>{def.puzzles.filter((p) => p.answer).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select><small> Κωδικός στις βαλίτσες: <b>{dealCode(def, L) || '—'}</b></small></>}
        {k === 'villa' && def && <small> Στοιχεία ανά ζώνη: οι βοήθειες των γρίφων του με τη σειρά ({def.puzzles.flatMap((p) => p.hints || []).length}).</small>}
      </td></tr>; })}</tbody></table>}
    {view === 'rooms' && <>
    <div className="ca-row">
      <label>Escape Room <select value={id} onChange={(e) => { setId(e.target.value); setRoomSel(''); setPz(''); setCheck(null); }}><option value="">—</option>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <button onClick={() => { const r = emptyRoom(); setList([...list, r]); setId(r.id); }}>＋ Νέο</button>
      {d && <button onClick={() => { const c = { ...JSON.parse(JSON.stringify(d)), id: uid('esc'), name: d.name + ' (αντίγραφο)' }; setList([...list, c]); setId(c.id); }}>⧉ Αντίγραφο</button>}
      {d && <button onClick={() => { setList(list.filter((x) => x.id !== id)); setId(''); }}>🗑 Διαγραφή</button>}
      <button disabled={busy} onClick={save}>💾 Αποθήκευση</button>{note && <span className="ca-note">{note}</span>}
    </div>
    {d && <>
      <nav className="ca-row">{[['basics', 'Βασικά'], ['rooms', `Δωμάτια (${d.rooms.length})`], ['items', `Αντικείμενα (${d.items.length})`], ['puzzles', `Γρίφοι (${d.puzzles.length})`], ['flow', 'Flow Designer'], ['test', 'Escape Simulator']].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</nav>
      {tab === 'basics' && <div className="ca-grid">
        <label>Όνομα <input value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>Τρόπος <select value={d.mode} onChange={(e) => set({ mode: e.target.value })}>{MODES.map(([k, n, t]) => <option key={k} value={k}>{n} — {t}</option>)}</select></label>
        {d.mode === 'integrated' && <label>Ήπειρος <select value={d.continent} onChange={(e) => set({ continent: e.target.value })}><option value="">—</option>{CONTINENTS.map((c) => <option key={c.id} value={c.id}>{c.no}. {c.short}</option>)}</select></label>}
        <label>Περιγραφή<textarea rows={2} value={d.desc} onChange={(e) => set({ desc: e.target.value })} /></label>
        <label>Ιστορία (στην TV)<textarea rows={3} value={d.story} onChange={(e) => set({ story: e.target.value })} /></label>
        <label>Εξώφυλλο (URL) <input value={d.cover} onChange={(e) => set({ cover: e.target.value })} /></label>
        <label>Μουσική (URL) <input value={d.music} onChange={(e) => set({ music: e.target.value })} /></label>
        <label>Παίκτριες <input type="number" min={1} max={20} value={d.players} onChange={(e) => set({ players: +e.target.value })} /></label>
        <label>Ομάδες <input type="number" min={1} max={6} value={d.teams} onChange={(e) => set({ teams: +e.target.value })} /></label>
        <label>Χρονόμετρο (λεπτά · 0 = χωρίς) <input type="number" min={0} max={4320} value={d.minutes} onChange={(e) => set({ minutes: +e.target.value })} /></label>
        <label>Βοήθειες ανά ομάδα <input type="number" min={0} max={50} value={d.hintsMax} onChange={(e) => set({ hintsMax: +e.target.value })} /></label>
        <label>Πίνακας στοιχείων <select value={d.board} onChange={(e) => set({ board: e.target.value })}>{BOARD_MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Δωμάτιο έναρξης <select value={d.start} onChange={(e) => set({ start: e.target.value })}><option value="">Το πρώτο</option>{d.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        <label>Πόντοι ανά γρίφο <input type="number" value={d.scoring.solve} onChange={(e) => set({ scoring: { ...d.scoring, solve: +e.target.value } })} /></label>
        <label>Πόντοι ανά βοήθεια <input type="number" value={d.scoring.hint} onChange={(e) => set({ scoring: { ...d.scoring, hint: +e.target.value } })} /></label>
        <label>Πόντοι ανά λάθος <input type="number" value={d.scoring.wrong} onChange={(e) => set({ scoring: { ...d.scoring, wrong: +e.target.value } })} /></label>
        <label>Πόντοι ανά λεπτό που περισσεύει <input type="number" value={d.scoring.perMinute} onChange={(e) => set({ scoring: { ...d.scoring, perMinute: +e.target.value } })} /></label>
        <label><input type="checkbox" checked={!!d.scoring.toGame} onChange={(e) => set({ scoring: { ...d.scoring, toGame: e.target.checked } })} /> Η βαθμολογία μπαίνει και στους πόντους της βραδιάς</label>
        {/* 27.2.0 · 🔐 Δεμένες στο Escape */}
        <div style={{ gridColumn: '1/-1' }} className="esc-bound-cfg">
          <label><input type="checkbox" checked={!!d.bound?.on} onChange={(e) => set({ bound: { ...BOUND_DEFAULT, ...(d.bound || {}), on: e.target.checked } })} /> 🔐 Δεμένες στο Escape: κάθε παίκτρια ξεκινά δεμένη και κάθε γρίφος που λύνει ξεκλειδώνει ένα δέσιμο</label>
          {d.bound?.on && <>
            <label>Δεσίματα ανά παίκτρια <select value={d.bound.per ?? 3} onChange={(e) => set({ bound: { ...d.bound, per: +e.target.value } })}><option value={1}>1 · Χέρια</option><option value={2}>2 · Πόδια & Χέρια</option><option value={3}>3 · Σώμα, Πόδια & Χέρια</option></select></label>
            <label>Τροχός ποινής στο τέλος <select value={d.bound.wheel ?? 4} onChange={(e) => set({ bound: { ...d.bound, wheel: +e.target.value } })}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>Τροχός {n}</option>)}</select></label>
            {BOUND_GROUPS.map((g) => <div key={g.id} className="ca-row"><b>{g.name}:</b>{g.ids.map((id) => { const al = d.bound.allowed || BOUND_DEFAULT.allowed; return <label key={id}><input type="checkbox" checked={al.includes(id)} onChange={(e) => set({ bound: { ...d.bound, allowed: e.target.checked ? [...al, id] : al.filter((x) => x !== id) } })} /> {poseTitle(id)}</label>; })}</div>)}
            <p className="ca-note">Λύνονται με τη σειρά Σώμα → Πόδια → Χέρια. Όποια μείνει δεμένη στο τέλος (ή, αν λυθούν όλες, η τελευταία) παίρνει τον Τροχό ποινής.</p>
          </>}
        </div>
        <label>Εκβάσεις · «κωδικός: όνομα» (μία ανά γραμμή)<textarea rows={3} value={(d.outcomes || []).map((o) => `${o.id}: ${o.name}`).join('\n')} onChange={(e) => set({ outcomes: lines(e.target.value).map((l) => { const [k, ...n] = l.split(':'); return { id: k.trim().replace(/\W/g, '') || uid('o'), name: n.join(':').trim() || k.trim() }; }) })} /></label>
      </div>}
      {tab === 'rooms' && <>
        <div className="ca-row">{d.rooms.map((r) => <button key={r.id} aria-pressed={roomSel === r.id} onClick={() => { setRoomSel(r.id); setSpotSel(-1); }}>{r.name}</button>)}<button onClick={() => { const r = { id: uid('rm'), name: `Δωμάτιο ${d.rooms.length + 1}`, photo: '', text: '', spots: [] }; set({ rooms: [...d.rooms, r] }); setRoomSel(r.id); }}>＋ Δωμάτιο</button></div>
        {room && <div className="ca-grid">
          <label>Όνομα <input value={room.name} onChange={(e) => setRoom({ name: e.target.value })} /></label>
          <label>Πραγματική φωτογραφία (URL) <input value={room.photo} onChange={(e) => setRoom({ photo: e.target.value })} /></label>
          <label>Κείμενο δωματίου<textarea rows={2} value={room.text} onChange={(e) => setRoom({ text: e.target.value })} /></label>
          <div className="ca-row"><button onClick={() => { set({ rooms: d.rooms.filter((r) => r.id !== room.id) }); setRoomSel(''); }}>🗑 Διαγραφή δωματίου</button></div>
          <div style={{ gridColumn: '1/-1' }}><p className="ca-note">Σύρε πάνω στη φωτογραφία για νέο διαδραστικό σημείο. Πάτα ένα σημείο για επεξεργασία.</p>
            <RectEditor src={room.photo} rects={(room.spots || []).map((s) => ({ ...s, label: s.name }))} selected={spotSel} onSelect={setSpotSel} onAdd={(r) => { setRoom({ spots: [...(room.spots || []), { id: uid('sp'), kind: 'object', name: '', action: 'text', ref: '', text: '', needs: '', consume: false, ...r }] }); setSpotSel((room.spots || []).length); }} /></div>
          {spot && <>
            <label>Είδος σημείου <select value={spot.kind} onChange={(e) => setSpot({ kind: e.target.value })}>{SPOTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label>Όνομα <input value={spot.name} onChange={(e) => setSpot({ name: e.target.value })} /></label>
            <label>Ενέργεια <select value={spot.action} onChange={(e) => setSpot({ action: e.target.value, ref: '' })}>{SPOT_ACTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            {spot.action === 'item' && <label>Αντικείμενο <select value={spot.ref} onChange={(e) => setSpot({ ref: e.target.value })}><option value="">—</option>{d.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
            {spot.action === 'puzzle' && <label>Γρίφος <select value={spot.ref} onChange={(e) => setSpot({ ref: e.target.value })}><option value="">—</option>{d.puzzles.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
            {spot.action === 'room' && <label>Δωμάτιο <select value={spot.ref} onChange={(e) => setSpot({ ref: e.target.value })}><option value="">—</option>{d.rooms.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
            <label>Μήνυμα <input value={spot.text} onChange={(e) => setSpot({ text: e.target.value })} /></label>
            <label>Χρειάζεται αντικείμενο <select value={spot.needs} onChange={(e) => setSpot({ needs: e.target.value })}><option value="">—</option>{d.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            <label><input type="checkbox" checked={!!spot.consume} onChange={(e) => setSpot({ consume: e.target.checked })} /> Το αντικείμενο καταναλώνεται</label>
            <div className="ca-row"><button onClick={() => { setRoom({ spots: room.spots.filter((_, i) => i !== spotSel) }); setSpotSel(-1); }}>🗑 Διαγραφή σημείου</button></div>
          </>}
        </div>}
      </>}
      {tab === 'items' && <div className="esdz-items">
        {d.items.map((it, i) => { const up = (o) => set({ items: d.items.map((x, j) => (j === i ? { ...x, ...o } : x)) }); return <div key={it.id} className="ca-row">
          <select aria-label="Είδος" value={it.kind} onChange={(e) => up({ kind: e.target.value })}>{ITEM_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <input aria-label="Όνομα" value={it.name} onChange={(e) => up({ name: e.target.value })} />
          <input aria-label="Περιγραφή" placeholder="Περιγραφή (εξέταση)" value={it.text || ''} onChange={(e) => up({ text: e.target.value })} />
          <input aria-label="Φωτογραφία" placeholder="Φωτογραφία (URL)" value={it.photo || ''} onChange={(e) => up({ photo: e.target.value })} />
          <label>Συνδυάζεται με <select value={it.combine?.with || ''} onChange={(e) => up({ combine: e.target.value ? { with: e.target.value, gives: it.combine?.gives || '' } : null })}><option value="">—</option>{d.items.filter((x) => x.id !== it.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          {it.combine && <label>→ δίνει <select value={it.combine.gives} onChange={(e) => up({ combine: { ...it.combine, gives: e.target.value } })}><option value="">—</option>{d.items.filter((x) => x.id !== it.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
          <button onClick={() => set({ items: d.items.filter((_, j) => j !== i) })}>🗑</button>
        </div>; })}
        <button onClick={() => set({ items: [...d.items, { id: uid('it'), kind: 'key', name: `Αντικείμενο ${d.items.length + 1}`, text: '', photo: '', combine: null }] })}>＋ Αντικείμενο</button>
      </div>}
      {tab === 'puzzles' && <>
        <div className="ca-row">{d.puzzles.map((x) => <button key={x.id} aria-pressed={pz === x.id} onClick={() => setPz(x.id)}>{x.title}</button>)}<button onClick={() => { const x = { id: uid('pz'), title: `Γρίφος ${d.puzzles.length + 1}`, type: 'code', lock: 'keypad', prompt: '', answer: '', room: '', needPuzzles: [], anyOf: [], needItems: [], gives: [], opens: '', final: '', hints: [], split: [], data: {} }; set({ puzzles: [...d.puzzles, x] }); setPz(x.id); }}>＋ Γρίφος</button></div>
        {P && <><PuzzleEditor d={d} p={P} set={setP} del={() => { set({ puzzles: d.puzzles.filter((x) => x.id !== P.id).map((x) => ({ ...x, needPuzzles: (x.needPuzzles || []).filter((y) => y !== P.id), anyOf: (x.anyOf || []).filter((y) => y !== P.id) })) }); setPz(''); }} />
          <h3>Προεπισκόπηση στο κινητό</h3><div className="esx esx-prev"><PuzzleWidget key={JSON.stringify(P)} p={P} run={{ codes: [] }} inventory={d.items.map((x) => ({ ...x }))} info={P.split || []} onAnswer={(v) => setNote(`Απάντηση: ${Array.isArray(v) ? 'σημεία' : v}`)} onPress={() => setNote('Πατήθηκε')} onScan={(c) => setNote('Κωδικός: ' + c)} /></div></>}
      </>}
      {tab === 'flow' && <>
        <div className="ca-row"><button aria-pressed={connect} onClick={() => setConnect(!connect)}>{connect ? '✔ Τέλος σύνδεσης' : '🔗 Σύνδεση γρίφων (πάτα πρώτα τον προηγούμενο, μετά τον επόμενο)'}</button><small>Συνεχής γραμμή = απαιτείται · διακεκομμένη = εναλλακτική διαδρομή</small></div>
        <Flow d={d} sel={pz} onSel={(x) => { setPz(x); setTab('puzzles'); }} connect={connect ? (a, b) => set({ puzzles: d.puzzles.map((x) => (x.id === b ? { ...x, needPuzzles: [...new Set([...(x.needPuzzles || []), a])] } : x)) }) : null} />
      </>}
      {tab === 'test' && <>
        <div className="ca-row"><button onClick={() => setCheck({ v: validate(d), s: simulate(d) })}>▶ Έλεγχος & δοκιμαστική εκτέλεση</button></div>
        {check && <div className="esdz-check">
          <p><b>{check.v.ok ? '✔ Το σχέδιο είναι έγκυρο' : '✕ Υπάρχουν σφάλματα'}</b> · προσβάσιμοι γρίφοι {check.v.reachable}/{check.v.total}</p>
          <ul>{check.v.issues.map((x, i) => <li key={i} className={x.level === 'error' ? 'is-err' : 'is-warn'}>{x.level === 'error' ? '✕' : '⚠'} {x.text}</li>)}</ul>
          <p>Εκτέλεση με 4 εικονικές παίκτριες: <b>{check.s.outcome ? (d.outcomes || []).find((o) => o.id === check.s.outcome)?.name || check.s.outcome : 'δεν ολοκληρώθηκε'}</b> · λύθηκαν {check.s.solved}/{check.s.total} · πόντοι {check.s.score} · επαναφορά μετά από αποσύνδεση: {check.s.restoreOk ? '✔' : '✕'}</p>
          <ol>{check.s.log.map((l, i) => <li key={i}>{l}</li>)}</ol>
          <p className="ca-note">Συσκευές: {[...new Set(d.puzzles.flatMap((p) => (p.split || []).map((s) => s.dev)))].map((k) => DEVICES.find((x) => x[0] === k)?.[1]).join(', ') || 'καμία ειδική πληροφορία'}.</p>
        </div>}
      </>}
    </>}
    </>}
  </div>;
}
