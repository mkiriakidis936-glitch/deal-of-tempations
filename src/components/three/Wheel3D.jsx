import React from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildWheel } from '@/components/three/scenes/wheel';

// 13.1.0 · 🎡 3D Τροχός. Ίδια γωνία/χρόνος με το 2D (target × easeOutQuint), άρα σταματά στο ίδιο κομμάτι.
export default function Wheel3D({ items, colors, target, at, ms, id, color, size, fallback }) {
  return (
    <Scene3D build={buildWheel} at={at} ms={ms} idle sized
      data={{ items, colors, target, id, color }}
      label="Ο Τροχός γυρίζει"
      style={{ width: size, height: size, margin: `calc(${size} * -0.06)` }}
      fallback={<div className="flex h-full w-full items-center justify-center">{fallback}</div>} />
  );
}
