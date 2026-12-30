// 28.2.0 · 🗺️ Η ΟΔΟΣ · Tablet (έλεγχος) · TV (χάρτης) · Κινητό (η κοπέλα βλέπει πού είναι)
import React, { useEffect, useRef, useState } from 'react';
import { movieArt } from '@/lib/movieArt';
import { STATIONS, LAST, odosSlot, odosStart, odosNext, odosBack, odosEnd, odosBig, odosTvVisible } from './odos.js';
import './odos.css';

const useNow = (ms = 500) => { const [n, setN] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]); return n; };
const B = ({ children, ...p }) => <button type="button" className="ui-btn" {...p}>{children}</button>;
const art = (n) => movieArt(odosSlot(n));

// Θέσεις των 15 στάσεων πάνω στον δρόμο (φιδωτός δρόμος, 3 σειρές × 5, ο Σταυρός ψηλά δεξιά)
const W = 1600, H = 960;
export const POINTS = STATIONS.map((_, i) => {
  const row = Math.floor(i / 5), col = i % 5;
  const x = 170 + (row % 2 === 0 ? col : 4 - col) * 315;
  const y = 820 - row * 290;
  return { x, y };
});
const PATH = POINTS.map((p, i) => {
  if (!i) return `M${p.x},${p.y}`;
  const a = POINTS[i - 1];
  if (a.y === p.y) return `L${p.x},${p.y}`;
  const r = (a.y - p.y) / 2; const side = a.x > 800 ? 1 : -1;
  return `C${a.x + side * r * 1.2},${a.y} ${p.x + side * r * 1.2},${p.y} ${p.x},${p.y}`;
}).join(' ');

export function OdosTablet({ cg, up, players, nameOf, mirror: watch, stopped = false }) {
  const [pid, setPid] = useState(players[0]?.id || '');
  const tap = useRef(0); // διπλό πάτημα: μία στάση τη φορά
  const step = (fn) => { if (Date.now() - tap.current < 800) return; tap.current = Date.now(); up(fn); };
  const mirror = watch || stopped; // ΣΤΟΠ: τα κουμπιά περιμένουν
  if (!cg) return null;
  const o = cg.odos;
  if (!o) return (
    <div className="odos-tab space-y-2">
      <small>Διάλεξε ποια κοπέλα περπατά την Οδό.</small>
      <select className="ui-input" value={pid} onChange={(e) => setPid(e.target.value)}>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <B disabled={mirror || !pid} onClick={() => up((c) => odosStart(c, pid))}>▶ Ξεκινά η Οδός</B>
    </div>
  );
  const s = STATIONS[o.at];
  return (
    <div className="odos-tab space-y-2">
      <div><b>{nameOf(o.pid)}</b> · Στάση {o.at}/{LAST}: {s.name}</div>
      {art(o.at) ? <img src={art(o.at)} alt="" className="odos-tab__img" /> : null}
      <div className="flex flex-wrap gap-2">
        <B disabled={mirror || o.at <= 0} onClick={() => step((c) => odosBack(c))}>◀ Πίσω</B>
        <B disabled={mirror || o.at >= LAST} onClick={() => step((c) => odosNext(c))}>▶ Επόμενη στάση{o.at < LAST ? `: ${STATIONS[o.at + 1].name}` : ''}</B>
        <B disabled={mirror} onClick={() => up((c) => odosEnd(c))}>■ Τέλος Οδού</B>
      </div>
    </div>
  );
}

export { odosTvVisible };
export function OdosTV({ cg, nameOf }) {
  const now = useNow(250);
  const o = cg?.odos; if (!o) return null;
  const me = POINTS[o.at];
  const name = nameOf(o.pid);
  const big = odosBig(o, now);
  const s = STATIONS[o.at];
  return (
    <div className="odos-tv">
      <svg className="odos-map" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-label="Η Οδός">
        <defs>
          <pattern id="odosStone" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#2a2420" /><path d="M0 20h40M20 0v20M0 40h40M10 20v20M30 20v20" stroke="#1a1512" strokeWidth="2" /></pattern>
          <radialGradient id="odosGlow"><stop offset="0" stopColor="#E8C26B" stopOpacity=".9" /><stop offset="1" stopColor="#E8C26B" stopOpacity="0" /></radialGradient>
          {STATIONS.map((_, i) => <clipPath key={i} id={`odosC${i}`}><circle cx={POINTS[i].x} cy={POINTS[i].y} r="62" /></clipPath>)}
        </defs>
        <path d={PATH} fill="none" stroke="#000" strokeOpacity=".6" strokeWidth="78" strokeLinecap="round" />
        <path d={PATH} fill="none" stroke="url(#odosStone)" strokeWidth="64" strokeLinecap="round" />
        <path d={PATH} fill="none" stroke="#E8C26B" strokeOpacity=".35" strokeWidth="3" strokeDasharray="14 18" />
        {STATIONS.map((st, i) => {
          const p = POINTS[i]; const done = i < o.at; const here = i === o.at; const img = art(i);
          return (
            <g key={i} className={`odos-st${done ? ' is-done' : ''}${here ? ' is-here' : ''}`}>
              {here && <circle cx={p.x} cy={p.y} r="110" fill="url(#odosGlow)" className="odos-pulse" />}
              <circle cx={p.x} cy={p.y} r="68" fill="#120d0b" stroke={i === LAST ? '#C0392B' : '#E8C26B'} strokeWidth={here ? 8 : 4} />
              {img ? <image href={img} x={p.x - 62} y={p.y - 62} width="124" height="124" preserveAspectRatio="xMidYMid slice" clipPath={`url(#odosC${i})`} opacity={done ? 0.45 : 1} /> : <text x={p.x} y={p.y + 14} textAnchor="middle" fontSize="44" fill="#E8C26B">{i === LAST ? '✝' : i}</text>}
              <circle cx={p.x - 50} cy={p.y - 50} r="20" fill={i === LAST ? '#C0392B' : '#E8C26B'} /><text x={p.x - 50} y={p.y - 43} textAnchor="middle" fontSize="20" fontWeight="900" fill="#120d0b">{i}</text>
              <text x={p.x} y={p.y + 100} textAnchor="middle" fontSize="19" fontWeight="700" fill={here ? '#FFF1C4' : '#cdbb94'} className="odos-lbl">{st.name.length > 30 ? st.name.slice(0, 29) + '…' : st.name}</text>
            </g>
          );
        })}
        <g className="odos-pawn" style={{ transform: `translate(${me.x}px, ${me.y - 108}px)` }}>
          <path d="M0 30 L-16 4 A20 20 0 1 1 16 4 Z" fill="#C0392B" stroke="#FFF1C4" strokeWidth="3" />
          <rect x="-90" y="-62" width="180" height="34" rx="17" fill="#120d0b" stroke="#E8C26B" strokeWidth="2" />
          <text x="0" y="-38" textAnchor="middle" fontSize="20" fontWeight="900" fill="#E8C26B">{name}</text>
        </g>
        <text x={W / 2} y="52" textAnchor="middle" fontSize="40" fontWeight="900" fill="#E8C26B" letterSpacing="10" fontFamily="Georgia">Η ΟΔΟΣ</text>
      </svg>
      {big && (
        <div key={`${o.at}-${o.since}`} className={`odos-big${o.at === LAST ? ' is-final' : ''}`}>
          {art(o.at) ? <img src={art(o.at)} alt="" /> : <div className="odos-big__empty">{s.name}</div>}
          <div className="odos-big__cap"><small>ΣΤΑΣΗ {o.at}</small><b>{s.name}</b><span>{o.at === LAST ? `ΠΡΩΤΑΓΩΝΙΣΤΡΙΑ: ${name}` : name}</span></div>
        </div>
      )}
    </div>
  );
}

export function OdosPhone({ cg, me }) {
  const o = cg?.odos; if (!o || o.pid !== me?.id) return null;
  const s = STATIONS[o.at]; const n = STATIONS[o.at + 1];
  return (
    <div className="odos-ph">
      {art(o.at) ? <img src={art(o.at)} alt="" /> : null}
      <div><small>ΕΙΣΑΙ ΣΤΗ ΣΤΑΣΗ {o.at}/{LAST}</small><b>{s.name}</b></div>
      {n ? <div className="odos-ph__next">Επόμενη στάση {o.at + 1}: {n.name}</div> : <div className="odos-ph__next">✝️ Τέλος της Οδού</div>}
      <div className="odos-ph__bar">{STATIONS.map((_, i) => <i key={i} className={i < o.at ? 'is-done' : i === o.at ? 'is-here' : ''} />)}</div>
    </div>
  );
}
