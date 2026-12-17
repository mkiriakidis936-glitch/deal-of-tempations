import React from 'react';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { contArt, movieArt } from '@/lib/movieArt';
import { useCornerColor } from '@/components/modes/MovieGameUI';
import { SHAPES, REGION_CENTER } from '@/data/modes/worldShapes';

export { REGION_CENTER };

// Εικονίδιο ηπείρου πάνω στον χάρτη ως στρογγυλό νόμισμα (τα αρχεία MEGA δεν έχουν διαφάνεια).
function MapIcon({ id, href, x, y, size }) {
  const bg = useCornerColor(href);
  const r = size / 2;
  const coin = bg && bg !== 'transparent';
  return (
    <g style={{ filter: 'drop-shadow(0 4px 8px rgba(0,0,0,.6))' }}>
      {coin && <defs><clipPath id={`wm-ic-${id}`}><circle cx={x} cy={y} r={r} /></clipPath></defs>}
      {coin && <circle cx={x} cy={y} r={r} fill={bg} stroke="#E8C26B" strokeWidth="2.5" />}
      <image href={href} x={x - r * (coin ? 1.35 : 1)} y={y - r * (coin ? 1.35 : 1)} width={size * (coin ? 1.35 : 1)} height={size * (coin ? 1.35 : 1)} preserveAspectRatio="xMidYMid slice" clipPath={coin ? `url(#wm-ic-${id})` : undefined} />
    </g>
  );
}

// Ο χάρτης των 5 ηπείρων: τα σχήματα είναι στο data/modes/worldShapes.js (κοινά με την 3D υδρόγειο).
// 15.15.0 · Grand Lounge: λεπτές χρυσές γραμμές πλαισίου (όχι πια «ουράνιο τόξο»).
export const FRAME = ['#F7E3A8', 'rgba(232,194,107,.55)', 'rgba(232,194,107,.25)'];

// zoom: ήπειρος όπου «ζουμάρει η κάμερα» (TV). route: [από, προς] — κινούμενη διαδρομή ανάμεσα σε δύο ηπείρους.
export default function WorldMap({ active, conquered = {}, names = {}, focus = false, night = false, compact = false, className = '', labels = true, zoom = null, route = null, ring = false, pawns = [] }) {
  const regionOf = (id) => CONTINENTS.find((c) => c.id === id)?.region;
  const zc = zoom && REGION_CENTER[regionOf(zoom)];
  const camera = zc ? `translate(500px, 240px) scale(1.55) translate(${-zc[0]}px, ${-zc[1]}px)` : 'none';
  const [ra, rb] = (route || []).map((id) => REGION_CENTER[regionOf(id)]);
  const done = {};
  Object.values(conquered).forEach((c) => { if (c?.continent) done[c.continent] = c; });
  // ενεργή = ροζ νέον, κατακτημένη = χρυσό, υπόλοιπες = σκούρο μάρμαρο με χρυσή γραμμή
  const fillOf = (c) => (c.id === active ? '#C2305E' : done[c.id] ? '#E8C26B' : night ? '#241f2a' : '#3a3340');
  const pad = compact ? 6 : 14;
  const frameImg = movieArt('map_frame');
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: 'radial-gradient(120% 90% at 50% 40%, #1a1520, var(--pg-07060a,#07060a))' }}>
      {/* 13.1.0 · mix-blend screen: το μαύρο κέντρο ενός JPG πλαισίου γίνεται διάφανο και δεν σκεπάζει τις ηπείρους */}
      {frameImg && <img src={frameImg} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full object-fill" style={{ mixBlendMode: 'screen' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
      {!frameImg && FRAME.map((color, i) => (
        <div key={color} aria-hidden="true" className="pointer-events-none absolute" style={{ inset: `${(i + 1) * (compact ? 3 : 6)}px`, border: `1px solid ${color}`, borderRadius: compact ? 10 : 16 }} />
      ))}
      <svg viewBox="0 0 1000 480" role="img" aria-label="Ο χάρτης των ηπείρων" className="relative block h-full w-full" style={{ padding: pad * 2.2 }}>
        <style>{'@keyframes wm-route{to{stroke-dashoffset:-60}} .wm-route{animation:wm-route 1.2s linear infinite} .wm-cam{transition:transform 2.4s cubic-bezier(.32,.72,0,1);transform-box:view-box;transform-origin:0 0} @media (prefers-reduced-motion: reduce){.wm-route{animation:none}.wm-cam{transition:none}}'}</style>
        <g className="wm-cam" style={{ transform: camera }}>
        {CONTINENTS.map((c) => {
          const isActive = c.id === active;
          return (
            <g key={c.id} style={{ opacity: focus && active && !isActive && !done[c.id] ? 0.55 : 1, transition: 'opacity .6s' }}>
              {SHAPES[c.region].map((d) => (
                <path key={d} d={d} fill={fillOf(c)} stroke="rgba(232,194,107,.55)" strokeWidth={compact ? 2 : 1.4} strokeLinejoin="round"
                  style={{ filter: isActive ? 'drop-shadow(0 0 18px rgba(194, 48, 94,.7))' : 'none', transition: 'fill .6s' }} />
              ))}
              {labels && (() => {
                const [x, y] = REGION_CENTER[c.region];
                const winner = done[c.id]?.winner ? names[done[c.id].winner] : '';
                const icon = contArt('icon', c.id);
                const sz = compact ? 54 : 64;
                return (
                  <g pointerEvents="none">
                    {icon && <MapIcon id={c.id} href={icon} x={x} y={y - sz / 2 - (compact ? 14 : 22)} size={sz} />}
                    <text x={x} y={y} textAnchor="middle" fontSize={compact ? 26 : 19} fontWeight="800" fill={isActive || done[c.id] ? '#07060a' : '#F7E3A8'} style={{ letterSpacing: '0.04em' }}>{c.no}</text>
                    {!compact && <text x={x} y={y + 22} textAnchor="middle" fontSize={c.region === 'sa' || c.region === 'eu' ? 11 : 13} fontWeight="700" fill={isActive || done[c.id] ? '#07060a' : 'rgba(247,227,168,.75)'}>{c.short}</text>}
                    {ring && isActive && <text x={x + (compact ? 34 : 30)} y={y + 2} textAnchor="middle" fontSize={compact ? 34 : 30}>💍</text>}
                    {!compact && winner && <text x={x} y={y + 40} textAnchor="middle" fontSize="13" fontWeight="800" fill="#07060a">👑 {winner}</text>}
                  </g>
                );
              })()}
            </g>
          );
        })}
        {ra && rb && (
          <path className="wm-route" d={`M${ra[0]},${ra[1]} Q${(ra[0] + rb[0]) / 2},${Math.min(ra[1], rb[1]) - 90} ${rb[0]},${rb[1]}`} fill="none" stroke="#F7E3A8" strokeWidth="4" strokeDasharray="14 16" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(247,227,168,.8))' }} />
        )}
        {/* 31.4.0 · πιόνια παικτριών: ταξιδεύουν στη διαδρομή και κάθονται γύρω από την ενεργή ήπειρο */}
        {(() => {
          const home = REGION_CENTER[regionOf(active)];
          if (!home || !pawns.length) return null;
          return pawns.map((p, i) => {
            const ang = (i / pawns.length) * Math.PI * 2;
            const x = home[0] + Math.cos(ang) * 46; const y = home[1] + Math.sin(ang) * 30;
            const path = ra && rb ? `M${ra[0]},${ra[1]} Q${(ra[0] + rb[0]) / 2},${Math.min(ra[1], rb[1]) - 90} ${x},${y}` : null;
            return (
              <g key={p.id} className={path ? 'wm-pawn is-travel' : 'wm-pawn'} style={path ? { offsetPath: `path('${path}')`, animationDelay: `${i * 0.25}s` } : { transform: `translate(${x}px, ${y}px)` }}>
                <circle r="13" fill={p.color || '#E8C26B'} stroke="#fff" strokeWidth="3" />
                <text y="5" textAnchor="middle" fontSize="14" fontWeight="900" fill="#07060a">{String(p.name || '?').trim().charAt(0).toUpperCase()}</text>
              </g>
            );
          });
        })()}
        </g>
      </svg>
    </div>
  );
}
