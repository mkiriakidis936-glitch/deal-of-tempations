// 34.9.0 · 3D κόσμος με CSS (χωρίς βαριά βιβλιοθήκη) και 2D εναλλακτική.
import { useEffect, useState } from 'react';
import { worldView } from '@/lib/world3d';
import * as E from '@/lib/campaignEngine';
import { continentOf } from '@/data/modes/campaignContent';
import { Face } from '@/components/modes/StudioKit';
import { selfieById } from '@/lib/selfies';

export function WorldTablet({ cg, up }) {
  return (
    <select aria-label="Χάρτης στην TV" className="w-full rounded-2xl bg-white/10 p-3 text-white" value={cg.world || ''} onChange={(e) => up((c) => ({ ...c, world: e.target.value }))}>
      {[['', '🌍 Κόσμος: κλειστός'], ['auto3d', '🌍 3D στις αλλαγές ηπείρου'], ['3d', '🌍 3D συνέχεια'], ['2d', '🗺 2D συνέχεια (ελαφρύ)']].map(([v, l]) => <option key={v} value={v} className="text-black">{l}</option>)}
    </select>
  );
}

// 36.0.0 · Όπως η φωτογραφία της TV «ΔΙΑΔΡΑΣΤΙΚΟΣ ΚΟΣΜΟΣ 3D»: τίτλος & ενεργή ήπειρος πάνω, ήπειροι με «ΟΛΟΚΛΗΡΩΘΗΚΕ» / «LIVE» / 🔒,
// βέλος διαδρομής από την προηγούμενη, οι παίκτριες με φωτογραφία πάνω στην ενεργή, σκορ πράξης & επόμενη σκηνή κάτω.
export function WorldTV({ cg, players = [], stopped }) {
  const mode = cg?.world || '';
  const view = mode ? worldView(cg, players) : null;
  const active = view?.focus?.id;
  const [flash, setFlash] = useState(false);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    setFlash(true); setZoom(false);
    const a = setTimeout(() => setZoom(true), 1500); // πρώτα όλος ο κόσμος, μετά «βουτιά»
    const b = setTimeout(() => setFlash(false), 9000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [active, mode]);
  if (!view || stopped || (mode === 'auto3d' && !flash)) return null;
  const flat = mode === '2d';
  const f = view.focus;
  // 36.1.0 · κάθε ήπειρος έχει δική της κάμερα: πρώτα όλος ο κόσμος, μετά γυρίζει ομαλά στη δική της γωνία
  const cam = zoom ? (f.cam || { rx: 28, rz: 0, s: 1.08 }) : { rx: 28, rz: 0, s: 1 };
  const camera = flat ? 'none' : `rotateX(${cam.rx}deg) rotateZ(${cam.rz}deg) scale(${cam.s}) translate(${zoom ? (50 - f.x) * 0.15 : 0}%, ${zoom ? (50 - f.y) * 0.15 : 0}%)`;
  const stand = flat ? undefined : `translateZ(60px) rotateZ(${-cam.rz}deg) rotateX(${-cam.rx}deg)`; // πάνω από το έδαφος, πάντα προς την κάμερα
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  const act = E.currentAct(cg);
  const rank = E.ranking(cg, players);
  const next = E.actsOf(cg)[act.index + 1];
  const loot = players.reduce((n, p) => n + (E.statsOf(cg, p.id).loot || 0), 0);
  const tokens = players.reduce((n, p) => n + (E.statsOf(cg, p.id).tokens || 0), 0);
  const gold = '#E8C26B';
  return (
    <div role="status" className="fixed inset-0 z-[100] overflow-hidden text-white" style={{ background: `radial-gradient(circle at 50% 45%, ${f.color}33, #060a1c 70%)`, perspective: 1400 }}>
      <div className="absolute left-1/2 top-[2.5vh] z-10 -translate-x-1/2 rounded-b-[1.2vw] border-2 border-t-0 px-[3vw] pb-[1vh] pt-[0.6vh] text-center" style={{ borderColor: `${gold}88`, background: 'linear-gradient(180deg,#0d1636,#0a1030)' }}>
        <div className="whitespace-nowrap font-black" style={{ fontSize: '2.6vw', color: gold }}>DEAL OF TEMPATIONS · ΔΙΑΔΡΑΣΤΙΚΟΣ ΚΟΣΜΟΣ 3D</div>
        <div className="whitespace-nowrap font-black uppercase" style={{ fontSize: '1.4vw', color: gold }}>ΗΠΕΙΡΟΣ {f.no || act.index + 1}: {f.name} · ΕΝΕΡΓΗ ΠΕΡΙΟΧΗ</div>
      </div>
      <div className="absolute inset-x-[5%] top-[15vh] bottom-[17vh] rounded-[50%/18%] border-2" style={{ borderColor: '#3b82f680', background: 'repeating-linear-gradient(0deg,transparent 0 5.8vh,rgba(96,165,250,.12) 5.8vh calc(5.8vh + 1px)),repeating-linear-gradient(90deg,transparent 0 5.8vh,rgba(96,165,250,.12) 5.8vh calc(5.8vh + 1px)),radial-gradient(ellipse at 50% 50%,#13234f,#070c22 75%)', boxShadow: '0 0 60px rgba(59,130,246,.35), inset 0 0 80px rgba(0,0,0,.6)' }} />
      <WorldLight f={f} flat={flat} />
      <div className="absolute inset-x-[8%] top-[18vh] bottom-[20vh]" style={{ transform: camera, transformStyle: 'preserve-3d', transition: flat ? 'none' : 'transform 3s ease' }}>
        {view.prev && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs><marker id="w3d-arrow" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 z" fill={gold} /></marker></defs>
            <path d={`M${view.prev.x},${view.prev.y} Q${(view.prev.x + f.x) / 2},${Math.min(view.prev.y, f.y) - 18} ${f.x},${f.y}`} fill="none" stroke={gold} strokeWidth="0.7" markerEnd="url(#w3d-arrow)" style={{ filter: 'drop-shadow(0 0 1px #fff)' }} />
          </svg>
        )}
        {view.lands.map((l) => { const lit = l.active ? l.color : null; return (
          <div key={l.id} className="absolute flex h-[34%] w-[24%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-[45%] text-center"
            style={{ left: `${l.x}%`, top: `${l.y}%`, background: l.active ? `radial-gradient(circle at 50% 40%, #fff3cf, ${lit} 50%, #1a1030)` : l.done ? `linear-gradient(160deg, ${l.color}, #1d3a26)` : 'linear-gradient(160deg,#4c3f7a,#2a2350)', opacity: l.locked ? 0.75 : 1, boxShadow: flat ? 'none' : `0 18px 0 rgba(0,0,0,.45), 0 30px 60px #000${l.active ? `, 0 0 90px ${lit}` : ''}`, transition: 'background 1.5s, box-shadow 1.5s', transformStyle: 'preserve-3d' }}>
            <div className="flex flex-col items-center" style={{ transform: stand }}>
              <span className="whitespace-nowrap rounded-lg border px-[0.7vw] py-[0.3vh] font-black uppercase" style={{ fontSize: '1.05vw', borderColor: '#ffffff55', background: 'rgba(8,12,30,.85)', color: '#fff' }}>
                {l.locked ? '🔒 ' : ''}{l.no ? `${l.no}. ` : ''}{l.name}{l.done ? ' - ΟΛΟΚΛΗΡΩΘΗΚΕ' : l.active ? ' - LIVE' : ''}
              </span>
              {/* 36.1.0 · η κατάκτηση αφήνει σημάδι πάνω στον κόσμο: σημαία με την κατακτήτρια */}
              {l.winner && nameOf(l.winner) && (
                <span className="mt-[0.6vh] flex items-center gap-[0.4vw] whitespace-nowrap rounded-full border-2 py-[0.2vh] pl-[0.2vw] pr-[0.8vw] font-black uppercase" style={{ fontSize: '0.95vw', borderColor: gold, background: 'rgba(8,12,30,.9)', color: gold }}>
                  <Face photo={selfieById(l.winner)} name={nameOf(l.winner)} size={26} />🚩 {nameOf(l.winner)}
                </span>
              )}
              {l.active && (
                <div className="mt-[0.8vh] flex w-[150%] flex-wrap justify-center gap-[0.4vw]">
                  {view.pieces.map((p) => (
                    <span key={p.id} className="flex items-center gap-[0.4vw] rounded-full border py-[0.2vh] pl-[0.2vw] pr-[0.7vw] font-black uppercase" style={{ fontSize: '0.95vw', background: 'rgba(8,12,30,.9)', borderColor: p.wanted ? '#ff3b5c' : '#ffffff55', color: p.wanted ? '#ff8095' : '#fff' }}>
                      <Face photo={selfieById(p.id)} name={p.name} size={30} />
                      {p.name}{p.wanted ? ' (🔒 WANTED)' : ''}{p.zones ? ` 🚩${p.zones}` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ); })}
      </div>
      <div className="absolute inset-x-[10%] bottom-[2.5vh] rounded-[1vw] border-2 px-[2vw] py-[1vh] text-center" style={{ borderColor: `${gold}66`, background: 'rgba(8,12,34,.9)' }}>
        <div className="truncate font-black" style={{ fontSize: '1.7vw', color: gold }}>
          ΣΚΟΡ ΠΡΑΞΗΣ {act.index + 1} · {rank.slice(0, 6).map((p) => `${p.name} ${p.score > 0 ? '+' : ''}${p.score}`).join(' · ')}
        </div>
        <div className="truncate font-bold" style={{ fontSize: '1.2vw' }}>
          ΕΠΟΜΕΝΗ ΣΚΗΝΗ: {next ? (next.title || continentOf(next.continent).name) : 'ΜΕΓΑΛΟ ΦΙΝΑΛΕ'} · ΛΕΙΑ: {loot} · TOKEN: {tokens}
        </div>
      </div>
    </div>
  );
}

// 36.1.0 · Φως ανά ήπειρο: προβολέας στο χρώμα της πάνω στην ενεργή περιοχή, και ατμόσφαιρα
// (ήλιος, σειρήνες, νύχτα, neon, χρυσό, προβολείς φυλακής). Στο 2D μένει μόνο το σταθερό χρώμα, για να μη βαραίνει.
const LIGHT_CSS = `
@keyframes w3d-sirens{0%,49%{background:radial-gradient(circle at 15% 30%,rgba(255,40,70,.35),transparent 45%)}50%,100%{background:radial-gradient(circle at 85% 30%,rgba(40,120,255,.35),transparent 45%)}}
@keyframes w3d-sweep{from{transform:rotate(-35deg)}to{transform:rotate(35deg)}}
@keyframes w3d-pulse{0%,100%{opacity:.55}50%{opacity:1}}`;
function WorldLight({ f, flat }) {
  const spot = `radial-gradient(ellipse 30% 36% at ${8 + f.x * 0.84}% ${18 + f.y * 0.62}%, ${f.color}66, transparent 70%)`;
  const base = { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 };
  if (flat) return <div aria-hidden="true" style={{ ...base, background: spot }} />;
  const mood = {
    sun: { background: 'linear-gradient(180deg,rgba(255,236,170,.18),transparent 55%)' },
    night: { background: 'radial-gradient(circle at 50% 50%,transparent 35%,rgba(3,0,20,.6) 80%)' },
    neon: { background: 'linear-gradient(90deg,rgba(255,43,214,.16),transparent 40%,transparent 60%,rgba(45,212,255,.16))', animation: 'w3d-pulse 2.4s ease-in-out infinite' },
    gold: { background: 'radial-gradient(circle at 50% 0%,rgba(232,194,107,.28),transparent 60%)' },
    sirens: { animation: 'w3d-sirens 1.2s steps(1) infinite' },
  }[f.light] || {};
  return (
    <div aria-hidden="true" style={base}>
      <style>{LIGHT_CSS}</style>
      <div style={{ ...base, background: spot, transition: 'background 1.5s', animation: 'w3d-pulse 4s ease-in-out infinite' }} />
      <div style={{ ...base, ...mood }} />
      {f.light === 'searchlight' && (
        <div style={{ position: 'absolute', left: '50%', bottom: '-10%', width: '60vw', height: '120vh', marginLeft: '-30vw', transformOrigin: '50% 100%', background: 'conic-gradient(from 168deg at 50% 100%,transparent 0deg,rgba(255,255,255,.16) 12deg,transparent 24deg)', animation: 'w3d-sweep 5s ease-in-out infinite alternate' }} />
      )}
    </div>
  );
}
