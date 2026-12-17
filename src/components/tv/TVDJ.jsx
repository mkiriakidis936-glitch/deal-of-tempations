import { useEffect, useRef, useState } from 'react';
import { djSfx, studioSfx } from '@/lib/modeKit';
import { djPad, djFresh } from '@/lib/djDeck';

// 28.0.0 · 🎧 DJ Κονσόλα στην TV: ο ήχος που πάτησε το Tablet + μεγάλο εικονίδιο για 1,5″.
export default function TVDJ({ dj, muted }) {
  const seen = useRef(dj?.at || 0);
  const [show, setShow] = useState(null);
  useEffect(() => {
    if (!dj?.at || dj.at === seen.current) return undefined;
    seen.current = dj.at;
    if (!djFresh(dj)) return undefined;
    const pad = djPad(dj.id);
    if (!muted) { try { (pad.src === 'studio' ? studioSfx : djSfx)[pad.id]?.(pad.arg); } catch { /* χωρίς ήχο */ } }
    setShow({ ...pad, at: dj.at });
    const t = setTimeout(() => setShow(null), 1500);
    return () => clearTimeout(t);
  }, [dj?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[88] flex items-center justify-center">
      <style>{'@keyframes djpop{0%{transform:scale(.3);opacity:0}25%{transform:scale(1.15);opacity:1}70%{transform:scale(1);opacity:1}100%{transform:scale(1.4);opacity:0}}'}</style>
      <div key={show.at} style={{ animation: 'djpop 1.5s ease-out forwards', textAlign: 'center' }}>
        <div style={{ fontSize: 'min(22vw, 34vh)', lineHeight: 1, filter: 'drop-shadow(0 10px 40px rgba(232,194,107,.55))' }}>{show.icon}</div>
        <div className="font-black uppercase tracking-[0.2em] text-[color:var(--pg-f7e3a8,#F7E3A8)]" style={{ fontSize: 'min(3vw, 5vh)' }}>{show.label}</div>
      </div>
    </div>
  );
}
