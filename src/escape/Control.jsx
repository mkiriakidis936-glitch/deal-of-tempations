// 22.0.0 · ESCAPE CONTROL ROOM (Tablet): έναρξη, ομάδες, ζωντανή εικόνα κάθε ομάδας, βοήθειες και χειροκίνητη εξέλιξη.
import React, { useEffect, useState } from 'react';
import * as X from './engine';
import * as Z from './esc28'; // 28.0.0 · 21 · 22 · 23
import EvidenceBoard from './Board';
import { MODES, puzzleType } from './types';
import { escapeRooms } from './store';
import { useClock } from './Phone';
import { poseTitle, lockedCount, confirmLock, BOUND_GROUPS } from './bound'; // 27.2.0
import { endBound, losersOf, nextLoser, spinNextLoser, wheelBusy } from './boundEnd'; // 27.2.0
import { poseArt, sceneArt } from './boundArt'; // 27.2.0
import './escape.css';

const mmss = (ms) => (ms == null ? '∞' : `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`);

function Setup({ players, up, log }) {
  const list = escapeRooms();
  const [id, setId] = useState(list[0]?.id || '');
  const def = list.find((r) => r.id === id);
  const [n, setN] = useState(def?.teams || 1);
  const [assign, setAssign] = useState({});
  const [defsBy, setDefsBy] = useState({});
  if (!list.length) return <p className="text-sm opacity-70">Δεν υπάρχει αποθηκευμένο Escape Room. Φτιάξ' το από Admin → Παιχνίδι → 🔐 Escape Designer.</p>;
  const teams = Array.from({ length: n }, (_, i) => ({ id: 't' + (i + 1), name: n > 1 ? `Ομάδα ${i + 1}` : 'Ομάδα', pids: players.filter((p, j) => (assign[p.id] ?? j % n) === i).map((p) => p.id), def: def?.mode === 'parallel' ? defsBy['t' + (i + 1)] || id : id }));
  const start = () => { const defs = Object.fromEntries(list.filter((r) => teams.some((t) => t.def === r.id)).map((r) => [r.id, X.stripRoom(r)])); up((c) => X.holdForTies(X.startEscape(c, defs, teams.filter((t) => t.pids.length)), players)); log(`🔐 Escape: ${def.name}`); };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <select className="ui-input" aria-label="Escape Room" value={id} onChange={(e) => { setId(e.target.value); setN(list.find((r) => r.id === e.target.value)?.teams || 1); }}>{list.map((r) => <option key={r.id} value={r.id}>{r.name} · {MODES.find((m) => m[0] === r.mode)?.[1]}</option>)}</select>
        <label className="text-sm">Ομάδες <input className="ui-input" type="number" min={1} max={6} value={n} onChange={(e) => setN(Math.max(1, Math.min(6, +e.target.value || 1)))} style={{ width: 64 }} /></label>
      </div>
      {def?.desc && <p className="text-sm opacity-80">{def.desc}</p>}
      {n > 1 && <div className="grid gap-1 sm:grid-cols-2">{players.map((p, j) => <label key={p.id} className="text-sm">{p.name} <select className="ui-input" value={assign[p.id] ?? j % n} onChange={(e) => setAssign({ ...assign, [p.id]: +e.target.value })}>{teams.map((t, i) => <option key={t.id} value={i}>{t.name}</option>)}</select></label>)}</div>}
      {def?.mode === 'parallel' && n > 1 && <div className="grid gap-1 sm:grid-cols-2">{teams.map((t) => <label key={t.id} className="text-sm">{t.name} → <select className="ui-input" value={defsBy[t.id] || id} onChange={(e) => setDefsBy({ ...defsBy, [t.id]: e.target.value })}>{list.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>)}</div>}
      <button type="button" className="rounded-xl bg-[#8E6B1F] px-4 py-2 font-bold" disabled={!def} onClick={start}>▶ ΕΝΑΡΞΗ ESCAPE</button>
    </div>
  );
}

function TeamCtl({ e, t, up, now, nameOf }) {
  const r = e.runs[t.id]; const d = e.defs[r.def];
  const [hint, setHint] = useState('');
  const open = X.openPuzzles(d, r);
  const next = d.puzzles.filter((p) => !r.solved[p.id] && !X.available(d, r, p));
  return (
    <div className="esc-team">
      <div className="esc-team-h"><b>{t.name}</b><span>{t.pids.map(nameOf).join(', ')}</span><span>🚪 {X.roomOf(d, r.room)?.name}</span><span>⏱ {mmss(X.timeLeft(r, now))}</span><span>★ {r.score}</span>{r.outcome && <b>🏁 {(d.outcomes || []).find((o) => o.id === r.outcome)?.name}</b>}</div>
      <div className="esc-cols">
        <div><small>ΛΥΜΕΝΟΙ ({Object.keys(r.solved).length}/{d.puzzles.length})</small>{Object.entries(r.solved).map(([id, s]) => <div key={id}>✔ {X.puzzleOf(d, id)?.title} · {nameOf(s.pid) || 'Tablet'}</div>)}</div>
        <div><small>ΑΝΤΙΚΕΙΜΕΝΑ</small>{Object.entries(r.items).map(([id, pid]) => <div key={id}>{r.used.includes(id) ? '▫' : '▪'} {X.itemOf(d, id)?.name} · {nameOf(pid)}</div>)}
          <select className="ui-input" aria-label="Δώσε αντικείμενο" value="" onChange={(ev) => ev.target.value && up((c) => X.ctlItem(c, t.id, ev.target.value))}><option value="">＋ Δώσε αντικείμενο…</option>{d.items.filter((it) => r.items[it.id] === undefined).map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}</select></div>
        <div><small>ΔΙΑΘΕΣΙΜΟΙ ΤΩΡΑ · ΠΡΟΒΛΕΠΟΜΕΝΗ ΛΥΣΗ</small>{open.map(X.secretOf).map((p) => <div key={p.id}>🧩 {p.title} · <b>{puzzleType(p.type)[3] === 'text' ? p.answer : puzzleType(p.type)[3] === 'codes' ? (p.data?.codes || []).join(', ') : puzzleType(p.type)[1]}</b> <button type="button" onClick={() => up((c) => X.ctlSolve(c, t.id, p.id))}>✔ Λύση</button>{(p.hints || []).map((h, i) => <button key={i} type="button" title={h} onClick={() => up((c) => X.ctlHint(c, t.id, h))}>💡{i + 1}</button>)}</div>)}
          <small>ΕΠΟΜΕΝΗ ΔΙΑΔΡΟΜΗ</small>{next.slice(0, 6).map((p) => <div key={p.id} className="opacity-70">… {p.title}</div>)}</div>
        <div><small>ΠΡΟΣΠΑΘΕΙΕΣ ({r.attempts.length}) · ΒΟΗΘΕΙΕΣ {Object.values(r.hints).reduce((s, n) => s + n, 0)}/{d.hintsMax ?? 0}</small>{r.attempts.slice(-8).reverse().map((a, i) => <div key={i}>{a.ok ? '✔' : '✗'} {X.puzzleOf(d, a.puzzle)?.title}: {a.value} · {nameOf(a.pid)}</div>)}</div>
      </div>
      {/* 28.0.0 · 21 · κομμάτια για το Tablet · 23 · βοήθειες από άλλη ομάδα · 22 · ο πίνακας στοιχείων της ομάδας */}
      {d.puzzles.filter((p) => !r.solved[p.id]).flatMap((p) => Z.piecesForTablet(p, t, r).map((x, i) => <div key={p.id + i} className="esp-info">📋 {p.title}: {x.text}</div>))}
      {Z.giftsOf(r).length > 0 && <div><small>🎁 ΒΟΗΘΕΙΕΣ ΑΠΟ ΑΛΛΗ ΟΜΑΔΑ</small>{Z.giftsOf(r).slice(-4).map((g) => <div key={g.key}>{g.fromName} → «{g.title}»: {g.text}</div>)}</div>}
      <details><summary>📌 Πίνακας στοιχείων</summary>{d.board === 'personal' ? t.pids.map((pid) => <div key={pid}><small>{nameOf(pid)}</small><EvidenceBoard d={d} r={r} team={t} board={r.boards[pid] || { cards: [], links: [] }} readOnly /></div>) : <EvidenceBoard d={d} r={r} team={t} board={r.board} readOnly />}</details>
      <div className="esc-acts">
        <input className="ui-input" value={hint} onChange={(ev) => setHint(ev.target.value)} placeholder="Δική σου βοήθεια…" aria-label="Βοήθεια" /><button type="button" onClick={() => { up((c) => X.ctlHint(c, t.id, hint)); setHint(''); }}>💡 Αποστολή</button>
        <button type="button" onClick={() => up((c) => X.ctlTime(c, t.id, 5))}>+5′</button><button type="button" onClick={() => up((c) => X.ctlTime(c, t.id, -5))}>−5′</button>
        <select className="ui-input" aria-label="Άνοιγμα δωματίου" value="" onChange={(ev) => ev.target.value && up((c) => X.ctlOpen(c, t.id, ev.target.value))}><option value="">🚪 Άνοιγμα δωματίου…</option>{d.rooms.map((rm) => <option key={rm.id} value={rm.id}>{rm.name}</option>)}</select>
        <select className="ui-input" aria-label="Έκβαση" value="" onChange={(ev) => ev.target.value && up((c) => X.ctlOutcome(c, t.id, ev.target.value))}><option value="">🏁 Έκβαση…</option>{(d.outcomes || []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
      </div>
    </div>
  );
}

// 27.2.0 · 🔐 Δεμένες στο Escape: ποια δένεται πώς, τι ξεκλειδώθηκε, «✓ Λύθηκε» όταν τη λύσεις στ' αλήθεια
const gName = (g) => BOUND_GROUPS.find((x) => x.id === g)?.name || '';
function BoundCtl({ e, losers, up, nameOf, now }) {
  const b = e.bound; if (!b) return null;
  const setB = (fn) => up((c) => (c.escRoom?.bound ? { ...c, escRoom: { ...c.escRoom, bound: fn(c.escRoom.bound) } } : c));
  return (
    <div className="esc-team">
      <div className="esc-team-h"><b>🔐 ΔΕΜΕΝΕΣ ΣΤΟ ESCAPE</b><span>{e.tying ? 'Δέσε τες όπως γράφει· ο χρόνος ξεκινά όταν πατήσεις «▶ Δέθηκαν όλες».' : 'Κάθε γρίφος ξεκλειδώνει ένα δέσιμο.'}</span></div>
      {b.last && now - b.last.at < 8000 && <div className="esc-bound-new">{poseArt(b.last.pose) && <img src={poseArt(b.last.pose)} alt="" />}🔓 Λύσε τώρα: <b>{nameOf(b.last.pid)}</b> — {poseTitle(b.last.pose)}</div>}
      <div className="esc-bound">
        {Object.entries(b.players).map(([pid, P]) => (
          <div key={pid} className={`esc-bound-p${lockedCount(b, pid) ? '' : ' is-free'}`}>
            <b>{nameOf(pid)} · {lockedCount(b, pid) ? `🔒 ${lockedCount(b, pid)}` : '🔓 Ελεύθερη'}</b>
            {P.locks.map((l, i) => (
              <div key={i} className="esc-bound-l">
                <span>{poseArt(l.pose) && <img className="esc-bound-th" src={poseArt(l.pose)} alt="" />}{l.open ? '🔓' : '🔒'} {gName(l.group)}: {poseTitle(l.pose)}</span>
                {l.open && !l.done && <button type="button" onClick={() => setB((x) => confirmLock(x, pid, i))}>✓ Λύθηκε</button>}
                {l.done && <small>✓</small>}
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="text-sm opacity-80">Στο «■ Τέλος Escape» γυρίζει ο Τροχός για: <b>{losers.map(nameOf).join(', ') || '—'}</b></p>
    </div>
  );
}

export default function EscapeControl({ cg, players = [], up, log = () => {} }) {
  const e = cg?.escRoom;
  const now = useClock(!!e);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  const expired = !!e && e.status === 'running' && e.teams.some((t) => { const r = e.runs[t.id]; return !r.outcome && r.until && now > r.until; });
  useEffect(() => { if (expired) up((c) => X.expire(c)); }, [expired]); // eslint-disable-line react-hooks/exhaustive-deps
  const pending = nextLoser(cg);
  if (!e) return <>{pending && <div className="esc-team">{sceneArt(8) && <img className="esc-bound-scene" src={sceneArt(8)} alt="" />}<div className="esc-acts"><b>🎡 Ποινή από το Escape: {nameOf(pending)}</b><button type="button" disabled={wheelBusy(cg)} onClick={() => { up((c) => spinNextLoser(c)); log(`🎡 Escape: Τροχός για ${nameOf(pending)}`); }}>{wheelBusy(cg) ? '⏳ Τελειώνει πρώτα ο Τροχός που τρέχει' : `▶ Τροχός για ${nameOf(pending)}`}</button></div></div>}<Setup players={players} up={up} log={log} /></>;
  return (
    <div className="space-y-3">
      <div className="esc-acts">
        {e.status === 'running' && <button type="button" onClick={() => up((c) => X.pauseEscape(c))}>⏸ Παύση (συνέχεια αργότερα)</button>}
        {e.status === 'paused' && <button type="button" onClick={() => up((c) => X.resumeEscape(c))}>{e.tying ? '▶ Δέθηκαν όλες — ξεκίνα τον χρόνο' : '▶ Συνέχεια'}</button>}
        <button type="button" onClick={() => { const first = endBound(cg).escBound?.spun?.[0]; up((c) => X.stopEscape(endBound(c))); if (first) log(`🎡 Escape: Τροχός για ${nameOf(first)}`); }}>■ Τέλος Escape{e.bound ? ' & 🎡 Τροχός' : ''}</button>
      </div>
      <BoundCtl e={e} losers={losersOf(cg)} up={up} nameOf={nameOf} now={now} />
      {e.teams.map((t) => <TeamCtl key={t.id} e={e} t={t} up={up} now={now} nameOf={nameOf} />)}
    </div>
  );
}
