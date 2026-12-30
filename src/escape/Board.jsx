// 22.0.0 · EVIDENCE BOARD · συγκέντρωση, μετακίνηση και σύνδεση στοιχείων (κινητό: επεξεργασία · TV: προβολή).
import React, { useRef, useState } from 'react';
import { itemIcon } from './types';
import { itemOf, puzzleOf } from './engine';
import { shown } from './esc28';

export function boardCards(d, r, board, team) {
  const items = Object.keys(r.items || {}).map((id) => itemOf(d, id)).filter(Boolean).map((it) => ({ id: 'i:' + it.id, label: it.name, icon: itemIcon(it.kind), photo: it.photo }));
  const solved = Object.keys(r.solved || {}).map((id) => puzzleOf(d, id)).filter(Boolean).map((p) => ({ id: 'p:' + p.id, label: p.title, icon: '✔' }));
  // 28.0.0 · 22 · και κωδικοί, κομμάτια πληροφορίας που αποκαλύφθηκαν (σύμβολα/φωτογραφίες) και σημειώσεις
  const codes = (r.codes || []).map((c) => ({ id: 'c:' + c, label: c.toUpperCase(), icon: '🔢' }));
  const pieces = (d.puzzles || []).flatMap((p) => (p.split || []).map((x, i) => ({ x, i, p }))).filter(({ x }) => shown(x, team, r)).map(({ x, i, p }) => ({ id: `s:${p.id}:${i}`, label: x.text || p.title, icon: '🔣', photo: x.photo }));
  const notes = (board?.notes || []).map((n) => ({ id: 'n:' + n.id, label: n.text, icon: '📝' }));
  return [...items, ...solved, ...codes, ...pieces, ...notes];
}

export default function EvidenceBoard({ d, r, team, board, onChange, readOnly = false, big = false }) {
  const ref = useRef(null);
  const [link, setLink] = useState(null);
  const moved = useRef(false);
  const cards = boardCards(d, r, board, team);
  const [note, setNote] = useState('');
  const placed = board?.cards || [];
  const posOf = (id) => placed.find((c) => c.id === id);
  const save = (next) => onChange?.(next);
  const drag = (id, e) => {
    if (readOnly) return;
    const box = ref.current.getBoundingClientRect();
    const mv = (ev) => { const x = Math.max(0, Math.min(90, ((ev.clientX - box.left) / box.width) * 100 - 5)); const y = Math.max(0, Math.min(88, ((ev.clientY - box.top) / box.height) * 100 - 6)); ref.current.dataset.tmp = JSON.stringify({ id, x, y }); const el = ref.current.querySelector(`[data-id="${CSS.escape(id)}"]`); if (el) { el.style.left = x + '%'; el.style.top = y + '%'; } };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); const t = ref.current?.dataset.tmp; if (t) { moved.current = true; const p = JSON.parse(t); delete ref.current.dataset.tmp; save({ ...board, cards: [...placed.filter((c) => c.id !== p.id), { ...posOf(p.id), ...p }] }); } };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  const tapCard = (id) => {
    if (readOnly) return;
    if (moved.current) { moved.current = false; return; }
    if (!link) { setLink(id); return; }
    if (link !== id) { const exists = (board.links || []).some((l) => (l[0] === link && l[1] === id) || (l[0] === id && l[1] === link)); save({ ...board, links: exists ? board.links.filter((l) => !((l[0] === link && l[1] === id) || (l[0] === id && l[1] === link))) : [...(board.links || []), [link, id]] }); }
    setLink(null);
  };
  return (
    <div className={`esb${big ? ' is-big' : ''}`}>
      <div ref={ref} className="esb-board">
        <svg className="esb-lines" viewBox="0 0 100 100" preserveAspectRatio="none">{(board?.links || []).map(([a, b], i) => { const A = posOf(a), B = posOf(b); return A && B ? <line key={i} x1={A.x + 5} y1={A.y + 6} x2={B.x + 5} y2={B.y + 6} /> : null; })}</svg>
        {placed.map((c) => { const k = cards.find((x) => x.id === c.id); if (!k) return null; return <button key={c.id} type="button" data-id={c.id} className={`esb-card${link === c.id ? ' is-link' : ''}${c.z === 2 ? ' is-zoom' : ''}`} style={{ left: c.x + '%', top: c.y + '%' }} onPointerDown={(e) => drag(c.id, e)} onClick={() => tapCard(c.id)}>{k.photo ? <img src={k.photo} alt="" /> : <span>{k.icon}</span>}<small>{k.label}</small></button>; })}
        {!placed.length && <p className="esb-empty">Ο πίνακας στοιχείων είναι άδειος.</p>}
      </div>
      {!readOnly && link && <div className="esb-tray">{/* 28.0.0 · 22 */}
        <button type="button" onClick={() => { save({ ...board, cards: placed.map((c) => (c.id === link ? { ...c, z: c.z === 2 ? 1 : 2 } : c)) }); setLink(null); }}>🔍 Μεγέθυνση</button>
        <button type="button" onClick={() => { save({ ...board, cards: placed.filter((c) => c.id !== link), links: (board.links || []).filter((l) => !l.includes(link)), notes: link.startsWith('n:') ? (board.notes || []).filter((n) => 'n:' + n.id !== link) : board.notes }); setLink(null); }}>🗑 Αφαίρεση</button>
      </div>}
      {!readOnly && <form className="esb-tray" onSubmit={(e) => { e.preventDefault(); const t = note.trim(); if (!t) return; const id = Date.now().toString(36); save({ ...board, notes: [...(board?.notes || []), { id, text: t }], cards: [...placed, { id: 'n:' + id, x: 5 + (placed.length * 17) % 80, y: 8 + Math.floor(placed.length / 5) * 22 }] }); setNote(''); }}>
        <input value={note} maxLength={160} onChange={(e) => setNote(e.target.value)} placeholder="📝 Σημείωση για την ομάδα" /><button type="submit">＋</button>
      </form>}
      {!readOnly && <div className="esb-tray">{cards.filter((c) => !posOf(c.id)).map((c) => <button key={c.id} type="button" onClick={() => save({ ...board, cards: [...placed, { id: c.id, x: 5 + (placed.length * 17) % 80, y: 8 + Math.floor(placed.length / 5) * 22 }] })}>＋ {c.icon} {c.label}</button>)}{placed.length > 0 && <small>Σύρε για μετακίνηση · πάτα δύο στοιχεία για σύνδεση</small>}</div>}
    </div>
  );
}
