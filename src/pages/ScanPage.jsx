import React from 'react';
import ScanPhone from '@/components/play/ScanPhone';
import '@/design/videogame.css';

// 5.0 · 👣 /scan — Barefoot & Pedicure Scanner ΠΡΙΝ τη βραδιά (από την πρόσκληση ή τις φόρμες). Χωρίς σύνδεση, χωρίς ανέβασμα.
export default function ScanPage() {
  React.useEffect(() => { document.title = 'DEAL OF TEMPATIONS — Scanner'; }, []);
  return (
    <div className="min-h-screen bg-[#0b0814] px-3 py-6 text-white">
      <div className="mx-auto max-w-md space-y-3">
        <div className="text-center font-display text-2xl tracking-[0.14em] text-[#E8C26B]">DEAL OF TEMPATIONS</div>
        <ScanPhone local />
      </div>
    </div>
  );
}
