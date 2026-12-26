// 23.2.0 · Εικόνα οθόνης από θέση φωτογραφίας (Admin → Φωτογραφίες → «📸 23.2 · …»).
// TvBackdrop: ολόκληρη φωτογραφία πίσω από το περιεχόμενο μιας οθόνης TV (θολό αντίγραφο γύρω-γύρω, σκούρο φίλτρο για να διαβάζονται τα γράμματα).
// Μπαίνει πρώτο παιδί σε στοιχείο fixed με z-index (δικό του επίπεδο). Όσο η φωτογραφία λείπει, δεν δείχνει τίποτα.
import React from 'react';
import { tvArtOf, phoneArt } from '@/lib/movieArt';

export function TvBackdrop({ slot, dim = 0.5, round = 0 }) {
  const u = tvArtOf(slot);
  if (!u) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: -1, borderRadius: round }}>
      <img src={u} alt="" data-fit="cover" className="absolute inset-0 h-full w-full object-cover" style={{ filter: 'blur(18px) brightness(.45)', transform: 'scale(1.12)' }} />
      <img src={u} alt="" data-fit="cover" className="absolute inset-0 h-full w-full object-contain" />
      <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${dim})` }} />
    </div>
  );
}
export function ScreenImg({ slot, tv = false, className = '' }) {
  const u = tv ? tvArtOf(slot) : phoneArt(slot);
  return u ? <img src={u} alt="" className={className} /> : null;
}
