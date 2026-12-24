// 25.0.0 · Ταχύτητα: το Black Tower (κάρτες, οθόνες) κατεβαίνει μόνο όταν παίζεται, όχι σε κάθε κινητό/TV.
import React, { lazy, Suspense } from 'react';

const TowerImpl = lazy(() => import('./Tower').then((m) => ({ default: m.Tower })));
export function Tower(props) {
  return <Suspense fallback={<div className="grid min-h-[100dvh] place-items-center bg-black text-sm text-white/60">Φόρτωση…</div>}><TowerImpl {...props} /></Suspense>;
}
