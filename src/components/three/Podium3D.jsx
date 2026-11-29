import React, { useState } from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildPodium } from '@/components/three/scenes/podium';

// 13.2.0 · 🏆 3D βάθρο τελετής (1η στη μέση, στέμμα, κομφετί). fallback = το 2D βάθρο.
// names: [1η, 2η, 3η] · lines: κείμενο κάτω από κάθε όνομα (π.χ. πόντοι)
export default function Podium3D({ names, lines, noCrown = false, width = '60vw', height = '30vw', fallback = null }) {
  const [shownAt] = useState(() => Date.now());
  return (
    <Scene3D build={buildPodium} at={shownAt} ms={3200} idle sized data={{ names, lines, noCrown }} label={`Βάθρο: ${(names || []).filter(Boolean).join(', ')}`}
      style={{ width, height }} fallback={fallback} />
  );
}
