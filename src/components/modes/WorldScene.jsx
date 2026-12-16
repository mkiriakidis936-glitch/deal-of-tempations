import React from 'react';
import * as E from '@/lib/campaignEngine';
import { CONTINENTS, continentOf } from '@/data/modes/campaignContent';
import { SHAPES, REGION_CENTER } from '@/data/modes/worldShapes';
import { selfieById } from '@/lib/selfies';
import { colorOf } from '@/components/modes/MovieGameUI';

// 34.0.0 · «ΔΙΑΔΡΑΣΤΙΚΟΣ ΚΟΣΜΟΣ 3D» όπως στις εικόνες 5 και 11 του PDF «DEAL OF TEMPATIONS».
// Χάρτης με βάθος (κλίση + καμπύλο πλαίσιο), κάθε ήπειρος στη δική της κατάσταση:
//   ολοκληρωμένη = φυσικά χρώματα + «N. ΟΝΟΜΑ - ΟΛΟΚΛΗΡΩΘΗΚΕ» · ενεργή = χρυσή λάμψη + «LIVE» + ζώνες · οι υπόλοιπες = μωβ με 🔒.
// Βέλος διαδρομής από την προηγούμενη στην ενεργή ήπειρο, οι παίκτριες με selfie πάνω στον χάρτη (WANTED με κόκκινο).
// variant 'act' (εικόνα 5): κάτω ΣΚΟΡ ΠΡΑΞΗΣ και ΕΠΟΜΕΝΗ ΣΚΗΝΗ · variant 'roam' (εικόνα 11): οι παίκτριες στις ηπείρους τους,
// διαδρομές προς την ενεργή και πίνακας ΚΑΤΑΤΑΞΗΣ με αστέρια κάτω δεξιά.
// Ελαφριά εκδοχή: είναι SVG (χωρίς WebGL), άρα δεν βαραίνει καμία TV.
const ZONES = {
  classic: ['ΒΑΣΗ', 'ΚΛΗΡΩΣΕΙΣ', 'ΠΡΩΤΑ ΒΗΜΑΤΑ'],
  arrest_heist: ['ΖΩΝΗ ΛΗΣΤΕΙΑΣ', 'ΚΕΛΙΑ', 'ΚΑΤΑΔΙΩΞΗ'],
  lockdown: ['ΚΛΕΙΣΤΗ ΖΩΝΗ', 'ΜΥΣΤΙΚΑ', 'ΨΗΦΟΙ'],
  marathon_4h: ['ΝΥΧΤΕΡΙΝΗ ΛΗΣΤΕΙΑ', 'ΣΥΛΛΗΨΗ', 'ΕΝΤΑΛΜΑΤΑ'],
  villa_takeover: ['ΖΩΝΕΣ ΒΙΛΑΣ', 'ΣΟΥΙΤΑ', 'ΤΕΛΙΚΗ ΚΡΙΣΗ'],
  max_prison: ['ΚΕΛΙΑ', 'ΦΥΛΑΚΕΣ', 'ΑΠΟΔΡΑΣΗ'],
};
// Φυσικά χρώματα ηπείρου όταν έχει ολοκληρωθεί (όπως η Β. Αμερική στην εικόνα 5).
const NATURE = { na: '#5f8f4e', sa: '#6f9a45', eu: '#7a9a5a', af: '#a88a4e', as: '#6d8f58', oc: '#a08450' };
const up = (s = '') => String(s).toLocaleUpperCase('el').normalize('NFD').replace(/[̀-ͯ]/g, '');
const CSS = `
.ws__terr{position:absolute;right:2.2%;top:16%;z-index:3;display:grid;gap:.5vw;padding:1vw 1.2vw;border-radius:12px;background:rgba(6,14,30,.82);border:1px solid rgba(156,200,255,.45);color:#fff;font-size:1.25vw;min-width:16vw}
.ws__terr b{font-size:1.1vw;letter-spacing:.14em;color:#f6d27a}
.ws__terr div{display:flex;align-items:center;gap:.6vw;font-weight:800}
.ws__terr i{width:1.1vw;height:1.1vw;border-radius:50%;display:inline-block;border:2px solid #fff}
.ws__terr em{margin-left:auto;font-style:normal;color:#f6d27a}
.ws__terr small{opacity:.6;font-weight:600}
.ws__ticker{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;gap:2vw;align-items:center;padding:.7vw 2vw;background:rgba(4,8,18,.9);border-top:1px solid rgba(246,210,122,.5);color:#fff;font-weight:800;font-size:1.1vw;letter-spacing:.06em;white-space:nowrap;overflow:hidden}
.ws__ticker .is-live{color:#ff4d4d}

.ws{position:absolute;inset:0;overflow:hidden;color:#fff;font-family:"Arial Black","Helvetica Neue",Arial,sans-serif;background:radial-gradient(90% 80% at 50% 45%,#12305a,#081830 60%,#050d1c)}
.ws__head{position:absolute;left:50%;top:150px;transform:translateX(-50%);padding:12px 60px 8px;white-space:nowrap;max-width:1720px;text-align:center;clip-path:polygon(4% 0,96% 0,100% 100%,0 100%);background:linear-gradient(180deg,#1d3d6e,#0f2446);border-bottom:3px solid #5fa8ff;z-index:3}
.ws__head b{display:block;font-size:40px;overflow:hidden;text-overflow:ellipsis;color:#f6d27a;text-shadow:0 3px 12px rgba(0,0,0,.6)}
.ws__head small{display:block;font-size:26px;color:#f6d27a}
.ws__stage{position:absolute;left:130px;right:130px;top:262px;bottom:252px;perspective:1600px}
.ws__globe{position:absolute;inset:0;border-radius:50%/42%;overflow:hidden;transform:rotateX(14deg);transform-origin:50% 60%;
  background:radial-gradient(70% 70% at 50% 45%,#16406f,#0b2348 70%,#07162e);box-shadow:inset 0 0 120px rgba(0,0,0,.75),0 0 60px rgba(95,168,255,.45),0 0 0 3px rgba(120,190,255,.55)}
.ws__globe svg{width:100%;height:100%}
.ws__grid{stroke:rgba(140,200,255,.12);stroke-width:1}
.ws__foot{position:absolute;left:120px;right:120px;bottom:132px;padding:12px 0;text-align:center;z-index:3;background:linear-gradient(180deg,#14325c,#0b1f3d);border-top:3px solid #5fa8ff;clip-path:polygon(2% 0,98% 0,100% 100%,0 100%)}
.ws__foot b{display:block;font-size:40px;color:#f6d27a}
.ws__foot span{display:block;font-size:30px}
.ws__rank{position:absolute;right:60px;bottom:272px;width:440px;padding:16px 20px;border-radius:14px;z-index:3;background:rgba(10,24,48,.92);border:2px solid #5fa8ff}
.ws__rank b{display:block;font-size:30px;color:#f6d27a}
.ws__rank div{font-size:26px;line-height:1.45}
.ws__rank i{font-style:normal;color:#f6c544}
.ws__rank em{font-style:normal;color:#ff5f7a;font-size:20px}
.ws__badges{position:absolute;left:50%;top:228px;width:max-content;transform:translateX(-50%);display:flex;gap:18px;z-index:3;white-space:nowrap}
.ws__badges span{padding:8px 22px;border-radius:999px;font-size:26px;background:rgba(10,24,48,.92);border:2px solid #5fa8ff}
.ws__badges .is-live{background:#c0182c;border-color:#ff6b7a}.ws__badges .is-w{border-color:#ff5f7a;color:#ffb3bf}.ws__badges .is-s{border-color:#f6d27a;color:#f6d27a}
.ws--map .ws__stage{top:290px;bottom:60px}
.ws--map .ws__globe{animation:ws-cam 14s ease-in-out infinite alternate}
@keyframes ws-cam{0%{transform:rotateX(18deg) scale(1)}100%{transform:rotateX(10deg) scale(1.14)}}
@media (prefers-reduced-motion: reduce){.ws__globe{transform:none!important;animation:none!important;border-radius:22px}}
`;

// 34.0.0 · variant 'map' (φωτογραφία «3D ΧΑΡΤΗΣ ΗΠΕΙΡΩΝ»): τίτλος, LIVE - ΠΡΑΞΗ n · WANTED · ΣΚΟΡ, και τα ονόματα και των 6 ηπείρων.
// Η «κάμερα» πλησιάζει αργά την ενεργή ήπειρο· σε συσκευές χωρίς κίνηση ο χάρτης μένει επίπεδος (2D).
export default function WorldScene({ cg, players, rank, act, variant = 'act', from = null, nextText = '' }) {
  const regionOf = (id) => continentOf(id).region;
  const acts = E.actsOf(cg);
  const done = {};
  Object.values(cg.conquered || {}).forEach((c) => { if (c?.continent) done[c.continent] = c; });
  const order = Object.fromEntries(acts.map((a, i) => [a.continent, i + 1]));
  const live = act.continent;
  const wanted = cg.mostWanted || E.wantedOne(cg, players);
  const visible = CONTINENTS.filter((c) => order[c.id] || c.id === live);
  const totals = players.reduce((t, p) => { const st = E.statsOf(cg, p.id); return { loot: t.loot + (st.loot || 0), tokens: t.tokens + (st.tokens || 0) }; }, { loot: 0, tokens: 0 });
  // Πού «στέκεται» κάθε παίκτρια: στην ενεργή ήπειρο· στο 'roam' όσες έχουν κατακτήσει μένουν στην ήπειρο της τελευταίας κατάκτησης.
  const homeOf = (pid) => {
    if (variant !== 'roam') return live;
    const mine = Object.values(cg.conquered || {}).filter((c) => c?.winner === pid);
    return mine.length ? mine[mine.length - 1].continent : live;
  };
  const byHome = {};
  players.forEach((p) => { const h = homeOf(p.id); (byHome[h] = byHome[h] || []).push(p); });
  const pins = Object.entries(byHome).flatMap(([cid, list]) => {
    const [cx, cy] = REGION_CENTER[regionOf(cid)];
    // Οι παίκτριες μπαίνουν σε μία στήλη στην πλευρά της θάλασσας, ώστε οι ετικέτες να μην κόβονται ούτε να πέφτουν πάνω σε ζώνες/ηπείρους.
    const edge = cx < 320 ? 1 : cx < 450 ? -1 : cx > 680 ? -1 : 1;
    return list.map((p, i) => {
      const side = edge || (i % 2 ? 1 : -1);
      const row = edge ? i : Math.floor(i / 2);
      const off = cid === live ? 124 : 40;
      return { p, x: cx + side * off + (side > 0 ? 6 : 0), y: cy - (edge ? 20 * (list.length - 1) : 30) + row * (edge ? 42 : 46), home: cid, side };
    });
  });
  const [ra, rb] = from && from !== live ? [REGION_CENTER[regionOf(from)], REGION_CENTER[regionOf(live)]] : [null, null];
  const lc = REGION_CENTER[regionOf(live)];
  // 5.0 · εικόνα 2: «ΕΛΕΓΧΟΣ ΕΔΑΦΩΝ» — ποσοστό των ηπείρων της βραδιάς που έχει κατακτήσει κάθε παίκτρια
  const owned = Object.values(done).filter((c) => c?.winner);
  const control = players.map((p) => ({ p, n: owned.filter((c) => c.winner === p.id).length }))
    .map((x) => ({ ...x, pct: acts.length ? Math.round((100 * x.n) / acts.length) : 0 })).sort((a, b) => b.n - a.n);
  return (
    <div className={`ws${variant === 'map' ? ' ws--map' : ''}`}>
      <style>{CSS}</style>
      {variant === 'map' && (
        <div className="ws__badges">
          <span className="is-live">● LIVE - ΠΡΑΞΗ {act.index + 1}</span>
          <span className="is-w">WANTED: {wanted ? up(players.find((p) => p.id === wanted)?.name || '—') : '—'}</span>
          <span className="is-s">ΣΚΟΡ: {rank[0] ? `${up(rank[0].name)} ${rank[0].score}` : '—'}</span>
        </div>
      )}
      <div className="ws__head" style={variant === 'map' ? { padding: '10px 60px 8px' } : undefined}>
        <b>{variant === 'map' ? 'DEAL OF TEMPATIONS - 3D ΧΑΡΤΗΣ ΗΠΕΙΡΩΝ' : variant === 'roam' ? `ΔΙΑΔΡΑΣΤΙΚΟΣ ΚΟΣΜΟΣ 3D • ΠΡΑΞΗ ${act.index + 1}: ${act.info.name}` : 'DEAL OF TEMPATIONS · ΔΙΑΔΡΑΣΤΙΚΟΣ ΚΟΣΜΟΣ 3D'}</b>
        {variant === 'act' && <small>ΗΠΕΙΡΟΣ {order[live] || act.index + 1}: {act.info.name} · ΕΝΕΡΓΗ ΠΕΡΙΟΧΗ</small>}
      </div>
      <div className="ws__stage">
        <div className="ws__globe">
          <svg viewBox="0 0 1000 480" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Ο κόσμος του παιχνιδιού">
            <defs>
              <filter id="ws-glow"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              <marker id="ws-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#f6d27a" /></marker>
              {pins.map(({ p, x, y }) => <clipPath key={p.id} id={`ws-c-${p.id}`}><circle cx={x} cy={y} r="17" /></clipPath>)}
            </defs>
            {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} className="ws__grid" x1={i * 100} y1="0" x2={i * 100} y2="480" />)}
            {Array.from({ length: 6 }, (_, i) => <line key={`h${i}`} className="ws__grid" x1="0" y1={i * 96} x2="1000" y2={i * 96} />)}
            {CONTINENTS.map((c) => {
              const state = c.id === live ? 'live' : done[c.id] ? 'done' : 'idle';
              // 5.0 · εικόνα 2: η ήπειρος παίρνει το χρώμα της παίκτριας που την κατέκτησε
              const owner = state === 'done' && done[c.id]?.winner ? colorOf(players, done[c.id].winner) : null;
              const fill = state === 'live' ? '#d9a63c' : state === 'done' ? (variant === 'map' && owner ? owner : NATURE[c.region]) : '#5b4f86';
              return (
                <g key={c.id} filter={state === 'live' ? 'url(#ws-glow)' : undefined}>
                  {SHAPES[c.region].map((d) => <path key={d} d={d} fill={fill} fillOpacity={state === 'idle' ? 0.75 : 1} stroke={state === 'live' ? '#ffe9a6' : 'rgba(200,220,255,.55)'} strokeWidth={state === 'live' ? 2.4 : 1.2} />)}
                </g>
              );
            })}
            {/* ζώνες της ενεργής ηπείρου */}
            {(ZONES[live] || []).map((z, i) => (
              <text key={z} x={lc[0] + (i === 1 ? 26 : -18)} y={lc[1] - 26 + i * 34} textAnchor="middle" fontSize="14" fontWeight="900" fill="#2a1a04" stroke="#ffe9a6" strokeWidth="0.6">{z}</text>
            ))}
            {/* 🔒 στις ηπείρους που δεν έχουν ανοίξει */}
            {CONTINENTS.filter((c) => c.id !== live && !done[c.id]).map((c) => {
              const [x, y] = REGION_CENTER[c.region];
              return (
                <g key={`l${c.id}`}>
                  <circle cx={x} cy={y} r="17" fill="#2b4f86" stroke="#9cc8ff" strokeWidth="2" />
                  <text x={x} y={y + 6} textAnchor="middle" fontSize="17">🔒</text>
                </g>
              );
            })}
            {/* ετικέτες ολοκληρωμένων και ενεργής ηπείρου */}
            {/* variant 'map': το όνομα κάθε ηπείρου πάνω της */}
            {variant === 'map' && CONTINENTS.map((c) => {
              const [x, y] = REGION_CENTER[c.region];
              const txt = c.name;
              const w = txt.length * 8.2 + 22;
              const isLive = c.id === live;
              return (
                <g key={`m${c.id}`}>
                  <rect x={x - w / 2} y={y + 34} width={w} height="26" rx="5" fill={isLive ? '#5a3a06' : '#0d2242'} stroke={isLive ? '#ffe9a6' : '#9cc8ff'} strokeWidth="1.4" />
                  <text x={x} y={y + 52} textAnchor="middle" fontSize="13" fontWeight="800" fill={isLive ? '#ffe9a6' : '#fff'}>{txt}</text>
                </g>
              );
            })}
            {variant !== 'map' && visible.filter((c) => c.id === live || done[c.id]).map((c) => {
              const [x, y] = REGION_CENTER[c.region];
              const txt = `${order[c.id] || ''}. ${c.short} - ${c.id === live ? 'LIVE' : 'ΟΛΟΚΛΗΡΩΘΗΚΕ'}`;
              const w = txt.length * 8.4 + 24;
              const lx = c.id === live ? x + 150 : x + 120;
              const ly = c.id === live ? y - 84 : y - 30;
              return (
                <g key={`t${c.id}`}>
                  <rect x={lx - w / 2} y={ly - 15} width={w} height="28" rx="5" fill="#0d2242" stroke="#9cc8ff" strokeWidth="1.4" />
                  <text x={lx} y={ly + 5} textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#fff">{txt}</text>
                </g>
              );
            })}
            {ra && rb && <path d={`M${ra[0]},${ra[1]} Q${(ra[0] + rb[0]) / 2 + 60},${Math.min(ra[1], rb[1]) - 40} ${rb[0]},${rb[1] - 20}`} fill="none" stroke="#f6d27a" strokeWidth="3.5" markerStart="url(#ws-arrow)" markerEnd="url(#ws-arrow)" style={{ filter: 'drop-shadow(0 0 6px #f6d27a)' }} />}
            {/* εικόνα 11: διαδρομές από κάθε παίκτρια που στέκεται αλλού προς την ενεργή ήπειρο */}
            {variant === 'roam' && pins.filter((x) => x.home !== live).map(({ p, x, y }) => (
              <path key={`r${p.id}`} d={`M${x},${y} Q${(x + lc[0]) / 2},${Math.min(y, lc[1]) - 70} ${lc[0]},${lc[1]}`} fill="none" stroke="#f6d27a" strokeWidth="2.2" opacity=".85" />
            ))}
            {pins.map(({ p, x, y, side }) => {
              const ph = selfieById(p.id);
              const isW = wanted === p.id || E.statsOf(cg, p.id).wanted >= 2;
              const label = up(p.name);
              const w = label.length * 9 + (isW ? 124 : 22);
              const lx = side > 0 ? x + 22 : x - w - 22;
              return (
                <g key={p.id}>
                  <circle cx={x} cy={y} r="20" fill={colorOf(players, p.id)} stroke="#fff" strokeWidth="2.5" />
                  {ph ? <image href={ph} x={x - 17} y={y - 17} width="34" height="34" preserveAspectRatio="xMidYMid slice" clipPath={`url(#ws-c-${p.id})`} />
                    : <text x={x} y={y + 6} textAnchor="middle" fontSize="17" fontWeight="900" fill="#0b0b0b">{(p.name || '?').slice(0, 1)}</text>}
                  <rect x={lx} y={y - 14} width={w} height="28" rx="5" fill={isW ? '#3a0f1c' : '#0d2242'} stroke={isW ? '#ff5f7a' : '#9cc8ff'} strokeWidth="1.4" />
                  <text x={lx + 10} y={y + 5} fontSize="14" fontWeight="800" fill="#fff">{label}{isW && <tspan fill="#ff5f7a"> (🔒 WANTED)</tspan>}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      {variant === 'roam' && (
        <div className="ws__rank">
          <b>ΚΑΤΑΤΑΞΗ:</b>
          {rank.slice(0, 6).map((p, i) => {
            const st = E.statsOf(cg, p.id);
            const stars = Math.max(1, Math.min(3, 3 - i));
            return <div key={p.id}>{i + 1}. {up(p.name)} {p.score}p <i>{'★'.repeat(stars)}</i>{(wanted === p.id || st.wanted >= 2) && <em> (WANTED)</em>}</div>;
          })}
        </div>
      )}
      {variant === 'map' && (
        <div className="ws__terr">
          <b>ΕΛΕΓΧΟΣ ΕΔΑΦΩΝ</b>
          {control.map(({ p, n, pct }) => (
            <div key={p.id}><i style={{ background: colorOf(players, p.id) }} />{up(p.name)} <em>{pct}%</em> <small>({n})</small></div>
          ))}
        </div>
      )}
      {variant === 'map' && (
        <div className="ws__ticker">
          <span className="is-live">● LIVE</span>
          <span>ΠΡΑΞΗ {act.index + 1} / {acts.length}</span>
          <span>ΠΡΩΤΗ: {rank[0] ? `${up(rank[0].name)} ${rank[0].score}` : '—'}</span>
          <span>ΕΠΟΜΕΝΗ ΣΚΗΝΗ: {up(nextText || act.title)}</span>
          <span>#DEALOFTEMPATIONS</span>
        </div>
      )}
      {variant !== 'map' && <div className="ws__foot">
        {variant !== 'roam' && <b>ΣΚΟΡ ΠΡΑΞΗΣ {act.index + 1} · {rank.slice(0, 4).map((p) => `${up(p.name)} ${p.score >= 0 ? '+' : ''}${p.score}`).join(' · ')}</b>}
        <span>ΕΠΟΜΕΝΗ ΣΚΗΝΗ: {up(nextText || act.title)} · ΛΕΙΑ: {totals.loot} · TOKEN: {totals.tokens}</span>
      </div>}
    </div>
  );
}
