// 34.6.0 · Tablet: βήματα του σόου. TV: η αντίστοιχη σκηνή.
import RecapVideo from '@/components/modes/RecapVideo';
import { useTick } from '@/lib/modeKit';
import { STEPS, setShow, showData } from '@/lib/finaleShow';

export function ShowTablet({ cg, up, stopped, players, snaps = [] }) {
  return (
    <details className="rounded-2xl bg-white/10 p-3 text-white">
      <summary className="font-bold">👑 Grand Finale Show</summary>
      <div className="mt-2 flex flex-wrap gap-2">
        {STEPS.map(([id, label]) => (
          <button key={id} type="button" disabled={stopped} aria-pressed={cg.show?.step === id} onClick={() => up((c) => setShow(c, id))}
            className={`rounded-xl px-3 py-3 font-bold disabled:opacity-40 ${cg.show?.step === id ? 'bg-amber-500 text-black' : 'bg-white/10'}`}>{label}</button>
        ))}
        <button type="button" className="rounded-xl bg-white/10 px-3 py-3" onClick={() => up((c) => setShow(c, null))}>Κλείσιμο σκηνής</button>
      </div>
      <RecapVideo cg={cg} players={players} snaps={snaps} />
    </details>
  );
}

export function ShowTV({ cg, players, stopped }) {
  const show = cg?.show;
  useTick(show?.step === 'count', 250);
  if (!show || stopped) return null;
  const left = Math.max(0, 10 - Math.floor((Date.now() - show.at) / 1000));
  const d = showData(cg, players);
  return (
    <div role="status" className="fixed inset-0 z-[280] flex flex-col items-center justify-center gap-6 overflow-hidden bg-gradient-to-b from-black to-purple-950 p-10 text-center text-white">
      {show.step === 'count' ? (
        <><p className="text-3xl tracking-[0.4em] text-amber-300">ΤΟ ΦΙΝΑΛΕ ΞΕΚΙΝΑ</p><p className="text-[14rem] font-black leading-none">{left || '👑'}</p></>
      ) : (
        <>
          {d.trophy && <div aria-hidden="true" style={{ perspective: 800 }}><div className="text-[13rem] leading-none" style={{ animation: 'dot-spin 4s linear infinite' }}>🏆</div></div>}
          <h2 className="text-6xl font-black">{d.title}</h2>
          {d.lines.map((l, i) => <p key={i} className="max-w-5xl text-3xl">{l}</p>)}
        </>
      )}
      <style>{'@keyframes dot-spin{to{transform:rotateY(360deg)}}'}</style>
    </div>
  );
}
