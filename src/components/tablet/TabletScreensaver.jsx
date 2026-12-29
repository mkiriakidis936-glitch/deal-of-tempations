import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ART } from '@/data/brandArt';
import { openPhotos, shuffled } from '@/lib/openPhotos';
import { onTabletBusy, ownTablet, tabletBusy } from '@/lib/tabletBusy';

// 27.1.1 · Προφύλαξη οθόνης του Tablet: μετά από 3 λεπτά χωρίς άγγιγμα δείχνει εναλλάξ τις «Άνοιγμα εφαρμογής 1–20»
// με το λογότυπο. Ένα άγγιγμα την κλείνει και γυρίζεις εκεί που ήσουν (το άγγιγμα δεν πατάει τίποτα από κάτω).
// Χωρίς ανεβασμένη φωτογραφία, μέσα σε παιχνίδι ή σε προεπισκόπηση δεν ανοίγει ποτέ.
const IDLE_MS = 3 * 60 * 1000;
const STEP_MS = 8000;
const LEAVE_MS = 400; // μένει αόρατη από πάνω, ώστε το click που ακολουθεί το άγγιγμα να μη φτάσει στο κουμπί από κάτω

export default function TabletScreensaver() {
  const busy = useSyncExternalStore(onTabletBusy, tabletBusy);
  const [phase, setPhase] = useState('off'); // off · on · leaving
  const [list, setList] = useState([]);
  const [i, setI] = useState(0);
  const timer = useRef(null);
  useEffect(() => {
    if (busy || !ownTablet()) return undefined;
    const arm = () => { clearTimeout(timer.current); timer.current = setTimeout(() => { const l = shuffled(openPhotos()); if (l.length) { setList(l); setI(0); setPhase('on'); } }, IDLE_MS); };
    const evs = ['pointerdown', 'keydown', 'touchstart', 'wheel'];
    const opt = { passive: true, capture: true };
    evs.forEach((e) => window.addEventListener(e, arm, opt));
    arm();
    return () => { clearTimeout(timer.current); evs.forEach((e) => window.removeEventListener(e, arm, opt)); setPhase('off'); };
  }, [busy]);
  useEffect(() => {
    if (phase === 'leaving') { const t = setTimeout(() => setPhase('off'), LEAVE_MS); return () => clearTimeout(t); }
    if (phase !== 'on') return undefined;
    const key = (e) => { e.preventDefault(); e.stopImmediatePropagation(); setPhase('leaving'); };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [phase]);
  useEffect(() => {
    if (phase !== 'on' || list.length < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), STEP_MS);
    return () => clearInterval(t);
  }, [phase, list.length]);
  if (busy || phase === 'off') return null;
  const leave = () => setPhase('leaving');
  const n = list.length;
  const near = new Set([i, (i + 1) % n, (i + n - 1) % n]); // μόνο αυτή που φαίνεται, η επόμενη και αυτή που σβήνει
  return (
    <div role="button" tabIndex={0} aria-label="Πάτησε για επιστροφή" onPointerUp={leave} onPointerCancel={leave} onClick={leave}
      className="fixed inset-0 z-[190] bg-black" style={{ touchAction: 'none', opacity: phase === 'leaving' ? 0 : 1 }}>
      {list.map((u, k) => (near.has(k)
        ? <img key={u} src={u} alt="" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000" style={{ opacity: k === i ? 1 : 0 }} />
        : null))}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 50% at 50% 50%, rgba(0,0,0,0.05), rgba(0,0,0,0.55))' }} />
      <div className="absolute inset-0 flex items-center justify-center">
        <img src={ART.emblem || '/icons/icon-192.png'} alt="DEAL OF TEMPATIONS" onError={(e) => { e.currentTarget.src = '/icons/icon-192.png'; }}
          className="h-24 w-24 rounded-full shadow-[0_20px_60px_-10px_rgba(0,0,0,0.8)]" />
      </div>
    </div>
  );
}
