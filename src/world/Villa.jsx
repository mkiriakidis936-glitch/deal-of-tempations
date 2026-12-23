// 21.0.0 · VILLA MAP 3D · κάτοψη της πραγματικής βίλας: 2D, 3D, ανά όροφο, μεγέθυνση δωματίου, ζωντανές δραστηριότητες, πραγματική φωτογραφία.
import React, { useState } from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildVilla } from '@/components/three/scenes/villa';
import { movieArt } from '@/lib/movieArt';
import { subjects } from '@/experience/subjects';
import { activePlan, roomsOn, shapePath, center, POINT_KINDS, world } from './config';
import './world.css';

export const VILLA_PHOTO_SLOTS = subjects.filter((s) => s.group === 'map').flatMap((s) => [{ id: s.id, title: s.title }, { id: s.id + '_tv', title: s.title + ' · TV' }]);
export const roomPhoto = (r, tv = false) => r?.photo ? (r.photo.startsWith('exp_') ? movieArt(tv && !r.photo.endsWith('_tv') ? r.photo + '_tv' : r.photo) || movieArt(r.photo) : r.photo) : '';

// Ζωντανή απεικόνιση: ζώνες της «Κατάληψης της Βίλας» και η δραστηριότητα που τρέχει τώρα.
export function liveRooms(plan, cg = {}) {
  const out = {};
  for (const r of plan?.rooms || []) {
    if (r.zone && cg.villaZones?.[r.zone]) out[r.id] = 'owned';
    if ((r.points || []).some((p) => p.kind === 'activity' && p.game && (p.game === cg.cgame?.id || p.game === cg.game))) out[r.id] = 'active';
  }
  return out;
}

export function Plan2D({ plan, floor, focus, live = {}, onPick, onDrag, editing = false, nameOf = (x) => x, cg = {} }) {
  const rooms = roomsOn(plan, floor);
  const fr = rooms.find((r) => r.id === focus);
  const vb = fr ? `${fr.x - 40} ${fr.y - 40} ${fr.w + 80} ${fr.h + 80}` : '0 0 1000 700';
  const drag = (r, e) => {
    if (!onDrag) return;
    const svg = e.currentTarget.ownerSVGElement; const pt = svg.createSVGPoint();
    const start = (ev) => { pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
    const a = start(e); const ox = r.x, oy = r.y;
    const move = (ev) => { const b = start(ev); onDrag(r.id, Math.round((ox + b.x - a.x) / 10) * 10, Math.round((oy + b.y - a.y) / 10) * 10); };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  return (
    <svg viewBox={vb} className="vp-2d" role="img" aria-label="Κάτοψη βίλας">
      {(plan?.links || []).map((l, i) => { const A = rooms.find((r) => r.id === l.a), B = rooms.find((r) => r.id === l.b); if (!A || !B) return null; const [x1, y1] = center(A), [x2, y2] = center(B); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="vp-link" />; })}
      {rooms.map((r) => {
        const [cx, cy] = center(r);
        const owner = r.zone && cg.villaZones?.[r.zone];
        return (
          <g key={r.id} className={`vp-room${live[r.id] ? ' is-' + live[r.id] : ''}${r.id === focus ? ' is-focus' : ''}`} onClick={() => onPick?.(r.id)} onPointerDown={editing ? (e) => drag(r, e) : undefined}>
            <path d={shapePath(r)} />
            <text x={cx} y={cy - 6} textAnchor="middle">{r.name}</text>
            {owner && <text x={cx} y={cy + 18} textAnchor="middle" className="vp-sub">👑 {nameOf(owner)}</text>}
            {(r.points || []).map((p, i) => <text key={i} x={r.x + 14 + i * 26} y={r.y + r.h - 12} className="vp-pt">{(POINT_KINDS.find(([k]) => k === p.kind) || ['', '📍'])[1].split(' ')[0]}</text>)}
          </g>
        );
      })}
      {!rooms.length && <text x="500" y="350" textAnchor="middle" className="vp-sub">Δεν υπάρχουν χώροι σε αυτόν τον όροφο.</text>}
    </svg>
  );
}

export default function VillaPlan({ cg = {}, plan: forced = null, nameOf, tv = false, initialMode = '2d' }) {
  const plan = forced || activePlan(world());
  const [mode, setMode] = useState(initialMode);
  const [floor, setFloor] = useState(plan?.floors?.[0]?.id || 'f0');
  const [focus, setFocus] = useState('');
  if (!plan) return null;
  const live = liveRooms(plan, cg);
  const room = plan.rooms.find((r) => r.id === focus);
  const photo = roomPhoto(room, tv);
  return (
    <div className="vp">
      <div className="vp-ctl">
        {[['2d', 'Κάτοψη 2D'], ['3d', 'Κάτοψη 3D'], ['photo', 'Πραγματική φωτογραφία']].map(([k, l]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}>{l}</button>)}
        {plan.floors.length > 1 && <>{plan.floors.map((f) => <button key={f.id} type="button" aria-pressed={floor === f.id} onClick={() => { setFloor(f.id); setFocus(''); }}>{f.name}</button>)}{mode === '3d' && <button type="button" aria-pressed={floor === 'all'} onClick={() => setFloor('all')}>Όλοι οι όροφοι</button>}</>}
        {focus && <button type="button" onClick={() => setFocus('')}>↩ Όλη η κάτοψη</button>}
      </div>
      {mode === '3d'
        ? <Scene3D build={buildVilla} data={{ plan, floor, focus, live }} idle label="Τρισδιάστατη κάτοψη βίλας" className="vp-3d" sized fallback={<Plan2D plan={plan} floor={floor === 'all' ? plan.floors[0]?.id : floor} focus={focus} live={live} onPick={setFocus} nameOf={nameOf} cg={cg} />} />
        : mode === 'photo'
          ? <div className="vp-photo">{photo ? <img src={photo} alt={room?.name || ''} /> : <p>{room ? 'Δεν έχει οριστεί φωτογραφία για αυτόν τον χώρο.' : 'Διάλεξε χώρο στην κάτοψη.'}</p>}</div>
          : <Plan2D plan={plan} floor={floor === 'all' ? plan.floors[0]?.id : floor} focus={focus} live={live} onPick={(id) => setFocus(id === focus ? '' : id)} nameOf={nameOf} cg={cg} />}
      {mode === 'photo' && <div className="vp-ctl">{roomsOn(plan, floor === 'all' ? plan.floors[0]?.id : floor).map((r) => <button key={r.id} type="button" aria-pressed={focus === r.id} onClick={() => setFocus(r.id)}>{r.name}</button>)}</div>}
      {room && (
        <div className="vp-info">
          <b>{room.name}</b>{room.zone && <span> · {room.zone}</span>}
          {(room.points || []).length > 0 && <ul>{room.points.map((p, i) => <li key={i}>{(POINT_KINDS.find(([k]) => k === p.kind) || ['', '📍'])[1]} {p.name}{p.game ? ` · ${p.game}` : ''}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}
