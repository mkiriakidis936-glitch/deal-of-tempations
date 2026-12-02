import React from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildWheel } from '@/components/three/scenes/wheel';

// 13.1.0 · 🎡 3D Τροχός. Ίδια γωνία/χρόνος με το 2D (target × easeOutQuint), άρα σταματά στο ίδιο κομμάτι.
// 15.2.0 · index: το κομμάτι που κληρώθηκε (ανάβει όταν σταματήσει· 3D σύμβολα ποινών σε κάθε κομμάτι)
export default function Wheel3D({ items, colors, target, at, ms, id, color, size, fallback, index = null }) {
  return (
    <Scene3D build={buildWheel} at={at} ms={ms} idle sized
      data={{ items, colors, target, id, color, index }}
      label="Ο Τροχός γυρίζει"
      style={{ width: size, height: size, margin: `calc(${size} * -0.06)` }}
      fallback={<div className="flex h-full w-full items-center justify-center">{fallback}</div>} />
  );
}
