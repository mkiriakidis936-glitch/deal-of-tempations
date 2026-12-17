// Πόρτα 18+: στις δημόσιες σελίδες, πριν από οτιδήποτε, ο επισκέπτης δηλώνει ότι είναι 18+ και αποδέχεται Όρους & Απόρρητο.
// Η απάντηση κρατιέται στη συσκευή για 30 ημέρες. Tablet, Admin, TV, κάμερα και σύνδεση δεν έχουν πόρτα.
import { useState } from 'react';
import { useLocation } from 'react-router-dom';

const KEY = 'dot_age_ok';
const DAYS = 30;
const GATED = ['/site', '/forms', '/portal', '/promo', '/gift-unlock', '/play'];
const GATED_PREFIX = ['/vip/', '/memories/', '/live/'];

const isGated = (path) => (GATED.includes(path) || GATED_PREFIX.some((p) => path.startsWith(p))) && !path.startsWith('/play/preview');
const accepted = () => {
  try { const at = Number(localStorage.getItem(KEY)); return at > 0 && Date.now() - at < DAYS * 86400000; } catch { return false; }
};

export default function AgeGate() {
  const { pathname } = useLocation();
  const [ok, setOk] = useState(accepted);
  const [under, setUnder] = useState(false);
  if (ok || !isGated(pathname)) return null;
  const enter = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* χωρίς storage: ρωτάει ξανά */ } setOk(true); };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="age-gate-title" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-5 text-white">
      <div className="w-full max-w-md rounded-3xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] bg-[color:var(--pg-141117,#141117)] p-6 text-center shadow-2xl">
        <div className="font-display text-sm tracking-[0.3em] text-[color:var(--pg-f7e3a8,#F7E3A8)]">DEAL OF TEMPATIONS</div>
        <div className="mt-4 text-5xl font-black text-[color:var(--pg-e8c26b,#E8C26B)]">18+</div>
        {under ? (
          <>
            <h1 id="age-gate-title" className="mt-4 text-xl font-bold">Η πρόσβαση δεν επιτρέπεται</h1>
            <p className="mt-3 text-[15px] text-white/70">Το παιχνίδι και το περιεχόμενό του απευθύνονται αποκλειστικά σε ενήλικες.</p>
          </>
        ) : (
          <>
            <h1 id="age-gate-title" className="mt-4 text-xl font-bold">Περιεχόμενο μόνο για ενήλικες</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-white/70">
              Η σελίδα περιέχει περιεχόμενο για ενήλικες (18+). Πατώντας «Είσοδος» δηλώνεις ότι είσαι τουλάχιστον 18 ετών
              και ότι αποδέχεσαι τους <a href="/terms" className="underline text-[color:var(--pg-f7e3a8,#F7E3A8)]">Όρους Χρήσης</a> και
              την <a href="/privacy" className="underline text-[color:var(--pg-f7e3a8,#F7E3A8)]">Πολιτική Απορρήτου</a>.
            </p>
            <button type="button" onClick={enter} className="mt-6 h-13 w-full rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] py-3.5 text-base font-bold text-black">Είμαι 18+ · Είσοδος</button>
            <button type="button" onClick={() => setUnder(true)} className="mt-3 w-full rounded-full border border-white/20 py-3 text-sm text-white/70">Είμαι κάτω από 18</button>
          </>
        )}
      </div>
    </div>
  );
}
