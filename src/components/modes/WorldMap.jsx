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
export const FRAME = ['#6B0000', '#A84300', '#B07A00', '#0A8F0A', '#0019A8'];

// zoom: ήπειρος όπου «ζουμάρει η κάμερα» (TV). route: [από, προς] — κινούμενη διαδρομή ανάμεσα σε δύο ηπείρους.
export default function WorldMap({ active, conquered = {}, names = {}, focus = false, night = false, compact = false, className = '', labels = true, zoom = null, route = null }) {
  const regionOf = (id) => CONTINENTS.find((c) => c.id === id)?.region;
  const zc = zoom && REGION_CENTER[regionOf(zoom)];
  const camera = zc ? `translate(500px, 240px) scale(1.55) translate(${-zc[0]}px, ${-zc[1]}px)` : 'none';
  const [ra, rb] = (route || []).map((id) => REGION_CENTER[regionOf(id)]);
  const done = {};
  Object.values(conquered).forEach((c) => { if (c?.continent) done[c.continent] = c; });
  const fillOf = (c) => (c.id === active ? '#FF3B5C' : done[c.id] ? '#45D98A' : night ? '#4A4A55' : '#9A9A9A');
  const pad = compact ? 6 : 14;
  const frameImg = movieArt('map_frame');
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: '#1E1B24' }}>
      {/* 13.1.0 · mix-blend screen: το μαύρο κέντρο ενός JPG πλαισίου γίνεται διάφανο και δεν σκεπάζει τις ηπείρους */}
      {frameImg && <img src={frameImg} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full object-fill" style={{ mixBlendMode: 'screen' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
      {!frameImg && FRAME.map((color, i) => (
        <div key={color} aria-hidden="true" className="pointer-events-none absolute" style={{ inset: `${(i + 1) * (compact ? 2 : 4)}px`, border: `${compact ? 2 : 4}px solid ${color}` }} />
      ))}
      <svg viewBox="0 0 1000 480" role="img" aria-label="Ο χάρτης των 5 ηπείρων" className="relative block h-full w-full" style={{ padding: pad * 2.2 }}>
        <style>{'@keyframes wm-route{to{stroke-dashoffset:-60}} .wm-route{animation:wm-route 1.2s linear infinite} .wm-cam{transition:transform 2.4s cubic-bezier(.32,.72,0,1);transform-box:view-box;transform-origin:0 0} @media (prefers-reduced-motion: reduce){.wm-route{animation:none}.wm-cam{transition:none}}'}</style>
        <g className="wm-cam" style={{ transform: camera }}>
        {CONTINENTS.map((c) => {
          const isActive = c.id === active;
          return (
            <g key={c.id} style={{ opacity: focus && active && !isActive && !done[c.id] ? 0.55 : 1, transition: 'opacity .6s' }}>
              {SHAPES[c.region].map((d) => (
                <path key={d} d={d} fill={fillOf(c)} stroke="#2A2733" strokeWidth={compact ? 3 : 2} strokeLinejoin="round"
                  style={{ filter: isActive ? 'drop-shadow(0 0 18px rgba(255,59,92,.75))' : 'none', transition: 'fill .6s' }} />
              ))}
              {labels && (() => {
                const [x, y] = REGION_CENTER[c.region];
                const winner = done[c.id]?.winner ? names[done[c.id].winner] : '';
                const icon = contArt('icon', c.id);
                const sz = compact ? 54 : 64;
                return (
                  <g pointerEvents="none">
                    {icon && <MapIcon id={c.id} href={icon} x={x} y={y - sz / 2 - (compact ? 14 : 22)} size={sz} />}
                    <text x={x} y={y} textAnchor="middle" fontSize={compact ? 26 : 19} fontWeight="800" fill={isActive || done[c.id] ? '#0B0B0F' : '#1E1B24'} style={{ letterSpacing: '0.04em' }}>{c.no}</text>
                    {!compact && <text x={x} y={y + 22} textAnchor="middle" fontSize={c.region === 'sa' || c.region === 'eu' ? 11 : 13} fontWeight="700" fill={isActive || done[c.id] ? '#0B0B0F' : '#26232D'}>{c.short}</text>}
                    {!compact && winner && <text x={x} y={y + 40} textAnchor="middle" fontSize="13" fontWeight="800" fill="#0B3D22">👑 {winner}</text>}
                  </g>
                );
              })()}
            </g>
          );
        })}
        {ra && rb && (
          <path className="wm-route" d={`M${ra[0]},${ra[1]} Q${(ra[0] + rb[0]) / 2},${Math.min(ra[1], rb[1]) - 90} ${rb[0]},${rb[1]}`} fill="none" stroke="#FFD166" strokeWidth="4" strokeDasharray="14 16" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 6px rgba(255,209,102,.8))' }} />
        )}
        </g>
      </svg>
    </div>
  );
}
