// 34.2.0 · Lounge / After-Scene. Φεύγει μόνο του όταν τελειώσει το διάλειμμα.
import { useTick } from '@/lib/modeKit';
import { cardAt, recap } from '@/lib/lounge';

export default function Lounge({ cg, players = [], tv = false }) {
  const on = cg?.status === 'standby';
  useTick(on, 1000);
  if (!on) return null;
  const r = recap(cg, players);
  return (
    <section aria-label="Διάλειμμα" className={tv ? 'fixed inset-x-0 bottom-0 z-[120] bg-black/90 p-8 text-center text-white' : 'rounded-3xl bg-white/10 p-4 text-center text-white'}>
      <p className="text-sm tracking-widest text-amber-300">ΔΙΑΛΕΙΜΜΑ · ΚΟΥΒΕΝΤΑ</p>
      <p className={tv ? 'my-4 text-4xl font-bold' : 'my-3 text-xl font-bold'}>{cardAt(cg)}</p>
      {!!r.top.length && <p className={tv ? 'text-2xl' : 'text-sm'}>{r.top.map((p, i) => `${i + 1}. ${p.name} ${p.score}`).join('  ·  ')}</p>}
      {tv && r.moments.map((m, i) => <p key={i} className="text-lg text-white/70">{m}</p>)}
    </section>
  );
}
