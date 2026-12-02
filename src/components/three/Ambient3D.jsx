import React from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildLasers, buildPool, buildBrand } from '@/components/three/scenes/ambient';

// 13.2.0 · Ζωντανό 3D φόντο πίσω από την οθόνη της TV (Lockdown: λέιζερ · Villa: πισίνα). Χωρίς 3D: τίποτα.
const KINDS = { lasers: buildLasers, pool: buildPool, brand: buildBrand }; // 14.0.0 · brand: φόντο όλων των σελίδων

// inline: μέσα σε οθόνη με δικό της φόντο (absolute, πριν από το περιεχόμενο) · αλλιώς σταθερό πίσω από όλη τη σελίδα.
export default function Ambient3D({ kind, opacity = 0.6, inline = false }) {
  const build = KINDS[kind];
  if (!build) return null;
  return (
    <div aria-hidden="true" className={`pointer-events-none ${inline ? 'absolute' : 'fixed'} inset-0`} style={{ zIndex: inline ? undefined : -5, opacity }}>
      <Scene3D build={build} idle sized fps={30} className="h-full w-full" rebuildKey={kind} />
    </div>
  );
}
