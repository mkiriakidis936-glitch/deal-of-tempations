import React, { useEffect, useState } from 'react';
import { pushSupported, isIOS, isStandalone, enablePlayerPush } from '@/lib/push';

// Οδηγός ειδοποιήσεων στο κινητό: εμφανίζεται μέχρι να ενεργοποιηθούν (ή να πατηθεί «Όχι τώρα»).
// Στο iPhone οι ειδοποιήσεις δουλεύουν μόνο αν το app έχει προστεθεί στην αρχική οθόνη.
export default function NotifyOnboarding({ sessionCode, playerId }) {
  const key = `dot_push_${sessionCode}_${playerId}`;
  const [state, setState] = useState('checking'); // checking | ios | ask | done | hidden
  const [msg, setMsg] = useState('');

  useEffect(() => {
    // Στην προεπισκόπηση του Admin (/play/preview) ποτέ: θα γραφόταν ειδοποιήσεις της παίκτριας στον browser του διαχειριστή.
    if (!sessionCode || !playerId || (typeof window !== 'undefined' && window.location.pathname.startsWith('/play/preview'))) { setState('hidden'); return; }
    let done = false;
    try { done = localStorage.getItem(key) === '1' || sessionStorage.getItem(`${key}_later`) === '1'; } catch { /* χωρίς storage */ }
    if (done) { setState('hidden'); return; }
    if (isIOS() && !isStandalone()) { setState('ios'); return; }
    if (!pushSupported()) { setState('hidden'); return; }
    setState('ask');
  }, [key, sessionCode, playerId]);

  async function enable() {
    setMsg('Σύνδεση…');
    try {
      await enablePlayerPush(sessionCode, playerId);
      try { localStorage.setItem(key, '1'); } catch { /* χωρίς storage */ }
      setState('done');
      setMsg('');
    } catch (e) { setMsg(e?.message || 'Δεν ενεργοποιήθηκαν οι ειδοποιήσεις.'); }
  }
  const later = () => { try { sessionStorage.setItem(`${key}_later`, '1'); } catch { /* χωρίς storage */ } setState('hidden'); };

  if (state === 'hidden' || state === 'checking') return null;
  if (state === 'done') return <div className="rounded-2xl bg-[#30D158]/15 px-4 py-3 text-sm font-semibold text-[#7BE495]">🔔 Οι ειδοποιήσεις είναι ενεργές — θα σε ειδοποιούμε για σειρά, κάρτες και μυστικές αποστολές.</div>;
  // 16.2.1 · Εκτός iPhone: μία μικρή γραμμή (δεν σπρώχνει το παιχνίδι κάτω από την οθόνη)
  if (state !== 'ios') {
    return (
      <section className="flex items-center gap-2 rounded-2xl bg-[color:var(--pg-141117,#141117)] px-3 py-2 text-white" aria-label="Ενεργοποίηση ειδοποιήσεων">
        <span className="min-w-0 flex-1 text-[13px] font-semibold leading-tight">🔔 Ειδοποίηση όταν έχεις σειρά{msg ? <span className="block text-[12px] font-normal text-[#FFB340]">{msg}</span> : null}</span>
        {state === 'ask' && <button type="button" onClick={enable} className="h-9 shrink-0 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-3 text-[13px] font-bold text-black">Ενεργοποίηση</button>}
        <button type="button" onClick={later} className="h-9 shrink-0 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-3 text-[13px] font-semibold" aria-label="Όχι τώρα">✕</button>
      </section>
    );
  }
  return (
    <section className="rounded-3xl bg-[color:var(--pg-141117,#141117)] p-4 text-white" aria-label="Ενεργοποίηση ειδοποιήσεων">
      <div className="text-[17px] font-semibold">🔔 Μην χάσεις τη σειρά σου</div>
      {state === 'ios' ? (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-white/80">
          <li>Πάτα <b>Κοινοποίηση</b> (το τετράγωνο με το βελάκι) κάτω στο Safari.</li>
          <li>Διάλεξε <b>«Προσθήκη στην οθόνη Αφετηρίας»</b>.</li>
          <li>Άνοιξε το <b>DEAL OF TEMPATIONS</b> από την αρχική οθόνη και πάτα εδώ «Ενεργοποίηση».</li>
        </ol>
      ) : (
        <p className="mt-1 text-sm text-white/75">Ενεργοποίησε τις ειδοποιήσεις για να ξέρεις πότε έχεις σειρά, κάρτα ή μυστική αποστολή — ακόμα κι αν το κινητό είναι κλειδωμένο.</p>
      )}
      {msg && <div className="mt-2 text-sm text-[#FFB340]">{msg}</div>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {state === 'ask' && <button type="button" onClick={enable} className="h-11 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] font-bold text-black">Ενεργοποίηση</button>}
        <button type="button" onClick={later} className={`h-11 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] font-semibold ${state === 'ios' ? 'col-span-2' : ''}`}>Όχι τώρα</button>
      </div>
    </section>
  );
}
