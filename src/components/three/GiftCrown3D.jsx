import React, { useState } from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildGift } from '@/components/three/scenes/gift';

// 13.1.0 · 🎁→👑 Το Μεγάλο Δώρο ανοίγει και βγαίνει το στέμμα της νικήτριας.
// Χωρίς «at» ξεκινά από τη στιγμή που εμφανίζεται η οθόνη.
export default function GiftCrown3D({ at, ms = 4200, size, fallback = null }) {
  const [shownAt] = useState(() => Date.now());
  const start = at || shownAt;
  return (
    <Scene3D build={buildGift} at={start} ms={ms} idle sized label="Το Μεγάλο Δώρο ανοίγει: το στέμμα"
      style={{ width: size, height: size, marginInline: 'auto' }}
      fallback={<div className="flex h-full w-full items-center justify-center">{fallback}</div>} />
  );
}
