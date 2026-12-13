// 34.9.0 · 3D κόσμος με CSS (χωρίς βαριά βιβλιοθήκη) και 2D εναλλακτική.
import { useEffect, useState } from 'react';
import { worldView } from '@/lib/world3d';

export function WorldTablet({ cg, up }) {
  return (
    <select aria-label="Χάρτης στην TV" className="w-full rounded-2xl bg-white/10 p-3 text-white" value={cg.world || ''} onChange={(e) => up((c) => ({ ...c, world: e.target.value }))}>
      {[['', '🌍 Κόσμος: κλειστός'], ['auto3d', '🌍 3D στις αλλαγές ηπείρου'], ['3d', '🌍 3D συνέχεια'], ['2d', '🗺 2D συνέχεια (ελαφρύ)']].map(([v, l]) => <option key={v} value={v} className="text-black">{l}</option>)}
    </select>
  );
}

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
  const camera = flat ? 'none' : `rotateX(40deg) scale(${zoom ? 1.12 : 1}) translate(${zoom ? (50 - f.x) * 0.25 : 0}%, ${zoom ? (50 - f.y) * 0.25 : 0}%)`;
  const stand = flat ? undefined : 'translateZ(70px) rotateX(-40deg)'; // πάνω από το έδαφος, να μην κόβεται
  return (
    <div role="status" className="fixed inset-0 z-[100] overflow-hidden text-white" style={{ background: `radial-gradient(circle at 50% 40%, ${f.color}55, #05040a 70%)`, perspective: 1200 }}>
      <h2 className="absolute left-1/2 top-4 z-10 -translate-x-1/2 text-4xl font-black" style={{ color: f.color }}>{f.name}</h2>
      <div className="absolute inset-x-[6%] inset-y-[14%]" style={{ transform: camera, transformStyle: 'preserve-3d', transition: flat ? 'none' : 'transform 3s ease' }}>
        {view.lands.map((l) => (
          <div key={l.id} className="absolute flex h-[34%] w-[24%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-[45%] text-center"
            style={{ left: `${l.x}%`, top: `${l.y}%`, background: l.active ? l.color : l.done ? `${l.color}99` : `${l.color}33`, boxShadow: flat ? 'none' : `0 22px 0 ${l.color}55, 0 30px 60px #000${l.active ? `, 0 0 80px ${l.color}` : ''}`, transformStyle: 'preserve-3d' }}>
            <p className="px-2 text-lg font-bold" style={{ transform: stand }}>{l.done ? '✓ ' : ''}{l.name}</p>
            {l.active && (
              <div className="mt-2 flex w-[130%] flex-wrap justify-center gap-1" style={{ transform: stand }}>
                {view.pieces.map((p) => <span key={p.id} className="rounded-full bg-black/80 px-3 py-1 text-sm font-bold">{p.wanted ? '🚨 ' : '♟ '}{p.name}{p.zones ? ` 🚩${p.zones}` : ''}</span>)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
