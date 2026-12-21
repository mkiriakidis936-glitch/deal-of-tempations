import React from 'react';
import { ART } from '@/data/brandArt';
import { unlockAudio, useAudioUnlocked } from '@/lib/audioUnlock';

export default function SoundUnlock({ variant = 'pill' }) {
  const unlocked = useAudioUnlocked();
  if (unlocked || window.__sim17) return null;
  if (variant === 'screen') {
    return (
      <button
        type="button"
        onClick={unlockAudio}
        className="fixed inset-0 z-[300] flex flex-col items-center justify-center gap-4 bg-black/85 text-white"
      >
        <img src={ART.emblem || '/icons/icon-192.png'} alt="" className="h-20 w-20 rounded-3xl" />
        <span className="text-2xl font-semibold">Πάτα για να ενεργοποιηθεί ο ήχος</span>
        <span className="text-sm text-white/60">Χρειάζεται μία φορά σε κάθε άνοιγμα της οθόνης.</span>
      </button>
    );
  }
  if (variant === 'corner') {
    return (
      <button type="button" onClick={unlockAudio} className="fixed right-2 top-2 z-[300] rounded-full border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_50%,transparent)] bg-[color:color-mix(in_srgb,var(--pg-141117,#141117)_90%,transparent)] px-3 py-1 text-xs font-semibold text-white">
        🔊 Ήχος
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={unlockAudio}
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 150px)" }}
      className="fixed right-4 z-[300] rounded-full border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_50%,transparent)] bg-[color:var(--pg-141117,#141117)] px-4 py-2 text-sm font-semibold text-white"
    >
      🔊 Πάτα για ήχο
    </button>
  );
}
