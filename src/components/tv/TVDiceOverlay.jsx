import React, { useEffect, useState } from 'react';
import Dice3D from '@/components/three/Dice3D';
import { use3D } from '@/components/three/Scene3D';
import { TvBackdrop } from '@/components/shared/ScreenArt'; // 23.2.0

// 13.1.0 · 🎲 Classic / Marathon: όταν το Tablet ρίχνει το ζάρι, η TV δείχνει για ~3,6″ ένα 3D ζάρι που κυλάει
// και σταματά στον ίδιο αριθμό. Μόνο εμφάνιση· χωρίς 3D δεν εμφανίζεται τίποτα (μένει η γνωστή οθόνη).
const SHOW_MS = 3600;
const ROLL_MS = 2000;

export default function TVDiceOverlay({ roll }) {
  const on = use3D();
  const [, setTick] = useState(0);
  const fresh = roll && roll.at && roll.value >= 1 && roll.value <= 6 && Date.now() - roll.at < SHOW_MS;
  useEffect(() => {
    if (!fresh) return undefined;
    const bump = () => setTick((n) => n + 1);
    const t1 = setTimeout(bump, Math.max(0, roll.at + ROLL_MS - Date.now()) + 20); // εμφάνιση αριθμού
    const t2 = setTimeout(bump, Math.max(0, roll.at + SHOW_MS - Date.now()) + 20); // απόκρυψη
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [roll?.at, fresh]);
  if (!on || !fresh) return null;
  const landed = Date.now() - roll.at >= ROLL_MS;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] flex flex-col items-center justify-center" role="status" aria-label={`Ζάρι: ${roll.value}`}
      style={{ background: 'radial-gradient(45% 45% at 50% 50%, rgba(20, 12, 9,.78), rgba(20, 12, 9,0) 75%)' }}>
      <TvBackdrop slot="s232_t_dice" dim={0.6} />
      {roll.name && <div className="show-kicker" style={{ fontSize: 'min(2vw, 3.5vh)' }}>🎲 {roll.name}</div>}
      <Dice3D value={roll.value} at={roll.at} ms={ROLL_MS} size="min(16vw, 28vh)" bleed={false} fallback={null} />
      <div className="gx-gold font-black tabular-nums" style={{ fontSize: 'min(7vw, 12vh)', lineHeight: 1, opacity: landed ? 1 : 0, transition: 'opacity .3s' }}>{roll.value}</div>
    </div>
  );
}
