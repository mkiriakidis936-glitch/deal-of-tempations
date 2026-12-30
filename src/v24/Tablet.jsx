// 24.0.0 · Tablet: ⚖️ Δικαστής · 🎡 Τροχός ομάδων · 🙋 Εθελόντρια · 🪑 Θέσεις + ειδοποιήσεις ⏸ Παύσης (πάντα πάνω).
import React, { useEffect, useRef, useState } from 'react';
import * as V from './engine';
import { sfx } from '@/lib/modeKit';
import { useTick } from '@/v24/useTick';
import { world, activePlan } from '@/world/config';
import { Plan2D } from '@/world/Villa';
import './v24.css';

const nameIn = (players, id) => players.find((p) => p.id === id)?.name || '—';

export function JudgeCtl({ cg, up, players = [] }) {
  const [target, setTarget] = useState(''); const [text, setText] = useState('');
  const c = V.v24(); const j = cg.judge24; const a = j?.ask;
  if (!c.judge.enabled) return <p className="text-sm opacity-70">Ο Δικαστής είναι κλειστός (Admin → Παιχνίδι → 🆕 Δικαστής · Τροχός · Θέσεις · Σχολιαστής).</p>;
  if (!V.judgeOn(cg)) return <p className="text-sm opacity-70">Ο Δικαστής δεν ισχύει σε αυτή την πράξη.</p>;
  return <div className="v24-box">
    <div className="v24-row">
      <span>Δικαστής: <b>{j?.pid ? nameIn(players, j.pid) : '—'}</b></span>
      <button type="button" className="ui-btn" onClick={() => up((x) => V.randomJudge(x, players))}>🎲 Τυχαία</button>
      <select className="ui-input !w-auto" aria-label="Δικαστής" value={j?.pid || ''} onChange={(e) => up((x) => V.setJudge(x, e.target.value))}>
        <option value="">Διάλεξε…</option>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </div>
    {j?.pid && !a && <div className="v24-row">
      <select className="ui-input !w-auto" aria-label="Ποια κρίνεται" value={target || cg.trial?.pid || ''} onChange={(e) => setTarget(e.target.value)}>
        <option value="">Ποια κρίνεται;</option>{players.filter((p) => p.id !== j.pid).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <input className="ui-input" placeholder="Τι κρίνεται (προαιρετικό)" value={text} onChange={(e) => setText(e.target.value)} />
      <button type="button" className="ui-btn" disabled={!(target || cg.trial?.pid) || (target || cg.trial?.pid) === j.pid} onClick={() => { up((x) => V.judgeAsk(x, target || cg.trial?.pid, text || cg.trial?.title || '')); setText(''); }}>⚖️ Αμφίβολο → στον Δικαστή</button>
    </div>}
    {a && <div className="v24-ask">
      <div>Κρίνεται: <b>{nameIn(players, a.target)}</b>{a.text ? ` · ${a.text}` : ''}</div>
      <div>Ετυμηγορία: <b>{a.verdict === 'pass' ? '✅ ΠΕΡΑΣΕ' : a.verdict === 'again' ? '🔁 ΞΑΝΑ' : 'περιμένει τον Δικαστή…'}</b>{a.objected && <> · <b className="text-amber-300">⚖️ ΕΝΣΤΑΣΗ — αποφασίζεις εσύ</b></>}{a.hostAt && <> · Τελική: <b>{a.final === 'pass' ? 'ΠΕΡΑΣΕ' : 'ΞΑΝΑ'}</b></>}</div>
      <div className="v24-row">
        <button type="button" className="ui-btn" onClick={() => up((x) => V.judgeOverride(x, 'pass'))}>✅ Πέρασε</button>
        <button type="button" className="ui-btn" onClick={() => up((x) => V.judgeOverride(x, 'again'))}>🔁 Ξανά</button>
        <button type="button" className="ui-btn" onClick={() => up((x) => V.judgeClose(x))}>✕ Κλείσιμο</button>
      </div>
      <small className="opacity-70">Ενστάσεις που μένουν στην κρινόμενη: {V.objectionsLeft(cg, a.target)}</small>
    </div>}
  </div>;
}

export function TeamWheelCtl({ cg, up, players = [] }) {
  const c = V.v24();
  if (!c.wheel.enabled) return <p className="text-sm opacity-70">Ο Τροχός ομάδων είναι κλειστός.</p>;
  const w = cg.twheel24;
  return <div className="v24-box">
    <div className="v24-row">
      <button type="button" className="ui-btn" disabled={!V.canSpin(cg)} onClick={() => up((x) => V.spinTeams(x, players))}>🎡 Γύρνα τον Τροχό</button>
      <span>Σε αυτή την πράξη: {V.wheelSpins(cg)}/{c.wheel.perAct}</span>
    </div>
    {!V.canSpin(cg) && V.wheelSpins(cg) < (Number(c.wheel.perAct) || 1) && <small className="opacity-70">Χρειάζονται τουλάχιστον 2 ομάδες (👥 Ομαδικές).</small>}
    {w && <div>Τελευταίο: <b>{V.sectorName(w.sector)}</b>{w.text ? ` · ${w.text}` : ''}</div>}
  </div>;
}

export function VolCtl({ cg, up, players = [] }) {
  const [text, setText] = useState('');
  const c = V.v24(); const v = cg.vol24;
  if (!c.vol.enabled) return <p className="text-sm opacity-70">Το «Θέλω εγώ!» είναι κλειστό.</p>;
  return <div className="v24-box">
    {!v && <div className="v24-row">
      <input className="ui-input" placeholder="Για ποια δοκιμασία (προαιρετικό)" value={text} onChange={(e) => setText(e.target.value)} />
      <button type="button" className="ui-btn" onClick={() => { up((x) => V.volOpen(x, text)); setText(''); }}>🙋 Ζητείται εθελόντρια</button>
    </div>}
    {v && <div className="v24-row">
      <span>{v.pid ? <>Εθελόντρια: <b>{nameIn(players, v.pid)}</b>{c.vol.points ? ` · +${c.vol.points} πόντοι` : ''}{c.vol.tokens ? ` · +${c.vol.tokens} Token` : ''}</> : 'Περιμένουμε την πρώτη που θα πατήσει…'}</span>
      <button type="button" className="ui-btn" onClick={() => up((x) => V.volClose(x))}>✕ Κλείσιμο</button>
    </div>}
  </div>;
}

export function SeatsCtl({ cg, up, players = [] }) {
  const c = V.v24(); const plan = activePlan(world());
  if (!c.seats.enabled) return <p className="text-sm opacity-70">Οι θέσεις είναι κλειστές.</p>;
  if (!plan) return <p className="text-sm opacity-70">Δεν υπάρχει ενεργή κάτοψη βίλας (Admin → Περιεχόμενο → 🏠 Κάτοψη βίλας).</p>;
  const list = V.seatsFor(cg, players);
  const roomName = (id) => plan.rooms.find((r) => r.id === id)?.name || '—';
  const live = Object.fromEntries(list.filter((s) => s.room).map((s) => [s.room, 'owned']));
  return <div className="v24-box">
    <ul className="v24-seats">{list.map((s) => <li key={s.pid}><b>{s.name}</b>
      <select className="ui-input !w-auto" aria-label={`Θέση ${s.name}`} value={s.room} onChange={(e) => up((x) => V.setSeat(x, s.pid, e.target.value))}>
        <option value="">—</option>{plan.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select><span className="opacity-70">{roomName(s.room)}</span></li>)}</ul>
    {(plan.floors || []).map((f) => <div key={f.id} className="v24-plan"><small>{f.name}</small><Plan2D plan={plan} floor={f.id} live={live} /></div>)}
  </div>;
}

export function V24Panel(props) {
  const [tab, setTab] = useState('judge');
  return <div className="space-y-2">
    <div className="v24-row">{[['judge', '⚖️ Δικαστής'], ['wheel', '🎡 Τροχός ομάδων'], ['vol', '🙋 Εθελόντρια'], ['seats', '🪑 Θέσεις']].map(([k, l]) => <button key={k} type="button" className={`ui-btn${tab === k ? ' is-on' : ''}`} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'judge' && <JudgeCtl {...props} />}
    {tab === 'wheel' && <TeamWheelCtl {...props} />}
    {tab === 'vol' && <VolCtl {...props} />}
    {tab === 'seats' && <SeatsCtl {...props} />}
  </div>;
}

// Πάντα πάνω στο Tablet: ⏸ Παύση παίκτριας (με ήχο) και 🪑 θέσεις στην αρχή κάθε πράξης.
export function V24Alerts({ cg, up, players = [], mirror = false }) {
  useTick(1000);
  const list = V.pauseList(cg);
  const fresh = list.filter((p) => !p.seen);
  const heard = useRef('');
  const sig = fresh.map((p) => p.pid + p.at).join(',');
  useEffect(() => { if (sig && sig !== heard.current && !mirror) { sfx.alarm?.(); sfx.buzz?.(400); } heard.current = sig; }, [sig, mirror]);
  const [seatAct, setSeatAct] = useState(null);
  const c = V.v24();
  if (!cg) return null;
  const showSeats = c.seats.enabled && cg.status === 'active' && seatAct !== `${cg.act}:${cg.actStartedAt}` && !!activePlan(world()) && V.seatsFor(cg, players).some((s) => s.room);
  return <>
    {list.length > 0 && <div className="v24-alert" role="alert">
      {list.map((p) => <div key={p.pid} className={`v24-alert-row${p.seen ? ' is-seen' : ''}`}>
        <b>⏸ {nameIn(players, p.pid)} ζήτησε παύση</b>
        <span>{Math.max(0, Math.round((Date.now() - p.at) / 1000))}″</span>
        {!mirror && !p.seen && <button type="button" className="ui-btn" onClick={() => up((x) => V.pauseSeen(x, p.pid))}>👌 Εντάξει</button>}
        {!mirror && <button type="button" className="ui-btn v24-danger" onClick={() => up((x) => V.pauseRelease(x, p.pid))}>🔓 Λύσιμο τώρα</button>}
      </div>)}
    </div>}
    {showSeats && <div className="v24-seatpop" role="dialog" aria-label="Θέσεις πράξης">
      <b>🪑 Θέσεις αυτής της πράξης</b>
      <ul>{V.seatsFor(cg, players).map((s) => <li key={s.pid}>{s.name} → <b>{activePlan(world()).rooms.find((r) => r.id === s.room)?.name || '—'}</b></li>)}</ul>
      <button type="button" className="ui-btn" onClick={() => setSeatAct(`${cg.act}:${cg.actStartedAt}`)}>✔ Εντάξει</button>
    </div>}
  </>;
}
