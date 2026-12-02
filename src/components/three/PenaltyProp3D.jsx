import React from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildPenaltyProp } from '@/components/three/scenes/penaltyProp';
import { PROP_LABEL } from '@/data/modes/penaltyProps';

// 15.2.0 · 3D αντικείμενο ποινής (χειροπέδες, σχοινί, σαγιονάρες, παπούτσι, κάλτσα…) σε βάση που γυρίζει 360°.
// prop = { kind, mode, side, night, tone } από penaltyProps.js · at = πότε κλείδωσε η ποινή (animation ~2.6″).
// Χωρίς 3D: μια καθαρή κάρτα-εικονίδιο (fallback), ώστε να φορτώνει άμεσα παντού.
export const PROP_MS = 2600;
const ICON = { cuffs: '⛓️', rope: '🪢', flipflops: '🩴', shoe: '👠', sock: '🧦', shot: '🥃', ice: '🧊', mask: '😴', feather: '🪶', tray: '🍸', dance: '💃', chair: '🪑', sofa: '🛋️', bed: '🛏️' };

export function PropFallback({ prop, size }) {
  if (!prop) return null;
  const side = prop.side === 'L' ? 'ΑΡΙΣΤΕΡΟ' : prop.side === 'R' ? 'ΔΕΞΙ' : '';
  return (
    <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl" style={{ background: 'radial-gradient(circle at 50% 40%, rgba(232,194,107,.25), rgba(0,0,0,.6))', border: `2px solid ${prop.tone === 'red' ? '#FF3B5C' : '#E8C26B'}` }}>
      <span style={{ fontSize: `calc(${size} * 0.42)`, lineHeight: 1 }} aria-hidden="true">{ICON[prop.kind] || '✨'}</span>
      <span className="mt-1 text-center font-bold text-white/85" style={{ fontSize: `calc(${size} * 0.075)` }}>{PROP_LABEL[prop.kind]}{side ? ` · ${side}` : ''}{prop.night ? ' · 🌙' : ''}</span>
    </div>
  );
}

export default function PenaltyProp3D({ prop, at, size = 'min(22vw, 34vh)', className = '' }) {
  if (!prop?.kind) return null;
  const side = prop.side === 'L' ? 'αριστερό' : prop.side === 'R' ? 'δεξί' : '';
  return (
    <Scene3D build={buildPenaltyProp} at={at || 0} ms={PROP_MS} idle sized fps={30}
      data={{ kind: prop.kind, mode: prop.mode, side: prop.side || null, night: !!prop.night, tone: prop.tone || 'gold' }}
      className={className} style={{ width: size, height: size }}
      label={`3D: ${PROP_LABEL[prop.kind] || prop.kind}${side ? ` (${side})` : ''}`}
      fallback={<PropFallback prop={prop} size={size} />} />
  );
}
