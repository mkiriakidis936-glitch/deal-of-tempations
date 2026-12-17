import React from 'react';

// 34.0.0 · PDF #14 «Λειτουργία Απορρήτου & Γρήγορης Απόκρυψης»: όσο είναι ανοιχτή (state.privacy), κάθε οθόνη
// (TV, Tablet, κινητά, ζωντανή προβολή) δείχνει μόνο μια ουδέτερη οθόνη — χωρίς ονόματα, σκορ, μυστικά, καταστάσεις ή κάμερες.
// Η ροή και το state δεν αλλάζουν: όταν κλείσει, η εικόνα επιστρέφει ακριβώς όπως ήταν. Πάνω από κάθε ειδοποίηση.
export default function PrivacyCover({ on, onOff = null }) {
  if (!on) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Λειτουργία Απορρήτου" className="fixed inset-0 flex flex-col items-center justify-center gap-5 p-6 text-center text-white"
      style={{ zIndex: 2147483000, background: 'radial-gradient(ellipse at 50% 40%, #2a1430 0%, #0d0710 60%, #050305 100%)' }}>
      <div style={{ fontSize: 'clamp(40px, 8vmin, 110px)' }}>🔒</div>
      <div className="font-black tracking-[0.3em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: 'clamp(14px, 2.4vmin, 30px)' }}>DEAL OF TEMPATIONS</div>
      <div className="font-black" style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(26px, 5vmin, 70px)' }}>Λίγα λεπτά παύση</div>
      {onOff && <button type="button" onClick={onOff} className="mt-4 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-7 py-3 text-lg font-black text-black">🔓 Επαναφορά οθονών</button>}
    </div>
  );
}
