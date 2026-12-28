// 23.2.0 · Εικόνα οθόνης από θέση φωτογραφίας (Admin → Φωτογραφίες → «📸 23.2 · …»).
// TvBackdrop: ολόκληρη φωτογραφία πίσω από το περιεχόμενο μιας οθόνης TV (θολό αντίγραφο γύρω-γύρω, σκούρο φίλτρο για να διαβάζονται τα γράμματα).
// Μπαίνει πρώτο παιδί σε στοιχείο fixed με z-index (δικό του επίπεδο). Όσο η φωτογραφία λείπει, δεν δείχνει τίποτα.
import { ownWall } from '@/lib/wall'; // 26.1.1
import React, { useEffect, useState } from 'react';
import { tvArtOf, phoneArt } from '@/lib/movieArt';

export function TvBackdrop({ slot, dim = 0.5, round = 0 }) {
  const u = tvArtOf(slot);
  if (!u) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: -1, borderRadius: round }}>
      {ownWall('tv') ? <img src={ownWall('tv')} alt="" data-fit="cover" className="absolute inset-0 h-full w-full object-cover" style={{ filter: 'brightness(.7)' }} /> /* 26.1.1 · γύρω από τη φωτογραφία φαίνεται η ταπετσαρία */
        : <img src={u} alt="" data-fit="cover" className="absolute inset-0 h-full w-full object-cover" style={{ filter: 'blur(18px) brightness(.45)', transform: 'scale(1.12)' }} />}
      <img src={u} alt="" data-fit="cover" className="absolute inset-0 h-full w-full object-contain" />
      <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${dim})` }} />
    </div>
  );
}
export function ScreenImg({ slot, tv = false, className = '' }) {
  const u = tv ? tvArtOf(slot) : phoneArt(slot);
  return u ? <img src={u} alt="" className={className} /> : null;
}

// 23.3.5 · Κινητό: όσο τρέχει η εισαγωγή στην TV, η φωτογραφία «Όλες δεμένες · Εισαγωγή» γεμίζει την οθόνη (πάτημα = κλείνει).
// Μένει ΚΑΤΩ από την μπάρα με το ΣΤΟΠ (.ui-safety-bar, z-index 70): το ΣΤΟΠ φαίνεται και πατιέται πάντα.
// Μπαίνει ΔΙΠΛΑ στην μπάρα (ModeMobile), όχι πιο έξω: το .pc-shell έχει δικό του επίπεδο και θα έμενε ολόκληρο από κάτω.
// Ίδια διάρκεια με την εισαγωγή της TV: 4″ τίτλος + 2,4″ ανά παίκτρια + 3,5″ τέλος.
export function IntroPhoneArt({ state }) {
  const intro = state?.intro;
  const at = intro?.startedAt || 0;
  const [now, setNow] = useState(Date.now());
  const [closed, setClosed] = useState(0);
  useEffect(() => {
    if (!intro?.active) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [intro?.active, at]);
  const u = phoneArt('ola5_demenes_1');
  const total = (4 + (state?.players || []).length * 2.4 + 3.5) * 1000;
  if (state?.mg?.stop || state?.stopActive) return null; // μετά το ΣΤΟΠ φαίνεται η οθόνη του ΣΤΟΠ
  if (!u || !intro?.active || closed === at || now - at > total) return null;
  return (
    <div onClick={() => setClosed(at)} className="fixed inset-0 z-[69] cursor-pointer bg-black">
      <img src={u} alt="" className="h-full w-full object-cover" />
    </div>
  );
}
