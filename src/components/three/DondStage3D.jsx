import React, { useMemo } from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildDondStage } from '@/components/three/scenes/dondStage';

// 15.1.0 · 💼 Deal or No Deal: 3D αμφιθέατρο με τα 16 κουτιά. Το κουτί που ανοίγει έρχεται μπροστά (ζουμ),
// ανοίγει με λάμψη/καπνό και δείχνει την αξία. fallback = το 2D πλέγμα κουτιών (αργές συσκευές / χωρίς WebGL).
export const DOND_OPEN_MS = 3600;

export default function DondStage3D({ d, recent, className = '', style, fallback = null }) {
  const data = useMemo(() => ({
    boxes: (d?.boxes || []).map((b) => ({ no: b.no, open: !!b.open, kind: b.kind, label: b.label })),
    myBox: d?.myBox ?? null,
    recent: recent ? { no: recent.no, at: recent.at } : null,
    status: d?.status || '',
  }), [d, recent]);
  return (
    <Scene3D build={buildDondStage} at={recent?.at || 0} ms={recent ? DOND_OPEN_MS : 0} idle data={data} fps={30}
      className={className} style={style} label="Deal or No Deal: τα κουτιά σε αμφιθέατρο"
      fallback={fallback} />
  );
}
