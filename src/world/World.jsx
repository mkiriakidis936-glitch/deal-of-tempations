// 21.0.0 · THE WORLD OF TEMPATIONS · Interactive World Map (World / Continent / Location View) και μετακίνηση στον κόσμο.
import React, { useEffect, useState } from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildWorld } from '@/components/three/scenes/world';
import { contArt } from '@/lib/movieArt';
import { world, VIEWS } from './config';
import { liveWorld, travelOf, TRAVEL_STAGES, stageAt } from './live';
import './world.css';

const STATE = { active: '● Ενεργή', done: '✓ Ολοκληρώθηκε', available: 'Διαθέσιμη', locked: 'Κλειστή' };

function Flat({ live, view, focus, onPick, travel, p }) {
  const fr = live.regions.find((r) => r.id === focus);
  const zoom = view === 'world' || !fr ? null : fr;
  const k = zoom ? (view === 'location' ? 3.2 : 2) : 1;
  const tx = zoom ? 500 - zoom.x : 0, ty = zoom ? 240 - zoom.y : 0;
  const ordered = live.regions.filter((r) => r.act >= 0).sort((a, b) => a.act - b.act);
  const to = travel && live.regions.find((r) => r.id === travel.to);
  return (
    <svg viewBox="0 0 1000 480" className="wd-flat" role="img" aria-label="Χάρτης του κόσμου">
      <g style={{ transform: `translate(500px,240px) scale(${k}) translate(${-500 + tx}px,${-240 + ty}px)`, transition: 'transform 1.2s ease' }}>
        <polyline points={ordered.map((r) => `${r.x},${r.y}`).join(' ')} fill="none" stroke="#E8C26B" strokeWidth="2" strokeDasharray="8 6" opacity=".7" />
        {live.regions.map((r) => (
          <g key={r.id} className={`wd-reg is-${r.state}${r.id === focus ? ' is-focus' : ''}`} onClick={() => onPick?.(r.id)} tabIndex={0} role="button" aria-label={r.name}>
            <circle cx={r.x} cy={r.y} r="46" />
            {contArt('icon', r.id) && <image href={contArt('icon', r.id)} x={r.x - 26} y={r.y - 30} width="52" height="52" />}
            <text x={r.x} y={r.y + 66} textAnchor="middle">{r.no}. {r.name}</text>
            <text x={r.x} y={r.y + 84} textAnchor="middle" className="wd-sub">{STATE[r.state]}</text>
          </g>
        ))}
        {to && p > 0.3 && p < 0.9 && <circle cx={to.x} cy={to.y} r={60 + Math.sin(p * 20) * 6} fill="none" stroke="#FF3B5C" strokeWidth="4" />}
      </g>
    </svg>
  );
}

// Πάνελ ζωντανής κατάστασης (21.2.2).
export function WorldStatus({ live, focus, view, nameOf = (x) => x }) {
  const r = live.regions.find((x) => x.id === focus) || live.regions.find((x) => x.id === live.active);
  const next = live.regions.find((x) => x.id === live.next);
  return (
    <div className="wd-status">
      <div><small>ΤΡΕΧΟΥΣΑ ΤΟΠΟΘΕΣΙΑ</small><b>{live.regions.find((x) => x.id === live.active)?.name || '—'}</b><span>Πράξη {live.actIndex + 1}/{live.actTotal}{live.actTitle ? ` · ${live.actTitle}` : ''}</span></div>
      <div><small>ΠΡΟΟΔΟΣ ΒΡΑΔΙΑΣ</small><b>{live.progress}%</b><i className="wd-bar"><i style={{ width: live.progress + '%' }} /></i></div>
      <div><small>ΟΛΟΚΛΗΡΩΜΕΝΕΣ · ΔΙΑΘΕΣΙΜΕΣ</small><b>{live.regions.filter((x) => x.state === 'done').length} · {live.regions.filter((x) => x.state === 'available').length}</b></div>
      <div><small>ΕΠΟΜΕΝΟΣ ΠΡΟΟΡΙΣΜΟΣ</small><b>{next?.name || '—'}</b></div>
      {live.games.length > 0 && <div><small>ΕΝΕΡΓΑ ΠΑΙΧΝΙΔΙΑ</small><b>{live.games.join(' · ')}</b></div>}
      {r && view !== 'world' && (
        <div className="wd-loc">
          <small>{r.no}. {r.name} · {STATE[r.state]}</small>
          {r.photo && <img src={r.photo} alt="" />}
          {r.text && <p>{r.text}</p>}
          {r.winner && <p>👑 {nameOf(r.winner)}</p>}
          {r.games.length > 0 && <ul>{r.games.map((g) => <li key={g.id}>🎮 {g.title}</li>)}</ul>}
          {r.points.length > 0 && <ul>{r.points.map((pt, i) => <li key={i}>📍 {pt.name}{pt.game ? ` · ${pt.game}` : ''}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}

// Ο κόσμος: data από την παρτίδα. controls = κουμπιά βαθμίδων (Tablet/Admin)· στην TV ακολουθεί αυτόματα την ενεργή ήπειρο.
export default function WorldView({ cg, players = [], cfg = world(), controls = false, initialView = 'continent', travel: forced = null, className = '', nameOf }) {
  const live = liveWorld(cg || {}, players, cfg);
  const [view, setView] = useState(initialView);
  const [focus, setFocus] = useState(live.active);
  const [now, setNow] = useState(Date.now());
  const travel = forced || travelOf(cg || {}, cfg, now);
  useEffect(() => { if (!controls) setFocus(live.active); }, [live.active, controls]);
  useEffect(() => { if (!travel) return undefined; const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, [travel?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = travel ? Math.min(1, (now - travel.at) / travel.ms) : 1;
  const data = { regions: live.regions, view: travel && p < 1 ? 'continent' : view, focus: travel && p < 1 ? travel.to : focus, active: live.active, pawns: live.pawns, camera: cfg.camera, travel: travel && travel.style !== 'jump' ? travel : null };
  const pick = (id) => { setFocus(id); setView((v) => (v === 'world' ? 'continent' : v === 'continent' && id === focus ? 'location' : v)); };
  return (
    <div className={`wd ${className}`}>
      <Scene3D build={buildWorld} data={data} at={travel?.at || 0} ms={travel?.ms || 0} idle label="Ο κόσμος του παιχνιδιού" className="wd-3d" sized
        fallback={<Flat live={live} view={data.view} focus={data.focus} onPick={controls ? pick : null} travel={travel} p={p} />} />
      {travel && p < 1 && <div className="wd-travel"><small>🌍 ΜΕΤΑΚΙΝΗΣΗ ΣΤΟΝ ΚΟΣΜΟ</small><b>{TRAVEL_STAGES[stageAt(p)][1]}</b><span>{live.regions.find((r) => r.id === travel.from)?.name} → {live.regions.find((r) => r.id === travel.to)?.name}</span></div>}
      {controls && (
        <div className="wd-ctl">
          {VIEWS.map(([k, l]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)}>{l}</button>)}
          <select aria-label="Περιοχή" value={focus} onChange={(e) => setFocus(e.target.value)}>{live.regions.map((r) => <option key={r.id} value={r.id}>{r.no}. {r.name}</option>)}</select>
        </div>
      )}
      <WorldStatus live={live} focus={data.focus} view={data.view} nameOf={nameOf} />
    </div>
  );
}

// TV: πλήρης οθόνη μόνο κατά τη μετακίνηση στον κόσμο, μετά επιστρέφει η κανονική εικόνα της πράξης.
export function WorldTravelTV({ cg, players = [] }) {
  const [now, setNow] = useState(Date.now());
  const cfg = world();
  const tr = travelOf(cg || {}, cfg, now);
  useEffect(() => { if (!cfg.enabled || !cg?.actStartedAt) return undefined; const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, [cfg.enabled, cg?.actStartedAt]);
  if (!tr) return null;
  return <div className="wd-tv"><WorldView cg={cg} players={players} cfg={cfg} travel={tr} className="wd-full" /></div>;
}
