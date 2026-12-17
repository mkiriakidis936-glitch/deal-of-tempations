import { useEffect, useRef, useState } from 'react';
import { djSfx, studioSfx } from '@/lib/modeKit';
import { Confetti } from '@/components/modes/MovieGameUI';
import { selfieById } from '@/lib/selfies';

// 10.0.0 · 🤖 Αυτόματος σκηνοθέτης στην TV:
//  · ✨ Είσοδος παίκτριας (check-in στο Admin ή κουμπί στο Control Room): όνομα & φωτογραφία, χειροκρότημα (τα φώτα πάνε χρυσά από τον server)
//  · 🏆 Νίκη δοκιμασίας: κομφετί, ήχος «Πάρτι», ενημέρωση βαθμολογίας (υπάρχει ήδη)
// Κάθε γραμμή κλείνει από το Control Room (state.autoDir.<id> === false). Μόνο φρέσκα γεγονότα (≤ 8″) παίζουν.
const FRESH = 8000;
export default function TVAutoFX({ state, muted }) {
  const auto = state?.autoDir || {};
  const entry = state?.entry;
  const win = state?.mg?.cg?.winFx;
  const [show, setShow] = useState(null);
  const seenE = useRef(entry?.at || 0);
  const seenW = useRef(win?.at || 0);
  const play = (fn) => { if (!muted) { try { fn(); } catch { /* χωρίς ήχο */ } } };
  useEffect(() => {
    if (!entry?.at || entry.at === seenE.current) return undefined;
    seenE.current = entry.at;
    if (auto.entry === false || Date.now() - entry.at > FRESH) return undefined;
    const p = (state?.players || []).find((x) => x.id === entry.pid);
    const name = p?.name || entry.name || '';
    if (!name) return undefined;
    play(() => studioSfx.applause?.(4));
    setShow({ kind: 'entry', name, photo: p?.photoUrl || selfieById(entry.pid) || '', at: entry.at });
    const t = setTimeout(() => setShow(null), 7000);
    return () => clearTimeout(t);
  }, [entry?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!win?.at || win.at === seenW.current) return undefined;
    seenW.current = win.at;
    if (auto.win === false || Date.now() - win.at > FRESH) return undefined;
    play(() => djSfx.party?.());
    setShow({ kind: 'win', at: win.at });
    const t = setTimeout(() => setShow(null), 5000);
    return () => clearTimeout(t);
  }, [win?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null;
  if (show.kind === 'win') return <div className="pointer-events-none fixed inset-0 z-[87]"><Confetti count={90} /></div>;
  return (
    <div className="pointer-events-none fixed inset-0 z-[87] flex items-center justify-center" style={{ background: 'radial-gradient(circle at 50% 45%, rgba(232,194,107,.25), rgba(0,0,0,.75))' }}>
      <style>{'@keyframes tvafx{0%{transform:scale(.6);opacity:0}15%{transform:scale(1.04);opacity:1}85%{opacity:1}100%{transform:scale(1);opacity:0}}'}</style>
      <Confetti count={60} />
      <div key={show.at} style={{ animation: 'tvafx 7s ease-out forwards', textAlign: 'center', color: '#fff' }}>
        {show.photo && <div style={{ width: '34vh', height: '34vh', margin: '0 auto 3vh', borderRadius: '50%', backgroundImage: `url("${show.photo}")`, backgroundSize: 'cover', backgroundPosition: 'center top', border: '0.8vh solid var(--pg-e8c26b,#E8C26B)', boxShadow: '0 0 8vh rgba(232,194,107,.6)' }} />}
        <div style={{ font: '900 3.4vh Arial', letterSpacing: '.5em', color: 'var(--pg-ff4fa3,#FF4FA3)' }}>ΚΑΛΩΣ ΗΡΘΕΣ</div>
        <div style={{ font: '900 12vh Georgia, serif', lineHeight: 1.05, color: 'var(--pg-e8c26b,#E8C26B)', textShadow: '0 1vh 4vh rgba(0,0,0,.6)' }}>{String(show.name).toLocaleUpperCase('el')}</div>
        <div style={{ font: '700 3vh Arial', letterSpacing: '.3em', opacity: 0.85 }}>DEAL OF TEMPATIONS</div>
      </div>
    </div>
  );
}
