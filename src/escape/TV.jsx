// 22.0.0 · Escape στις TV: TV 1 = χρηματοκιβώτιο/γρίφοι & χρόνος · TV 2 = κάτοψη & διαθέσιμα δωμάτια · TV 3 = συγκεντρωμένα στοιχεία.
import React from 'react';
import * as X from './engine';
import EvidenceBoard from './Board';
import { useClock, Feedback } from './Phone';
import './escape.css';
import { poseTitle, lockedCount } from './bound'; // 27.2.0
import { boundRun, boundScene, sceneArt, unlockArt } from './boundArt'; // 27.2.0
import { TvBackdrop } from '@/components/shared/ScreenArt'; // 23.2.0

const mmss = (ms) => (ms == null ? '∞' : `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`);

function Team({ e, t, screen, now, nameOf }) {
  const r = e.runs[t.id]; const d = e.defs[r.def];
  const room = X.roomOf(d, r.room);
  const left = X.timeLeft(r, now);
  const open = X.openPuzzles(d, r);
  const tvInfo = d.puzzles.filter((p) => !r.solved[p.id]).flatMap((p) => X.infoFor(p, screen).map((s) => ({ ...s, title: p.title })));
  const outcome = r.outcome && (d.outcomes || []).find((o) => o.id === r.outcome);
  if (screen === 'tv2') return (
    <div className="estv-team">
      <h3>{t.name} · 🚪 {room?.name || '—'}</h3>
      <div className="estv-rooms">{d.rooms.map((rm) => <div key={rm.id} className={`estv-room${r.open.includes(rm.id) ? ' is-open' : ''}${rm.id === r.room ? ' is-here' : ''}`}>{rm.photo && r.open.includes(rm.id) && <img src={rm.photo} alt="" />}<b>{r.open.includes(rm.id) ? rm.name : '🔒'}</b></div>)}</div>
      {tvInfo.map((s, i) => <div key={i} className="esp-info">📺 {s.title}: {s.text}{s.photo && <img src={s.photo} alt="" />}</div>)}
    </div>
  );
  if (screen === 'tv3') return (
    <div className="estv-team"><h3>{t.name} · 📌 Στοιχεία</h3><EvidenceBoard d={d} r={r} board={r.board} readOnly big />{tvInfo.map((s, i) => <div key={i} className="esp-info">📺 {s.title}: {s.text}</div>)}</div>
  );
  return (
    <div className="estv-team">
      <div className="estv-head"><h3>{t.name}</h3><span className={`estv-time${left != null && left < 60000 ? ' is-low' : ''}`}>{mmss(left)}</span><span>★ {r.score}</span><span>🧩 {Object.keys(r.solved).length}/{d.puzzles.length}</span></div>
      {outcome ? <div className="esf is-ok is-static"><b>{outcome.name}</b></div> : <>
        {room?.photo && <img className="estv-photo" src={room.photo} alt="" />}
        <div className="estv-open">{open.map((p) => <div key={p.id} className={`estv-lock lock-${p.lock || p.type}`}><b>🔐 {p.title}</b>{p.prompt && <small>{p.prompt}</small>}</div>)}</div>
        {tvInfo.map((s, i) => <div key={i} className="esp-info">📺 {s.title}: {s.text}{s.photo && <img src={s.photo} alt="" />}</div>)}
        <Feedback last={r.last} now={now} />
        {r.last && now - r.last.at < 4000 && r.last.pid && <p className="estv-who">{nameOf(r.last.pid)}</p>}
      </>}
    </div>
  );
}

// 27.2.0 · 🔐 Δεμένες στο Escape: οι παίκτριες με τα λουκέτα τους και animation όταν ανοίγει ένα
function BoundTV({ b, nameOf, now, run }) {
  if (!b) return null;
  const flash = b.last && now - b.last.at < 4000 ? b.last : null;
  const scene = sceneArt(boundScene(b, run, X.timeLeft(run, now)));
  const fl = flash ? unlockArt(flash.pose) : '';
  return (
    <>
      {scene && <img className="estv-bound-bg" src={scene} alt="" />}
      <div className="estv-bound">{Object.entries(b.players).map(([pid, P]) => (
        <div key={pid} className={`estv-bound-p${lockedCount(b, pid) ? '' : ' is-free'}`}><b>{nameOf(pid)}</b><span>{P.locks.map((l, i) => <i key={i} className={l.open ? 'is-open' : ''}>{l.open ? '🔓' : '🔒'}</i>)}</span></div>
      ))}</div>
      {flash && <div className="estv-unlock" key={flash.at}>{fl && <img src={fl} alt="" />}<span>🔓</span><b>{nameOf(flash.pid)}</b><small>{poseTitle(flash.pose)} · ΛΥΘΗΚΕ</small></div>}
    </>
  );
}

export default function EscapeTV({ cg, players = [], screen = 'tv' }) {
  const e = cg?.escRoom;
  const now = useClock(!!e);
  if (!e) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  const first = e.defs[e.runs[e.teams[0]?.id]?.def];
  return (
    <div className="estv">
      <TvBackdrop slot="s232_t_escape" />
      <header><b>🔐 {first?.name || 'ESCAPE'}</b>{e.status === 'paused' && <span>{e.tying ? '🔐 ΔΕΝΟΝΤΑΙ — ο χρόνος ξεκινά σε λίγο' : '⏸ ΠΑΥΣΗ'}</span>}{first?.story && screen === 'tv' && <p>{first.story}</p>}</header>
      {screen === 'tv' && <BoundTV b={e.bound} nameOf={nameOf} now={now} run={boundRun(e, (r) => X.timeLeft(r, now))} />}
      <div className="estv-grid" style={{ gridTemplateColumns: `repeat(${Math.min(e.teams.length, 3)},1fr)` }}>{e.teams.map((t) => <Team key={t.id} e={e} t={t} screen={screen} now={now} nameOf={nameOf} />)}</div>
      {first?.music && screen === 'tv' && <audio src={first.music} autoPlay loop />}
    </div>
  );
}
