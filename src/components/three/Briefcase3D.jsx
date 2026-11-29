import React from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildBriefcase } from '@/components/three/scenes/briefcase';

// 13.2.0 · 💼 Deal or No Deal: 3D βαλιτσάκι που ανοίγει (ίδια διάρκεια με το 2D). fallback = το 2D βαλιτσάκι.
export default function Briefcase3D({ no, label, kind, at, ms = 2600, size, fallback }) {
  return (
    <Scene3D build={buildBriefcase} at={at} ms={ms} idle sized data={{ no, label, kind }} label={`Βαλιτσάκι ${no}: ${label}`}
      style={{ width: `calc(${size} * 1.25)`, height: `calc(${size} * 0.98)` }}
      fallback={<div className="flex h-full w-full items-center justify-center">{fallback}</div>} />
  );
}
