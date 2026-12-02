import React, { useMemo } from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildNameDrum } from '@/components/three/scenes/nameDrum';

// 15.2.0 · 3D κύλινδρος ονομάτων (υποχρεωτική κλήρωση): γυρίζει, κλειδώνει με φωτεινή δέσμη και πέφτει
// σφραγίδα «ΣΤΟΧΟΣ» στο όνομα. Ίδιο αποτέλεσμα/χρόνος με το 2D (fallback = το 2D DrawRoulette).
export default function NameDrum3D({ players = [], winner, at, ms = 3800, colorOf = () => '#E8C26B', height, fallback = null }) {
  const names = useMemo(() => players.map((p) => ({ id: p.id, name: p.name, color: colorOf(p.id) })), [players, colorOf]);
  return (
    <Scene3D build={buildNameDrum} at={at} ms={ms} idle sized fps={30} data={{ names, winner }}
      style={{ width: '100%', height }} label="Κλήρωση: ο κύλινδρος των ονομάτων γυρίζει"
      fallback={fallback} />
  );
}
