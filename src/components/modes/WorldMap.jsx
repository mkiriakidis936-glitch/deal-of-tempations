import React from 'react';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { contArt, movieArt } from '@/lib/movieArt';
import { useCornerColor } from '@/components/modes/MovieGameUI';
import { REGION_CENTER } from '@/data/modes/worldShapes';
import { WORLD_DETAIL } from '@/data/modes/worldDetail'; // 8.0.1 · λεπτομερής χάρτης με σύνορα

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

// 8.0.1 · Νέος χάρτης (όπως η φωτογραφία): σκούρος λεπτομερής χάρτης με χρυσά σύνορα, πλέγμα, οκτάγωνα σήματα
// με το εικονίδιο κάθε ηπείρου, ετικέτες «1. ΚΛΑΣΙΚΗ», χρυσά βέλη 1→2→…→6 (γεμάτα όσα έγιναν, διακεκομμένα τα επόμενα)
// και πυξίδα. Χωρίς το παλιό πλαίσιο-φωτογραφία με τις χειροπέδες.
// zoom: ήπειρος όπου «ζουμάρει η κάμερα» (TV). route: [από, προς] — κινούμενη διαδρομή ανάμεσα σε δύο ηπείρους.
const OCT = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 4; return `${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
const GRID = (() => { let d = ''; for (let x = 0; x <= 1000; x += 1000 / 12) d += `M${x.toFixed(1)},0V480`; for (let y = 0; y <= 480; y += 500 / 9) d += `M0,${y.toFixed(1)}H1000`; return d; })();
const curve = (a, b, k = 0.22) => { const mx = (a[0] + b[0]) / 2; const my = (a[1] + b[1]) / 2; const dx = b[0] - a[0]; const dy = b[1] - a[1]; return [mx - dy * k, my + dx * k - Math.abs(dx) * 0.12]; };
function Compass({ x, y, r }) {
  const p = (ang, len) => [x + Math.cos(ang) * len, y + Math.sin(ang) * len];
  const star = [0, 1, 2, 3].map((i) => { const a = -Math.PI / 2 + (i * Math.PI) / 2; const [tx, ty] = p(a, r); const [lx, ly] = p(a - Math.PI / 4, r * 0.18); const [rx, ry] = p(a + Math.PI / 4, r * 0.18); return `M${x},${y}L${lx},${ly}L${tx},${ty}L${rx},${ry}Z`; }).join('');
  return (
    <g pointerEvents="none" opacity=".85">
      <circle cx={x} cy={y} r={r * 0.72} fill="none" stroke="var(--pg-e8c26b,#E8C26B)" strokeWidth="1" opacity=".6" />
      <circle cx={x} cy={y} r={r * 0.6} fill="none" stroke="var(--pg-e8c26b,#E8C26B)" strokeWidth=".6" opacity=".5" />
      <path d={star} fill="url(#wm-gold)" stroke="var(--pg-b8892b,#B8892B)" strokeWidth=".6" />
      <circle cx={x} cy={y} r={r * 0.08} fill="var(--pg-fff1c4,#FFF1C4)" />
      {[['N', 0, -1], ['E', 1, 0], ['W', -1, 0]].map(([t, dx, dy]) => <text key={t} x={x + dx * r * 1.12} y={y + dy * r * 1.12 + 5} textAnchor="middle" fontSize={r * 0.3} fontFamily="Georgia, serif" fill="var(--pg-f7e3a8,#F7E3A8)">{t}</text>)}
    </g>
  );
}
export default function WorldMap({ active, conquered = {}, names = {}, focus = false, night = false, compact = false, className = '', labels = true, zoom = null, route = null, ring = false, pawns = [] }) {
  const frame = movieArt('map_frame'); // 8.1.1 · δικό σου πλαίσιο χάρτη (αν ανέβει) αντί για τις χρυσές γραμμές
  const regionOf = (id) => CONTINENTS.find((c) => c.id === id)?.region;
  const zc = zoom && REGION_CENTER[regionOf(zoom)];
  const camera = zc ? `translate(500px, 240px) scale(1.55) translate(${-zc[0]}px, ${-zc[1]}px)` : 'none';
  const [ra, rb] = (route || []).map((id) => REGION_CENTER[regionOf(id)]);
  const done = {};
  Object.values(conquered).forEach((c) => { if (c?.continent) done[c.continent] = c; });
  const ordered = [...CONTINENTS].sort((a, b) => a.no - b.no);
  const fillOf = (c) => (c.id === active ? 'url(#wm-act)' : done[c.id] ? 'url(#wm-done)' : 'url(#wm-land)');
  const pad = compact ? 6 : 14;
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: 'radial-gradient(120% 95% at 50% 40%, color-mix(in srgb, var(--pg-7a1840,#7A1840) 28%, var(--pg-120d0a,#120D0A)), var(--pg-07060a,#07060a) 78%)' }}>
      {/* λεπτό χρυσό διπλό πλαίσιο με γωνίες */}
      {frame ? <img aria-hidden="true" src={frame} alt="" className="pointer-events-none absolute inset-0 z-[2] h-full w-full" style={{ objectFit: 'fill' }} /> : (<>
      <div aria-hidden="true" className="pointer-events-none absolute" style={{ inset: compact ? 4 : 8, border: '1px solid color-mix(in srgb, var(--pg-e8c26b,#E8C26B) 70%, transparent)', borderRadius: compact ? 10 : 14 }} />
      <div aria-hidden="true" className="pointer-events-none absolute" style={{ inset: compact ? 8 : 14, border: '1px solid color-mix(in srgb, var(--pg-e8c26b,#E8C26B) 28%, transparent)', borderRadius: compact ? 8 : 10 }} />
      </>)}
      <svg viewBox="0 0 1000 480" role="img" aria-label="Ο χάρτης των ηπείρων" className="relative block h-full w-full" style={{ padding: pad * 2.2 }}>
        <style>{'@keyframes wm-route{to{stroke-dashoffset:-60}} .wm-route{animation:wm-route 1.2s linear infinite} .wm-cam{transition:transform 2.4s cubic-bezier(.32,.72,0,1);transform-box:view-box;transform-origin:0 0} @keyframes wm-pulse{50%{opacity:.35}} .wm-live{animation:wm-pulse 1.6s ease-in-out infinite} @media (prefers-reduced-motion: reduce){.wm-route,.wm-live{animation:none}.wm-cam{transition:none}}'}</style>
        <defs>
          <linearGradient id="wm-land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={night ? '#2a2630' : '#4a4652'} /><stop offset="1" stopColor={night ? '#1c1922' : '#2c2933'} /></linearGradient>
          <linearGradient id="wm-done" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a7648" /><stop offset="1" stopColor="#5a4a2a" /></linearGradient>
          <linearGradient id="wm-act" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a3a5c" /><stop offset="1" stopColor="#4e1f36" /></linearGradient>
          <linearGradient id="wm-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--pg-fff1c4,#FFF1C4)' }} /><stop offset=".55" style={{ stopColor: 'var(--pg-e8c26b,#E8C26B)' }} /><stop offset="1" style={{ stopColor: 'var(--pg-b8892b,#B8892B)' }} /></linearGradient>
          <marker id="wm-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" style={{ fill: 'var(--pg-f7e3a8,#F7E3A8)' }} /></marker>
        </defs>
        <path d={GRID} fill="none" stroke="rgba(232,194,107,.07)" strokeWidth=".6" />
        <g className="wm-cam" style={{ transform: camera }}>
        {CONTINENTS.map((c) => {
          const isActive = c.id === active;
          return (
            <path key={c.id} d={WORLD_DETAIL[c.region] || ''} fill={fillOf(c)} fillRule="evenodd" stroke="rgba(232,194,107,.42)" strokeWidth={compact ? 0.7 : 0.45} strokeLinejoin="round"
              style={{ opacity: focus && active && !isActive && !done[c.id] ? 0.55 : 1, filter: isActive ? 'drop-shadow(0 0 10px rgba(255,79,163,.55))' : done[c.id] ? 'drop-shadow(0 0 8px rgba(232,194,107,.45))' : 'drop-shadow(0 0 3px rgba(232,194,107,.18))', transition: 'opacity .6s, fill .6s' }} />
          );
        })}
        {/* βέλη της διαδρομής 1→2→…→6 */}
        {labels && ordered.slice(0, -1).map((c, i) => {
          const n = ordered[i + 1];
          const a = REGION_CENTER[c.region]; const b = REGION_CENTER[n.region];
          if (!a || !b) return null;
          const [qx, qy] = curve(a, b);
          const past = !!done[c.id] && (!!done[n.id] || n.id === active);
          // ξεκινά/τελειώνει έξω από τα σήματα, για να φαίνεται η μύτη του βέλους
          const cut = (p0, q, d) => { const vx = q[0] - p0[0]; const vy = q[1] - p0[1]; const l = Math.hypot(vx, vy) || 1; return [p0[0] + (vx / l) * d, p0[1] + (vy / l) * d]; };
          const s0 = cut(a, [qx, qy], compact ? 40 : 36); const e0 = cut(b, [qx, qy], compact ? 44 : 40);
          return <path key={`${c.id}-${n.id}`} d={`M${s0[0]},${s0[1]} Q${qx},${qy} ${e0[0]},${e0[1]}`} fill="none" stroke="var(--pg-f7e3a8,#F7E3A8)" strokeWidth={past ? 2.6 : 1.6} strokeDasharray={past ? undefined : '7 7'} strokeLinecap="round" opacity={past ? 0.95 : 0.6} markerEnd="url(#wm-arrow)" style={{ filter: 'drop-shadow(0 0 4px rgba(247,227,168,.6))' }} />;
        })}
        {labels && CONTINENTS.map((c) => {
          const isActive = c.id === active;
          const [x, y] = REGION_CENTER[c.region];
          const winner = done[c.id]?.winner ? names[done[c.id].winner] : '';
          const icon = contArt('icon', c.id);
          const R = compact ? 30 : 26;
          const label = `${c.no}. ${c.short}`;
          const fs = compact ? 20 : 12.5;
          const w = label.length * fs * 0.7 + 24; // 10.0.2 · πλάτος με το letter-spacing (πριν κοβόταν το «6. ΦΥΛΑΚΗ…»)
          const ly = y + R + (compact ? 22 : 18);
          const lx = Math.min(1000 - 95 - w / 2, Math.max(95 + w / 2, x)); // 10.0.2 · μένει μέσα στο πλαίσιο
          return (
            <g key={`l-${c.id}`} pointerEvents="none">
              <polygon points={OCT(x, y, R + 4)} fill="url(#wm-gold)" style={{ filter: `drop-shadow(0 0 ${isActive ? 14 : 6}px rgba(232,194,107,${isActive ? 0.9 : 0.45}))` }} />
              <polygon points={OCT(x, y, R)} fill={isActive ? '#5a1f3a' : '#2a1424'} stroke="var(--pg-b8892b,#B8892B)" strokeWidth="1" />
              {icon ? (
                <>
                  <defs><clipPath id={`wm-ic-${c.id}`}><polygon points={OCT(x, y, R - 3)} /></clipPath></defs>
                  <image href={icon} x={x - R} y={y - R} width={R * 2} height={R * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#wm-ic-${c.id})`} />
                </>
              ) : <text x={x} y={y + (compact ? 10 : 8)} textAnchor="middle" fontSize={compact ? 30 : 24} fontWeight="900" fontFamily="Georgia, serif" fill="var(--pg-f7e3a8,#F7E3A8)">{c.no}</text>}
              {(
                <g>
                  <rect x={lx - w / 2} y={ly - fs - 5} width={w} height={fs + 12 + (isActive ? fs : 0)} rx="5" fill={isActive ? 'rgba(60,24,40,.94)' : 'rgba(14,10,16,.9)'} stroke="var(--pg-e8c26b,#E8C26B)" strokeWidth={isActive ? 1.4 : 0.8} />
                  <text x={lx} y={ly + 1} textAnchor="middle" fontSize={fs} fontWeight="800" fill="#F5EFE0" style={{ letterSpacing: '0.04em' }}>{label}</text>
                  {isActive && <text className="wm-live" x={lx} y={ly + fs + 3} textAnchor="middle" fontSize={fs * 0.85} fontWeight="800" fill="var(--pg-f7e3a8,#F7E3A8)">• ΣΕ ΕΞΕΛΙΞΗ</text>}
                </g>
              )}
              {ring && isActive && <text x={x + R + 14} y={y + 8} textAnchor="middle" fontSize={compact ? 34 : 26}>💍</text>}
              {!compact && winner && <text x={lx} y={ly + fs + (isActive ? fs + 8 : 10)} textAnchor="middle" fontSize="12" fontWeight="800" fill="var(--pg-f7e3a8,#F7E3A8)">👑 {winner}</text>}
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
        {!compact && labels && <Compass x={110} y={392} r={46} />}
      </svg>
    </div>
  );
}
