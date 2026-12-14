// 34.7.0 · Tablet: επιλογή θέματος. TV: διακριτικό πλαίσιο χωρίς να κρύβει το κέντρο.
import { THEMES, villaScene } from '@/lib/villaTheme';

export function VillaPicker({ cg, up }) {
  return (
    <select aria-label="Θέμα βίλας" className="w-full rounded-2xl bg-white/10 p-3 text-white" value={cg.villa || ''} onChange={(e) => up((c) => ({ ...c, villa: e.target.value }))}>
      <option value="" className="text-black">🏰 Θέμα βίλας: κανένα</option>
      {THEMES.map((t) => <option key={t.id} value={t.id} className="text-black">{t.label}</option>)}
    </select>
  );
}

export function VillaTV({ cg, totalActs }) {
  const s = villaScene(cg, totalActs);
  if (!s) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[110]" style={{ boxShadow: `inset 0 0 ${s.glow}px ${s.color}` }}>
      {Array.from({ length: s.count }, (_, i) => (
        <span key={i} className={`absolute text-4xl ${s.finale ? 'motion-safe:animate-pulse' : ''}`}
          style={{ [i % 2 ? 'right' : 'left']: 8, top: `${8 + Math.floor(i / 2) * 14}%` }}>{s.deco}</span>
      ))}
      {/* 36.0.0 · πάνω αριστερά: στο κέντρο σκέπαζε το λογότυπο της TV */}
      <p className="absolute left-[1.2vw] top-[1.2vh] rounded-full bg-black/70 px-[1.2vw] py-[0.4vh] text-[1.2vw] font-bold" style={{ color: s.color }}>{s.room}</p>
    </div>
  );
}
