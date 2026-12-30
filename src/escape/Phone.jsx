// 22.0.0 · Escape στο κινητό: διαδραστικό δωμάτιο, γρίφοι, inventory, πίνακας στοιχείων, βοήθειες, χρόνος.
import React, { useEffect, useState } from 'react';
import { itemIcon, SPOTS } from './types';
import * as X from './engine';
import * as Z from './esc28'; // 28.0.0 · 21 · 23
import PuzzleWidget from './Puzzles';
import EvidenceBoard from './Board';
import './escape.css';
import { poseTitle, lockedCount } from './bound'; // 27.2.0
import { boundScene, sceneArt, poseArt } from './boundArt'; // 27.2.0

const mmss = (ms) => (ms == null ? '∞' : `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`);

export function useClock(on) { const [n, setN] = useState(Date.now()); useEffect(() => { if (!on) return undefined; const t = setInterval(() => setN(Date.now()), 1000); return () => clearInterval(t); }, [on]); return n; }

export function Feedback({ last, now }) {
  if (!last || now - last.at > 2500) return null;
  const map = { ok: ['is-ok', '🔓 ΣΩΣΤΟ'], fail: ['is-fail', '✕ ΛΑΘΟΣ'], locked: ['is-fail', '🔒 ΚΛΕΙΔΩΜΕΝΟ'], item: ['is-ok', '＋ ΝΕΟ ΑΝΤΙΚΕΙΜΕΝΟ'], combine: ['is-ok', '⚙ ΣΥΝΔΥΑΣΜΟΣ'], nocombine: ['is-fail', '✕ ΔΕΝ ΣΥΝΔΥΑΖΟΝΤΑΙ'], room: ['is-ok', '🚪 ΝΕΟ ΔΩΜΑΤΙΟ'], timeout: ['is-fail', '⌛ ΤΕΛΟΣ ΧΡΟΝΟΥ'] };
  const m = map[last.t]; return m ? <div className={`esf ${m[0]}`}><b>{m[1]}</b></div> : null;
}

export default function EscapeMobile({ cg, me, sendAction, nameOf = (x) => x }) {
  const e = cg?.escRoom;
  const team = X.teamOf(e, me?.id);
  const now = useClock(!!team);
  const [tab, setTab] = useState('room');
  const [open, setOpen] = useState('');
  const [zoom, setZoom] = useState('');
  const [pickA, setPickA] = useState('');
  const [msg, setMsg] = useState(null);
  if (!e || !team) return null;
  const r = e.runs[team.id]; const d = e.defs[r.def];
  const act = (value) => sendAction('cg_esc', { value });
  const left = X.timeLeft(r, now);
  const room = X.roomOf(d, r.room);
  const slot = team.pids.indexOf(me.id) + 1; // 28.0.0 · 21 · θέση στην ομάδα (τα κομμάτια πάνε κυκλικά)
  const inv = Object.entries(r.items).filter(([id]) => !r.used.includes(id)).map(([id, pid]) => ({ ...X.itemOf(d, id), id, pid })).filter((x) => x.name);
  const puzzles = X.openPuzzles(d, r);
  const P = open && X.puzzleOf(d, open);
  const hintsUsed = Object.values(r.hints).reduce((s, n) => s + n, 0);
  if (e.status === 'paused') return <div className="esx"><h3>⏸ {d.name}</h3><p>Το Escape είναι σε παύση. Θα συνεχιστεί από το ίδιο σημείο.</p></div>;
  if (r.outcome) return <div className="esx"><h3>{d.name}</h3><div className="esf is-ok is-static"><b>{(d.outcomes || []).find((o) => o.id === r.outcome)?.name || r.outcome}</b></div><p>Βαθμολογία ομάδας: <b>{r.score}</b></p></div>;
  const tapSpot = (s) => {
    if (s.action === 'text') setMsg(s.text || '');
    if (s.action === 'puzzle' && s.ref) { setOpen(s.ref); setTab('puzzles'); }
    act({ op: 'tap', room: room.id, spot: s.id });
  };
  return (
    <div className="esx">
      <div className="esx-top"><b>🔐 {d.name}</b><span>{team.name}</span><span className={`esx-time${left != null && left < 60000 ? ' is-low' : ''}`}>⏱ {mmss(left)}</span><span>★ {r.score}</span></div>
      <Feedback last={r.last} now={now} />
      {e.bound?.players?.[me.id] && (() => { const P = e.bound.players[me.id]; const fl = e.bound.last && e.bound.last.pid === me.id && now - e.bound.last.at < 4000; return (
        <div className="esx-bound">{/* 27.2.0 · 🔐 τα δεσίματά μου */}
          {sceneArt(boundScene(e.bound, r, left), true) && <img className="esx-bound-scene" src={sceneArt(boundScene(e.bound, r, left), true)} alt="" />}
          <b>{lockedCount(e.bound, me.id) ? `🔒 Είσαι δεμένη · ${lockedCount(e.bound, me.id)} ${lockedCount(e.bound, me.id) === 1 ? 'δέσιμο' : 'δεσίματα'}` : '🔓 Είσαι ελεύθερη!'}</b>
          {P.locks.map((l, i) => <span key={i} className={l.open ? 'is-open' : ''}>{poseArt(l.pose, true) && <img src={poseArt(l.pose, true)} alt="" />}{l.open ? '🔓' : '🔒'} {poseTitle(l.pose)}</span>)}
          {fl && <div className="esf is-ok"><b>🔓 ΛΥΘΗΚΕ: {poseTitle(e.bound.last.pose)}</b></div>}
        </div>); })()}
      {r.sent.slice(-1).map((h) => now - h.at < 60000 && <div key={h.at} className="esx-hint">💡 {h.text}</div>)}
      {Z.giftsOf(r).slice(-2).map((g) => <div key={g.key} className="esx-hint">🎁 Από «{g.fromName}» για «{g.title}»: {g.text}</div>)}{/* 28.0.0 · 23 */}
      <nav className="esx-tabs">{[['room', '🚪 Δωμάτιο'], ['puzzles', `🧩 Γρίφοι (${puzzles.length})`], ['items', `🎒 (${inv.length})`], ['board', '📌 Στοιχεία']].map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</nav>
      {tab === 'room' && room && (
        <>
          {r.open.length > 1 && <div className="esx-rooms">{r.open.map((id) => <button key={id} type="button" aria-pressed={r.room === id} onClick={() => act({ op: 'go', room: id })}>{X.roomOf(d, id)?.name}</button>)}</div>}
          <div className="esx-room">
            {room.photo ? <img src={room.photo} alt={room.name} draggable={false} /> : <div className="esx-noimg">{room.name}</div>}
            {(room.spots || []).map((s) => <button key={s.id} type="button" className="esx-spot" style={{ left: s.x + '%', top: s.y + '%', width: s.w + '%', height: s.h + '%' }} aria-label={s.name || SPOTS.find((k) => k[0] === s.kind)?.[1]} onClick={() => (pickA ? (act({ op: 'use', room: room.id, spot: s.id, item: pickA }), setPickA('')) : tapSpot(s))} />)}
          </div>
          {pickA && <p className="esx-note">Πάτα το σημείο όπου θέλεις να χρησιμοποιήσεις: {X.itemOf(d, pickA)?.name} · <button type="button" onClick={() => setPickA('')}>Άκυρο</button></p>}
          {room.text && <p className="esx-note">{room.text}</p>}
          {msg != null && <div className="esx-msg" role="dialog"><p>{msg}</p><button type="button" onClick={() => setMsg(null)}>OK</button></div>}
        </>
      )}
      {tab === 'puzzles' && (
        P && X.available(d, r, P) ? (
          <div className="esx-pz">
            <div className="esx-pzh"><button type="button" onClick={() => setOpen('')}>←</button><b>{P.title}</b>{(P.hints || []).length > 0 && <button type="button" disabled={hintsUsed >= (d.hintsMax ?? 0) || (r.hints[P.id] || 0) >= P.hints.length} onClick={() => act({ op: 'hint', puzzle: P.id })}>💡 Βοήθεια ({hintsUsed}/{d.hintsMax ?? 0})</button>}</div>
            {(P.hints || []).slice(0, r.hints[P.id] || 0).map((h, i) => <div key={i} className="esx-hint">💡 {h}</div>)}
            <PuzzleWidget key={P.id} p={P} run={r} inventory={inv} info={Z.piecesForPhone(P, team, r, slot)}
              onAnswer={(value) => act({ op: 'answer', puzzle: P.id, value })} onPress={() => act({ op: 'press', puzzle: P.id })} onScan={(code) => act({ op: 'scan', code })} />
          </div>
        ) : (
          <div className="esx-list">{puzzles.length ? puzzles.map((p) => <button key={p.id} type="button" onClick={() => setOpen(p.id)}>🧩 {p.title}{Z.piecesForPhone(p, team, r, slot).length ? ' · 📱 έχεις στοιχεία' : ''}</button>) : <p>Κανένας διαθέσιμος γρίφος εδώ. Ψάξτε στο δωμάτιο.</p>}
            {d.puzzles.filter((p) => !r.solved[p.id] && Z.piecesForPhone(p, team, r, slot).length && !X.available(d, r, p)).map((p) => <div key={p.id} className="esp-info">📱 Για «{p.title}»: {Z.piecesForPhone(p, team, r, slot).map((s) => s.text).join(' · ')}</div>)}
          </div>
        )
      )}
      {tab === 'items' && (
        <div className="esx-inv">
          {inv.length ? inv.map((it) => (
            <div key={it.id} className={`esx-item${pickA === it.id ? ' is-sel' : ''}`}>
              <button type="button" className="esx-item-main" onClick={() => { setZoom(zoom === it.id ? '' : it.id); act({ op: 'examine', item: it.id }); }}>{it.photo ? <img src={it.photo} alt="" /> : <span>{itemIcon(it.kind)}</span>}<b>{it.name}</b><small>{it.pid === me.id ? 'το έχεις εσύ' : `το έχει ${nameOf(it.pid)}`}</small></button>
              {zoom === it.id && <div className="esx-zoom">{it.photo && <img src={it.photo} alt="" />}<p>{it.text}</p></div>}
              <div className="esx-item-acts">
                <button type="button" onClick={() => { setPickA(it.id); setTab('room'); }}>Χρήση σε σημείο</button>
                <select aria-label="Συνδυασμός με" value="" onChange={(ev) => ev.target.value && act({ op: 'combine', a: it.id, b: ev.target.value })}><option value="">Συνδυασμός με…</option>{inv.filter((x) => x.id !== it.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
                {it.pid === me.id && team.pids.length > 1 && <select aria-label="Παράδοση σε" value="" onChange={(ev) => ev.target.value && act({ op: 'give', item: it.id, to: ev.target.value })}><option value="">Παράδοση σε…</option>{team.pids.filter((x) => x !== me.id).map((x) => <option key={x} value={x}>{nameOf(x)}</option>)}</select>}
              </div>
            </div>
          )) : <p>Δεν έχετε ακόμα αντικείμενα.</p>}
        </div>
      )}
      {tab === 'board' && <EvidenceBoard d={d} r={r} team={team} board={d.board === 'personal' ? r.boards[me.id] || { cards: [], links: [] } : r.board} onChange={(board) => act({ op: 'board', board })} />}
    </div>
  );
}
