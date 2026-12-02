import React from 'react';
import Scene3D, { use3D } from '@/components/three/Scene3D';
import { buildDice } from '@/components/three/scenes/dice';

// 13.1.0 · 🎲 Χρυσό 3D ζάρι (η σκηνή είναι στο scenes/dice.js).
// size: CSS μέγεθος (π.χ. 'min(14vw, 24vh)'). fallback: η 2D εκδοχή (RollingDie).
// bleed: το καμβά «ξεχειλώνει» (αρνητικό περιθώριο) — μόνο σε μικρές θέσεις· στις σκηνές TV όχι, γιατί από το 15.9.0
// η σκηνή έχει φόντο δωματίου και σκέπαζε τον τίτλο από πάνω (15.12.0).
export default function Dice3D({ value = 1, at = 0, ms = 2400, size = 'min(14vw, 24vh)', fallback = null, bleed = true }) {
  const on = use3D();
  if (!on && !fallback) return null; // χωρίς 3D και χωρίς 2D εκδοχή: τίποτα (π.χ. μένει μόνο ο αριθμός)
  const box = bleed ? `calc(${size} * 1.9)` : `calc(${size} * 1.45)`;
  return (
    <Scene3D build={buildDice} at={at} ms={ms} sized data={{ value, at }} label={`Ζάρι: ${value}`}
      style={{ width: box, height: box, margin: bleed ? `calc(${size} * -0.45)` : 0, borderRadius: bleed ? 0 : 18, overflow: 'hidden' }}
      fallback={<div className="flex h-full w-full items-center justify-center" style={{ width: box, height: box }}>{fallback}</div>} />
  );
}
