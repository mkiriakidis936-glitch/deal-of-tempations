import React from 'react';
import Scene3D, { use3D } from '@/components/three/Scene3D';
import { buildFigure, FIGURE_TRIALS } from '@/components/three/scenes/figure';

// 13.2.0 · 🧍 3D φιγούρα που δείχνει τη δοκιμασία (χειροπέδες, σχοινί στα πόδια, γαργάλημα, σαγιονάρες…),
// με πιτζάμα στο χρώμα της παίκτριας. Χωρίς 3D: το fallback (π.χ. η φωτογραφία της δοκιμασίας) ή τίποτα.
export const hasFigure = (trialId) => FIGURE_TRIALS.includes(trialId);

export default function Figure3D({ trial, color, at, width, height, fallback = null, className = '' }) {
  const on = use3D();
  if (!hasFigure(trial) || (!on && !fallback)) return fallback;
  return (
    <Scene3D build={buildFigure} at={at} ms={1200} idle sized data={{ trial, color }} className={className}
      label={`Δείχνει τη δοκιμασία: ${trial}`}
      style={{ width, height }}
      fallback={<div className="flex h-full w-full items-center justify-center">{fallback}</div>} />
  );
}
