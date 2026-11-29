import React from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildVault } from '@/components/three/scenes/vault';

// 13.1.0 · 🔐 Η πόρτα του θησαυροφυλακίου που ανοίγει (φόντο στην κάρτα κάθε πράξης). Χωρίς 3D: τίποτα (μένει η εικόνα).
export default function Vault3D({ at, ms = 3000, tone, className = 'absolute inset-0' }) {
  return <Scene3D build={buildVault} at={at} ms={ms} idle sized data={{ tone }} className={className} />;
}
